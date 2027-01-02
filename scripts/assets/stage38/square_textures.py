"""Independently drawn ground textures of Dusti square after photographs of 2024/25 (PHOTO_SOURCES37.md); no pixel of a photograph is used.
square_granite: flamed grey and rose granite slabs of 0.6 m laid at 45 degrees to the street; square_salvia / square_begonia / park_salvia: massed bedding plants;
park_chevron: small pavers of the promenade to the National Library, cream, rose and grey chevrons (tg asiaplus/96519).
Writes public/textures/<id>/*.jpg and their manifest entries."""
import os,json,hashlib,io,numpy as np
from PIL import Image
from parliament_textures import fbm,normal,blur,enc
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../public/textures');N=1024
def save(i,tile,note,**m):
    os.makedirs(f'{ROOT}/{i}',exist_ok=True);files={}
    for k,a in m.items():
        b=io.BytesIO();Image.fromarray(np.clip(a*255+.5,0,255).astype(np.uint8)).save(b,'JPEG',quality=90,subsampling=0);open(f'{ROOT}/{i}/{k}.jpg','wb').write(b.getvalue());files[k]={'size':len(b.getvalue()),'sha256':hashlib.sha256(b.getvalue()).hexdigest()}
    p=ROOT+'/manifest.json';M=json.load(open(p));M=[e for e in M if e['id']!=i]+[{'id':i,'source':'scripts/assets/stage38/square_textures.py','license':'project-authored procedural texture','authors':{'Dusti project':'All'},'size_m':[tile,tile],'files':files,'changes':note}];json.dump(M,open(p,'w'),indent=2)
# ---- slabs
T=8*.6*2**.5;px=N/T;X,Y=np.meshgrid((np.arange(N)+.5)/px,(np.arange(N)+.5)/px);a=(X+Y)/2**.5/.6;b=(X-Y)/2**.5/.6;i,j=np.floor(a),np.floor(b)
cx=np.round(((i+.5)+(j+.5))*.6/2**.5%T,3)%T;cy=np.round(((i+.5)-(j+.5))*.6/2**.5%T,3)%T;ids=np.round(cx*100).astype(int)*100000+np.round(cy*100).astype(int);_,s=np.unique(ids,return_inverse=True);s=s.reshape(X.shape);r=np.random.default_rng(11);n=s.max()+1;print('slabs',n)
kind=r.random(n);tone=r.normal(0,.035,n);grey=np.array([.63,.622,.60]);light=np.array([.71,.70,.675]);rose=np.array([.675,.60,.555]);dark=np.array([.53,.525,.51]);pal=np.where(kind[:,None]<.40,grey,np.where(kind[:,None]<.72,light,np.where(kind[:,None]<.90,rose,dark)))+tone[:,None]
fine=(np.random.default_rng(2).random((N,N))-.5);grain=.6*blur(fine,1)*2.2+.5*(fbm(N,N,64,5,3)-.5);stain=fbm(N,N,7,21,4)-.5;e=.6*np.minimum(np.minimum(a-i,1-(a-i)),np.minimum(b-j,1-(b-j)));g=np.clip((.0065-e)/.004+.5,0,1)
col=pal[s]*(1+grain[...,None]*.24+stain[...,None]*.16);col=col*(1-g[...,None])+np.array([.27,.26,.25])*g[...,None];tilt=r.normal(0,.0012,(n,2));F=-.0055*g+grain*.0016+((a-i-.5)*tilt[s,0]+(b-j-.5)*tilt[s,1])
save('square_granite',round(T,4),'0.6 m flamed granite slabs, four tones, laid diagonally',color=col,normal=enc(normal(F,px)),rough=np.repeat(np.clip(.78+.3*grain+.14*g,.5,1)[...,None],3,2))
# ---- flower carpets: overlapping round flower heads over leaves
def carpet(i,tile,heads,seed,scroll=None):
    n=N;px=n/tile;r=np.random.default_rng(seed);H=np.zeros((n,n),np.float32);C=np.zeros((n,n,3),np.float32);C[:]=np.array([.035,.085,.022])
    lay=[(int(tile*tile*70),.05,.0,[(.07,.17,.035),(.05,.12,.03),(.10,.21,.05)],.5)]+[(int(tile*tile*c),rad,z,cols,1.) for c,rad,z,cols in heads]
    for cnt,rad,z,cols,sq in lay:
        for k in range(cnt):
            x,y=r.random(2)*n;R=rad*px*r.uniform(.7,1.25);R1=R*r.uniform(.55,1);th=r.random()*np.pi;q=int(R)+2;u,v=np.meshgrid(np.arange(-q,q+1),np.arange(-q,q+1));U=(u*np.cos(th)+v*np.sin(th))/R;V=(-u*np.sin(th)+v*np.cos(th))/R1;d=U*U+V*V;m=d<1
            cc=cols[r.integers(len(cols))]
            if scroll is not None and z>0 and scroll[int(y)%n,int(x)%n]:cc=(.86,.56,.06)
            h=z+r.uniform(0,.03)+.05*np.sqrt(np.clip(1-d,0,1));yy=(int(y)+v)%n;xx=(int(x)+u)%n;m&=h>H[yy,xx];H[yy[m],xx[m]]=h[m];C[yy[m],xx[m]]=np.array(cc)*(.62+.5*np.sqrt(np.clip(1-d[m],0,1)))[:,None]*r.uniform(.8,1.15)
    ao=np.clip(1+(H-blur(H,5))*6,.45,1.25);return dict(color=C*ao[...,None],normal=enc(normal(H*.5,px,.8)))
y,x=np.mgrid[0:N,0:N]/N*10.4;w=np.zeros((N,N),bool)
for x0,y0,s0 in((2.6,5.2,1),(7.8,5.2,-1)):
    t=np.linspace(0,1,220);ang=t*4.2*np.pi;rr=.25+1.75*t
    for p,q in zip(x0+s0*rr*np.cos(ang),y0+rr*np.sin(ang)):w|=np.hypot(x-p,y-q)<.13
save('square_salvia',10.4,'scarlet bedding with yellow scrolls',**carpet('s',10.4,[(230,.05,.05,[(.62,.012,.014),(.50,.008,.012),(.72,.02,.02)])],4,w))
save('square_begonia',2.6,'rose and cream bedding',**carpet('b',2.6,[(430,.032,.05,[(.66,.20,.24),(.74,.36,.36),(.60,.10,.14),(.80,.68,.60)])],6))
save('park_salvia',2.6,'scarlet and orange salvia border',**carpet('p',2.6,[(430,.036,.05,[(.70,.035,.014),(.60,.016,.012),(.78,.10,.02),(.66,.02,.016)])],9))
# ---- pavers 0.2 x 0.1 m in running bond; the colour goes in chevrons of three bands
T=4.8;px=N/T;X,Y=np.meshgrid((np.arange(N)+.5)/px,(np.arange(N)+.5)/px);j=np.floor(Y/.1);a=X/.2+.5*(j%2);i=np.floor(a)%24;cx=((i+.5-.5*(j%2))*.2)%T;cy=(j+.5)*.1;r=np.random.default_rng(31);R=r.random((48,24));K=(j.astype(int),i.astype(int))
v=(cy+np.abs(cx-T/2))%2.4/.8;pal=np.array([[.725,.69,.635],[.665,.57,.525],[.615,.60,.58]]);col=pal[np.floor(v).astype(int)%3]*(1+(R[K]-.5)*.16)[...,None]
fine=np.random.default_rng(5).random((N,N))-.5;grain=.7*blur(fine,1)*2.2+.5*(fbm(N,N,64,8,3)-.5);stain=fbm(N,N,5,23,4)-.5;f=a-np.floor(a);e=np.minimum(.2*np.minimum(f,1-f),.1*np.minimum(Y/.1-j,1-(Y/.1-j)));g=np.clip((.0035-e)/.003+.5,0,1)
col=col*(1+grain[...,None]*.20+stain[...,None]*.18);col=col*(1-.75*g[...,None])+np.array([.36,.34,.31])*.75*g[...,None];tl=np.random.default_rng(8).normal(0,.0008,(48,24))
save('park_chevron',T,'0.2 x 0.1 m concrete pavers, cream, rose and grey chevron bands',color=col,normal=enc(normal(-.0035*g+grain*.0012+tl[K],px)),rough=np.repeat(np.clip(.84+.25*grain+.08*g,.55,1)[...,None],3,2))
# ---- pale slabs 0.6 x 0.3 m before the library entrance (YouTube l8w6F8KcBX4, late 2025)
T=3.6;px=N/T;X,Y=np.meshgrid((np.arange(N)+.5)/px,(np.arange(N)+.5)/px);j=np.floor(Y/.3);a=X/.6+.5*(j%2);i=np.floor(a)%6;r=np.random.default_rng(41);R=r.normal(0,.045,(12,6));K=(j.astype(int),i.astype(int));C=r.normal(0,.012,(12,6))
fine=np.random.default_rng(6).random((N,N))-.5;grain=.6*blur(fine,1)*2.2+.5*(fbm(N,N,60,9,3)-.5);stain=fbm(N,N,5,27,4)-.5;f=a-np.floor(a);e=np.minimum(.6*np.minimum(f,1-f),.3*np.minimum(Y/.3-j,1-(Y/.3-j)));g=np.clip((.005-e)/.003+.5,0,1)
col=(np.array([.70,.70,.69])+C[K][...,None]*np.array([1,0,-1]))*(1+R[K]+.16*grain+.2*stain)[...,None];col=col*(1-.7*g[...,None])+np.array([.36,.355,.34])*.7*g[...,None];tl=r.normal(0,.0008,(12,6))
save('forecourt_slab',T,'0.6 x 0.3 m pale grey slabs',color=col,normal=enc(normal(-.004*g+grain*.0011+tl[K],px)),rough=np.repeat(np.clip(.78+.25*grain+.1*g,.5,1)[...,None],3,2))
