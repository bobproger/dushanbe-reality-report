# adds impostor layout + 1-bit 256px alpha masks (static sun-atlas casters) to trees.json/bin and installs into the repo
import json,sys,shutil,os,numpy as np
from PIL import Image
src,dst=sys.argv[1],sys.argv[2];os.makedirs(dst,exist_ok=True)
d=json.load(open(src+'/trees/trees.json'));b=bytearray(open(src+'/trees/trees.bin','rb').read());order=['plane','urban','ash','poplar','cypress','spruce'];cut=dict(plane=.42,urban=.42,ash=.42,poplar=.4,cypress=.36,spruce=.36)
d['impostor']={'columns':12,'order':order,'frame':[168,256],'alphaTest':.4}
for i,s in enumerate(order):
    j=json.load(open(f'{src}/imp/{s}.json'));d['species'][s]['impostor']={'row':i*2,'R':round(j['R'],5),'rows':[{k:round(v,5) for k,v in r.items()} for r in j['rows']]}
    d['species'][s]['alphaTest']=cut[s];im=next(Image.open(f'{src}/lv/leaf_{s}_{l}.png') for l in range(5) if Image.open(f'{src}/lv/leaf_{s}_{l}.png').size==(256,256))
    a=np.asarray(im.convert('RGBA'))[:,:,3]>=cut[s]*255;m=np.packbits(a.reshape(-1)).tobytes();d['species'][s]['mask']={'size':256,'offset':len(b),'bytes':len(m)};print(s,a.mean().round(3));b+=m
json.dump(d,open(dst+'/trees.json','w'),separators=(',',':'));open(dst+'/trees.bin','wb').write(b)
for f in os.listdir(src+'/trees'):
    if f.endswith('.ktx2'):shutil.copy(src+'/trees/'+f,dst+'/'+f)
