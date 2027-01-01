from atlas import *;import colorsys
W=S+'work/tex/';O=S+'out/signals/';os.makedirs(O,exist_ok=True);import glob
def L(n,wh=None):
    im=Image.open(W+n).convert('RGB');return im.resize((wh,wh),Image.LANCZOS) if wh else im
def f(im):return np.asarray(im).astype(np.float32)/255
for n in sorted(glob.glob(W+'s2f72*')+glob.glob(W+'scec6*')+glob.glob(W+'s2573*')):print(os.path.basename(n),Image.open(n).size,Image.open(n).mode)
jobs=[];lv=S+'out/lv/'
def save(a,n,wh,srgb,enc=None):
    im=a if isinstance(a,Image.Image) else Image.fromarray((a*255+.5).clip(0,255).astype(np.uint8));im=im.convert('RGB').resize((wh,wh),Image.LANCZOS);p=lv+'sig_'+n+'.png';im.save(p);jobs.append(([p],O+n+'.ktx2',srgb,0,enc or ('--encode','uastc','--uastc-quality','2','--uastc-rdo','--uastc-rdo-l','0.8','--zstd','19'),True))
g,o,r,rr=[f(L('s2573_%d.jpeg'%i,1024)) for i in (1,3,4,5)];lum=lambda a:a.max(-1);yy,xx=np.mgrid[0:1024,0:1024]/1024.
ped=xx<.5;st=lambda a:np.clip(a*3,0,1);col=np.maximum.reduce([g,o,r,rr]);m=np.zeros((1024,1024,3),np.float32)
m[...,0]=st(lum(r));m[...,1]=st(lum(g));m[...,2]=st(lum(o))
save(L('s2573_0.png'),'vertical_base',1024,1);save(L('s2573_2.png'),'vertical_normal',1024,0);save(col,'vertical_lamp',512,1);save(m,'vertical_mask',512,0)
def lamps(n,key,box,ped=False):
    a=f(L(n,1024));mx=a.max(-1);mn=a.min(-1);sat=(mx-mn)/np.maximum(mx,.01);x0,y0,x1,y1=box;on=(sat>.38)&(mx>.33)&(xx>x0)&(xx<x1)&(yy>y0)&(yy<y1);hue=np.zeros_like(mx);R,G,B=a[...,0],a[...,1],a[...,2]
    isg=(G>=R)&on;red=(R>G)&(G<.52*R)&on;amb=(R>G)&(G>=.52*R)&on;print(n,'green',isg.sum(),'red',red.sum(),'amber',amb.sum());m=np.zeros((1024,1024,3),np.float32)
    if ped:m[...,0]=isg;m[...,1]=red|amb;m[...,2]=red|amb
    else:m[...,0]=(red|amb)&(xx>.142);m[...,1]=isg;m[...,2]=(red|amb)&(xx<=.142)
    c=a*(on[...,None]);c=c/np.maximum(c.max(-1,keepdims=True),.3);im=Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2));save(c,key+'_lamp',512,1);save(im,key+'_mask',512,0)
e=('--encode','basis-lz','--clevel','3','--qlevel','200')
cb=sorted(glob.glob(W+'scec6_0*'))[0].split('/')[-1];cm=sorted(glob.glob(W+'scec6_1*'))[0].split('/')[-1];pb=sorted(glob.glob(W+'s2f72_0*'))[0].split('/')[-1];pm=sorted(glob.glob(W+'s2f72_1*'))[0].split('/')[-1]
save(L(cb),'cantilever_base',512,1);save(L(cm),'cantilever_mr',256,0);save(L(pb),'pedestrian_base',1024,1);save(L(pm),'pedestrian_mr',256,0)
lamps(cb,'cantilever',(0,.8,.3,.95));lamps(pb,'pedestrian',(0,.5,.4,.75),True)
with ThreadPoolExecutor(3) as p:
    for j,rz in zip(jobs,p.map(lambda j:ktx(*j),jobs)):print(os.path.basename(j[1]),round(rz,3))
