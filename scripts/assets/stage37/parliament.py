"""Rudaki 42 (former Majlisi Oli): central portico and wings after photos of 2009 and June 2019 (see PHOTO_SOURCES37.md).
Input: old_parliament.glb of Stage 36. Output: same materials, corrected geometry. Dimensions are read off photographs, not surveyed.
Usage: python3 parliament.py <source.glb> <out.glb>"""
import sys,io,numpy as np
from PIL import Image
from glbkit import *
from relief import relief,maps
src=GLB(sys.argv[1]);mat={m['name']:i for i,m in enumerate(src.j['materials'])}
Z0,Z1=-9.74,18.82;C=(Z0+Z1)/2;FRONT=-26.79;WALL=-23.9;F=1.115;FLOOR=1.18
YC=12.2;YB=13.0;YR=13.45;YK=14.6;YT=17.7;OPEN=21.7/2;STEP=3.25
keep={};column={};wings=[];OLD=np.array([-39.24,-36.17,-33.1,-30.03]);NEW=np.array([-38.3,-34.95,-31.,-27.66])
for m in src.j['meshes']:
    p=m['primitives'][0];n=src.j['materials'][p['material']]['name'];P=src.acc(p['attributes']['POSITION']).astype(np.float64);N=src.acc(p['attributes']['NORMAL']);U=src.acc(p['attributes']['TEXCOORD_0']) if 'TEXCOORD_0' in p['attributes'] else None
    I=src.acc(p['indices']).reshape(-1,3).astype(int);small=[];c=components(P,I);use=np.ones(len(I),bool);col=np.zeros(len(I),bool);lift=np.zeros(len(P));move=np.zeros((len(P),3))
    for k in np.unique(c):
        t=c==k;q=P[I[t].reshape(-1)];lo,hi=q.min(0),q.max(0);centre=lo[2]>=-11.05 and hi[2]<=19.3;zc=(lo[2]+hi[2])/2;v=np.unique(I[t])
        # end wings: columns stand between the three windows, the door is in the wall behind them
        if -24.9>hi[0] and lo[0]>-26.2 and hi[2]-lo[2]<1.5 and lo[1]>1.1 and abs(zc+34.6)>.9 and -40.3<zc<-29:move[v,2]=NEW[np.argmin(abs(OLD-zc))]-OLD[np.argmin(abs(OLD-zc))]
        elif hi[0]<-23.7 and abs(zc+34.68)<.9 and (hi[2]-lo[2]>9 or hi[0]<-24.9 and hi[1]<4.4 or n in('warmSteps','graniteLight') or abs(zc+34.6)<.05) and not abs(zc+33)<.1:move[v,2]=1.62
        if hi[0]<-24.9 and lo[0]>-25.3 and lo[1]>1.1 and hi[1]<4.4 and (abs(zc+34.6)<.9 or abs(zc-40.4)<.9):move[v,0]=1.06
        if hi[0]<-23.7 and hi[1]<4.44 and abs(zc+33)<1.2 and lo[0]>-24.6 and lo[1]>1.3 and hi[2]-lo[2]<2.1 and n!='oldRed':use[t]=False
        if n=='stoneLedge' and hi[1]-lo[1]>8.5 and max(hi[0]-lo[0],hi[2]-lo[2])<1.4 and hi[0]<-24 and not centre:wings.append(((lo[0]+hi[0])/2,zc,(hi[0]-lo[0])/2,hi[1]))
        if n in('stoneLedge','goldLight','stoneShade') and lo[1]>9.3 and hi[1]<10.98 and max(hi-lo)<1.5 and hi[0]<-24.4 and lo[0]>-27.2 and not(centre and lo[2]>18.3):
            small.append((n,k,(lo[0]+hi[0])/2,(lo[2]+hi[2])/2))
        if not centre:continue
        if n in('stoneLedge','dark','stoneShade','goldLight') and lo[0]>-26.99 and hi[0]<-25.5 and lo[2]>=-9.3 and hi[2]<=-7.86 and lo[1]>1.17 and hi[1]<10.97:col|=t
        if lo[1]>15.0 and n in('stoneShade','flagRed','tajikGreen','goldLight','stoneLedge','glassFrame','dark') and abs(hi[0]-lo[0])<2:lift[np.unique(I[t])]=2.35;continue      # flag pole
        if hi[0]<-23.85 or (lo[1]>10.5 and lo[0]<-9) or n in('frieze','oldRedShade'):use[t]=False
        if n=='oldRed' and lo[1]>11:use[t]=False
    for _,k,x,z in small:
        if any(abs(x-w[0])<.95 and abs(z-w[1])<.95 for w in wings) or -9.6<z<-7.5:use[c==k]=False;col&=c!=k
    if col.any():column[n]=(P,N,U,I[col])
    P=P+move;Q=P.copy();up=(P[:,1]>FLOOR-.07)&(lift==0);Q[up,1]=1.12+(P[up,1]-1.12)*F;Q[:,1]+=lift
    wall=(P[:,0]>-25.3)&(P[:,0]<-24.6)&(P[:,2]>-10.3)&(P[:,2]<19.3)&(P[:,1]>1.);Q[wall,0]+=WALL+24.79
    keep[n]=(Q,N,U,I[use])
den={'oldRed':.606,'oldRedShade':.606,'stoneLedge':.278,'stoneShade':.278,'plinth':.606,'warmSteps':.606,'graniteLight':.286,'goldShade':.606}
S={n:Soup(den.get(n,1)) for n in mat};red,white,shade,glass,wood,gold=S['oldRed'],S['stoneLedge'],S['stoneShade'],S['glass'],S['doorWood'],S['goldShade']
# solid panels beside the opening, white reveals
for a,b,s in((Z0,C-OPEN,1),(C+OPEN,Z1,-1)):
    red.box(FRONT,WALL+.1,1.1,YC,a,b,'-y+y');i=b if s>0 else a;j=i+s*.06;white.box(FRONT-.035,WALL,FLOOR-.05,YC,min(i-s*.26,j),max(i-s*.26,j),'-y+y')
    # one window on each level in the reveal wall
    for y0,y1 in((5.55,7.55),(9.15,11.0)):
        zc=j;x0=FRONT+1.0;x1=x0+1.1;o=s*.07;white.box(x0-.16,x1+.16,y0-.16,y1+.16,min(zc,zc+o),max(zc,zc+o));g=zc+s*.075;e=s*.02
        glass.box(x0,x1,y0,y1,min(zc,g),max(zc,g));white.box((x0+x1)/2-.04,(x0+x1)/2+.04,y0,y1,min(zc,g+e),max(zc,g+e));white.box(x0,x1,y0+(y1-y0)*.66-.04,y0+(y1-y0)*.66+.04,min(zc,g+e),max(zc,g+e))
# entablature and attic
back=-8.25
white.box(FRONT-.05,back+.04,YC,YB,Z0-.05,Z1+.05);red.box(FRONT,back,YB,YR+.05,Z0,Z1,'-y+y')
def ring(s,o,y0,y1,base=(FRONT,back,Z0,Z1)):x0,x1,z0,z1=base;s.box(x0-o,x1+o,y0,y1,z0-o,z1+o)
ring(white,.10,YR,YR+.16);ring(white,.16,YR+.16,YR+.42);ring(white,.60,YR+.42,YR+.62);ring(white,.66,YR+.62,YR+.86);ring(white,.73,YR+.86,YR+1.0);ring(white,.35,YR+1.0,YK)
def dentils(x0,x1,z0,z1,y0,y1,d,w,step,sides=True,s=white):
    for k in range(int((z1-z0)/step)+1):z=z0+((z1-z0)%step)/2+k*step;s.box(x0-d,x0,y0,y1,z-w/2,z+w/2,'+x+y')
    if sides:
        for k in range(int((x1-x0)/step)+1):
            x=x0+((x1-x0)%step)/2+k*step
            s.box(x-w/2,x+w/2,y0,y1,z0-d,z0,'+z+y');s.box(x-w/2,x+w/2,y0,y1,z1,z1+d,'-z+y')
dentils(FRONT-.16,back,Z0-.16,Z1+.16,YR+.19,YR+.42,.30,.24,.48)
A=.22;base=(FRONT+A,back,Z0+A,Z1-A);AX=FRONT+A;white.box(AX,back,YK-.3,YT-.4,Z0+A,Z1-A);ring(white,.16,YT-.4,YT-.28,base);ring(white,.34,YT-.28,YT-.1,base);ring(white,.42,YT-.1,YT,base);ring(white,.07,YT-.92,YT-.84,base)
S['roof'].box(FRONT+A+.2,back-.2,YT,YT+.04,Z0+A+.2,Z1-A-.2,'-y')
# carved frieze: two halves share one texture (top row = left half seen from the square)
RW,RH,PX=27.4,2.05,149.5;zl,zr=C-RW/2,C+RW/2;y0=YK+.2;FX=AX-.05
fz=Soup();H=relief(RW,RH,PX);N3,AO=maps(H,PX);h=H.shape[0]//4*4;w=2048;half=H.shape[1]//2
def rows(a):a=a[:h];l=a[:,:half][:,:w];r=a[:,half:][:,:w];return np.concatenate([np.resize(l,(h,w)+a.shape[2:]) if l.shape[1]<w else l,np.resize(r,(h,w)+a.shape[2:]) if r.shape[1]<w else r])
nt=rows(N3);ao=rows(AO);hh=rows(H);span=half/w
for z,z2,v in((zl,C,0),(C,zr,.5)):
    # the viewer on the square looks along +x and has +z on the right hand
    P=[(FX,y0,z),(FX,y0,z2),(FX,y0+RH,z2),(FX,y0+RH,z)];fz.add(P,np.tile([-1,0,0],(4,1)),[(0,v+.5-.001),(span,v+.5-.001),(span,v+.001),(0,v+.001)],[[0,1,2],[0,2,3]])
white.box(FX-.07,AX,y0-.1,y0,zl-.1,zr+.1);white.box(FX-.07,AX,y0+RH,y0+RH+.1,zl-.1,zr+.1);white.box(FX-.07,AX,y0,y0+RH,zl-.1,zl);white.box(FX-.07,AX,y0,y0+RH,zr,zr+.1)
def png(a):b=io.BytesIO();Image.fromarray(a).save(b,'PNG',optimize=True);return b.getvalue()
def jpg(a):b=io.BytesIO();Image.fromarray(a).save(b,'JPEG',quality=90,subsampling=0);return b.getvalue()
tone=np.array([222,217,203],np.float32);shadow=np.array([128,116,98],np.float32);k=ao[...,None];col=shadow*(1-k)+tone*k*(1-.03*np.clip(hh[...,None]*6,0,1))
im=[('frieze37_normal','image/png',png(((nt*.5+.5)*255).round().astype(np.uint8))),('frieze37_base','image/jpeg',jpg(np.clip(col,0,255).astype(np.uint8)))]
# columns: the modelled column with its capital, 20 % thicker, higher shaft
Cz=-8.58;Cx=-26.25;CR=1.22;top=10.84;cap=1.18*1.0
for n,(P,N,U,I) in column.items():
    u,inv=np.unique(I,return_inverse=True);p=P[u];y=p[:,1];yc=9.6;Y=np.where(y>yc,YC-(top-y)*CR,np.nan);b=y<1.9;Yb=FLOOR+(y-1.18)*CR;lo=FLOOR+(1.9-1.18)*CR;hi=YC-(top-yc)*CR;mid=lo+(y-1.9)/(yc-1.9)*(hi-lo);Y=np.where(y>yc,Y,np.where(b,Yb,mid))
    for c in range(6):
        q=np.column_stack([(p[:,0]-Cx)*CR+FRONT+.78,Y,(p[:,2]-Cz)*CR+C+(c-2.5)*STEP]);S[n].add(q,N[u],U[u] if U is not None else np.zeros((len(u),2)),inv.reshape(-1,3))
def capital(s,cx,cz,yt,r,h):
    '''Corinthian capital: bell, two rows of eight leaves, corner volutes, abacus'''
    def lathe(pr,n=20):
        for (r0,y0),(r1,y1) in zip(pr,pr[1:]):
            l=np.hypot(r1-r0,y1-y0);ny=-(r1-r0)/l;nr=(y1-y0)/l;a=np.arange(n+1)/n*2*np.pi;c,q=np.cos(a),np.sin(a)
            P=np.concatenate([np.column_stack([cx+c*rr,np.full(n+1,yy),cz+q*rr]) for rr,yy in((r0,y0),(r1,y1))]);N=np.tile(np.column_stack([c*nr,np.full(n+1,ny),q*nr]),(2,1));U=np.concatenate([np.column_stack([a*r,np.full(n+1,yy)]) for yy in(y0,y1)])*s.d
            i=np.arange(n);s.add(P,N,U,np.concatenate([np.column_stack([i,i+n+1,i+1]),np.column_stack([i+1,i+n+1,i+n+2])]))
    b=yt-h;lathe([(r*.99,b-.02),(r*1.1,b+.02),(r*1.1,b+.09),(r*.95,b+.11),(r*.95,b+h*.45),(r*1.06,b+h*.68),(r*1.3,b+h*.86)])
    def leaf(a,w,y0,hh,o0,curl):
        V=6;T=[];c,q=np.cos(a),np.sin(a)
        for j in range(V+1):
            t=j/V;y=y0+hh*(t if t<.8 else .8+.2*np.sin((t-.8)/.2*np.pi*.75));o=o0+curl*max(0,t-.45)**2*3.3;ww=w*(.82+.5*t-.95*t**3)
            for u in(-1,-.45,0,.45,1):T.append((o+.05*r*(1-abs(u))-.05*r*(abs(u)==.45)+.0*t,y-(.10*hh*abs(u) if j==V else 0),u*ww))
        T=np.array(T);P=np.column_stack([cx+c*T[:,0]-q*T[:,2],T[:,1],cz+q*T[:,0]+c*T[:,2]]);I=[]
        for j in range(V):
            for k in range(4):e=j*5+k;I+=[[e,e+5,e+1],[e+1,e+5,e+6]]
        I=np.array(I);N=np.zeros_like(P);f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]])
        for k in range(3):np.add.at(N,I[:,k],f)
        out=np.column_stack([np.full(len(P),c),np.zeros(len(P)),np.full(len(P),q)])
        if (N*out).sum()<0:I=I[:,[0,2,1]];N=-N
        N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;s.add(P,N,np.column_stack([T[:,2],T[:,1]])*s.d,I)
    for k in range(8):leaf(k*np.pi/4,r*.37,b+.11,h*.36,r*.98,.5*r)
    for k in range(8):leaf((k+.5)*np.pi/4,r*.37,b+.13,h*.62,r*1.0,.62*r)
    for k in range(4):
        a=(k+.5)*np.pi/2;c,q=np.cos(a),np.sin(a);R=r*1.56;vy=yt-h*.24;vr=h*.13
        for side in(-1,1):
            n=10;t=np.arange(n)/n*2*np.pi;off=side*.055*r*1.6;P=[(cx+c*(R+np.cos(x)*vr)-q*off,vy+np.sin(x)*vr,cz+q*(R+np.cos(x)*vr)+c*off) for x in t]+[(cx+c*R-q*off*1.5,vy,cz+q*R+c*off*1.5)];I=[[i,(i+1)%n,n] if side<0 else [(i+1)%n,i,n] for i in range(n)];s.add(P,np.tile([-q*side,0,c*side],(n+1,1)),np.array(P)[:,:2]*s.d,I)
        n=10
        for i in range(n):
            x,x1=i/n*2*np.pi,(i+1)/n*2*np.pi;g=lambda x,o:(cx+c*(R+np.cos(x)*vr)-q*o,vy+np.sin(x)*vr,cz+q*(R+np.cos(x)*vr)+c*o);o=.088*r;s.quad(g(x,o),g(x1,o),g(x1,-o),g(x,-o))
        for side in(-1,1):   # stems from the bell to the volute
            p0=(cx+c*r*.9-q*side*r*.45,b+h*.5,cz+q*r*.9+c*side*r*.45);p1=(cx+c*R,vy+vr,cz+q*R);w=(0,-.10*h,0);s.quad(p0,p1,tuple(np.add(p1,w)),tuple(np.add(p0,w)))
    e=r*1.42;s.box(cx-e,cx+e,yt-h*.13,yt-h*.06,cz-e,cz+e);e=r*1.5;s.box(cx-e,cx+e,yt-h*.06,yt,cz-e,cz+e)
for c in range(6):capital(white,FRONT+.78,C+(c-2.5)*STEP,YC,.56,1.35)
for x,z,r,t in wings:capital(white,x,z+((NEW-OLD)[np.argmin(abs(OLD-z))] if z<0 else 0),1.12+(t+.02-1.12)*F,r*.84,1.05)
# back wall: seven bays, pilasters behind the columns
W=WALL;wy=((1.75,4.0),(5.55,7.55),(9.15,11.0))
for c in range(6):
    z=C+(c-2.5)*STEP;white.box(W-.24,W+.05,FLOOR-.05,YC-1.1,z-.56,z+.56,'+x');white.box(W-.30,W+.05,FLOOR-.05,FLOOR+.45,z-.63,z+.63,'+x');white.box(W-.30,W+.05,YC-1.15,YC-1.02,z-.62,z+.62,'+x');shade.box(W-.33,W+.05,YC-1.02,YC-.22,z-.66,z+.66,'+x');white.box(W-.42,W+.05,YC-.22,YC,z-.74,z+.74,'+x')
def star(z,y,r,x):
    for a0 in(0,np.pi/4):
        v=[(y+np.sin(a0+k*np.pi/2)*r,z+np.cos(a0+k*np.pi/2)*r) for k in range(4)]
        for k in range(4):
            a,b=v[k],v[(k+1)%4];white.quad((x-.02,a[0],a[1]),(x-.02,b[0],b[1]),(x-.10,y,z),(x-.10,y,z));white.quad((x+.05,a[0],a[1]),(x+.05,b[0],b[1]),(x-.02,b[0],b[1]),(x-.02,a[0],a[1]))
for k in range(7):
    z=C+(k-3)*STEP
    if k in(0,6):z+=.05*(1 if k==0 else -1)
    hw=.66
    for l,(a,b) in enumerate(wy):
        if l==0 and k in(2,3,4):
            a,b=FLOOR,4.15;white.box(W-.20,W+.05,a-.05,b+.22,z-hw-.34,z+hw+.34,'+x');wood.box(W-.23,W,a,b,z-hw-.12,z+hw+.12,'+x')
            for s in(-1,1):
                for q,r in((.12,.44),(.5,.94)):
                    zz=z+s*(hw+.12)/2;ya,yb=a+(b-a)*q,a+(b-a)*r;gold.box(W-.245,W-.2,ya,yb,zz-.27,zz+.27,'+x');wood.box(W-.262,W-.2,ya+.06,yb-.06,zz-.21,zz+.21,'+x')
            gold.box(W-.265,W-.2,a+.05,b-.04,z-.02,z+.02,'+x')
        else:
            white.box(W-.13,W+.05,a-.17,b+.17,z-hw-.19,z+hw+.19,'+x');white.box(W-.24,W+.05,a-.27,a-.16,z-hw-.27,z+hw+.27,'+x')
            glass.box(W-.145,W,a,b,z-hw,z+hw,'+x')
            for s in(-hw,0,hw):white.box(W-.175,W,a,b,z+s-.04,z+s+.04,'+x')
            for s in(0,.64,1):y=a+(b-a)*s;white.box(W-.175,W,y-.04,y+.04,z-hw,z+hw,'+x')
    star(z,4.85,.30,W)
# wide granite stairs in front of the opening
ps,gs=S['plinth'],S['graniteLight'];half=7.9;ps.box(FRONT-.22,FRONT+.1,0,1.1,Z0-.12,Z1+.12,'-y');gs.box(FRONT-.28,WALL+.1,1.1,FLOOR,Z0-.16,Z1+.16,'-y')
for k in range(6):y=1.1-k*.184;x=FRONT-.22-.36*(k+1);S['warmSteps'].box(x,FRONT-.2,0,y-.0,C-half,C+half,'+x-y');gs.box(x-.03,x+.33,y,y+.035,C-half-.02,C+half+.02,'-y')
for s in(-1,1):a,b=sorted((C+s*half,C+s*(half+.42)));ps.box(FRONT-2.45,FRONT-.2,0,1.0,a,b,'-y');gs.box(FRONT-2.5,FRONT-.2,1.0,1.1,a-.04,b+.04,'-y')
# wings: red parapet with a white panel in the middle and dentils, photos of 2009 and 2019
yp=lambda y:1.12+(y-1.12)*F
def wing(a,b,parapet=True,panel=None,side=-1):
    a=np.array(a,float);b=np.array(b,float);L=np.linalg.norm(b-a);d=(b-a)/L;y=yp(11.02)-.33
    for k in range(int(L/.48)):p=a+d*(k*.48+.24-.11);white.obox(p,p+d*.22,y,y+.2,*sorted((side*.02,side*.30)))
wing((-23.9,-43.48+4.6),(-23.9,-27.06),side=1);wing((-17.41,-27.0),(-17.41,Z0),side=1);wing((-17.8,Z1),(-17.8,35.2),side=1);wing((-23.87,35.3),(-23.87,45.5),side=1)
for a,b in((-38.9,-38.5),(-27.46,-27.06),(35.3,35.7),(45.1,45.5)):red.box(-25.55,-23.8,1.1,yp(10.7),a,b,'-y+x')
w3=-23.87
for a,b in((4.45,6.68),(8.11,9.98)):
    a,b=yp(a),yp(b);z=40.4;hw=.66;white.box(w3-.13,w3+.05,a-.17,b+.17,z-hw-.19,z+hw+.19,'+x');white.box(w3-.24,w3+.05,a-.27,a-.16,z-hw-.27,z+hw+.27,'+x');glass.box(w3-.145,w3,a,b,z-hw,z+hw,'+x')
    for q in(-hw,0,hw):white.box(w3-.175,w3,a,b,z+q-.04,z+q+.04,'+x')
    for q in(0,.64,1):y=a+(b-a)*q;white.box(w3-.175,w3,y-.04,y+.04,z-hw,z+hw,'+x')
# parapets: the links carry a lower red parapet with a white coping, the end wings a white panel in the middle
for a,b in(((-17.45,-27.06),(-17.45,Z0)),((-17.84,Z1),(-17.84,35.28))):
    red.box(a[0],a[0]+.3,12.3,13.0,a[1],b[1],'-y');white.box(a[0]-.1,a[0]+.4,12.98,13.12,a[1],b[1])
for z in(-32.98,40.4):white.box(-26.44,-26.0,12.42,13.05,z-1.9,z+1.9)
out=[]
for m in src.j['meshes']:
    p=m['primitives'][0];n=src.j['materials'][p['material']]['name']
    if n=='frieze':continue
    Q,N,U,I=keep[n];u,inv=np.unique(I,return_inverse=True);ps_=[Q[u]];ns=[N[u]];us=[U[u]] if U is not None else None;ix=[inv.reshape(-1,3)];d=S[n].done()
    if d:
        ps_.append(d[0]);ns.append(d[1]);ix.append(d[3]+len(u))
        if us is not None:us.append(d[2])
    if sum(len(i) for i in ix):out.append((m['name'],p['material'],np.concatenate(ps_),np.concatenate(ns),np.concatenate(us) if us is not None else None,np.concatenate(ix)))
d=fz.done();out.append(('old_parliament_frieze',mat['frieze'],d[0],d[1],d[2],d[3]))
t0=len(src.j['textures']);src.j['materials'][mat['frieze']]={'name':'frieze','doubleSided':True,'normalTexture':{'index':t0,'scale':1.7},'pbrMetallicRoughness':{'baseColorTexture':{'index':t0+1},'metallicFactor':0,'roughnessFactor':.72}}
write(sys.argv[2],src,out,im)
print({n:len(i) for n,_,_,_,_,i in out},sum(len(i) for *_,i in out),'triangles; front mullion boxes counted by the app, see src/rudaki42Facade.ts')
