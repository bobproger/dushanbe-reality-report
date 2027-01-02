import sys,math,random
import numpy as np
from PIL import Image,ImageFilter
import os
S=os.environ.get('STAGE34_WORK','./stage34_work').rstrip('/')+'/'
def load(p,size=None):
    im=Image.open(S+'work/tex/'+p).convert('RGBA')
    return im.resize(size,Image.LANCZOS) if size else im
def hsv_shift(im,hue=None,sat=1,val=1,hspread=0.35):
    a=np.asarray(im).astype(np.float32)/255;rgb=a[...,:3];mx=rgb.max(-1);mn=rgb.min(-1);d=mx-mn+1e-6
    h=np.where(mx==rgb[...,0],((rgb[...,1]-rgb[...,2])/d)%6,np.where(mx==rgb[...,1],(rgb[...,2]-rgb[...,0])/d+2,(rgb[...,0]-rgb[...,1])/d+4))*60
    s=d/(mx+1e-6)
    if hue is not None:
        w=a[...,3]>.05;m=np.median(h[w]);h=hue+np.clip(h-m,-40,40)*hspread
    s=np.clip(s*sat,0,1);v=np.clip(mx*val,0,1);h=(h%360)/60;c=v*s;x=c*(1-abs(h%2-1));z=np.zeros_like(c);i=h.astype(int)%6
    r=np.choose(i,[c,x,z,z,x,c]);g=np.choose(i,[x,c,c,x,z,z]);b=np.choose(i,[z,z,x,c,c,x]);o=np.stack([r,g,b],-1)+(v-c)[...,None]
    return Image.fromarray((np.dstack([o,a[...,3]])*255).clip(0,255).astype(np.uint8))
def dilate(im):
    a=np.asarray(im).astype(np.float32);al=a[...,3:]/255;levels=[(a[...,:3]*al,al)]
    while min(levels[-1][0].shape[:2])>1:
        c,w=levels[-1];h,k=c.shape[0]//2*2,c.shape[1]//2*2;f=lambda x:(x[0:h:2,0:k:2]+x[1:h:2,0:k:2]+x[0:h:2,1:k:2]+x[1:h:2,1:k:2])/4
        levels.append((f(c),f(w)))
    c,w=levels[-1];col=c/np.maximum(w,1e-5)
    for c,w in reversed(levels[:-1]):
        up=np.repeat(np.repeat(col,2,0),2,1);up=np.pad(up,((0,max(0,c.shape[0]-up.shape[0])),(0,max(0,c.shape[1]-up.shape[1])),(0,0)),mode='edge')[:c.shape[0],:c.shape[1]]
        own=c/np.maximum(w,1e-5);t=np.clip(w*4,0,1);col=own*t+up*(1-t)
    return Image.fromarray(np.dstack([col,a[...,3:]]).clip(0,255).astype(np.uint8))
def mips(im,name,cut,flip=False):
    """alpha-coverage preserving mip chain -> PNG levels"""
    im=dilate(im)
    if flip:im=im.transpose(Image.FLIP_TOP_BOTTOM)
    a=np.asarray(im).astype(np.float32)/255;lin=np.where(a[...,:3]<=.04045,a[...,:3]/12.92,((a[...,:3]+.055)/1.055)**2.4);cur=np.dstack([lin,a[...,3]])
    target=(cur[...,3]>cut).mean();files=[];l=0
    while True:
        al=cur[...,3];lo,hi=.2,8.0
        for _ in range(24):
            m=(lo+hi)/2
            if (np.clip(al*m,0,1)>cut).mean()<target:lo=m
            else:hi=m
        sc=1 if l==0 else min((lo+hi)/2,4)
        rgb=cur[...,:3];srgb=np.where(rgb<=.0031308,rgb*12.92,1.055*np.maximum(rgb,0)**(1/2.4)-.055)
        f=S+'out/lv/%s_%d.png'%(name,l);Image.fromarray((np.dstack([srgb,np.clip(al*sc,0,1)])*255+.5).clip(0,255).astype(np.uint8)).save(f);files.append(f)
        h,w=cur.shape[:2]
        if h==1 and w==1:break
        nh,nw=max(1,h//2),max(1,w//2);c=cur[:nh*2 if h>1 else 1,:nw*2 if w>1 else 1]
        if h>1:c=(c[0::2]+c[1::2])/2
        if w>1:c=(c[:,0::2]+c[:,1::2])/2
        cur=c;l+=1
    return files
def paste(dst,leaf,x,y,ang,size,shade):
    l=leaf.resize((int(size*leaf.width/leaf.height),int(size)),Image.LANCZOS);pad=Image.new('RGBA',(int(size*2.2),)*2);pad.paste(l,(pad.width//2-l.width//2,pad.height//2))
    pad=pad.rotate(ang,Image.BICUBIC);a=np.asarray(pad).astype(np.float32);a[...,:3]=(a[...,:3]*shade).clip(0,255);pad=Image.fromarray(a.astype(np.uint8));
    dst.alpha_composite(pad,(0,0)) if False else dst.paste(Image.alpha_composite(dst.crop((int(x-pad.width/2),int(y-pad.height/2),int(x-pad.width/2)+pad.width,int(y-pad.height/2)+pad.height)),pad),(int(x-pad.width/2),int(y-pad.height/2)))
def calm(im,keep=.5,tone=(126,116,97)):
    """Stage 37: bark of the old Dushanbe street chinars is an even olive grey-brown in the photos, patches are faint"""
    a=np.asarray(im).astype(np.float32);m=a.mean((0,1));return Image.fromarray(((a-m)*keep+np.array(tone,np.float32)).clip(0,255).astype(np.uint8))
if __name__=='__main__':
    random.seed(7)
    # plane tree (chinar): dense summer spray composed from the scanned leaf + twig
    leaf=hsv_shift(load('ef48_0.png'),hue=92,sat=.78,val=.60);leaf=leaf.crop(leaf.getbbox())
    # Stage 37: about 25 cm leaves on the 15-20 m street chinars of the photos (the first card had twice larger ones)
    N=1024;M=300;cv=Image.new('RGBA',(N+2*M,N+2*M))
    from PIL import ImageDraw
    d=ImageDraw.Draw(cv);twig=(84,70,48,255);d.line([(M+N/2,M+4),(M+N/2+18,M+N*.45),(M+N/2-10,M+N*.86)],fill=twig,width=8);spots=[]
    for i in range(9):
        t=.04+.64*i/8;side=(-1)**i;x0=M+N/2+14*math.sin(3*t);y0=M+N*t;L=N*(.25-.10*abs(t-.45));an=math.radians(random.uniform(38,62));x1=x0+side*L*math.sin(an);y1=y0+L*math.cos(an)*.9
        d.line([(x0,y0),((x0+x1)/2+random.uniform(-8,8),(y0+y1)/2-10),(x1,y1)],fill=twig,width=5)
        for k in range(12):
            u=(k+.6)/12;spots.append((x0+(x1-x0)*u+random.uniform(-16,16),y0+(y1-y0)*u+random.uniform(-14,14),side*random.uniform(-25,85),random.uniform(112,172)))
    for i in range(18):t=.02+.78*i/17;spots.append((M+N/2+random.uniform(-24,24),M+N*t,(-1)**i*random.uniform(5,70),random.uniform(120,172)))
    random.shuffle(spots)
    for k,(x,y,ang,sz) in enumerate(spots):paste(cv,leaf,x,min(y,M+N*.815),ang,sz,.60+.46*k/len(spots)+random.uniform(-.08,.08))
    plane=cv.crop((M,M,M+N,M+N));plane.save(S+'out/tex/plane_leaf.png')
    calm(Image.open(S+'work/tex/ef48_2.jpeg').convert('RGB')).save(S+'out/tex/plane_bark.png') # read by bake.html
    # urban tree keeps its authored cluster atlas, neutral summer grade
    hsv_shift(load('c6c7_0.png'),hue=88,sat=.80,val=1.0,hspread=.8).save(S+'out/tex/urban_leaf.png')
    hsv_shift(load('249d_3.png'),hue=104,sat=.70,val=1.05,hspread=.6).save(S+'out/tex/cypress_leaf.png')
    hsv_shift(load('ec7c_0.png'),hue=86,sat=.85,val=.92,hspread=.7).save(S+'out/tex/poplar_leaf.png')
    hsv_shift(load('ez_19.png'),hue=100,sat=.66,val=.74,hspread=.6).save(S+'out/tex/spruce_leaf.png')
    hsv_shift(load('ez_16.png'),hue=96,sat=.80,val=.95,hspread=.7).save(S+'out/tex/ash_leaf.png')
