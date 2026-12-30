"""Deterministic, metric PBR maps for the site. Run with the path to an existing CC0 source cache or --download.
All values are tuned against daylight reference images. No texture is claimed to be sampled on site.
"""
import os,sys,json,io,zipfile,math,time,hashlib,gc
from pathlib import Path
import cv2 as cv,numpy as np
from PIL import Image
cv.setNumThreads(2)
ROOT=Path(__file__).resolve().parents[1]
SRC=Path(os.environ.get('PBR_SOURCE',ROOT/'_stage/raw'))
DST=Path(os.environ.get('PBR_OUT',ROOT/'assets/textures'))
PROXY=ROOT/'_stage/proxies'
for p in [SRC,DST,PROXY]:p.mkdir(exist_ok=True,parents=True)
# Public asset names, native pixel dimensions, coverage in m, physical peak-to-peak relief (m)
sets={
 'Porphyry':('Granite006A',8192,1.65,.00042),
 'Ivory':('Granite002A',4096,1.48,.00036),
 'Gilding':('smooth_concrete_floor',4096,2.24,.00021),
 'Bronze':('Metal013',4096,1.726,.0019),
 'Paving':('concrete_floor_03',4096,2.5,.0031),
 'Buff':('Granite001A',4096,1.56,.00053),
 'Grass':('grass_ground',4096,2.51,.021),
 'Bark':('tree_bark_03',4096,1.,.012),
 'Honed':('Granite005B',4096,1.72,.0013),
 'Soil':('leafy_grass',4096,2.,.014)
}
def fetch():
 import requests
 for name,pix,_,_ in dict.fromkeys(sets.values()):
  if name.startswith(('Granite','Metal')):
   fname=f'{name}_{pix//1024}K-JPG.zip';paths={SRC/'acg'/fname:'https://ambientcg.com/get?file='+fname}
  else:
   d=requests.get('https://api.polyhaven.com/files/'+name,timeout=45).json()
   paths={SRC/'ph'/(name+'_'+tag+'.jpg'):d[tag]['4k']['jpg']['url'] for tag in ('Diffuse','nor_gl','arm','Displacement')}
  for file,url in paths.items():
   if file.exists():continue
   file.parent.mkdir(exist_ok=True,parents=True)
   r=requests.get(url,timeout=180);r.raise_for_status();file.write_bytes(r.content)
def sat(x):return np.clip(x,0,1)
def u8(x):return np.uint8(np.clip(x+.5,0,255))
def save_jpg(path,data,q=95):
 params=[cv.IMWRITE_JPEG_QUALITY,q,cv.IMWRITE_JPEG_SAMPLING_FACTOR,cv.IMWRITE_JPEG_SAMPLING_FACTOR_444]
 assert cv.imwrite(str(path),data,params)
def getdata(path,mono=False):
 d=cv.imread(str(path),cv.IMREAD_GRAYSCALE if mono else cv.IMREAD_COLOR)
 assert d is not None,path
 return d
def noise(n,scale,rng):
 m=max(2,round(n/scale))
 a=rng.standard_normal((m,m),dtype=np.float32)
 # Pad before interpolation to keep the boundary continuous
 a0=np.pad(a,1,mode='wrap')
 if n%m==0:
  k=n//m
  return cv.resize(a0,(n+2*k,n+2*k),interpolation=cv.INTER_CUBIC)[k:k+n,k:k+n].copy()
 return cv.resize(a,(n,n),interpolation=cv.INTER_CUBIC)
def percentile(d):
 return [int(k) for k in np.percentile(d[::13,::13],[1,50,99])]
def one(key,entry):
 src,n,width,disp=entry;rng=np.random.default_rng(4721+list(sets).index(key))
 nx=n//1024;granite=src.startswith('Granite');metal=key in ('Gilding','Bronze')
 start=time.perf_counter()
 folder=DST/key;folder.mkdir(parents=True,exist_ok=True)
 if granite or src.startswith('Metal'):
  file=SRC/'acg'/f'{src}_{nx}K-JPG.zip'
  z=zipfile.ZipFile(file)
  def raw(slot):
   f=next(k for k in z.namelist() if k.endswith('_'+slot+'.jpg'))
   return cv.imdecode(np.frombuffer(z.read(f),'u1'),cv.IMREAD_UNCHANGED)
 else:
  def raw(slot):return getdata(SRC/'ph'/(src+'_'+slot+'.jpg'),slot=='Displacement')
 assert n in (4096,8192)
 files={}
 def store(slot,im,q=94,png=False):
  assert im.shape[:2]==(n,n),(key,slot,im.shape)
  fn=key+'_'+slot+('.png' if png else '.jpg');path=folder/fn
  if png:assert cv.imwrite(str(path),im,[cv.IMWRITE_PNG_COMPRESSION,4])
  else:save_jpg(path,im,q)
  files[slot]=dict(path=key+'/'+fn,bytes=path.stat().st_size,sha256=hashlib.sha256(path.read_bytes()).hexdigest())
  for size in [512,1024,2048]:
   dest=PROXY/str(size)/key;dest.mkdir(parents=True,exist_ok=True)
   a=cv.resize(im,(size,size),interpolation=cv.INTER_AREA)
   if png:cv.imwrite(str(dest/fn),a)
   else:save_jpg(dest/fn,a,95)
  print(key,slot,round(path.stat().st_size/1e6,1),'MB',round(time.perf_counter()-start,2),'s',flush=True)
 # A thin low frequency cloud of air pollution, separated from individual stone grain.
 cloud=np.zeros((n,n),np.float32)
 for scale,amp in [(n//4,.46),(n//16,.28),(n//64,.17),(n//256,.09)]:
  cloud+=noise(n,scale,rng)*amp
 mott=u8(cloud*54+128);del cloud
 if key=='Bronze':
  # ambientCG Metal013 provides correlated bronze wear, pits and roughness.
  # Reduce corroded high points to the scale of this casting. Add polish and hairline abrasions.
  col=raw('Color');H=raw('Displacement');R=raw('Roughness');M=raw('Metalness');N=raw('NormalGL');ao=None
  cuts=np.zeros((n,n),'u1')
  for i in range(710):
   x,y=rng.integers(0,n,size=2);a=rng.random()*math.tau;t=rng.exponential(28)+3
   cv.line(cuts,(int(x),int(y)),(round(x+t*math.cos(a)),round(y+t*math.sin(a))),int(rng.integers(68,210)),1,lineType=cv.LINE_AA)
  grain=noise(n,5,rng)
  for y in range(0,n,256):
   sl=slice(y,y+256)
   ch=mott[sl].astype('f')-128
   micro=grain[sl]+.32*rng.standard_normal(ch.shape,dtype='f')
   scar=cuts[sl].astype('f')/255.
   for j,t in enumerate([107,128,144]):
    col[sl,:,j]=u8((col[sl,:,j].astype('f')-[93,104,118][j])*1.146+t+ch*.268+micro*3+scar*41)
   H[sl]=u8((H[sl].astype('f')-69)*.437+128+ch*.117+micro*3-scar*29)
   R[sl]=u8((R[sl].astype('f')-112)*.823+132+ch*.23+micro*5+scar*26)
   M[sl]=u8((M[sl].astype('f')-201)*.846+194+scar*71)
  store('BaseColor',col,96)
  del col,grain,cuts
 elif metal:
  pad=False
  dust=raw('Diffuse');lum=cv.cvtColor(dust,cv.COLOR_BGR2GRAY).astype('f');del dust
  l=(lum-lum.mean())/max(lum.std(),1.);del lum
  field=noise(n,128,rng)*.28+.16*noise(n,16,rng)+.41*(mott.astype('f')-128)/34+.2*l
  micro=noise(n,4,rng)*.32+.11*rng.standard_normal((n,n),dtype=np.float32)
  patina=sat((field+micro*.34-(.45 if pad else 1.03))*(.94 if pad else .32))
  cuts=np.zeros((n,n),'u1')
  for _ in range(620 if pad else 1650):
   x,y=rng.integers(0,n,size=2);a=rng.random()*math.tau;t=rng.exponential(26)+2
   cv.line(cuts,(int(x),int(y)),(round(x+t*math.cos(a)),round(y+t*math.sin(a))),int(rng.integers(15,150)),1,lineType=cv.LINE_AA)
  cuts=cuts.astype('f')/255.
  col=np.empty((n,n,3),'u1')
  # RGB reflection colour in sRGB for the metallic workflow
  for j,(f,g) in enumerate(zip(([162,127,90] if pad else [250,194,91]),([80,104,92] if pad else [146,95,42]))):
   col[:,:,2-j]=u8((1-patina)*(f+(field*10+micro*12+5*l if pad else field*4+micro*8))+patina*g+cuts*27)
  store('BaseColor',col,96);del col
  H=u8(128+field*20+micro*12+noise(n,8,rng)*6-cuts*81+patina*24)
  R=u8((100 if pad else 66)+patina*68+field*9+micro*25+cuts*70+l*4)
  M=u8((218 if pad else 251)-patina*(168 if pad else 113)-5*micro)
  del field,patina,micro,cuts,l
  N=None;ao=None
 else:
  col=raw('Color' if granite else 'Diffuse')
  # Parametric grading in local chunks, using native colour variation and preserving large crystals.
  target={'Porphyry':(146,103,90),'Ivory':(202,192,172),'Honed':(164,146,126),'Buff':(172,146,117),'Paving':(177,163,142),'Grass':(85,103,51),'Soil':(95,81,50),'Bark':(107,94,74)}[key]
  contrast={'Porphyry':.96,'Ivory':.32,'Honed':.53,'Buff':.55,'Paving':.84,'Bark':.85,'Grass':.88,'Soil':.92}[key]
  med=col[::8,::8].mean(axis=(0,1))
  for y in range(0,n,384):
   sl=slice(y,y+384)
   a=col[sl].astype('f')
   for j,t in enumerate(target[::-1]):
    col[sl,:,j]=u8((a[:,:,j]-med[j])*contrast+t+(mott[sl].astype('f')-128)*.109)
  del a
  store('BaseColor',col,95 if granite else 94);del col
  if granite:
   H=raw('Displacement');R=raw('Roughness')
   m=np.median(H[::8,::8]);mr=np.median(R[::8,::8])
   N=raw('NormalGL');M=None;ao=None
   for y in range(0,n,384):
    sl=slice(y,y+384)
    cloud=mott[sl].astype('f')-128
    grain=rng.normal(0,1.4,cloud.shape).astype('f')
    H[sl]=u8((H[sl].astype('f')-m)*(1.4 if key=='Honed' else 12.)+128+cloud*.141+grain)
    R[sl]=u8((R[sl].astype('f')-mr)*.92+{'Porphyry':71,'Ivory':95,'Buff':87,'Honed':139}[key]+cloud*.25+grain)
  else:
   H=raw('Displacement');N=raw('nor_gl')
   arm=raw('arm');ao=arm[:,:,2].copy();R=arm[:,:,1].copy();del arm;M=None
   if key=='Paving':R=u8(R*.76+31.)
 # AO is re-estimated only when a measured AO map is absent. Height is unsigned, with .5 neutral.
 del mott
 if N is None:N=np.empty((n,n,3),'u1');N.fill(128)
 if ao is None:ao=np.full((n,n),255,'u1')
 smooth=cv.GaussianBlur(H,(11,11),2.2)
 if M is None:M=np.zeros_like(ao)
 for y in range(0,n,256):
  sl=slice(y,y+256);hh=H[sl].astype('f')
  if metal or granite:
   ao[sl]=u8(255-np.maximum(0,smooth[sl].astype('f')-hh)*(.63 if granite else 1.55))
  if metal or granite:
   strength={'Porphyry':2.4,'Buff':2.4,'Honed':.61,'Ivory':1.8,'Bronze':.42,'Gilding':0}[key]
   a=H[np.arange(y-1,y+257)%n,:].astype('f')
   sx=cv.Sobel(a,cv.CV_32F,1,0,ksize=3)[1:-1]*.125
   sy=cv.Sobel(a,cv.CV_32F,0,1,ksize=3)[1:-1]*.125
   factor=disp*n/width/255.
   tx=(N[sl,:,2].astype('f')-127.5)/127.5*strength-sx*factor
   ty=(N[sl,:,1].astype('f')-127.5)/127.5*strength+sy*factor
   norm=127.5/np.sqrt(tx*tx+ty*ty+1)
   N[sl,:,0]=u8(127.5+norm);N[sl,:,1]=u8(127.5+ty*norm);N[sl,:,2]=u8(127.5+tx*norm)
 del smooth
 store('NormalGL',N,97);del N
 store('ORM',cv.merge((M,R,ao)),98)
 # Grayscale displacement is the same height field used by local parallax / microbump.
 store('Height',H,png=True)
 meta=dict(source=src,px=n,uv_metres=width,displacement_m=disp,zero=.5,percentiles_1_50_99=dict(AO=percentile(ao),roughness=percentile(R),metallic=percentile(M),height=percentile(H)),files=files)
 (folder/'map.json').write_text(json.dumps(meta,indent=2))
 return meta
if __name__=='__main__':
 if '--download' in sys.argv:fetch()
 for key,entry in sets.items():
  if (DST/key/'map.json').exists() and '--force' not in sys.argv:continue
  if 'ONLY' in os.environ and key not in os.environ['ONLY'].split(','):continue
  one(key,entry);gc.collect()
