#!/usr/bin/env python3
"""The Gissar range round the city, from open elevation tiles (Terrarium PNG, zoom 11: SRTM and others, public data sets).
hills.py TILE_DIR OUT_DIR  ->  hills.bin (ring mesh), hills.png (4096x512, angle x distance, sunlight and snow baked in).
Angles round the city centre are true, distances are pressed together (up to 46 km -> 7.6 km), heights are scaled down."""
import sys,math,numpy as np
from PIL import Image
from scipy import ndimage as nd
D,O=sys.argv[1:3];Z=11;LAT,LON=38.56,68.78;n=2**Z;X=(LON+180)/360*n;Y=(1-math.asinh(math.tan(math.radians(LAT)))/math.pi)/2*n;M=156543.034*math.cos(math.radians(LAT))/n
x0,x1,y0,y1=int(X)-4,int(X)+5,int(Y)-5,int(Y)+5
H=np.vstack([np.hstack([(lambda a:a[...,0]*256.+a[...,1]+a[...,2]/256-32768)(np.asarray(Image.open(f'{D}/{Z}_{x}_{y}.png').convert('RGB'),float)) for x in range(x0,x1)]) for y in range(y0,y1)])
H=nd.gaussian_filter(H,.6);cx,cy=(X-x0)*256,(Y-y0)*256
R0,R1=756.,7600.;BASE=812.
def real(r):# game distance -> real distance from the centre
    t=np.clip((r-R0)/(R1-R0),0,1);return 3500+42500*(.35*t+.65*t*t)
K=.52
sun=np.array([.48,.66,.58]);sun/=np.linalg.norm(sun)
gy,gx=np.gradient(H,M);N=np.stack([-gx,np.ones_like(H),-gy],-1);N/=np.linalg.norm(N,axis=-1,keepdims=True);nl=np.clip(N@sun,0,1)
# shade thrown by the ridges
sh=np.ones_like(H);step=M*1.0;dx,dz=sun[0]/math.hypot(sun[0],sun[2]),sun[2]/math.hypot(sun[0],sun[2]);rise=sun[1]/math.hypot(sun[0],sun[2])
jj,ii=np.mgrid[0:H.shape[0],0:H.shape[1]].astype(float)
for k in range(1,44,2):
    h=nd.map_coordinates(H,[jj+dz*k,ii+dx*k],order=1,mode='nearest');sh=np.minimum(sh,np.clip(1-(h-H-rise*k*step)/60,0,1))
slope=1-N[...,1];rng=np.random.default_rng(3)
def fbm(s):return sum(nd.zoom(rng.random((H.shape[0]//c+3,H.shape[1]//c+3)),c,order=1)[:H.shape[0],:H.shape[1]]*w for c,w in s)
f1=fbm([(64,.4),(24,.3),(8,.2),(3,.1)]);f2=fbm([(12,.5),(4,.3),(2,.2)])
def mix(a,b,t):return a+(np.asarray(b)-a)*np.clip(t,0,1)[...,None]
c=np.zeros(H.shape+(3,))+np.array([.115,.135,.055])           # gardens and fields of the valley
c=mix(c,[.19,.175,.09],(H-950)/500+f1-.5)                       # dry grass
c=mix(c,[.10,.115,.055],np.clip((f2-.52)*5,0,1)*np.clip((H-1100)/300,0,1)*np.clip((2700-H)/400,0,1)*.75) # bushes and juniper
c=mix(c,[.215,.185,.15],(H-2300)/700+f1-.5)                     # scree
c=mix(c,[.165,.15,.14],(slope-.10)*9+(f2-.5)*1.2)               # rock
curv=nd.gaussian_filter(H,2.2)-H                                 # gullies hold the snow longer
snow=np.clip((H+f1*500-3050-np.clip(slope-.16,0,1)*2600+curv*9-(nl-.6)*350)/260,0,1);c=mix(c,[.80,.84,.90],snow)
ao=np.clip(1-curv/90,.55,1.15)
lit=c*(ao[...,None]*np.array([.62,.66,.80])*.95+np.array([3.05,2.80,2.38])*(nl*sh)[...,None])
W,V=4096,512;a=(np.arange(W)+.5)/W*2*math.pi;v=(np.arange(V)+.5)/V
def rad(v):return R0+(R1-R0)*v**1.5
def samp(F,a,r):rr=real(r)/M;return nd.map_coordinates(F,[cy+np.sin(a)*rr,cx+np.cos(a)*rr],order=1,mode='nearest')
A,RR=np.meshgrid(a,rad(v));img=np.stack([samp(lit[...,k],A,RR) for k in range(3)],-1)/2.2
s=np.clip(img,0,1);s=np.where(s<.0031308,s*12.92,1.055*s**(1/2.4)-.055);Image.fromarray((s*255+.5).astype('uint8')).save(f'{O}/hills.png')
def height(a,r):
    h=np.maximum(samp(H,a,r)-BASE-np.maximum(0,samp(H,a,r*0+R0)-BASE)*np.clip((R0+900-r)/900,0,1),0)*K
    e=np.clip((r-R0-20)/700,0,1);e=e*e*(3-2*e);x=np.cos(a)*r;riv=np.clip((np.abs(x+343)-40)/420,0,1);riv=np.where(r<2600,riv,np.maximum(riv,(r-2600)/900));return h*e*np.clip(riv,0,1)-.06
NA,NR=640,34;edge=R0+(R1-R0)*(np.arange(NR+1)/NR)**2.05;P=np.zeros((NR+1,NA,3));T=np.zeros((NR+1,NA))
for j in range(NA):
    t=j/NA*2*math.pi;ca,sa=math.cos(t),math.sin(t);k=1/max(abs(ca),abs(sa))
    for i in range(NR+1):
        lo=edge[i];hi=edge[min(i+1,NR)];rs=np.linspace(lo,lo+(hi-lo)*.8,14) if i>7 else np.array([lo]);h=height(np.full_like(rs,t),rs);b=int(np.argmax(h/rs)) if i>7 else 0;r=rs[b];f=min(1,(r-R0)/1500);m=r*(k*(1-f)+1.12*f)  # the crest inside the band makes an exact skyline
        P[i,j]=(ca*m,-.4 if i==0 else h[b],sa*m);T[i,j]=((r-R0)/(R1-R0))**(1/1.5)
np.concatenate([np.round(P.reshape(-1,3)*3.6),np.round(T.reshape(-1,1)*32767)],1).astype('<i2').tofile(f'{O}/hills.bin')
print('ring mesh',NA,'x',NR+1,'highest',P[...,1].max().round(),'m; skyline angle north',np.degrees(np.arctan((P[:,NA*3//4,1]/np.hypot(P[:,NA*3//4,0],P[:,NA*3//4,2])).max())).round(1),'deg')
