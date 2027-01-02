import sys,os,json,subprocess,numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
sys.path.insert(0,os.path.dirname(__file__));from leaf_tex import *
Image.MAX_IMAGE_PIXELS=None
SP=['plane','urban','ash','poplar','cypress','spruce'];D=S+'out/imp/'
def down(k,n,ss=3):
    c=np.asarray(Image.open(D+n+'_color.png').convert('RGBA')).astype(np.float32)/255;a=c[...,3:]
    x=np.asarray(Image.open(D+n+'_normal.png').convert('RGB')).astype(np.float32)/255 if k=='normal' else np.where(c[...,:3]<=.04045,c[...,:3]/12.92,((c[...,:3]+.055)/1.055)**2.4)
    h,w=a.shape[:2];f=lambda v:v.reshape(h//ss,ss,w//ss,ss,-1).mean((1,3));al=f(a);o=f(x*a)/np.maximum(al,1e-4)
    if k=='normal':
        v=o*2-1;v/=np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-4);o=v*.5+.5
    else:o=np.where(o<=.0031308,o*12.92,1.055*np.maximum(o,0)**(1/2.4)-.055)
    return Image.fromarray((np.dstack([o,al])*255+.5).clip(0,255).astype(np.uint8))
def atlas(k):
    t=[down(k,n) for n in SP];A=Image.new('RGBA',(t[0].width,t[0].height*len(t)))
    for i,x in enumerate(t):A.paste(x,(0,i*t[0].height))
    return A
K=S+'dl/ktx/KTX-Software-4.4.2-Linux-x86_64/';ENV={**os.environ,'LD_LIBRARY_PATH':K+'lib'}
def ktx(files,out,srgb,alpha,enc=('--encode','uastc','--uastc-quality','2','--uastc-rdo','--uastc-rdo-l','0.6','--zstd','19'),gen=False):
    os.makedirs(os.path.dirname(out),exist_ok=True)
    fmt=('R8G8B8A8_' if alpha else 'R8G8B8_')+('SRGB' if srgb else 'UNORM')
    cmd=[K+'bin/ktx','create','--format',fmt,'--assign-tf','srgb' if srgb else 'linear',*enc]+(['--generate-mipmap'] if gen else ['--levels',str(len(files))])+files+[out]
    r=subprocess.run(cmd,env=ENV,capture_output=True,text=True)
    if r.returncode:raise SystemExit(out+' '+r.stderr[-600:])
    return os.path.getsize(out)/1e6
if __name__=='__main__':
    jobs=[];T=S+'out/trees/'
    c=atlas('color');c.save(S+'out/imp/atlas.png');n=atlas('normal');cf=mips(c,'imp_color',.4)[:9]
    nn=dilate(n).convert('RGB');nf=[]
    for l in range(7):
        f=S+'out/lv/imp_normal_%d.png'%l;nn.resize((max(1,nn.width>>(l+1)),max(1,nn.height>>(l+1))),Image.BOX).save(f);nf.append(f)
    jobs+=[(cf,T+'impostor_color.ktx2',1,1),(nf,T+'impostor_normal.ktx2',0,0)]
    import glob
    for s in SP:
        fs=sorted(glob.glob(S+'out/lv/leaf_%s_*.png'%s),key=lambda p:int(p.rsplit('_',1)[1][:-4]));jobs.append((fs,T+s+'_leaf.ktx2',1,1))
    W=S+'work/tex/';BK={'plane':('ef48_2.jpeg','ef48_3.png',(512,1024)),'urban':('c6c7_2.jpeg','c6c7_1.png',(1024,1024)),'ash':('ez_13.jpg','ez_14.jpg',(512,512)),'poplar':('ec7c_3.png','ec7c_4.png',(512,512)),'cypress':('249d_0.png','249d_2.png',(512,512)),'spruce':('7505_1.jpeg',None,(256,512))}
    for s,(a,b,wh) in BK.items():
        for f,k in((a,'bark'),(b,'bark_n')):
            if not f:continue
            o=S+'out/lv/%s_%s.png'%(s,k);im=Image.open(W+f).convert('RGB').resize(wh,Image.LANCZOS);im=calm(im) if (s,k)==('plane','bark') else im;im.save(o);jobs.append(([o],T+s+'_'+k+'.ktx2',k=='bark',0,('--encode','uastc','--uastc-quality','2','--uastc-rdo','--uastc-rdo-l','1.0','--zstd','19'),True))
    with ThreadPoolExecutor(3) as p:
        for j,r in zip(jobs,p.map(lambda j:ktx(*j),jobs)):print(os.path.basename(j[1]),round(r,2))
