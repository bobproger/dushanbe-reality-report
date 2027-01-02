#!/usr/bin/env python3
"""Offline: GPU-compressed twins (KTX2/Basis) of the map textures, keyed by source path or GLB image index.

Sources are only read. Output: public/textures_ktx2/stage34/<sha12><v|n>.ktx2 + manifest.json, where
 v = vertically flipped twin for maps the app loads through TextureLoader (flipY=true), n = as stored.
Usage: KTX=/path/to/KTX-Software python3 scripts/assets/build_ktx2.py [repo root]
Needs Pillow, numpy and the Khronos `ktx` tool (tested with 4.4.2). Incremental: existing twins are kept."""
import hashlib,io,json,os,struct,subprocess,sys,tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
ROOT=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(__file__),'..','..');PUB=os.path.join(ROOT,'public');OUT=os.path.join(PUB,'textures_ktx2','stage34');KTX=os.environ['KTX'];ENV={**os.environ,'LD_LIBRARY_PATH':os.path.join(KTX,'lib')}
NEAR={'concrete_pavement_02','dusti_plaza_slab','square_granite','dusti_fountain_pavers','dusti_sidewalk_pavers','Grass004','asphalt_03','stage20_asphalt07','stage34_worn_asphalt','stage34_grunge','library_stair_granite03','somoni_base_scan'}
UASTC=lambda l:['--encode','uastc','--uastc-quality','2','--uastc-rdo','--uastc-rdo-l',str(l),'--zstd','19'];ETC=['--encode','basis-lz','--clevel','3','--qlevel','235']
jobs={};keys={}
def add(key,data,role,flip,near):
    im=Image.open(io.BytesIO(data));im.load()
    if max(im.size)<256 or im.width%4 or im.height%4:return
    alpha=im.mode in('RGBA','LA','PA') or 'transparency' in im.info
    if alpha:
        im=im.convert('RGBA');alpha=np.asarray(im)[:,:,3].min()<250
    srgb=role=='color';name=hashlib.sha256(data).hexdigest()[:12]+{'color':'c','normal':'t','data':'d'}[role]+('v' if flip else 'n')
    if name not in jobs:
        im=im.convert('RGBA' if alpha else 'RGB');enc=UASTC(.5 if role=='normal' else .75) if near and role!='data' or 'grunge' in key else UASTC(1.5) if role=='normal' or alpha else ETC
        jobs[name]=(im.transpose(Image.FLIP_TOP_BOTTOM) if flip else im,enc,srgb,alpha)
    im=jobs[name][0];keys[key]=[name,im.width,im.height,len(data)] # byte length lets the runtime reject a stale twin
def external():
    for e in json.load(open(PUB+'/textures/manifest.json')):
        for kind in e['files']:
            p=f'{PUB}/textures/{e["id"]}/{kind}.jpg'
            if kind in('color','normal','rough') and os.path.exists(p):add(f'textures/{e["id"]}/{kind}.jpg',open(p,'rb').read(),{'color':'color','normal':'normal'}.get(kind,'data'),True,e['id'] in NEAR)
def raw():
    import glob
    for d,flip in (('poytakht_polished',0),('stage20_asphalt07',1),('stage34_worn_asphalt',1),('stage34_grunge',0),('rudaki_east_ashlar_1k',None),('library_stair_granite03',0),('somoni_base_scan',0),('somoni_exterior_stone',None)):
        for p in sorted(glob.glob(f'{PUB}/textures/{d}/**/*.*g',recursive=True)):
            b=os.path.basename(p).lower();role='data' if d=='somoni_exterior_stone' else 'normal' if 'nor' in b else 'data' if any(k in b for k in('rough','ao','orm','arm','height','disp')) else 'color'
            f=FLIPS.get(d,flip)
            add(os.path.relpath(p,PUB),open(p,'rb').read(),role,bool(f),d in NEAR)
FLIPS={'rudaki_east_ashlar_1k':True,'somoni_exterior_stone':True}
def glbs():
    import glob
    for p in sorted(glob.glob(PUB+'/models/*.glb')+glob.glob(PUB+'/gameplay/*.glb')):
        b=open(p,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);o=20+n+8;roles={}
        def use(t,r):
            if t is not None and 'source' in j['textures'][t['index']]:
                s=j['textures'][t['index']]['source'];roles.setdefault(s,set()).add(r)
        for m in j.get('materials',[]):
            q=m.get('pbrMetallicRoughness',{});use(q.get('baseColorTexture'),'color');use(m.get('emissiveTexture'),'color');use(m.get('normalTexture'),'normal');use(q.get('metallicRoughnessTexture'),'data');use(m.get('occlusionTexture'),'data')
            for x in m.get('extensions',{}).values():
                for k,v in x.items():
                    if isinstance(v,dict) and 'index' in v:use(v,'color' if 'olor' in k or 'diffuse' in k else 'normal' if 'ormal' in k else 'data')
        masks={j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']].get('source') for m in j.get('materials',[]) if m.get('alphaMode')=='MASK' and 'baseColorTexture' in m.get('pbrMetallicRoughness',{})}
        for i,im in enumerate(j.get('images',[])):
            if 'bufferView' not in im or len(roles.get(i,()))!=1 or i in masks:continue # cut-out masks stay original: the sun atlas hashes their pixels
            v=j['bufferViews'][im['bufferView']];s=o+v.get('byteOffset',0);add(f'{os.path.basename(p)}#{i}',b[s:s+v['byteLength']],next(iter(roles[i])),False,'/gameplay/' in p)
def run(item):
    name,(im,enc,srgb,alpha)=item;dst=f'{OUT}/{name}.ktx2'
    if os.path.exists(dst):return 0
    with tempfile.TemporaryDirectory() as t:
        im.save(t+'/a.png');cmd=[KTX+'/bin/ktx','create','--threads','1','--format',('R8G8B8A8_' if alpha else 'R8G8B8_')+('SRGB' if srgb else 'UNORM'),'--assign-tf','srgb' if srgb else 'linear',*enc,'--generate-mipmap',t+'/a.png',dst+'.tmp'];r=subprocess.run(cmd,env=ENV,capture_output=True,text=True)
        if r.returncode:raise SystemExit(name+' '+r.stderr[-500:])
    os.replace(dst+'.tmp',dst);return 1
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True);external();raw();glbs();print(len(keys),'keys',len(jobs),'unique images')
    with ThreadPoolExecutor(int(os.environ.get('JOBS','3'))) as p:print('encoded',sum(p.map(run,sorted(jobs.items(),key=lambda x:-x[1][0].width))))
    for f in os.listdir(OUT):
        if f.endswith('.ktx2') and f[:-5] not in jobs:os.remove(f'{OUT}/{f}')
    json.dump({'schema':'dusti-ktx2-v1','note':'GPU-compressed twins; originals are untouched and remain the fallback','files':keys},open(OUT+'/manifest.json','w'),separators=(',',':'));print(round(sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT))/1e6,1),'MB')
