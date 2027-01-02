"""Procedural maps for the new parliament: light granite, carved frieze panels, star lattice, blue dome mosaic, portico inscription, doors.
Patterns are drawn after photographs of 2023-2025 (see PHOTO_SOURCES37.md); no pixel of a photograph is used."""
import io,numpy as np
from PIL import Image,ImageDraw,ImageFont
R=np.random.default_rng(38)
def smooth(w,h,cells,seed):
    """tileable value noise"""
    r=np.random.default_rng(seed);g=r.random((cells,cells)).astype(np.float32);y=np.arange(h)/h*cells;x=np.arange(w)/w*cells;i,j=y.astype(int),x.astype(int);fy=(y-i)[:,None];fx=(x-j)[None];fy=fy*fy*(3-2*fy);fx=fx*fx*(3-2*fx);a=g[i][:,j];b=g[i][:,(j+1)%cells];c=g[(i+1)%cells][:,j];d=g[(i+1)%cells][:,(j+1)%cells];return(a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy
def fbm(w,h,c,seed,n=4):return sum(smooth(w,h,c*2**k,seed+k)*.5**k for k in range(n))/sum(.5**k for k in range(n))
def normal(F,px,s=1.):
    gy=(np.roll(F,-1,0)-np.roll(F,1,0))*px/2;gx=(np.roll(F,-1,1)-np.roll(F,1,1))*px/2;n=np.dstack([-gx*s,gy*s,np.ones_like(F)]);return n/np.linalg.norm(n,axis=2,keepdims=True)
def blur(a,r):
    k=np.hanning(2*r+3)[1:-1];k/=k.sum();f=lambda v:np.convolve(np.r_[v[-r:],v,v[:r]],k,'valid');return np.apply_along_axis(f,1,np.apply_along_axis(f,0,a))
def jpg(a,q=88):b=io.BytesIO();Image.fromarray(np.clip(a*255+.5,0,255).astype(np.uint8)).save(b,'JPEG',quality=q,subsampling=0);return b.getvalue()
def png(a):b=io.BytesIO();Image.fromarray(np.clip(a*255+.5,0,255).astype(np.uint8)).save(b,'PNG',optimize=True);return b.getvalue()
def enc(n):return n*.5+.5
def orm(rough,metal=0.):r=np.broadcast_to(rough,rough.shape);return np.dstack([np.ones_like(r),r,np.full_like(r,metal) if np.isscalar(metal) else metal])
WHITE=np.array([.845,.838,.818])
def granite(n,tile,joints):
    """light granite; joints: courses of 0.6 m, slabs of 1.2 m in running bond"""
    tone=(fbm(n,n,3,1)-.5)*.05+(fbm(n,n,40,9,2)-.5)*.05+(R.random((n,n))-.5)*.035;F=(fbm(n,n,60,20,3)-.5)*.0006
    if joints:
        px=n/tile;y=(np.arange(n)+.5)/px;x=(np.arange(n)+.5)/px;c=(y/.6).astype(int);dy=np.minimum(y%.6,.6-y%.6);X=x[None]+(c[:,None]%2)*.6;s=(X/1.2).astype(int)%int(round(tile/1.2));dx=np.minimum(X%1.2,1.2-X%1.2);t=np.random.default_rng(5).random((int(tile/.6),8))-.5;tone+=t[c[:,None],s]*.028
        gy=np.clip(1-dy/.009,0,1)[:,None]*np.ones((1,n));gx=np.clip(1-dx/.006,0,1)*.45;g=np.maximum(gy,gx);tone-=g*.2;F-=g*.006
    else:px=n/tile
    base=np.clip(WHITE*(1+tone[...,None])*np.array([1,1,1]),0,1);rough=np.clip(.62+(fbm(n,n,20,33)-.5)*.16-tone*.3,.4,.9);return base,normal(F,px),rough
def hexnet(X,Y,a):
    """distance to the strands of the real screen: six-pointed stars from three line families and a ring with a flower in every star; `a` = spacing of the stars"""
    h=a*np.sqrt(3)/2;d=np.full(X.shape,9.)
    for t in(0,np.pi/3,2*np.pi/3):
        q=X*np.sin(t)+Y*np.cos(t);q=(q+h/3)%h-h/3 if 0 else q
        for o in(h/3,-h/3):m=(q-o+h/2)%h-h/2;d=np.minimum(d,abs(m))
    c=np.full(X.shape,9.);ang=np.zeros(X.shape)
    for ox,oy in((0,0),(a/2,h)):
        u=(X-ox+a/2)%a-a/2;v=(Y-oy+h)%(2*h)-h;r=np.hypot(u,v);k=r<c;ang=np.where(k,np.arctan2(v,u),ang);c=np.minimum(c,r)
    return d,c,ang
def lattice(n=512,a=1.3):
    w,h=a,a*np.sqrt(3);H=int(n*h/w/8)*8;px=n/w;X,Y=np.meshgrid((np.arange(n)+.5)/px,(np.arange(H)+.5)/(H/h));d,c,ang=hexnet(X,Y,a);hh=a*np.sqrt(3)/2
    ring=abs(c-a*.27);petal=abs(c-a*.155*(1+.28*np.cos(6*ang)));s=np.minimum(np.minimum(d-.034,ring-.034),petal-.022);F=np.clip(-s/.014,0,1);stone=np.clip(-s/.004,0,1)[...,None];base=WHITE*(.97+.05*(fbm(n,H,20,7)-.5)[...,None])*(.72+.28*F[...,None]);back=np.array([.40,.455,.50])*(.8+.5*smooth(n,H,4,3)[...,None]);b=base*stone+back*(1-stone);nn=normal(F*.03,px,.8);m=stone[...,0];return b,nn,.24+.42*m,(1-m)*0.,(w,h)
def frieze(H=256,tile=(4.5,1.15)):
    """three carved square panels per 4.5 m, 1.2 m wide, with a star and leaf ornament"""
    w,h=tile;px=H/h;W=1024;X,Y=np.meshgrid((np.arange(W)+.5)/W*w,(np.arange(H)+.5)/px);u=(X%1.5)-.75;v=Y-h/2;e=np.minimum(.60-abs(u),.47-abs(v));pan=np.clip(e/.03,0,1);d,c,ang=hexnet(u+.0,v+.0,.72);r=np.hypot(u,v);s=np.minimum(np.minimum(d-.022,abs(c-.2)-.02),abs(c-.11*(1+.35*np.cos(6*ang)))-.016);orn=np.clip(-s/.018,0,1);frame=np.clip(1-abs(e-.05)/.022,0,1);F=-.05*pan+.045*np.maximum(orn,frame)*pan;ao=np.clip(1+(F-blur(F,7))*9,.45,1.1)
    b=WHITE*(ao*(.98+.05*(fbm(W,H,12,8)-.5)))[...,None];return b,normal(F,px,.9),np.full((H,W),.66)
def band(H=128,tile=(2.4,.6)):
    """narrow carved band: scrolls in ovals"""
    w,h=tile;W=512;px=H/h;X,Y=np.meshgrid((np.arange(W)+.5)/W*w,(np.arange(H)+.5)/px);u=(X%.4)-.2;v=Y-h/2;q=np.hypot(u/.155,v/.22);s=np.minimum(abs(q-1)*.16-.022,abs(np.hypot(u/.07,v/.11)-1)*.08-.016);F=.035*np.clip(-s/.014,0,1)+.02*np.clip((abs(v)-.25)/.02,0,1);ao=np.clip(1+(F-blur(F,6))*12,.5,1.1);return WHITE*(ao*.98)[...,None],normal(F,px,.9),np.full((H,W),.66)
def mosaic(n=512,a=.9):
    """blue dome tiles with a light star net"""
    w,h=a,a*np.sqrt(3);H=int(n*h/w/8)*8;px=n/w;X,Y=np.meshgrid((np.arange(n)+.5)/px,(np.arange(H)+.5)/(H/h));d,c,ang=hexnet(X,Y,a);t=.022;cell=np.minimum(X%t,Y%t);grout=np.clip(1-cell/.0035,0,1);rt=np.random.default_rng(3).random((int(h/t)+2,int(w/t)+2));v=rt[(Y/t).astype(int),(X/t).astype(int)];net=np.clip((.017-np.minimum(d,abs(c-a*.25)))/.006,0,1);blue=np.array([.075,.30,.53])*(.72+.56*v[...,None])+np.array([0,.06,.02])*(v[...,None]>.8);b=blue*(1-net[...,None])+np.array([.66,.63,.52])*net[...,None];b*=1-.22*grout[...,None];return b,normal(net*.006-grout*.0015,px,.7),np.clip(.24+.3*grout+.25*net,0,1),(w,h)
def pane(n=128):
    """one light of the tall windows: clear dark glass between white glazing bars; tile = one light"""
    Y,X=np.mgrid[0:n*2,0:n];x=(X+.5)/n;y=(Y+.5)/(n*2);ex=np.minimum(x,1-x)*.66;ey=np.minimum(y,1-y)*1.05;e=np.minimum(ex,ey);bar=np.clip((.036-e)/.006+.5,0,1);F=.03*np.clip((.041-e)/.018,0,1);g=np.array([.15,.225,.28])*(.85+.3*y[...,None]);ao=1-.35*np.clip(1-abs(e-.055)/.015,0,1)[...,None]
    return (WHITE*.98*bar[...,None]+g*(1-bar[...,None]))*ao,normal(F,n/.66,.8),.13+.5*bar
def inscription(text='ПАРЛУМОНИ  ТОҶИКИСТОН',W=2048,H=128,size=(30.5,1.15),font='/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'):
    im=Image.new('L',(W*2,H*2));d=ImageDraw.Draw(im);f=ImageFont.truetype(font,int(H*2*.98*.78));tw=sum(d.textlength(c,font=f) for c in text);gap=(W*2*.965-tw)/(len(text)-1);x=W*2*.0175
    for c in text:d.text((x,H*2*.49),c,font=f,fill=255,anchor='lm');x+=d.textlength(c,font=f)+gap
    a=np.asarray(im.resize((W,H),Image.LANCZOS),np.float32)/255;F=blur(a,1)*.06;ao=np.clip(1+(F-blur(F,5))*9,.4,1.1);b=WHITE*(ao*(1-.0*a))[...,None]*(1-a[...,None]*np.array([.26,.36,.55]));return b,normal(F,H/size[1],1.),.66-.2*a
def door(n=256):
    Y,X=np.mgrid[0:n*2,0:n]/n;u=X%.5;F=np.zeros((n*2,n),np.float32)
    for y0,y1 in((.10,.62),(.72,1.28),(1.38,1.9)):e=np.minimum(np.minimum(u-.07,.43-u),np.minimum(Y-y0,y1-Y));F+=np.clip(e/.02,0,1)*.02-np.clip((e-.05)/.02,0,1)*.014;c=np.hypot((u-.25)/.12,(Y-(y0+y1)/2)/.17);F+=np.clip(1-abs(c-1)/.18,0,1)*.012*(e>.05)
    g=.5+.5*np.sin(u*60+4*fbm(n,n*2,4,4)*6);ao=np.clip(1+(F-blur(F,6))*26,.35,1.25);b=np.array([.58,.33,.15])*((.85+.2*g)*ao)[...,None];return b,normal(F,n,1.),np.full((n*2,n),.5)
