"""Stage 38, Rudaki 42: corner blocks, the two links and the wing along Rudaki avenue after photographs of June 2019, January 2024 and a night frame of the street side (PHOTO_SOURCES37.md).
Input: old_parliament.glb of Stage 37. Output: same materials, corrected geometry. Plan positions come from a camera fit of the 2019 photograph that shows the whole front and agree with the 2024 one
within about a metre; the levels of the order are those of the central portico. Estimates, not a survey. The rear sides are not on any photograph: only their eaves are lifted to the new height.
Usage: python3 rudaki42.py <stage37.glb> <out.glb>"""
import sys,os,numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','stage37'))
from glbkit import *
src=GLB(sys.argv[1]);mat={m['name']:i for i,m in enumerate(src.j['materials'])}
FRONT=-26.79;C=4.54;STEP=3.25;YC=12.2;YB=13.0;YR=13.45;FLOOR=1.18;LY=11.5;UP=1.84   # levels above y = 3.119 m
BX=-25.9;WALL=-23.92;BLOCKS=((35.32,50.12),(9.08-50.12,9.08-35.32));LINKS=((-17.84,18.9,35.3),(-17.45,-26.2,-9.8))
A=np.array([-25.868,45.503]);B=np.array([26.008,106.613]);L=np.linalg.norm(B-A);D=(B-A)/L;NN=np.array([-D[1],D[0]])
keep={};column={}
for m in src.j['meshes']:
    p=m['primitives'][0];n=src.j['materials'][p['material']]['name'];P=src.acc(p['attributes']['POSITION']).astype(np.float64);N=src.acc(p['attributes']['NORMAL']);U=src.acc(p['attributes']['TEXCOORD_0']) if 'TEXCOORD_0' in p['attributes'] else None
    I=src.acc(p['indices']).reshape(-1,3).astype(int);c=components(P,I);use=np.ones(len(I),bool);col=np.zeros(len(I),bool);Q=P.copy();g=P[I].mean(1);u=(g[:,[0,2]]-A)@D;o=(g[:,[0,2]]-A)@NN
    street=(abs(o)<1.3)&(u>-1)&(u<L+1.5)
    for k in np.unique(c):
        t=c==k;v=np.unique(I[t]);lo,hi=P[v].min(0),P[v].max(0);z=(lo[2]+hi[2])/2;big=max(hi-lo)>16
        if lo[2]>-10.6 and hi[2]<19.6 and hi[0]<-7.4 or n=='frieze':
            # central part stays; its first column is the pattern for the corner porticoes
            if hi[0]<-25 and lo[0]>-27.4 and max(hi[0]-lo[0],hi[2]-lo[2])<2 and abs(z-(C-2.5*STEP))<.95 and lo[1]>1.15 and hi[1]<12.21:col|=t
            continue
        if lo[1]>13.2:use[t]=False;continue   # rings of the former corner blocks
        block=(z>35.2 and hi[2]<46.5 or z<-27 and lo[2]>-44.1) and hi[0]<-23.6
        link=(18.8<z<35.3 or -27.1<z<-9.7) and hi[0]<-16.8
        if n in('warmSteps','graniteLight') and block:
            Q[v,2]+=40.85-40.22 if z>0 else -31.77+32.98
            if n=='warmSteps':Q[v,1]=np.where(P[v,1]<.01,-1.6,P[v,1])
            continue
        if n=='oldRedShade' and big or n=='roof' and big and lo[1]>13 or block and not big:use[t]=False;continue
        if (link or n=='oldRed') and lo[1]>11.19:use[t]=False;continue
        if n in('oldRed','roof') and big:Q[v,1]=np.where(P[v,1]>12,P[v,1]+UP,P[v,1]);continue
        if n=='plinth':Q[v,1]=np.where(P[v,1]<.01,-2.6,P[v,1]);continue   # the granite socle goes down to the real pavement
        if big and lo[1]>11.19:   # string courses around the whole outline: new ones on the street and on the square
            front=(g[:,0]<-16.9)&(g[:,2]<46.5)&(g[:,2]>-44.3);use[t&(street|front)]=False;Q[v,1]+=UP;continue
        if big and lo[1]>1 and hi[1]<1.3:use[t&(g[:,0]<-23.3)&(((g[:,2]>35)&(g[:,2]<46.5))|((g[:,2]<-26.5)))]=False;continue
        if lo[1]>1.2 and street[t].all():use[t]=False;continue
        if lo[1]>11.19:Q[v,1]+=UP
    if col.any():column[n]=(P,N,U,I[col])
    keep[n]=(Q,N,U,I[use])
den={'oldRed':.606,'oldRedShade':.606,'stoneLedge':.278,'stoneShade':.278,'plinth':.606,'warmSteps':.606,'graniteLight':.286,'goldShade':.606}
S={n:Soup(den.get(n,1)) for n in mat};red,rs,white,shade,glass,wood,gold,ps,gs=(S[k] for k in('oldRed','oldRedShade','stoneLedge','stoneShade','glass','doorWood','goldShade','plinth','graniteLight'))
class Face:
    """vertical wall from a, direction d (x,z); u along it, t outwards (to the left of d)"""
    def __init__(s,a,d):s.a=np.array(a,float);s.d=np.array(d,float);s.n=np.array([-s.d[1],s.d[0]])
    def box(s,m,u0,u1,y0,y1,t0,t1):m.obox(s.a+s.d*u0,s.a+s.d*u1,y0,y1,t0,t1)
    def at(s,u,t):p=s.a+s.d*u+s.n*t;return p[0],p[1]
    def quad(s,m,q):m.quad(*[(s.at(u,t)[0],y,s.at(u,t)[1]) for u,y,t in q])
    def tri(s,m,q):P=np.array([(s.at(u,t)[0],y,s.at(u,t)[1]) for u,y,t in q]);n=np.cross(P[1]-P[0],P[2]-P[0]);n/=np.linalg.norm(n)+1e-12;f=1 if n@np.array([s.n[0],0,s.n[1]])>0 else -1;m.add(P,np.tile(n*f,(3,1)),np.array([(u,y) for u,y,_ in q])*m.d,[[0,1,2] if f>0 else [0,2,1]])
WY=((1.75,4.0),(5.55,7.55),(8.95,10.75))
def window(w,u,lev,hw=.66,y=None):
    a,b=y or WY[lev];w.box(white,u-hw-.19,u+hw+.19,a-.17,b+.17,-.05,.13);w.box(white,u-hw-.29,u+hw+.29,a-.28,a-.16,-.05,.26)
    if lev==1:w.box(white,u-hw-.19,u+hw+.19,b+.17,b+.48,-.05,.10);w.box(white,u-hw-.33,u+hw+.33,b+.48,b+.62,-.05,.30)
    w.box(glass,u-hw,u+hw,a,b,-.02,.145)
    for s in(-hw,-.22,.22,hw):w.box(white,u+s-.04,u+s+.04,a,b,0,.175)
    for s in(0,.64,1):y_=a+(b-a)*s;w.box(white,u-hw,u+hw,y_-.04,y_+.04,0,.175)
def star(w,u,y,r,t=0.):
    for a0 in(0,np.pi/4):
        v=[(u+np.cos(a0+k*np.pi/2)*r,y+np.sin(a0+k*np.pi/2)*r) for k in range(4)]
        for k in range(4):
            a,b=v[k],v[(k+1)%4];w.tri(white,[(a[0],a[1],t+.04),(b[0],b[1],t+.04),(u,y,t+.12)])
            w.quad(white,[(a[0],a[1],t-.03),(b[0],b[1],t-.03),(b[0],b[1],t+.04),(a[0],a[1],t+.04)])
def pilaster(w,u,y1=LY,hw=.56,t=.26,base=True):
    """flat shaft with a Corinthian capital: bell, two rows of leaves, volutes, abacus"""
    h=1.12;w.box(white,u-hw,u+hw,FLOOR-.1,y1-h,-.05,t)
    if base:w.box(white,u-hw-.10,u+hw+.10,FLOOR-.1,FLOOR+.3,-.05,t+.10);w.box(white,u-hw-.05,u+hw+.05,FLOOR+.3,FLOOR+.42,-.05,t+.05)
    b=y1-h;w.box(white,u-hw-.05,u+hw+.05,b-.03,b+.06,-.05,t+.05);w.box(shade,u-hw+.03,u+hw-.03,b+.06,y1-.1,-.05,t-.02)
    for row,(n,y0,hh,cu) in enumerate(((4,b+.06,.42,.12),(3,b+.10,.70,.17))):
        for k in range(n):
            c=u+(k-(n-1)/2)*2*hw/n*(1 if row==0 else 1.12);q=hw/n*.92
            for a,bb in((-1,0),(0,1)):
                e=lambda s,f:(c+s*q*(1 if f<1 else .75),y0+hh*(f if f<1 else .88),t+(.035 if s==0 else -.01)+row*-.012+cu*max(0,f-.55)**1.3*2.2)
                for f0,f1 in((0,.6),(.6,.85),(.85,1.)):w.quad(white,[e(a,f0),e(bb,f0),e(bb,f1),e(a,f1)])
    for s in(-1,1):
        cu,cy,r=u+s*(hw-.02),y1-.27,.155;v=[(cu+np.cos(k*np.pi/4)*r,cy+np.sin(k*np.pi/4)*r) for k in range(8)]
        for k in range(8):a,bb=v[k],v[(k+1)%8];w.tri(white,[(a[0],a[1],t+.10),(bb[0],bb[1],t+.10),(cu,cy,t+.15)]);w.quad(white,[(a[0],a[1],t-.05),(bb[0],bb[1],t-.05),(bb[0],bb[1],t+.10),(a[0],a[1],t+.10)])
    w.box(white,u-hw-.14,u+hw+.14,y1-.12,y1,-.05,t+.16)
def order(w,u0,u1,t=0.,ends=(0,0),parapet=True):
    """architrave, red frieze, modillion cornice, red parapet with a coping"""
    e0,e1=ends;b=lambda m,y0,y1,o:w.box(m,u0-o*e0,u1+o*e1,y0,y1,-.25,t+o)
    b(white,LY,LY+.42,.30);b(white,LY+.42,LY+.54,.38);b(red,LY+.54,LY+.94,.24);b(white,LY+.94,LY+1.16,.36);b(white,LY+1.44,LY+1.72,.98);b(white,LY+1.72,LY+1.90,1.08);b(white,LY+1.90,LY+2.12,.34)
    n=max(1,round((u1-u0)/.62))
    for k in range(n):c=u0+(k+.5)*(u1-u0)/n;w.box(white,c-.13,c+.13,LY+1.16,LY+1.44,0,t+.86)
    w.box(white,u0,u1,LY+1.16,LY+1.44,-.25,t+.34)
    if parapet:w.box(red,u0,u1,LY+2.12,LY+3.25,-.30,t+.06);w.box(white,u0-.05*e0,u1+.05*e1,LY+3.25,LY+3.45,-.42,t+.18)
# ---- corner blocks: four columns in front of three bays, a plain red wall on the outer side
def ring(s,o,y0,y1,base):x0,x1,z0,z1=base;s.box(x0-o,x1+o,y0,y1,z0-o,z1+o)
for zi,(z0,z1) in enumerate(BLOCKS):
    sg=1 if zi==0 else -1;inner,outer=(z0,z1) if sg>0 else (z1,z0);X1=-8.25;cols=[inner+sg*(.65+k*STEP) for k in range(4)];pier=inner+sg*11.03
    a,b=sorted((pier,outer));red.box(BX,-21.5,1.1,YC,a,b,'-y');front=Face((WALL,z0),(0,1));a,b=sorted((inner,pier));red.box(WALL,WALL+.25,1.1,YC,a,b,'-y');white.box(BX-.03,BX+.5,FLOOR-.05,YC,min(pier,pier-sg*.14),max(pier,pier-sg*.14))
    ps.box(BX-.12,WALL+.2,-2.6,1.1,min(inner,outer)-.12,max(inner,outer)+.12);a,b=sorted((inner,pier));gs.box(BX-.18,WALL+.1,1.1,FLOOR,a-.1,b,'-y');white.box(BX-.17,-21.4,1.04,1.26,*sorted((pier,outer+sg*.17)))
    for z in cols:
        for n,(P,N,U,I) in column.items():
            u,inv=np.unique(I,return_inverse=True);q=P[u]+[BX+.62-(FRONT+.78),0,z-(C-2.5*STEP)];S[n].add(q,N[u],U[u] if U is not None else np.zeros((len(u),2)),inv.reshape(-1,3))
    for k in range(3):
        u=(cols[k]+cols[k+1])/2-z0
        if k==1:
            y0,y1=FLOOR,4.15;hw=.78;front.box(white,u-hw-.2,u+hw+.2,y0-.05,y1+.22,-.05,.20);front.box(wood,u-hw,u+hw,y0,y1,0,.23)
            for s in(-1,1):
                for q,r in((.12,.44),(.5,.94)):c=u+s*hw/2;front.box(gold,c-.27,c+.27,y0+(y1-y0)*q,y0+(y1-y0)*r,.2,.245)
        else:window(front,u,0,.72)
        window(front,u,1,.72);window(front,u,2,.72,(9.15,11.0));star(front,u,4.85,.32)
    side=Face((BX,outer),(1,0)) if sg>0 else None
    if side:   # return wall towards Rudaki avenue with one window on each level
        for l in range(3):window(side,2.35,l)
        star(side,2.35,4.75,.34)
    base=(BX,X1,z0,z1);ring(white,.05,YC,YB-.14,base);ring(white,.13,YB-.14,YB,base);red.box(BX,X1,YB,YR+.05,z0,z1,'-y+y');ring(white,.12,YR,YR+.16,base);ring(white,.60,YR+.44,YR+.62,base);ring(white,.70,YR+.62,YR+.9,base);ring(white,.78,YR+.9,YR+1.,base);ring(white,.18,YR+.16,YR+.44,base)
    for k in range(int((z1-z0)/.48)+1):z=z0+((z1-z0)%.48)/2+k*.48;white.box(BX-.48,BX-.1,YR+.19,YR+.42,z-.12,z+.12,'+x+y')
    for k in range(int((X1-BX)/.48)+1):
        x=BX+k*.48;white.box(x-.12,x+.12,YR+.19,YR+.42,z0-.48,z0-.1,'+z+y');white.box(x-.12,x+.12,YR+.19,YR+.42,z1+.1,z1+.48,'-z+y')
    E=.18;pb=(BX+E,X1,z0+E,z1-E);red.box(pb[0],pb[1],YR+.95,15.78,pb[2],pb[3],'-y+y');ring(white,.08,15.72,15.82,pb);ring(white,.2,15.82,15.98,pb);S['roof'].box(pb[0]+.1,pb[1]-.1,15.98,16.0,pb[2]+.1,pb[3]-.1,'-y')
    pc=(cols[0]+cols[3])/2;white.box(BX-.02,BX+.6,YR+1.,16.12,pc-2.25,pc+2.25);white.box(BX-.1,BX+.7,16.12,16.26,pc-2.4,pc+2.4)
# ---- links between the blocks and the centre
for x,z0,z1 in LINKS:order(Face((x,z0),(0,1)),0,z1-z0)
# ---- wing along the avenue
w=Face(A,D);U0=6.06;G0,G1=49.9,60.6
def plain(u):
    for l in range(3):window(w,u,l)
    star(w,u,4.75,.34)
us=[8.3+3.3*k for k in range(13)]+[63.65+3.3*k for k in range(5)]
for u in us:plain(u)
for u in [6.65+3.3*k for k in range(14)]+[62.0+3.3*k for k in range(6)]:pilaster(w,min(u,L-.6))
order(w,U0-.3,G0,ends=(0,0));order(w,G1,L,ends=(0,1));red.obox(A+D*U0,A+D*L,11.,14.2,-.25,0.)
# entrance in the middle: two broad piers, a deep bay with the door
t=1.0;order(w,G0,G1,t=t,ends=(1,1))
for a,b in((50.3,52.9),(57.6,60.2)):
    w.box(white,a,b,FLOOR-.1,LY,-.05,t);w.box(white,a-.1,b+.1,FLOOR-.1,FLOOR+.35,-.05,t+.1);w.box(ps,a-.15,b+.15,-2.6,1.1,-.05,t+.15);w.box(white,a-.12,b+.12,LY-.3,LY,-.05,t+.12);w.box(white,a-.06,b+.06,LY-1.1,LY-1.,-.05,t+.06)
for u in(54.1,56.4):
    window(w,u,1);window(w,u,2)
u=55.25;w.box(white,u-1.15,u+1.15,FLOOR-.05,4.5,-.05,.22);w.box(wood,u-.85,u+.85,FLOOR,4.15,0,.25);w.box(white,u-1.5,u+1.5,4.5,4.7,-.05,.5)
for k in range(5):y=1.1-k*.19;w.box(S['warmSteps'],52.95,57.55,-2.6,y,0,.5+.34*(k+1))
w.box(ps,U0-.5,L+.1,-2.6,1.1,-.3,.14);w.box(white,U0,L+.1,1.04,1.24,-.05,.2)
for u in us:w.box(S['dark'],u-.5,u+.5,.12,.62,0,.16)
out=[];joinery=0
for m in src.j['meshes']:
    p=m['primitives'][0];n=src.j['materials'][p['material']]['name'];Q,N,U,I=keep[n];u,inv=np.unique(I,return_inverse=True);P_=[Q[u]];ns=[N[u]];uv=[U[u]] if U is not None else None;ix=[inv.reshape(-1,3)];d=S[n].done()
    if d:
        P_.append(d[0]);ns.append(d[1]);ix.append(d[3]+len(u))
        if uv is not None:uv.append(d[2])
    if sum(len(i) for i in ix):out.append((m['name'],p['material'],np.concatenate(P_),np.concatenate(ns),np.concatenate(uv) if uv is not None else None,np.concatenate(ix)))
write(sys.argv[2],src,out)
for name,_,P,_,_,I in out:
    if name.endswith('glassFrame'):
        c=components(P,I);s=0
        for k in np.unique(c):v=np.unique(I[c==k]);a,b=P[v].min(0),P[v].max(0);d=b-a;s+=2<=d[1]<=2.55 and max(d[0],d[2])<.13 and (a[0]+b[0])/2<-16
        print('frame signature for src/rudaki42Facade.ts: vertices',len(P),'indices',len(I)*3,'parts',len(np.unique(c)),'front mullions',s)
print({n.replace('old_parliament_',''):len(i) for n,_,_,_,_,i in out},sum(len(i) for *_,i in out),'triangles')
