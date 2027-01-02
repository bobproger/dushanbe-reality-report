"""Procedural maps for the telecom service complex (Rudaki 57): cladding panels, blue curtain wall, perforated screen, podium granite, shop windows, gilded inscription.
Drawn after photographs of 2018-2026 (PHOTO_SOURCES37.md); no pixel of a photograph is used."""
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from parliament_textures import fbm,normal,blur,jpg,png,enc,orm
F_='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def grid(n,w,h=None):H=n if h is None else int(n*h/w/8)*8;return np.meshgrid((np.arange(n)+.5)/n*w,(np.arange(H)+.5)/H*(h or w))
def panels(n=512,t=3.7):
    """off-white cladding: three courses per storey, vertical joints every 1.233 m"""
    X,Y=grid(n,t);s=t/3;e=np.minimum(np.minimum(X%s,s-X%s)*1.6,np.minimum(Y%s,s-Y%s));g=np.clip((.02-e)/.012,0,1);r=np.random.default_rng(4).random((3,3))[(Y/s).astype(int),(X/s).astype(int)]-.5
    b=np.array([.83,.82,.79])*(1+.035*r+.05*(fbm(n,n,5,3)-.5)-.24*g)[...,None];return b,normal(-.008*g,n/t),np.clip(.5+.1*r+.3*g,0,1)
def curtain(n=512,t=(5.,7.4)):
    """4 x 4 panes of 1.25 x 1.85 m, blue reflective glass, slim dark mullions, every pane tilted and tinted a little"""
    w,h=t;X,Y=grid(n,w,h);a,b=w/4,h/4;i,j=(X/a).astype(int),(Y/b).astype(int);r=np.random.default_rng(9);ex=np.minimum(X%a,a-X%a);ey=np.minimum(Y%b,b-Y%b);m=np.clip((.036-np.minimum(ex,ey))/.012+.5,0,1);v=r.random((4,4))[j,i]-.5;tx,ty=(r.normal(0,.0035,(4,4))[j,i] for _ in 'ab');H=m*.05+(X%a-a/2)*tx+(Y%b-b/2)*ty
    c=np.array([.28,.445,.60])*(1+.22*v+.10*(.5-(Y%b)/b))[...,None];c=c*(1-m[...,None])+np.array([.035,.06,.10])*m[...,None];return c,normal(blur(H,1),n/w,.8),.10+.35*m
def screen(n=256,t=1.2):
    """perforated stone screen: large and small square openings in turn"""
    X,Y=grid(n,t);a=t/4;i,j=(X/a).astype(int),(Y/a).astype(int);u=abs(X%a-a/2);v=abs(Y%a-a/2);k=((i+j)%2==0);s=np.where(k,.092,.045);d=s-np.maximum(u,v);o=np.clip(d/.012+.5,0,1);b=np.array([.80,.765,.69])*(1-.03*fbm(n,n,8,2))[...,None];b=b*(1-o[...,None])+np.array([.10,.10,.10])*o[...,None];return b,normal(-.045*o,n/t,.6),.72-.1*o
def podium(n=512,t=3.8,joints=True):
    """light grey-beige granite; rusticated courses of 0.95 m"""
    X,Y=grid(n,t);tone=(fbm(n,n,4,11)-.5)*.07+(fbm(n,n,50,12,2)-.5)*.06+(np.random.default_rng(3).random((n,n))-.5)*.03;H=(fbm(n,n,60,22,3)-.5)*.0006
    if joints:s=.95;e=np.minimum(Y%s,s-Y%s);x=(X+((Y/s).astype(int)%2)*.95)%1.9;g=np.clip((.026-e)/.012,0,1);q=np.clip((.008-np.minimum(x,1.9-x))/.005,0,1)*.5;tone-=g*.30+q*.14;H-=.016*g+.004*q;r=np.random.default_rng(7).random((4,4));tone+=(r[(Y/s).astype(int),((X+((Y/s).astype(int)%2)*.95)/1.9).astype(int)%2]-.5)*.05
    return np.array([.785,.765,.72])*(1+tone)[...,None],normal(H,n/t),np.clip(.58+tone,.4,.9)
def window(n=256,t=(4.,13.)):
    """tall shop window: white bars, two wide and two narrow lights, sign board above the ground-floor doors"""
    w,h=t;X,Y=grid(n,w,h);y=h-Y;bar=np.zeros_like(X)
    for x in(.05,.62,2.,3.38,3.95):bar=np.maximum(bar,np.clip((.055-abs(X-x))/.02+.5,0,1))
    for z in(.1,2.6,3.75,4.9,6.55,8.45,9.25,9.75,11.45):bar=np.maximum(bar,np.clip((.055-abs(y-z))/.02+.5,0,1))
    s=np.clip((.66-abs(y-5.72))/.02+.5,0,1);g=np.array([.085,.105,.125])*(1.1+.9*fbm(n,X.shape[0],5,31)*(y<4.9)+.35*(y>9.8)[...]) [...,None];c=g*(1-bar[...,None])+np.array([.80,.80,.78])*bar[...,None];c=c*(1-s[...,None])+np.array([.50,.47,.41])*s[...,None];H=np.maximum(bar*.05,s*.07);return c,normal(H,n/w,.8),.12+.5*np.maximum(bar,s)
def sign(W=2048,H=320,size=(19.3,3.0)):
    """portal frieze: gilded inscription in Tajik and Russian with a gilded coat of arms (simplified drawing) between them"""
    k=W/size[0];im=Image.new('L',(W*2,H*2));d=ImageDraw.Draw(im);f=lambda px:ImageFont.truetype(F_,int(px*2))
    def line(t,x0,x1,y,hh):
        z=.95*hh*k
        while d.textlength(t,font=f(z))>(x1-x0)*k*2:z*=.97
        d.text(((x0+x1)*k,y*k*2),t,font=f(z),fill=255,anchor='mm')
    for t,y in(('ХАДАМОТИ АЛОҚАИ',.55),('НАЗДИ ҲУКУМАТИ',1.42),('ҶУМҲУРИИ ТОҶИКИСТОН',2.29)):line(t,.9,7.5,y,.72)
    for t,y in(('СЛУЖБА СВЯЗИ',.55),('ПРИ ПРАВИТЕЛЬСТВЕ',1.42),('РЕСПУБЛИКИ ТАДЖИКИСТАН',2.29)):line(t,11.8,18.4,y,.72)
    c=(size[0]/2*k*2,1.4*k*2);R=1.12*k*2
    for a in range(0,360,9):
        t=np.radians(a)
        if abs((a-90+180)%360-180)>34:d.ellipse([c[0]+np.cos(t)*R*.94-9,c[1]+np.sin(t)*R*.94-9,c[0]+np.cos(t)*R*.94+9,c[1]+np.sin(t)*R*.94+9],fill=235);d.line([(c[0]+np.cos(t)*R*.74,c[1]+np.sin(t)*R*.74),(c[0]+np.cos(t+.12)*R,c[1]+np.sin(t+.12)*R)],fill=255,width=6)
    d.polygon([(c[0]+x*R,c[1]+y*R) for x,y in((-.34,.02),(-.40,-.26),(-.18,-.12),(0,-.38),(.18,-.12),(.40,-.26),(.34,.02))],fill=255)
    for i in range(7):t=np.radians(200+i*23.3);x,y=c[0]+np.cos(t)*R*.58,c[1]+np.sin(t)*R*.58+R*.05;d.regular_polygon((x,y,R*.065),5,fill=255)
    d.arc([c[0]-R*.5,c[1]-R*.1,c[0]+R*.5,c[1]+R*.6],180,360,fill=230,width=10);[d.line([(c[0],c[1]+R*.3),(c[0]+np.cos(np.radians(a))*R*.46,c[1]+R*.3+np.sin(np.radians(a))*R*.46)],fill=200,width=5) for a in range(195,346,15)];d.polygon([(c[0]-R*.34,c[1]+R*.42),(c[0]+R*.34,c[1]+R*.42),(c[0]+R*.26,c[1]+R*.60),(c[0]-R*.26,c[1]+R*.60)],fill=240)
    a=np.asarray(im.resize((W,H),Image.LANCZOS),np.float32)/255;X,Y=np.meshgrid(np.arange(W)/k,np.arange(H)/k);t=1+(fbm(W,H,10,12)-.5)*.06;S=blur(a,3);sh=np.clip(np.roll(np.roll(S,5,0),4,1)-a,0,1);b=np.array([.785,.765,.72])*(t*(1-.35*sh))[...,None];b=b*(1-a[...,None])+np.array([.93,.66,.20])*(.85+.25*S)[...,None]*a[...,None]
    return b,normal(blur(a,1)*.06,k,.8),.58-.2*a,a*.45
