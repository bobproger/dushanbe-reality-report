"""Procedural maps for the National Library: granite tiles, mouldings, window atlas, portal glass, cascade tiles, steps, lawn with flowers, inscription.
Drawn after photographs of 2025-2026 (PHOTO_SOURCES37.md); no pixel of a photograph is used."""
import os,numpy as np
from PIL import Image,ImageDraw,ImageFont
from parliament_textures import fbm,normal,blur
F_='/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
def grid(n,w,h):H=int(n*h/w/8+.5)*8;return np.meshgrid((np.arange(n)+.5)/n*w,(np.arange(H)+.5)/H*h)
def streaks(n,H,seed):
    """short slanting veins of the flamed granite"""
    r=np.random.default_rng(seed);a=r.random((H,n));o=np.zeros_like(a)
    for k in range(-9,10):o+=np.roll(np.roll(a,3*k,1),-2*k,0)
    o=(o-o.mean())/o.std();return o
def stone(n=1024,t=(3.8,3.72)):
    """stack-bonded granite tiles 0.95 x 0.62 m, pale grey with a cool tint, thin open joints"""
    w,h=t;X,Y=grid(n,w,h);H=X.shape[0];a,b=w/4,h/6;i,j=(X/a).astype(int)%4,(Y/b).astype(int)%6;r=np.random.default_rng(12);v=r.random((6,4))[j,i]-.5;c=r.random((6,4))[j,i]-.5
    e=np.minimum(np.minimum(X%a,a-X%a),np.minimum(Y%b,b-Y%b));g=np.clip((.0075-e)/.004+.5,0,1);s=streaks(n,H,5);f=fbm(n,H,60,8,3)-.5;m=fbm(n,H,3,9,4)-.5;k=1+.075*v+.022*s+.10*f+.07*m
    q=np.array([.785,.785,.795])*k[...,None]+np.array([.012,0,-.012])*c[...,None];c,_=scan(n//2);c=np.tile(c,(2,2,1))[np.arange(H)*2*(n//2)//H%n][:,:];q*=(1+.20*(c-1))*(1-.52*g)[...,None];return q,normal(-.006*g+.0005*s+.001*f,n/w),np.clip(.50+.12*v+.03*s+.3*g,.2,.95)
def moulding(rgb,n=512,t=3.,seed=3,grain=.05,rough=.55):
    """painted or carved mouldings without joints, faint rain marks"""
    X,Y=grid(n,t,t);f=fbm(n,n,40,seed,3)-.5;m=fbm(n,n,3,seed+1,4)-.5;s=np.random.default_rng(seed).random((1,n));s=blur(np.repeat(s,n,0),2)-.5;k=1+grain*f*2+.05*m+.05*s;return np.array(rgb)*k[...,None],normal(.0012*f,n/t),np.clip(rough+.3*m,.2,.95)
SCAN=None
def scan(n):
    """photographed granite, 1.8 m (Poly Haven granite_tile_03, CC0; provenance.json beside its normal map): grain around 1, colour tint, normal"""
    global SCAN
    if SCAN is None:
        h=os.path.dirname(os.path.abspath(__file__));SCAN=Image.open(os.path.join(h,'sources','granite_tile_03_grey.jpg')).convert('RGB'),Image.open(os.path.join(h,'../../../public/textures/library_stair_granite03/high/normal.jpg')).convert('RGB')
    c,k=(np.asarray(i.resize((n,n),Image.LANCZOS),np.float32)/255 for i in SCAN);return c/c.mean((0,1)),k*2-1
def carved(rgb,n=1024,seed=23,rough=.6):
    """carved granite of balustrades and parapets: scanned grain, faint rain marks; tile 1.8 m"""
    c,k=scan(n);m=fbm(n,n,3,seed+1,4)-.5;s=np.random.default_rng(seed).random((1,n));s=blur(np.repeat(s,n,0),3)-.5;return np.array(rgb)*(1+.62*(c-1))*(1+.10*m+.10*s)[...,None],k,np.clip(rough+.3*m-.12*(c.mean(2)-1),.2,.95)
def step(n=1024):
    """worn treads and risers: the same scan with dark rain and traffic marks, a joint every 0.9 m"""
    c,k=scan(n);X,_=grid(n,1.8,1.8);e=np.minimum(X%.9,.9-X%.9);g=np.clip((.004-e)/.003+.5,0,1);m=fbm(n,n,4,33,4)-.5;s=np.random.default_rng(8).random((1,n));s=blur(np.repeat(s,n,0),5)-.5;return np.array([.66,.645,.63])*(1+.75*(c-1))*(1+.4*m+.5*s-.35*g)[...,None],k,np.clip(.66+.3*m,.3,.95)
def tile(n=512,t=1.2):
    """sky-blue glazed tiles of the dry cascade, 15 cm, lime traces"""
    X,Y=grid(n,t,t);a=t/8;i,j=(X/a).astype(int)%8,(Y/a).astype(int)%8;v=np.random.default_rng(21).random((8,8))[j,i]-.5;e=np.minimum(np.minimum(X%a,a-X%a),np.minimum(Y%a,a-Y%a));g=np.clip((.004-e)/.003+.5,0,1);m=np.clip(fbm(n,n,6,23,5)-.56,0,1)*1.6
    c=np.array([.10,.52,.72])*(1+.22*v)[...,None];c=c*(1-m[...,None])+np.array([.50,.60,.64])*m[...,None];c=c*(1-g[...,None]*.5)+np.array([.30,.45,.52])*g[...,None]*.5;return c,normal(-.0025*g,n/t),np.clip(.24+.5*m+.3*g,0,1)
def lawn(n=512,t=3.):
    """turf with a low border of red and orange flowers"""
    X,Y=grid(n,t,t);f=fbm(n,n,90,41,3);m=fbm(n,n,6,42,4);r=np.random.default_rng(44);c=np.array([.19,.31,.075])*(.55+.9*f)[...,None]*(.8+.4*m)[...,None];H=f*.02;im=Image.new('L',(n,n));d=ImageDraw.Draw(im);im2=Image.new('L',(n,n));d2=ImageDraw.Draw(im2)
    for _ in range(620):
        x,y,q=r.random()*n,r.random()*n,r.uniform(2.,4.6)
        if fbm_at(m,x,y)<.5:continue
        (d if r.random()<.75 else d2).ellipse([x-q,y-q,x+q,y+q],fill=int(r.uniform(160,255)))
    a,b=np.asarray(im,float)[...,None]/255,np.asarray(im2,float)[...,None]/255;c=c*(1-np.maximum(a,b))+np.array([.60,.045,.03])*a+np.array([.75,.30,.05])*b*(1-a);return c,normal(H+.01*(a+b)[...,0],n/t,.7),np.full_like(f,.9)
def fbm_at(m,x,y):return m[int(y)%m.shape[0],int(x)%m.shape[1]]
def blooms(n=256,t=1.):
    """dense flower clump of the concrete bowls: red with yellow at the rim"""
    X,Y=grid(n,t,t);f=fbm(n,n,20,51,3);r=np.random.default_rng(52);c=np.array([.10,.17,.05])*(.5+.9*f)[...,None];im=Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8));d=ImageDraw.Draw(im);h=Image.new('L',(n,n));e=ImageDraw.Draw(h)
    for _ in range(420):x,y,q=r.random()*n,r.random()*n,r.uniform(4,8);k=r.uniform(.6,1.);col=(int(175*k),int(18*k),int(16*k)) if r.random()<.8 else (int(215*k),int(140*k),int(25*k));d.ellipse([x-q,y-q,x+q,y+q],fill=col);e.ellipse([x-q,y-q,x+q,y+q],fill=int(r.uniform(90,255)))
    return np.asarray(im,float)/255,normal(blur(np.asarray(h,float)/255,1)*.025,n/t,.7),np.full((n,n),.85)
def portal(n=512,t=(4.4,7.4)):
    """4 x 4 panes of 1.1 x 1.85 m of the two-storey portal glazing and the lanterns: deep blue, dark mullions"""
    w,h=t;X,Y=grid(n,w,h);a,b=w/4,h/4;i,j=(X/a).astype(int)%4,(Y/b).astype(int)%4;r=np.random.default_rng(9);m=np.clip((.034-np.minimum(np.minimum(X%a,a-X%a),np.minimum(Y%b,b-Y%b)))/.012+.5,0,1);v=r.random((4,4))[j,i]-.5;tx,ty=(r.normal(0,.003,(4,4))[j,i] for _ in 'ab');H=m*.05+(X%a-a/2)*tx+(Y%b-b/2)*ty
    c=np.array([.055,.12,.215])*(1+.35*v)[...,None];c=c*(1-m[...,None])+np.array([.03,.04,.05])*m[...,None];return c,normal(blur(H,1),n/w,.8),.08+.36*m
def dome(n=512):
    """sixteen gores: dark green metal with pale gilt ribs and seams (u round the dome, v from base to crown)"""
    X,Y=np.meshgrid((np.arange(n)+.5)/n,(np.arange(n)+.5)/n);a=np.abs((X*4)%1-.5);rib=np.clip((a-.40)/.02,0,1);e=np.minimum((Y*7)%1,1-(Y*7)%1);s=np.clip((.03-e)/.02,0,1)*(1-rib);f=fbm(n,n,8,61,4)-.5
    c=np.array([.10,.235,.20])*(1+.5*f-.35*s)[...,None];c=c*(1-rib[...,None])+np.array([.66,.62,.48])*(1+.2*f)[...,None]*rib[...,None];return c,normal(rib*.06-s*.015,n/5.,.7),.42+.2*rib,.35*(1-rib)
# ---- atlas of windows, 192 px per metre on 2048 x 2048
K=190;N=2048;CELL={}
def _place():
    x=y=0;rows=[[('big',0,3.5,4.3),('big',1,3.5,4.3),('ground',0,3.6,3.85)],[('triple',0,3.6,3.1),('triple',1,3.6,3.1),('arch',0,1.3,2.3),('arch',1,1.3,2.3)],[('rect',0,1.3,2.45),('rect',1,1.3,2.45),('rect',2,1.3,2.45),('rect',3,1.3,2.45),('port',0,1.24,1.24),('tall',0,1.24,4.55)]]
    for r in rows:
        x=0;k=1.
        for n,i,w,h in r:
            q=.5 if n=='tall' else 1.;W,H=int(w*K*q),int(h*K*q);CELL[n,i]=(x+2,y+2,W,H,w,h);x+=W+6
        y+=max(CELL[n,i][3] for n,i,_,_ in r)+6
    assert y<=N and all(c[0]+c[2]<=N for c in CELL.values()),(y,CELL)
_place()
def uvbox(n,i,inset=1.):x,y,w,h,_,_=CELL[n,i];return((x+inset)/N,(y+inset)/N,(x+w-inset)/N,(y+h-inset)/N)
def panes():
    r=np.random.default_rng(77);C=np.full((N,N,3),.5);H=np.zeros((N,N));R=np.full((N,N),.5);M=np.zeros((N,N));FR=np.array([.235,.085,.06])
    def cell(n,i,bars,arcs=(),curtain=.5,dark=False):
        x0,y0,W,Hh,w,h=CELL[n,i];X,Y=np.meshgrid((np.arange(W)+.5)/W*w-w/2,h-(np.arange(Hh)+.5)/Hh*h);px=W/w;f=fbm(W,Hh,4,int(r.integers(1e6)),4);g=np.array([.135,.205,.215])*(.75+.35*Y/h+.3*(f-.5))[...,None]
        if dark:g=np.array([.05,.058,.06])*(.7+.9*f)[...,None]*(1+1.2*np.clip(Y/h-.45,0,1))[...,None]
        fold=blur(np.repeat(r.random((1,W)),Hh,0),max(1,int(px*.018)));fold=(fold-fold.mean())/(fold.std()+1e-6);k=np.clip((np.sin(X*r.uniform(1.5,3)+r.uniform(0,6))+curtain*2.2-1)*1.5,0,1)*(.62 if not dark else .12);g=g*(1-k[...,None])+np.array([.44,.52,.52])*(1+.11*fold)[...,None]*k[...,None]
        b=np.zeros_like(X)
        for q in bars:
            (a,c),(d,e),t=q;u=np.array([d-a,e-c],float);l=np.hypot(*u);u/=l;s=np.clip((X-a)*u[0]+(Y-c)*u[1],0,l);b=np.maximum(b,np.clip((t-np.hypot(X-a-u[0]*s,Y-c-u[1]*s))*px+.5,0,1))
        for cx,cy,rad,t in arcs:b=np.maximum(b,np.clip((t-np.abs(np.hypot(X-cx,Y-cy)-rad))*px+.5,0,1)*(Y>=cy-.02))
        sl=(slice(y0,y0+Hh),slice(x0,x0+W));C[sl]=g*(1-b[...,None])+FR*(1+.25*(f-.5))[...,None]*b[...,None];H[sl]=b*.045+(blur(f,8)-.5)*.004;R[sl]=.07+.03*f+.38*b;M[sl]=.45*(1-b)
    box=lambda w,h,t=.045:[((-w/2,0),(-w/2,h),t),((w/2,0),(w/2,h),t),((-w/2,0),(w/2,0),t),((-w/2,h),(w/2,h),t)]
    for i in range(4):cell('rect',i,box(1.3,2.45,.06)+[((.1 if i%2 else -.1,0),(.1 if i%2 else -.1,2.45),.03),((-.65,1.72),(.65,1.72),.035)],curtain=(.55,.2,.8,.35)[i])
    fan=lambda cx,cy,rad,ang:[((cx,cy),(cx+rad*np.cos(np.radians(a)),cy+rad*np.sin(np.radians(a))),.022) for a in ang]
    for i in range(2):cell('arch',i,box(1.3,2.3,.06)[:3]+[((0,0),(0,1.65),.03),((-.65,1.65),(.65,1.65),.035)]+fan(0,1.65,.65,(60,120)),[(0,1.65,.65,.06)],curtain=(.3,.65)[i])
    cell('tall',0,box(1.24,4.55,.06)[:3]+[((0,0),(0,3.93),.03),((-.62,3.93),(.62,3.93),.035),((-.62,2.65),(.62,2.65),.03),((-.62,.95),(.62,.95),.03)]+fan(0,3.93,.62,(60,120)),[(0,3.93,.62,.06)],curtain=.5)
    for i in range(2):cell('big',i,[((-1.72,0),(-1.72,2.55),.05),((1.72,0),(1.72,2.55),.05),((-1.75,.03),(1.75,.03),.05),((-1.75,.72),(-.95,.72),.03),((.95,.72),(1.75,.72),.03),((-1.75,2.42),(-.95,2.42),.03),((.95,2.42),(1.75,2.42),.03),((-.7,0),(-.7,2.4),.05),((.7,0),(.7,2.4),.05),((0,0),(0,2.4),.035),((-.7,.72),(.7,.72),.03),((-.7,2.4),(.7,2.4),.04)]+fan(0,2.4,.72,(40,65,90,115,140))+[((1.05*np.cos(a),2.55+1.05*np.sin(a)),(1.75*np.cos(a),2.55+1.75*np.sin(a)),.028) for a in np.radians((28,62,90,118,152))],[(0,2.55,1.72,.05),(0,2.4,.70,.04)],curtain=(.75,.45)[i])
    for i in range(2):cell('triple',i,box(3.6,3.1)+[((a,0),(a,3.1),.05) for a in(-1.06,-.78,.78,1.06)]+[((0,0),(0,3.1),.035),((-1.8,1.95),(-1.06,1.95),.03),((1.06,1.95),(1.8,1.95),.03),((-.78,.95),(.78,.95),.03)],curtain=(.25,.5)[i])
    cell('ground',0,box(3.6,3.85)+[((a,0),(a,3.85),.05) for a in(-1.06,-.78,.78,1.06)]+[((0,0),(0,3.85),.04),((-1.8,2.5),(1.8,2.5),.035)],curtain=.3,dark=True)
    cell('port',0,[((-.6,.62),(.6,.62),.025),((0,0),(0,1.24),.025)],[(0,.62,.59,.05)],curtain=.1,dark=True);return C,normal(H,K,.8),R,M
def sign(W=2048,H=160,size=(11.9,.93)):
    """raised silver letters on the cream fascia over the lower columns"""
    k=W/size[0];im=Image.new('L',(W*2,H*2));d=ImageDraw.Draw(im);z=.78*k*2;t='КИТОБХОНАИ  МИЛЛӢ';f=ImageFont.truetype(F_,int(z));s=Image.new('L',(int(d.textlength(t,font=f))+20,H*2));ImageDraw.Draw(s).text((10,H),t,font=f,fill=255,anchor='lm');b=s.resize((int(W*2*.955),H*2),Image.LANCZOS);im.paste(b,(int(W*.045),0));a=np.asarray(im.resize((W,H),Image.LANCZOS),np.float32)/255
    f=fbm(W,H,12,71)-.5;S=blur(a,2);sh=np.clip(np.roll(np.roll(S,5,0),5,1)-a,0,1);c=np.array([.665,.635,.54])*((1+.08*f)*(1-.45*sh))[...,None];c=c*(1-a[...,None])+np.array([.86,.86,.84])*(.8+.25*S)[...,None]*a[...,None];return c,normal(blur(a,1)*.05,k,.8),.56-.2*a
if __name__=='__main__':
    o=Image.new('RGB',(2100,1400));f=lambda a:Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8))
    for i,q in enumerate((stone()[0],panes()[0],step()[0],tile()[0],lawn()[0],blooms()[0],portal()[0],dome()[0],moulding((.70,.655,.51))[0])):im=f(q);im.thumbnail((690,690));o.paste(im,((i%3)*700,(i//3)*460))
    import sys;o.save(sys.argv[1]);f(sign()[0]).save(sys.argv[1].replace('.jpg','_s.jpg'))
