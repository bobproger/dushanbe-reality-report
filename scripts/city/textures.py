#!/usr/bin/env python3
"""Shared texture layers of the city. Every wall, road and roof of the game samples ONE pair of texture
arrays, so a whole city cell (or a whole far district) is a single draw call.

  textures.py OUT   ->  OUT/a_XX.png  1024^2 albedo (sRGB)   OUT/n_XX.png  512^2 normal.xy + roughness
                        OUT/layers.json  {name:{i,size,mean}}

Photo scans: public/textures (Poly Haven / ambientCG, CC0, see manifest.json). Ornament, mosaic, glass, shop fronts
and signs are drawn here from scratch."""
import sys, os, json, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
HERE=os.path.dirname(os.path.abspath(__file__));TEX=os.path.join(HERE,'../../public/textures/')
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/citytex';os.makedirs(OUT,exist_ok=True)
N=1024;M=512;rng=np.random.default_rng(7);META={};ORDER=[]
lin=lambda s:np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4);srgb=lambda l:np.where(l<=.0031308,l*12.92,1.055*np.clip(l,0,None)**(1/2.4)-.055)
def load(p,size=N,mode='RGB'):return np.asarray(Image.open(p).convert(mode).resize((size,size),Image.LANCZOS),np.float32)/255
def down(a):return np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).resize((M,M),Image.BOX),np.float32)/255
def save(name,size,alb,nrm,rough,neutral=None,strength=1.):
    """neutral: bring a scan to this mean (linear) and remove its hue, colour then comes from the vertex tint"""
    i=len(ORDER);ORDER.append(name);l=lin(np.clip(alb,0,1))
    if neutral is not None:
        y=l@np.array([.2126,.7152,.0722]);hue=l/(y[...,None]+1e-4);k=.35;lo=gauss(np.pad(y,200,mode='wrap'),55)[200:-200,200:-200];y=y/(lo/lo.mean())**.8;y=y.mean()+(y-y.mean())*.85;  # large stains out: they repeat and make a clean wall look dirty
        l=y[...,None]*(1+k*(hue/hue.mean((0,1))-1));l=l/l.mean((0,1))*neutral
        over=np.clip(l,0,1);l=over*(neutral/max(1e-3,over.mean()));l=np.clip(l,0,1)
    a=srgb(l);Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(f'{OUT}/a_{i:02d}.png')
    if nrm.shape[0]!=M:nrm=down(nrm)
    xy=(nrm[...,:2]*2-1)*strength;r=rough if np.ndim(rough) else np.full((M,M),rough,np.float32);r=r if r.shape[0]==M else down(r)
    Image.fromarray((np.clip(np.dstack([xy[...,0]*.5+.5,xy[...,1]*.5+.5,r]),0,1)*255+.5).astype(np.uint8)).save(f'{OUT}/n_{i:02d}.png')
    META[name]={'i':i,'size':size if isinstance(size,(list,tuple)) else [size,size],'mean':[round(float(v),4) for v in l.mean((0,1))]}
def h2n(h,k):
    """height (px units) -> tangent space normal, +v up"""
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*.5*k;dy=-(np.roll(h,-1,0)-np.roll(h,1,0))*.5*k;n=np.dstack([-dx,-dy,np.ones_like(h)]);n/=np.linalg.norm(n,axis=2,keepdims=True);return n*.5+.5
def noise(n,cells,oct=4,seed=0):
    """tileable value noise 0..1"""
    r=np.random.default_rng(seed);o=np.zeros((n,n),np.float32);amp=1;tot=0
    for k in range(oct):
        c=cells*2**k
        if c>n//2:break
        g=r.random((c,c)).astype(np.float32);t=np.arange(n)/n*c;i=t.astype(int);f=t-i;f=f*f*(3-2*f);a=g[i%c][:,i%c];b=g[i%c][:,(i+1)%c];d=g[(i+1)%c][:,i%c];e=g[(i+1)%c][:,(i+1)%c]
        o+=amp*((a*(1-f)+b*f)*(1-f[:,None])+(d*(1-f)+e*f)*f[:,None]);tot+=amp;amp*=.5
    return o/tot
def blur(a,r):
    k=int(r*3)+1;p=np.pad(a,k,mode='wrap');return np.asarray(Image.fromarray(p.astype(np.float32),'F').filter(ImageFilter.GaussianBlur(r)) if False else gauss(p,r))[k:-k,k:-k]
def gauss(a,r):
    from scipy.ndimage import gaussian_filter;return gaussian_filter(a,r)
def scan(name,d,size,neutral=.62,strength=1.,c='color.jpg',n='normal.jpg',r='rough.jpg',rs=1.):
    p=TEX+d+'/';save(name,size,load(p+c),load(p+n,M),np.clip(load(p+r,M,'L')*rs,0,1),neutral,strength)
# ---------- photo scans
scan('stucco','white_plaster_02',2.2,strength=.8);scan('ashlar','rudaki_east_ashlar_1k',3.2,.6)
scan('panel','dusti_cladding_cream',2.4,.62);scan('concrete','concrete_pavement_02',2.2,.5);scan('tilefacade','concrete_tile_facade',2.6,.55)
scan('granite','granite_tile',2.3,.42);scan('slab','dusti_plaza_slab',2.4,.5);scan('pavers','dusti_sidewalk_pavers',1.9,.5);scan('sqpavers','square_concrete_pavers',1.8,.45);scan('chevron','park_chevron',2.,.45)
# sun-bleached city asphalt: the scan is fresh and too dark for a street of ten summers
aa=lin(load(TEX+'stage20_asphalt07/color_1024.jpg'));aa=aa/aa.mean((0,1))*np.array([.102,.099,.095]);save('asphalt',4.,srgb(np.clip(aa,0,1)),load(TEX+'stage20_asphalt07/normal_1024.png',M),load(TEX+'stage20_asphalt07/rough_1k.png',M,'L'))
scan('paint','stage20_asphalt07',4.,.74,.6,c='color_1024.jpg',n='normal_1024.png',r='rough_1k.png')
def gauss3(a,r):return np.dstack([blur(a[...,k],r) for k in range(a.shape[2])])
g=load(TEX+'Grass004/color.jpg');save('grass',2.6,g*np.array([.74,.84,.70]),load(TEX+'Grass004/normal.jpg',M),.95)
# flower beds: calmer blossoms, green leaves between them
bg=load(TEX+'square_begonia/color.jpg');bl=bg.mean(2,keepdims=True);bl=.5+(bl-bl.mean())*1.5;bg=np.clip(bl,.12,1)*np.array([1.16,.13,.15])+np.clip(bl-.78,0,1)*np.array([.3,.55,.6]);lf=np.clip((noise(N,34,4,31)-.52)*7,0,1)[...,None]*.9;gl=np.array([.20,.33,.10])*(.5+1.*noise(N,90,3,32)[...,None]);bg=np.clip(bg,0,1);bg=bg*(1-lf)+gl*lf;save('begonia',1.6,bg,load(TEX+'square_begonia/normal.jpg',M),.9)
# fine roughcast render: even tone, small grain, faint rain streaks
y,x=np.mgrid[0:N,0:N]/N;gp=noise(N,150,3,81);lp=noise(N,4,4,82);st_=noise(N,40,2,83);c=.80+.10*(gp-.5)+.09*(lp-.5)+.03*(st_-.5);save('plaster',2.4,np.dstack([c,c*.995,c*.98]),h2n(gp*3.2,.5),.9,.62)
# ---------- brick (beige facing brick, laid in running bond) 1.5 m tile
def brick(rows,cols,bump=1.2,var=.16,seed=3):
    r=np.random.default_rng(seed);y,x=np.mgrid[0:N,0:N]/N;ry=y*rows;row=ry.astype(int);fy=ry-row;cx=x*cols+(row%2)*.5;col=cx.astype(int);fx=cx-col
    px=N/cols;py=N/rows;d=np.minimum(np.minimum(fx,1-fx)*px,np.minimum(fy,1-fy)*py);m=np.clip((d-3.2)/2.2,0,1);t=r.random((rows,cols+1));t[:,cols]=t[:,0];tone=1-var/2+var*(t[row,col]-.5)*2
    gr=noise(N,64,4,seed);h=m*5*bump+gr*1.6;c=(.80*tone*(.9+.2*gr))*m+(.70*(.9+.2*gr))*(1-m);return c,h,m
c,h,m=brick(20,6);save('brick',1.5,np.dstack([c]*3),h2n(h,.55),.86+.1*down(m),.58)
# ---------- polished marble / white composite stone, 1.2 x .6 m slabs, 2.4 m tile
y,x=np.mgrid[0:N,0:N]/N;w=noise(N,4,5,11)*1.4+noise(N,9,4,12)*.5;v=np.abs(((x*2+y*2+w*1.2)%1)-.5)*2;vein=np.clip(1-v*5,0,1)**2*.13*noise(N,6,3,13);cl=.94-.05*noise(N,3,5,14)-vein*.8
fx=(x*2)%1;fy=(y*4)%1;j=np.minimum(np.minimum(fx,1-fx)*N/2,np.minimum(fy,1-fy)*N/4);jm=np.clip((j-.8)/1.6,0,1);tone=rng.random((4,2));cl*=.965+.05*tone[(y*4).astype(int),(x*2).astype(int)];cl=cl*(.72+.28*jm)
save('marble',2.4,np.dstack([cl,cl*.992,cl*.975]),h2n(jm*2.2,.5),.28+.3*(1-down(jm)),.66)
# ---------- girih: eight-pointed star strapwork carved in white stone (ganch)
def segd(px,py,a,b):
    ax,ay=a;bx,by=b;dx,dy=bx-ax,by-ay;t=np.clip(((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy),0,1);return np.hypot(px-ax-t*dx,py-ay-t*dy)
def girih(cells=2,n=N):
    """distance (in cell units) to the classic khatam + cross lattice"""
    y,x=np.mgrid[0:n,0:n]/n*cells;u=x%1-.5;v=y%1-.5;d=np.full((n,n),9.,np.float32);R=.5;r=R*.7654
    for cx,cy in ((0,0),):
        P=[(cx+R*math.cos(k*math.pi/4),cy+R*math.sin(k*math.pi/4)) for k in range(8)]
        for k in range(8):
            a=P[k];b=P[(k+3)%8] if False else P[(k+2)%8];d=np.minimum(d,segd(u,v,a,b))
    for s in ((.5,.5),(.5,-.5),(-.5,.5),(-.5,-.5)):
        q=.2071
        for a,b in (((s[0]-q,s[1]),(s[0],s[1]-q)),((s[0],s[1]-q),(s[0]+q,s[1])),((s[0]+q,s[1]),(s[0],s[1]+q)),((s[0],s[1]+q),(s[0]-q,s[1]))):d=np.minimum(d,segd(u,v,a,b))
    return d
d=girih(3);strap=np.clip((.045-d)/.014,0,1);inner=np.clip((.018-d)/.01,0,1);gr=noise(N,48,4,21);rose=np.clip(.5+.5*np.cos(np.hypot((x*3)%1-.5,(y*3)%1-.5)*64),0,1)*np.clip(1-np.hypot((x*3)%1-.5,(y*3)%1-.5)*5.5,0,1)
h=strap*9-inner*3.5+rose*4+gr*1.2;ao=np.clip(blur(h,9)-h,0,9)/9;c=.93-.34*ao-.04*gr;save('girih',1.8,np.dstack([c,c*.99,c*.965]),h2n(h,.5),.6,.6)
# ---------- pierced screen (panjara): light grid, dark openings
d=girih(4);bar=np.clip((.085-d)/.012,0,1);h=blur(bar,1.2)*12;c=.82*bar+.045*(1-bar);c*=.93+.1*gr;save('panjara',1.9,np.dstack([c]*3),h2n(h,.45),.45+.4*down(bar),None)
# ---------- majolica: cobalt / turquoise / white star tiles
d=girih(3);st=np.clip((.05-d)/.01,0,1);yy,xx=(y*3)%1-.5,(x*3)%1-.5;rr=np.hypot(xx,yy);an=np.arctan2(yy,xx);petal=rr<.19+.055*np.cos(8*an);ring=(rr>.27)&(rr<.30)
cob=np.array([.06,.17,.42]);tur=np.array([.07,.45,.52]);wh=np.array([.88,.90,.88]);gold=np.array([.78,.58,.22]);a=np.where((rr<.36)[...,None],cob,tur)
a=np.where(petal[...,None],tur*1.15,a);a=np.where((rr<.07)[...,None],gold,a);a=np.where(ring[...,None],gold,a);a=a*(1-st[...,None])+wh*st[...,None]
gt=np.minimum((x*12)%1,1-(x*12)%1);gt=np.minimum(gt,np.minimum((y*12)%1,1-(y*12)%1))*N/12;gj=np.clip((gt-.6)/1.3,0,1);a=a*(.9+.2*noise(N,24,3,5))[...,None]*(.62+.38*gj)[...,None];save('majolica',1.5,a,h2n(st*2+gj*1.6,.5),.2+.35*(1-down(gj)),None)
# ---------- tessera mosaic (neutral, colour from tint)
k=64;gx=(x*k)%1;gy=(y*k)%1;tn=rng.random((k,k));t=tn[(y*k).astype(int),(x*k).astype(int)];e=np.clip((np.minimum(np.minimum(gx,1-gx),np.minimum(gy,1-gy))*N/k-.9)/1.3,0,1);c=(.55+.5*t)*(.5+.5*e);warm=rng.random((k,k))[(y*k).astype(int),(x*k).astype(int)][...,None]
save('mosaic',1.1,np.dstack([c]*3)*(1+.18*(warm-.5)*np.array([1,0,-1])),h2n(e*2.5+t*1.5,.5),.3,.5)
# ---------- standing seam roof, 0.5 m pitch
s=(x*5)%1;seam=np.exp(-((s-.5)/.035)**2);dirt=noise(N,5,5,31);h=seam*14;c=.78-.14*dirt+.1*seam-.16*np.exp(-((s-.57)/.03)**2);save('seam',2.5,np.dstack([c]*3),h2n(h,.5),.42+.25*down(dirt),.55)
# ---------- painted / brushed metal and plain colour
dn=noise(N,12,5,33);save('metal',2.,np.dstack([.86-.05*dn]*3),h2n(noise(N,90,2,34)*.6,.3),.32+.12*down(dn),.72)
# ---------- carved wood: two door leaves per tile, panels with carving
def rectd(x0,y0,x1,y1):return np.minimum(np.minimum(x-x0,x1-x),np.minimum(y-y0,y1-y))*N
h=np.zeros((N,N),np.float32);grain=noise(N,3,2,41)
gx=noise(N,8,2,42);g1=np.interp(np.abs(((x*26+gx*2.2+y*.6)%1)-.5)*2,[0,1],[0,1])
for i in range(2):
    for (y0,y1) in ((.04,.30),(.34,.62),(.66,.96)):
        dd=rectd(i/2+.05,y0,i/2+.45,y1);h+=np.clip(dd/8,0,1)*-9*(dd<26)+np.where(dd>26,np.clip((dd-26)/10,0,1)*9-9,0);h+=np.where(dd>40,np.clip((.05-girih(8))/.015,0,1)*5,0)
split=np.clip(1-np.abs(((x*2)%1)-0)*N/2/3,0,1);c=(.62+.16*g1*noise(N,20,3,43)+.1*grain)*(1-.5*split);ao=np.clip(blur(h,6)-h,0,8)/8;c=c*(1-.55*ao);save('wood',[2.,2.6],np.dstack([c,c*.72,c*.48]),h2n(h,.5),.5,.34)
# ---------- flat roof felt + gravel, patched
p=noise(N,6,5,51);q=noise(N,128,2,52);rl=np.clip(1-np.abs(((x*4+.03*noise(N,4,3,53))%1)-.5)*N/4/2.5,0,1);c=.42+.16*p+.10*q-.14*rl;save('roof',4.,np.dstack([c*1.02,c,c*.97]),h2n(q*2.4-rl*2,.5),.93,.28)
# ---------- soil / mulch and clipped hedge
def leaves(nl,seed,base,var,size):
    im=Image.new('RGB',(N,N),tuple(int(v*255) for v in np.array(base)*.28));hh=Image.new('L',(N,N),0);d1=ImageDraw.Draw(im);d2=ImageDraw.Draw(hh);r=np.random.default_rng(seed)
    for k in range(nl):
        X,Y=r.random(2)*N;a=r.random()*math.pi;l=size*(.7+.6*r.random());wd=l*.45;f=k/nl;b=np.array(base)*(.45+.75*f)*(1+var*(r.random(3)-.5));pts=[(l,0),(l*.3,wd),(-l*.8,wd*.5),(-l,0),(-l*.8,-wd*.5),(l*.3,-wd)];P=[(px*math.cos(a)-py*math.sin(a),px*math.sin(a)+py*math.cos(a)) for px,py in pts]
        for ox in (-N,0,N):
            for oy in (-N,0,N):
                if -60<X+ox<N+60 and -60<Y+oy<N+60:
                    Q=[(X+ox+u,Y+oy+v) for u,v in P];d1.polygon(Q,fill=tuple(int(255*min(1,max(0,v))) for v in b));d2.polygon(Q,fill=int(40+215*f))
    return np.asarray(im,np.float32)/255,np.asarray(hh,np.float32)/255
a,hh=leaves(5200,61,(.235,.34,.12),.35,13);save('hedge',1.,a,h2n(blur(hh,1.)*9,.5),.72,None)
a,hh=leaves(2600,62,(.30,.22,.15),.4,9);save('soil',1.6,a*.9,h2n(hh*3,.5),.97,None)
a,hh=leaves(3000,63,(.20,.33,.10),.3,12);im=Image.fromarray((a*255).astype(np.uint8));d=ImageDraw.Draw(im);rf=np.random.default_rng(64);FC=[(236,150,20),(246,190,40),(228,96,22),(250,214,90)]
for k in range(1500):
    X,Y=rf.random(2)*N;r0=5+rf.random()*7;cc=FC[rf.integers(4)]
    for ox in(-N,0,N):
        for oy in(-N,0,N):
            if -20<X+ox<N+20 and -20<Y+oy<N+20:
                d.ellipse((X+ox-r0,Y+oy-r0,X+ox+r0,Y+oy+r0),fill=tuple(int(v*(.62+.3*(k/1500))) for v in cc));d.ellipse((X+ox-r0*.5,Y+oy-r0*.5-1,X+ox+r0*.5,Y+oy+r0*.5-1),fill=cc)
save('marigold',1.3,np.asarray(im,np.float32)/255,h2n(blur(hh,1.)*6,.5),.8,None)
# ---------- window atlas 4 x 4: PVC / timber frames, curtains, dark rooms.  alpha of glass = low roughness
def room(w,h,seed):
    r=np.random.default_rng(seed);yy,xx=np.mgrid[0:h,0:w].astype(np.float32);yy/=h;xx/=w;b=np.array([.045,.055,.065])*(1+.9*(1-yy))[...,None];k=seed%8
    if k in(0,3,5):# curtains at both sides
        cw=.16+.16*r.random();col=[(.62,.58,.50),(.55,.50,.46),(.50,.40,.34),(.60,.62,.60)][r.integers(4)];f=.72+.28*np.cos(xx*60+3*np.sin(yy*3));m=((xx<cw*(1+.15*np.sin(yy*3)))|(xx>1-cw));b=np.where(m[...,None],np.array(col)*f[...,None]*.62,b)
    if k in(1,5,6):# tulle
        f=.80+.20*np.cos(xx*95+2*np.sin(yy*4));b=b*.45+np.array([.46,.47,.45])*f[...,None]*.60
    if k==2:# roller blind
        e=.25+.5*r.random();m=yy<e;b=np.where(m[...,None],np.array([.56,.52,.44])*(.96+.04*np.cos(yy*200))[...,None]*.8,b)
    if k==7:# lamp far in the room
        b=b+np.array([.30,.22,.12])*np.exp(-(((xx-.6)/.16)**2+((yy-.28)/.10)**2))[...,None]
    return b
def window(w,h,seed,frame=(.84,.84,.82),vbars=(.5,),hbars=(),fw=.045):
    a=room(w,h,seed);ht=np.zeros((h,w),np.float32);r=np.full((h,w),.07,np.float32);f=int(w*fw)+2;im=np.zeros((h,w),bool);im[:f]=im[-f:]=True;im[:,:f]=im[:,-f:]=True
    for v in vbars:c=int(v*w);im[:,c-f//2-1:c+f//2+1]=True
    for v in hbars:c=int(v*h);im[c-f//2-1:c+f//2+1]=True
    from scipy.ndimage import distance_transform_edt as edt
    di=edt(im);do=edt(~im);sh=np.clip(1-do/9,0,1)*.55;a=a*(1-sh)[...,None];bev=np.clip(di/3,0,1);a=np.where(im[...,None],np.array(frame)*(.80+.2*bev)[...,None],a);ht[im]=bev[im]*3.5;r[im]=.42;return a,ht,r
def atlas(cols,rows,fn):
    A=np.zeros((N,N,3),np.float32);H=np.zeros((N,N),np.float32);R=np.zeros((N,N),np.float32);w,h=N//cols,N//rows
    for j in range(rows):
        for i in range(cols):A[j*h:(j+1)*h,i*w:(i+1)*w],H[j*h:(j+1)*h,i*w:(i+1)*w],R[j*h:(j+1)*h,i*w:(i+1)*w]=fn(w,h,j*cols+i)
    return A,H,R
def win1(w,h,i):return window(w,h,i,[(.86,.86,.84),(.86,.86,.84),(.86,.86,.84),(.36,.22,.14)][i//4],[(.5,),(.36,),(.64,),(.5,)][(i*7)%4],[(),(.28,),(),(.3,)][(i*5)%4])
A,H,R=atlas(4,4,win1);save('window',[1,1],A,h2n(H,.6),R,None)
# ---------- curtain wall: 4 x 4 panes, each slightly tilted so that reflections break up
def curtain(tint,cols,rows,bar=.016,spandrel=False,seed=9):
    r=np.random.default_rng(seed);px=(x*cols)%1;py=(y*rows)%1;ix=(x*cols).astype(int);iy=(y*rows).astype(int);t=r.random((rows,cols));tx=(r.random((rows,cols))-.5)*.075;ty=(r.random((rows,cols))-.5)*.06
    ex=np.minimum(px,1-px)/cols;ey=np.minimum(py,1-py)/rows;fr=(ex<bar/2)|(ey<bar/2);c=np.array(tint)*(.75+.5*t[iy,ix])[...,None]*(1+.25*(1-py))[...,None]
    bl=r.random((rows,cols))[iy,ix];c=np.where(((bl>.74)&(py<.35+.5*(bl-.74)/.26))[...,None],c*1.9+.035,c)
    if spandrel:c=np.where((py>.74)[...,None],c*.55,c)
    nx=np.where(fr,0,tx[iy,ix]);ny=np.where(fr,0,ty[iy,ix]);ro=np.where(fr,.4,.06)
    b=h2n(fr*3.,.6);n=b.copy();n[...,0]+=nx*.5;n[...,1]+=ny*.5;c=np.where(fr[...,None],np.array([.30,.32,.34]),c);return c,n,ro
c,n,ro=curtain((.055,.115,.175),4,4);save('curtain',[6.,6.4],c,n,ro,None)
c,n,ro=curtain((.05,.075,.075),4,3,.02,True,19);save('office',[6.,9.9],c,n,ro,None)
# ---------- shop fronts 4 x 2: glazing, doors, lit interior
def shop(w,h,i):
    r=np.random.default_rng(100+i);yy,xx=np.mgrid[0:h,0:w].astype(np.float32);yy/=h;xx/=w;b=np.zeros((h,w,3),np.float32)+np.array([.13,.12,.11]);b+=np.array([.34,.30,.22])*np.exp(-((yy-.08)/.10)**2)[...,None]*(.5+.5*np.cos(xx*36)**2)[...,None]
    im=Image.fromarray((np.clip(b,0,1)*255).astype(np.uint8));d=ImageDraw.Draw(im);pal=[(190,60,50),(220,170,60),(70,120,90),(80,100,150),(210,205,195),(150,90,60),(235,225,205)]
    for s in range(3):
        Y=int(h*(.38+.19*s));d.rectangle((int(w*.04),Y,int(w*.96),Y+3),fill=(70,62,54));X=int(w*.05)
        while X<w*.94:
            q=int(6+r.random()*16);t=int(h*(.05+.09*r.random()));d.rectangle((X,Y-t,X+q,Y),fill=tuple(int(v*(.35+.35*r.random())) for v in pal[r.integers(7)]));X+=q+int(r.random()*7)
    b=np.asarray(im.filter(ImageFilter.GaussianBlur(1.6)),np.float32)/255;fr=np.zeros((h,w),bool);f=5;fr[:f]=True;fr[int(h*.90):]=True;fr[:,:f]=fr[:,-f:]=True;dr=.34+.1*(i%3)
    for v in (dr,dr+.17,dr+.34):c=int(w*v);fr[:,c-4:c+4]=True
    fr[int(h*.2)-3:int(h*.2)+3]=True;col=np.array([(.20,.20,.21),(.82,.82,.80),(.30,.19,.12),(.46,.47,.49)][i%4]);a=np.where(fr[...,None],col,b);return a.astype(np.float32),fr*4.,np.where(fr,.4,.08)
A,H,R=atlas(4,2,shop);save('shop',[1,1],A,h2n(H,.6),R,None)
# ---------- sign boards 2 x 8 (generic words, no brands)
F=lambda s,b=True:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),s)
W=[('ДОРУХОНА','#0d7a4a','#ffffff'),('НОНВОЙХОНА','#b5651d','#fff3d6'),('САРТАРОШХОНА','#222831','#f0c75e'),('МАҒОЗА','#c62828','#ffffff'),('ОШХОНА','#7a1f1f','#ffe2a8'),('КАФЕ · ЧОЙХОНА','#1d4e5f','#f7f0dc'),('МЕВА ВА САБЗАВОТ','#2e7d32','#ffffff'),('ГУЛҲО','#ad1457','#ffffff'),('ЛИБОС','#1a237e','#ffffff'),('ПОЙАФЗОЛ','#37474f','#ffd54f'),('ТЕХНИКА','#0d47a1','#ffffff'),('ЗАРГАРӢ','#2b2118','#e6c16a'),('КИТОБ','#4e342e','#ffecb3'),('ОПТИКА','#00838f','#ffffff'),('ХӮРОКВОРӢ','#e65100','#ffffff'),('ҚАННОДӢ','#6a1b4d','#ffe0ef')]
im=Image.new('RGB',(N,N));d=ImageDraw.Draw(im)
for i,(t,bg,fg) in enumerate(W):
    X,Y=i%2*512,i//2*128;d.rectangle((X,Y,X+512,Y+128),fill=bg);s=74
    while d.textlength(t,font=F(s))>455:s-=3
    d.text((X+256,Y+64),t,font=F(s),fill=fg,anchor='mm');d.rectangle((X+3,Y+3,X+508,Y+124),outline=fg,width=3)
a=np.asarray(im,np.float32)/255;save('sign',[1,1],a*.92,np.dstack([np.full((M,M),.5)]*2+[np.ones((M,M))]),.45,None)
# ---------- water-worn river stone wall
k=14;pts=rng.random((k*k,2));pts=(np.stack(np.meshgrid(np.arange(k),np.arange(k)),-1).reshape(-1,2)+.15+.7*pts)/k;from scipy.spatial import cKDTree
T=np.concatenate([pts+np.array([i,j]) for i in(-1,0,1) for j in(-1,0,1)]);ds,ix=cKDTree(T).query(np.stack([x.ravel(),y.ravel()],1),k=2);e=((ds[:,1]-ds[:,0])*N).reshape(N,N);tone=rng.random(k*k)[ix[:,0]%(k*k)].reshape(N,N);mm=np.clip((e-3)/12,0,1);c=(.45+.35*tone)*(.35+.65*mm)*(.85+.3*noise(N,40,4,71));save('rubble',2.6,np.dstack([c*1.02,c,c*.95]),h2n(np.sqrt(mm)*16,.45),.9,.42)
# ---------- far facades 4 bays x 4 storeys (one quad per wall beyond ~300 m); windows come from the atlas above
WA=np.asarray(Image.open(OUT+'/a_%02d.png'%ORDER.index('window')).convert('RGB'),np.float32)/255
def far(name,size,mean,ww,wh,wy,deco):
    a=np.full((N,N,3),mean,np.float32);a*=(1+.05*(noise(N,6,3,91)-.5))[...,None];r=np.full((N,N),.8,np.float32);c=N//4;q=np.random.default_rng(len(name)*7+int(ww*100))
    for j in range(4):
        for i in range(4):
            x0,y0=int((i+.5-ww/2)*c),int((j+1-wy-wh)*c);w,h=int(ww*c),int(wh*c);deco(a,r,i,j,c,x0,y0,w,h,0)
            u,v=q.integers(4),q.integers(3);p=Image.fromarray((WA[v*c+4:(v+1)*c-4,u*c+4:(u+1)*c-4]*255).astype(np.uint8)).resize((w,h),Image.BOX);a[y0:y0+h,x0:x0+w]=np.asarray(p,np.float32)/255;a[y0:y0+max(3,h//9),x0:x0+w]*=.45;r[y0:y0+h,x0:x0+w]=.14;deco(a,r,i,j,c,x0,y0,w,h,1)
    save(name,size,a,np.dstack([np.full((M,M),.5)]*2+[np.ones((M,M))]),down(np.dstack([r]*3))[...,0],None);META[name]['mean']=[.272]*3
def d1(a,r,i,j,c,x,y,w,h,k):
    if k:a[y+h:y+h+7,x-8:x+w+8]=.78;a[y+h+7:y+h+13,x-8:x+w+8]=.40;a[y-12:y-3,x-8:x+w+8]=.76
    elif i==0:a[j*c:j*c+6]=.48
def d2(a,r,i,j,c,x,y,w,h,k):
    if k and i%2==0:Y=y+int(h*.52);a[Y:Y+int(c*.34),x-20:x+w+20]=[.70,.66,.60] if (i+j)%3 else [.52,.60,.62];a[Y+int(c*.34):Y+int(c*.34)+14,x-20:x+w+20]=.26;a[y:Y,x-20:x-8]=.5
    elif not k and i==0:a[j*c:j*c+4]=.45
def d3(a,r,i,j,c,x,y,w,h,k):
    if k and i==0:
        for z in range(4):a[j*c:(j+1)*c,z*c:z*c+22]=.72;a[j*c:(j+1)*c,z*c+22:z*c+30]=.44
        a[j*c:j*c+12]=.74;a[j*c+12:j*c+20]=.42
far('far1',[13.2,12.6],.62,.44,.55,.27,d1);far('far2',[13.2,12.0],.60,.60,.56,.24,d2);far('far3',[12.0,12.8],.62,.50,.60,.22,d3)
json.dump({'size':[N,M],'layers':META},open(OUT+'/layers.json','w'),indent=0);print(len(ORDER),' '.join(f'{i}:{n}' for i,n in enumerate(ORDER)))
