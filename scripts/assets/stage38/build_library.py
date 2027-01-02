"""Stage 38: National Library of Tajikistan (OSM way 528417503) after photographs of November 2025 - April 2026.
Ends, depth and the rear drum follow the OSM outline. Bays, storeys, the concave front, portal, corner turrets and lanterns come from a joint camera fit of three
photographs (listed in PHOTO_SOURCES37.md), the same heights were read from each of them within 0.3 m. Terrace, flights, cascades and ornament follow a
close-up of the entrance. No photograph shows the rear: it repeats the storeys without ornament. Estimates, not a survey.
Local frame: s metres from the axis, Z metres behind the front of the wings (world z 50.8), heights above the forecourt (world y -7.45).
Usage: python3 build_library.py <any glb, only its container is reused> <out.glb>"""
import sys,os,math,numpy as np
HERE=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[os.path.join(HERE,'..','stage37'),HERE]
from glbkit import GLB,Soup,write
import library_textures as T
from parliament_textures import jpg,png,enc,orm
POS=np.array([-148.544,-9.311,100.443]);AX=-149.1;FZ=50.8;G=-7.45
TILE=dict(stone=(3.8,3.72),white=(3.,3.),cream=(3.,3.),grey=(1.8,1.8),step=(1.8,1.8),tile=(1.2,1.2),lawn=(3.,3.),bloom=(1.,1.),portal=(4.4,7.4))
MATS=('stone','white','cream','grey','panes','portal','step','tile','lawn','bloom','dome','sign','lattice','soffit','roof','dark','bronze','plaque','lamp','bulb','pole','red','flagwhite','green')
S={k:Soup(1.) for k in MATS}
def poly(m,P,n,uv=None):
    """convex polygon; n one normal or one per vertex"""
    P=np.array(P,float);n=np.array(n,float);n=np.tile(n,(len(P),1)) if n.ndim==1 else n;n=n/np.linalg.norm(n,axis=1,keepdims=True);a=n.mean(0);g=np.zeros(3)
    for i in range(1,len(P)-1):g+=np.cross(P[i]-P[0],P[i+1]-P[0])
    if uv is None:
        t=TILE.get(m,(3.,3.));h=np.array([a[2],0,-a[0]]);l=np.linalg.norm(h);uv=np.c_[P@(h/l)/t[0],-P[:,1]/t[1]] if l>.3 else P[:,[0,2]]/t[0]
    S[m].add(P,n,np.array(uv,float),[[0,i,i+1] if g@a>0 else [0,i+1,i] for i in range(1,len(P)-1)])
class Wall:
    """vertical plane from a to b (s,Z); u from a, o outwards; na, nb: normals at the ends of a facet of a curved wall"""
    def __init__(s,a,b,out,na=None,nb=None):
        s.a=np.array(a,float);d=np.array(b,float)-s.a;s.L=float(np.hypot(*d));s.d=d/s.L;s.n=np.array([-s.d[1],s.d[0]]);s.n*=1 if s.n@np.array(out,float)>0 else -1;s.na=s.n if na is None else np.array(na,float);s.nb=s.n if nb is None else np.array(nb,float)
    def at(s,u,y,o=0.):p=s.a+s.d*u+s.n*o;return(p[0],y,p[1])
    def pt(s,u,o=0.):return s.a+s.d*u+s.n*o
    def N(s,u=0,y=0,o=1):q=s.d*u+s.n*o;return(q[0],y,q[1])
    def nn(s,us):q=np.array([s.na+(s.nb-s.na)*min(1,max(0,u/s.L)) for u in us]);return np.c_[q[:,0],np.zeros(len(q)),q[:,1]]
    def quad(s,m,u0,u1,y0,y1,o=0.,uv=None):
        if u1-u0<1e-3 or y1-y0<1e-3:return
        poly(m,[s.at(u0,y0,o),s.at(u1,y0,o),s.at(u1,y1,o),s.at(u0,y1,o)],s.nn((u0,u1,u1,u0)),uv)
    def box(s,m,u0,u1,y0,y1,o0,o1,skip=''):
        s.quad(m,u0,u1,y0,y1,o1)
        if 'l' not in skip:poly(m,[s.at(u0,y0,o0),s.at(u0,y0,o1),s.at(u0,y1,o1),s.at(u0,y1,o0)],s.N(-1,0,0))
        if 'r' not in skip:poly(m,[s.at(u1,y0,o0),s.at(u1,y0,o1),s.at(u1,y1,o1),s.at(u1,y1,o0)],s.N(1,0,0))
        if 't' not in skip:poly(m,[s.at(u0,y1,o0),s.at(u1,y1,o0),s.at(u1,y1,o1),s.at(u0,y1,o1)],(0,1,0))
        if 'b' not in skip:poly(m,[s.at(u0,y0,o0),s.at(u1,y0,o0),s.at(u1,y0,o1),s.at(u0,y0,o1)],(0,-1,0))
    def shape(s,m,pts,o,uv=None):poly(m,[s.at(u,y,o) for u,y in pts],s.nn([u for u,_ in pts]),uv)
def lathe(m,x,z,prof,n=16,hard=40,rot=0.,a0=0.,a1=2*math.pi,uv=None,flat=False):
    """profile [(r,y)] bottom to top"""
    th=np.linspace(a0,a1,n+1)+rot;c,si=np.cos(th),np.sin(th);pr=np.array(prof,float);d=np.diff(pr,axis=0);nr=np.stack([d[:,1],-d[:,0]],1);nr/=np.linalg.norm(nr,axis=1,keepdims=True);ang=np.degrees(np.arctan2(d[:,1],d[:,0]));t=TILE.get(m,(3.,3.));R=pr[:,0].max()
    if flat:
        for k in range(len(d)):
            for i in range(n):a=(th[i]+th[i+1])/2;q=[(x+r*math.cos(t_),y,z+r*math.sin(t_)) for r,y,t_ in((*pr[k],th[i]),(*pr[k],th[i+1]),(*pr[k+1],th[i+1]),(*pr[k+1],th[i]))];poly(m,q[:3] if pr[k+1,0]<1e-6 else q,(nr[k,0]*math.cos(a),nr[k,1],nr[k,0]*math.sin(a)))
        return
    for k in range(len(d)):
        A=[]
        for e,j in((0,k-1),(1,k+1)):
            q=nr[k]
            if 0<=j<len(d) and abs((ang[j]-ang[k]+180)%360-180)<hard:q=nr[k]+nr[j];q=q/np.linalg.norm(q)
            r,y=pr[k+e];U=np.stack([(th-rot)*R/t[0],np.full(n+1,-y/t[1])],1) if uv is None else np.stack([(th-rot)/(2*math.pi)*uv[0],np.full(n+1,1-(y-pr[0,1])/(pr[-1,1]-pr[0,1]))],1);A.append((np.stack([x+r*c,np.full(n+1,y),z+r*si],1),np.stack([q[0]*c,np.full(n+1,q[1]),q[0]*si],1),U))
        i=np.arange(n);I=np.r_[np.stack([i,i+n+2,i+1],1),np.stack([i,i+n+1,i+n+2],1)];P=np.r_[A[0][0],A[1][0]];N=np.r_[A[0][1],A[1][1]];g=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);f=(g*N[I[:,0]]).sum();I=I[np.linalg.norm(g,axis=1)>1e-7]
        S[m].add(P,N,np.r_[A[0][2],A[1][2]],I if f>0 else I[:,::-1])
def triang(P):
    """ear clipping of a simple polygon"""
    A=sum(P[i][0]*P[(i+1)%len(P)][1]-P[(i+1)%len(P)][0]*P[i][1] for i in range(len(P)));V=list(range(len(P)));V=V if A>0 else V[::-1];o=[];cr=lambda a,b,c:(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    while len(V)>3:
        for k in range(len(V)):
            a,b,c=V[k-1],V[k],V[(k+1)%len(V)]
            if cr(P[a],P[b],P[c])<=1e-9 or any(cr(P[a],P[b],P[q])>=-1e-9 and cr(P[b],P[c],P[q])>=-1e-9 and cr(P[c],P[a],P[q])>=-1e-9 for q in V if q not in(a,b,c)):continue
            o.append((a,b,c));V.pop(k);break
        else:raise SystemExit('polygon')
    return o+[tuple(V)]
def cap(m,P,y,up=1):
    P=[tuple(map(float,p)) for p in P]
    for t in triang(P):poly(m,[(P[i][0],y,P[i][1]) for i in t],(0,up,0))
def offset(path,o):
    n=len(path);out=[]
    for i in range(n+1):
        a=path[i-1] if i else None;b=path[i] if i<n else None
        if a is None:out.append(b.a+b.n*o)
        elif b is None:out.append(a.a+a.d*a.L+a.n*o)
        else:m=a.n+b.n;k=m@a.n;out.append(b.a+m/k*o if k>.25 else b.a+b.n*o)
    return out
def sweep(path,prof,mat='cream'):
    R=[offset(path,o) for o,_ in prof]
    for i,w in enumerate(path):
        for k in range(len(prof)-1):
            a,b,c,d=R[k][i],R[k][i+1],R[k+1][i+1],R[k+1][i];(o0,y0),(o1,y1)=prof[k],prof[k+1]
            if abs(y1-y0)+abs(o1-o0)<1e-6:continue
            l=math.hypot(y1-y0,o1-o0);f=(y1-y0)/l;v=-(o1-o0)/l;n=[(q[0]*f,v,q[1]*f) for q in(w.na,w.nb,w.nb,w.na)];t=TILE.get(mat,(3.,3.));u=w.L/t[0];poly(mat,[(a[0],y0,a[1]),(b[0],y0,b[1]),(c[0],y1,c[1]),(d[0],y1,d[1])],n,[(i*.37,-y0/t[1]),(i*.37+u,-y0/t[1]),(i*.37+u,-y0/t[1]-l/t[1]),(i*.37,-y0/t[1]-l/t[1])])
# ---- openings
ARC=lambda c,y,r,a0,a1,n:[(c+r*math.cos(t),y+r*math.sin(t)) for t in np.linspace(a0,a1,n+1)]
class Hole:
    """kind: cell of the window atlas, c centre, hw half width, y0 base, ys spring (None: square head), yt top"""
    def __init__(s,kind,i,c,hw,y0,yt,round_=False,seg=12,rec=.3):
        s.kind,s.i,s.c,s.hw,s.y0,s.yt,s.rec=kind,i,c,hw,y0,yt,rec;s.round=round_
        if kind=='port':s.head=ARC(c,y0+hw,hw,math.pi,0,seg);s.foot=ARC(c,y0+hw,hw,math.pi,2*math.pi,seg)
        elif round_:s.head=ARC(c,yt-hw,hw,math.pi,0,seg);s.foot=[(c-hw,y0),(c+hw,y0)]
        else:s.head=[(c-hw,yt),(c+hw,yt)];s.foot=[(c-hw,y0),(c+hw,y0)]
def pierce(w,m,u0,u1,y0,y1,holes,o=0.):
    e=u0
    for h in sorted(holes,key=lambda h:h.c):
        w.quad(m,e,h.c-h.hw,y0,y1,o);e=h.c+h.hw
        for L,y in((h.head,y1),(h.foot,y0)):
            for(a,p),(b,q) in zip(L,L[1:]):
                if b-a>1e-6 and max(abs(p-y),abs(q-y))>1e-4:w.shape(m,[(a,p),(b,q),(b,y),(a,y)],o)
        ring=h.foot+([(h.c+h.hw,h.yt-h.hw)] if h.round and h.kind!='port' else [])+h.head[::-1]+[h.foot[0]]
        for(a,p),(b,q) in zip(ring,ring[1:]):
            l=math.hypot(b-a,q-p)
            if l<1e-6:continue
            n=w.N(-(q-p)/l,(b-a)/l,0);poly('white',[w.at(a,p,o-h.rec),w.at(b,q,o-h.rec),w.at(b,q,o),w.at(a,p,o)],n)
        x0,v0,x1,v1=T.uvbox(h.kind,h.i);P=[p for k,p in enumerate(ring[:-1]) if k==0 or math.dist(p,ring[k-1])>1e-6];w.shape('panes',P,o-h.rec,[(x0+(x1-x0)*(u-h.c+h.hw)/(2*h.hw),v1-(v1-v0)*(y-h.y0)/(h.yt-h.y0)) for u,y in P])
    w.quad(m,e,u1,y0,y1,o)
def ring(w,m,c,y,r0,r1,o0,o1,n=12,a0=0.,a1=math.pi,inner=True):
    for a,b in zip(np.linspace(a0,a1,n+1),np.linspace(a0,a1,n+1)[1:]):
        p=lambda r,t,o:w.at(c+r*math.cos(t),y+r*math.sin(t),o);f=lambda t,k:w.N(k*math.cos(t),k*math.sin(t),0);poly(m,[p(r0,a,o1),p(r1,a,o1),p(r1,b,o1),p(r0,b,o1)],w.N(0,0,1));poly(m,[p(r1,a,o0),p(r1,b,o0),p(r1,b,o1),p(r1,a,o1)],[f(a,1),f(b,1),f(b,1),f(a,1)])
        if inner:poly(m,[p(r0,a,o0),p(r0,b,o0),p(r0,b,o1),p(r0,a,o1)],[f(a,-1),f(b,-1),f(b,-1),f(a,-1)])
def sill(w,h,e=.28,o=0.):w.box('white',h.c-h.hw-e,h.c+h.hw+e,h.y0-.13,h.y0,o,o+.24);w.box('white',h.c-h.hw-e+.1,h.c+h.hw+e-.1,h.y0-.27,h.y0-.13,o,o+.14,'t')
def frame(w,h,t=.17,d=.1,o=0.,low=True):
    """moulded white surround in two steps"""
    for q,k in((t,d),(t*.45,d*1.7)):
        ys=h.yt-h.hw if h.round else h.yt
        for a,b in((h.c-h.hw-q,h.c-h.hw),(h.c+h.hw,h.c+h.hw+q)):w.box('white',a,b,h.y0,ys,o,o+k,'tb')
        if h.round:ring(w,'white',h.c,ys,h.hw,h.hw+q,o,o+k,inner=False,n=len(h.head)-1)
        else:w.box('white',h.c-h.hw-q,h.c+h.hw+q,h.yt,h.yt+q,o,o+k,'b')
    if h.round:
        w.box('white',h.c-.09,h.c+.09,h.yt-.04,h.yt+t+.12,o,o+d*2.4)
        if h.hw<1:[w.box('white',h.c+k*(h.hw+t/2)-t*.72,h.c+k*(h.hw+t/2)+t*.72,ys-.1,ys,o,o+d*2.1) for k in(-1,1)]
    if low:sill(w,h,o=o)
def big(w,c,i):
    h=Hole('big',i,c,1.75,11.2,15.5,True,18,.42);frame(w,h,.26,.12);o=-.42
    for k in(-1,1):a,b=sorted((c+k*.72,c+k*1.03));w.box('white',a,b,11.2,13.6,o,.02,'tb');w.box('white',a-.04,b+.04,13.45,13.62,o,.07);a,b=sorted((c+k*1.72,c+k*2.14));w.box('white',a,b,13.6,13.78,0,.24)
    ring(w,'white',c,13.6,.72,1.03,o,.02,14);return h
def triple(w,c,i,y0=6.35,y1=9.45,kind='triple'):
    h=Hole(kind,i,c,1.8,y0,y1,rec=.34);frame(w,h,.2,.1,low=kind=='triple')
    for k in(-1,1):a,b=sorted((c+k*.77,c+k*1.07));w.box('white',a,b,y0,y1,-.34,.0,'tb')
    return h
def rect(w,c,i,y0,y1=None,hw=.65,kind='rect',plain=False):
    h=Hole(kind,i,c,hw,y0,y1 or y0+2.38,kind in('arch','tall'),10)
    if not plain:frame(w,h)
    else:sill(w,h,.12)
    return h
def port(w,c,y=45.2):h=Hole('port',0,c,.6,y-.6,y+.6,seg=8,rec=.25);ring(w,'grey',c,y,.6,.74,0,.06,16,0,2*math.pi,False);return h
def strip(w,c,y0,y1,hw=.4):w.box('stone',c-hw,c+hw,y0,y1,0,.09,'b');w.box('grey',c-hw-.05,c+hw+.05,y1-.3,y1,0,.15,'t')
# ---- profiles
BAND=[(0,16.55),(.10,16.6),(.10,17.3),(.22,17.36),(.22,17.5),(.42,17.66),(.5,17.7),(.5,17.85),(0,17.92)]
WCOR=[(0,32.6),(.10,32.65),(.10,33.0),(.25,33.08),(.25,33.3),(.55,33.55),(.72,33.72),(.72,34.05),(.80,34.08),(.80,34.2),(-.5,34.22),(-.5,33.1)]
UCOR=[(0,47.0),(.12,47.06),(.12,47.5),(.28,47.58),(.28,47.9),(.62,48.3),(.85,48.55),(.85,48.95),(.95,49.0),(.95,49.2),(-.6,49.24),(-.6,47.9)]
STR=[(0,42.15),(.14,42.2),(.14,42.42),(.24,42.5),(.24,42.66),(0,42.72)]
turn=lambda prof,r:[(r+o,y) for o,y in prof]
SLAB=[(-.35,4.6),(0,4.62),(0,4.95),(.10,5.02),(.10,5.28),(.28,5.42),(.28,5.6)]
# ---- plan
P1=np.array([34.6,0.]);P2=np.array([25.4,8.7]);TC=np.array([23.6,9.2]);TR=1.7;S0=np.array([23.9,7.95]);S1=np.array([48.9,32.8]);J=np.array([9.5,17.8]);DC=np.array([0.,26.1]);DR=12.6
mir=lambda p,sg:np.array([sg*p[0],p[1]])
def arcpath(a,b,sag,cuts,side):
    """facets on the arc through a and b; sag metres towards `side`; cuts: positions along the chord"""
    a,b=np.array(a),np.array(b);d=b-a;L=np.hypot(*d);d=d/L;n=np.array([-d[1],d[0]]);n*=1 if n@np.array(side,float)>0 else -1;R=(L*L/4+sag*sag)/(2*sag);c=a+d*L/2-n*(R-sag);P=[a+d*u+n*(math.sqrt(R*R-(u-L/2)**2)-(R-sag)) for u in cuts];return P,c
def bust(x,z,yaw,seed):
    """bronze head of a poet with a turban on a stone pedestal with a gilt plate"""
    r=np.random.default_rng(seed);f=np.array([math.sin(yaw),math.cos(yaw)]);b=5.6;q=dict(rot=-yaw+math.pi/4,flat=True);lathe('grey',x,z,[(.56,b),(.56,b+.12),(.47,b+.16),(.44,b+1.2),(.56,b+1.28),(.60,b+1.38),(0,b+1.38)],4,**q);w=Wall(np.array([x,z])+f*.335-np.array([f[1],-f[0]])*.2,np.array([x,z])+f*.335+np.array([f[1],-f[0]])*.2,f);w.quad('plaque',0,w.L,b+.35,b+1.0,.01)
    y=b+1.38;k=r.uniform(.95,1.08)
    def blob(c,rad,n=10,m=6):
        a=np.linspace(-math.pi/2,math.pi/2,m+1);t=np.linspace(0,2*math.pi,n+1);P=[];N=[]
        for i in a:
            for j in t:v=np.array([math.cos(i)*math.cos(j),math.sin(i),math.cos(i)*math.sin(j)]);l=v*np.array(rad);g=v/np.array(rad);w_=lambda q:(q[0]*f[1]+q[2]*f[0],q[1],-q[0]*f[0]+q[2]*f[1]);p=w_(l+np.array(c));P.append((x+p[0],y+p[1],z+p[2]));N.append(w_(g/np.linalg.norm(g)))
        I=[q for i in range(m) for j in range(n) for q in((i*(n+1)+j,(i+1)*(n+1)+j,(i+1)*(n+1)+j+1),(i*(n+1)+j,(i+1)*(n+1)+j+1,i*(n+1)+j+1))];I=np.array(I);P=np.array(P);N=np.array(N);g=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);I=I[np.linalg.norm(g,axis=1)>1e-7];g=g[np.linalg.norm(g,axis=1)>1e-7];S['bronze'].add(P,N,np.zeros((len(P),2)),I if (g*N[I[:,0]]).sum()>0 else I[:,::-1])
    blob((0,.22,-.02),(.47*k,.28,.24));blob((0,.50,.0),(.15,.22,.15),8,4);blob((0,.80,.05),(.185,.25,.215));blob((0,.62,.17),(.12,.17*k,.10),8,4);blob((0,.93,.0),(.245*k,.14,.26));blob((0,.79,.27),(.035,.07,.05),6,4)
def urn(x,z,y,k=1.):lathe('grey',x,z,[(.07*k,y),(.05*k,y+.07*k),(.15*k,y+.2*k),(.16*k,y+.28*k),(.10*k,y+.34*k),(.17*k,y+.40*k),(0,y+.40*k)],8)
BAL=[(.10,.16),(.10,.22),(.055,.27),(.105,.42),(.085,.55),(.045,.78),(.085,.84),(.085,.9)]
def rail(path,y=5.6,o=-.18,posts=2.95,urns=True):
    """turned balusters between posts along consecutive walls"""
    for w in path:
        n=max(1,round(w.L/posts));p=w.L/n;w.box('grey',0,w.L,y,y+.16,o-.15,o+.15);w.box('grey',0,w.L,y+.9,y+1.05,o-.16,o+.16)
        for i in range(n):
            a,b=i*p,(i+1)*p;w.box('grey',a-.17,a+.17,y,y+1.12,o-.2,o+.2)
            if urns and i%2==0:urn(*w.pt(a,o),y+1.12)
            m=max(1,round((b-a-.4)/.34))
            for j in range(m):q=w.pt(a+.2+(j+.5)*(b-a-.4)/m,o);lathe('grey',q[0],q[1],[(r,y+h) for r,h in BAL],6,hard=70)
        w.box('grey',w.L-.17,w.L+.17,y,y+1.12,o-.2,o+.2)
def column(x,z,y0,y1,r=.6,ped=1.5,n=18,ang=0.):
    b=y0
    if ped:q=dict(rot=ang+math.pi/4,flat=True);k=r*1.42*math.sqrt(2);lathe('stone',x,z,[(k*1.1,b),(k*1.1,b+.22),(k,b+.28),(k,b+ped-.28),(k*1.1,b+ped-.2),(k*1.1,b+ped)],4,**q);cap('stone',[(x+k*1.1*math.cos(ang+math.pi/4+i*math.pi/2),z+k*1.1*math.sin(ang+math.pi/4+i*math.pi/2)) for i in range(4)],b+ped);b+=ped
    lathe('grey',x,z,[(r*1.28,b),(r*1.28,b+.14*r/.6),(r*1.12,b+.22*r/.6),(r*1.16,b+.30*r/.6),(r,b+.38*r/.6)],n);lathe('stone',x,z,[(r,b+.38*r/.6),(r*.99,b+(y1-b)*.35),(r*.88,y1-.95*r/.6)],n);r1=r*.88;t=r/.6
    lathe('grey',x,z,[(r1,y1-.95*t),(r1*1.12,y1-.92*t),(r1*1.12,y1-.82*t),(r1,y1-.78*t),(r1,y1-.45*t),(r1*1.4,y1-.2*t),(r1*1.45,y1-.16*t)],n,hard=35);lathe('grey',x,z,[(r1*1.5*1.3,y1-.16*t),(r1*1.5*1.3,y1)],4,rot=ang+math.pi/4,flat=True)
# ---- the two symmetrical halves
LOW=-3.2
def half(sg):
    q=lambda p:mir(p,sg);front=Wall(q((77.4,0)),q(P1),(0,-1));cham=Wall(q(P1),q(P2),(-sg,-1));end=Wall(q((77.4,32.8)),q((77.4,0)),(sg,0))
    def facade(w,cs,k0):
        A=[triple(w,c,(k0+i)%2) for i,c in enumerate(cs)];pierce(w,'stone',0,w.L,5.6,10.5,A);pierce(w,'stone',0,w.L,10.5,16.7,[big(w,c,(k0+i)%2) for i,c in enumerate(cs)])
        for y0,y1,r in((17.85,22.2,18.5),(22.2,27.5,23.75)):pierce(w,'stone',0,w.L,y0,y1,[rect(w,c+e,(3*i+(e>0)+int(r)+k0)%4,r) for i,c in enumerate(cs) for e in(-1.26,1.26)])
        pierce(w,'stone',0,w.L,27.5,32.7,[rect(w,c+e,(i+(e>0))%2,29.,31.3,kind='arch') for i,c in enumerate(cs) for e in(-1.26,1.26)])
        pierce(w,'stone',0,w.L,LOW,4.7,[triple(w,c,0,.35,4.15,'ground') for c in cs])
    p=5.94;cf=[.75+p*(i+.5) for i in range(7)];cc=[3.25,9.35];facade(front,cf,0);facade(cham,cc,1)
    for w,js in((front,[.42]+[.75+p*i for i in range(1,7)]+[front.L-.42]),(cham,[.35,6.3,12.25])):
        for j in js:strip(w,j,5.6,16.55);strip(w,j,17.9,32.6)
    sweep([end,front,cham],BAND);sweep([Wall(q((49.,32.8)),q((77.4,32.8)),(0,1)),end,front,cham],WCOR)
    # end wall: a glazed stair bay of three lights in the middle, two window columns beside it, as on the 2014 photo from the park
    w=end;L=w.L;m=L/2;lights=[m-2.35,m,m+2.35];wc=[m+5.6,m+8.1]
    for a,b,y0,y1,k,i in((LOW,4.9,.4,3.9,'rect',1),(4.9,10.5,6.3,9.5,'rect',2),(10.5,16.7,11.2,15.7,'tall',0),(17.85,22.2,18.5,20.95,'rect',0),(22.2,27.5,23.75,26.2,'rect',3),(27.5,32.7,29.,31.45,'rect',1)):
        H=[Hole(k,i,c,.62 if k=='tall' else .65,y0,y1,k=='tall') for c in wc];[frame(w,h) for h in H];g=[Hole('triple' if y1-y0>3 else 'rect',(j+i)%2,c,.95,y0-.1,y1+.35) for j,c in enumerate(lights)];pierce(w,'stone',0,L,a,b,H+g)
    w.quad('stone',0,L,16.6,17.9)
    for c in(m-3.65,m-1.175,m+1.175,m+3.65):w.box('stone',c-.16,c+.16,0,32.6,0,.16)
    for c in(.5,m-4.6,m+4.6,m+10.2,L-.5):strip(w,c,0,16.55);strip(w,c,17.9,32.6)
    c=q((73.6,16.4));lathe('cream',c[0],c[1],[(3.6,33.1),(3.6,35.3),(3.85,35.4),(3.85,35.7),(3.45,35.8)],28);t=np.linspace(0,math.pi/2,9);lathe('dome',c[0],c[1],[(3.4*math.cos(a)+(.02 if a>1.5 else 0),35.75+2.7*math.sin(a)) for a in t],32,hard=60,uv=(4,));lathe('cream',c[0],c[1],[(.25,38.4),(.3,38.7),(.08,39.0),(0,39.9)],8)
    # rear wall of the wing and roof
    back=Wall(q((48.9,32.8)),q((77.4,32.8)),(0,1));cb=[3.2+i*5.5 for i in range(5)]
    for a,b,y in((LOW,5.,1.2),(5.,10.5,6.7),(10.5,16.9,12.2),(16.9,22.2,18.5),(22.2,27.5,23.75),(27.5,32.7,29.)):pierce(back,'stone',0,back.L,a,b,[rect(back,c+e,i%4,y,plain=True) for i,c in enumerate(cb) for e in(-1.26,1.26)])
    cap('roof',[q((77.,.4)),q((34.7,.4)),q((25.6,9.)),q(S0),q((48.9,32.9)),q((77.,32.4))],33.15)
    # side face of the high block with lantern
    sd=Wall(q(S0),q(S1),(sg,-1));hs=[port(sd,u) for u in(4.4,7.5,10.6,13.5,28.4,31.3)];sd.quad('stone',0,sd.L,33.,42.3);pierce(sd,'stone',0,sd.L,42.3,47.1,hs);sweep([sd],UCOR);sweep([sd],STR)
    for i in range(16):
        u=1.9+i*2.15
        if u<sd.L-.3 and abs(u-19.5)>2.6:sd.box('stone',u-.28,u+.28,33.,42.15,0,.13,'b')
    c=sd.pt(19.5);lathe('portal',c[0],c[1],[(2.05,33.1),(2.05,42.5)],24);lathe('soffit',c[0],c[1],[(0,42.47),(2.5,42.5)],24)
    for i in range(12):a=i/12*2*math.pi;lathe('white',c[0]+2.06*math.cos(a),c[1]+2.06*math.sin(a),[(.07,33.1),(.07,42.5)],4)
    lathe('stone',c[0],c[1],[(2.5,42.5),(2.5,47.1)],28);lathe('cream',c[0],c[1],turn(UCOR[:10],2.5)+[(2.75,49.24)],32,hard=30);lathe('cream',c[0],c[1],[(2.75,49.2),(2.75,49.6),(2.6,49.7),(2.6,51.6),(2.8,51.7),(2.8,52.0),(2.55,52.1)],28);lathe('dome',c[0],c[1],[(2.52*math.cos(a)+(.02 if a>1.5 else 0),52.05+2.15*math.sin(a)) for a in t],32,hard=60,uv=(4,));lathe('cream',c[0],c[1],[(.2,54.1),(.24,54.35),(.06,54.6),(0,55.2)],8)
    # rounded corner
    c=q(TC);lathe('stone',c[0],c[1],[(TR,LOW),(TR,47.1)],28);lathe('cream',c[0],c[1],turn(BAND,TR),28,hard=30);lathe('cream',c[0],c[1],turn(STR,TR),28,hard=30);lathe('cream',c[0],c[1],turn(UCOR[:10],TR)+[(TR+.5,49.25),(0,49.85)],28,hard=30)
    # concave front
    wc=[3.3,6.5,9.7,12.95,16.15];ch=float(np.hypot(*(J-S0)));P,cen=arcpath(S0,J,1.9,[0,1.7,4.9,8.1,11.32,14.55,ch],(1,1));nr=lambda p:(cen-p)/np.hypot(*(cen-p));W=[Wall(q(a),q(b),q((-1,-1)),q(nr(a)),q(nr(b))) for a,b in zip(P,P[1:])];pos=[1.6,1.6,1.6,1.62,1.6]
    for i,w in enumerate(W):
        H=lambda f:[f(w,w.L*((wc[i-1]-[0,1.7,4.9,8.1,11.32,14.55][i])/([0,1.7,4.9,8.1,11.32,14.55,ch][i+1]-[0,1.7,4.9,8.1,11.32,14.55][i])))] if i else []
        pierce(w,'stone',0,w.L,5.6,10.3,H(lambda w,c:rect(w,c,1,6.5,9.3)));pierce(w,'stone',0,w.L,10.3,16.7,H(lambda w,c:rect(w,c,0,11.2,15.75,.62,'tall')))
        for k,(y0,y1,y) in enumerate(((17.85,21.9,18.35),(21.9,27.1,23.5),(27.1,32.3,28.65),(32.3,37.5,33.8))):pierce(w,'stone',0,w.L,y0,y1,H(lambda w,c:rect(w,c,(i*3+k)%4,y)))
        pierce(w,'stone',0,w.L,37.5,42.3,H(lambda w,c:rect(w,c,i%2,38.95,41.25,kind='arch')));pierce(w,'stone',0,w.L,42.3,47.1,H(lambda w,c:port(w,c)))
        if i:w.box('stone',-.12,.12,5.6,16.55,0,.07,'tb');w.box('stone',-.12,.12,17.9,42.15,0,.07,'tb')
    # rounded pier beside the portal
    c=q((8.5,16.9));lathe('stone',c[0],c[1],[(1.65,4.),(1.65,42.3)],28);lathe('cream',c[0],c[1],turn(BAND,1.65),28,hard=30);lathe('cream',c[0],c[1],turn(STR,1.65),28,hard=30)
    return W,sd
WL,SL=half(-1);WR,SR=half(1)
# ---- portal drum
dp=lambda t,r=DR:np.array([r*math.sin(t),DC[1]-r*math.cos(t)]);rad=math.radians
def drum(a,r=DR):
    a=[rad(t) for t in a];return[Wall(dp(s,r),dp(t,r),dp((s+t)/2,r)-DC,(math.sin(s),-math.cos(s)),(math.sin(t),-math.cos(t))) for s,t in zip(a,a[1:])]
TJ=math.degrees(math.atan2(J[0],DC[1]-J[1]));D=drum([-TJ,-46.2,-30.8,-15.4,0,15.4,30.8,46.2,TJ])
for i,w in enumerate(D):pierce(w,'stone',0,w.L,42.3,47.1,[port(w,w.L/2)] if 0<i<7 else [])
whole=WL+D+[Wall(w.a+w.d*w.L,w.a,w.n,w.nb,w.na) for w in WR[::-1]];sweep(whole,UCOR);sweep(whole,STR)
for W in(WL,WR):sweep(W,BAND)
fine=drum(np.linspace(-35,35,11))
for w in fine:
    w.quad('portal',0,w.L,38.2,42.2,-.22,[(0,0),(.35,0),(.35,-.5),(0,-.5)]);w.box('white',-.07,.07,38.2,42.2,-.25,.02,'tb');poly('soffit',[w.at(0,42.2,-.3),w.at(w.L,42.2,-.3),w.at(w.L,42.2,0),w.at(0,42.2,0)],(0,-1,0));poly('white',[w.at(0,38.2,-.3),w.at(w.L,38.2,-.3),w.at(w.L,38.2,0),w.at(0,38.2,0)],(0,1,0));w.quad('stone',0,w.L,36.4,38.0);w.quad('white',0,w.L,38.0,38.2,.06);poly('white',[w.at(0,38.0,0),w.at(w.L,38.0,0),w.at(w.L,38.0,.06),w.at(0,38.0,.06)],(0,-1,0))
sweep(fine,BAND);GZ=18.;arc=[tuple(w.a) for w in fine]+[tuple(fine[-1].pt(fine[-1].L))];hall=arc+[(arc[-1][0],GZ),(arc[0][0],GZ)]
cap('soffit',hall,36.4,-1);cap('soffit',hall,16.56,-1);cap('grey',hall,17.86)
for w,(u0,u1) in zip(drum(np.linspace(-27,27,9)),zip(np.linspace(0,1,9),np.linspace(0,1,9)[1:])):w.quad('sign',0,w.L,16.6,17.31,.125,[(1-u0,1),(1-u1,1),(1-u1,0),(1-u0,0)])
gl=Wall((-7.2,GZ),(7.2,GZ),(0,-1))
for y0,y1 in((5.6,16.56),(17.86,36.4)):gl.quad('portal',0,gl.L,y0,y1)
gl.box('lattice',1.,gl.L-1.,9.3,10.5,0,.35);gl.box('dark',4.6,9.8,5.6,9.3,0,.06);[gl.box('pole',u-.04,u+.04,5.6,9.25,0,.14) for u in(4.6,5.9,7.15,7.25,8.5,9.8)]
for sg in(-1,1):Wall(mir((7.2,15.),sg),mir((7.2,18.),sg),(-sg,0)).quad('stone',0,3.,5.6,36.4)
for t in(-27.,-14.1,14.1,27.):
    p=dp(rad(t),DR-.72);column(p[0],p[1],5.6,16.56,ang=rad(t));column(p[0],p[1],17.86,36.4,ang=rad(t),ped=2.0)
# ---- rear of the high block after the OSM outline, lower book store behind it
REAR=[(48.9,32.8),(42.1,38.2),(34.8,43.),(26.6,46.8),(18.5,49.8)];R_=[np.array(p) for p in REAR]
for sg in(-1,1):
    path=[Wall(mir(a,sg),mir(b,sg),mir((a+b)/2-np.array([0,20]),sg)) for a,b in zip(R_,R_[1:])];path.append(Wall(mir(R_[-1],sg),(0,49.8),(0,1)))
    for w in path:
        n=max(1,int(w.L/4.4));cs=[w.L*(i+.5)/n for i in range(n)]
        for y0,y1,y in((LOW,5.,1.2),(5.,10.5,6.7),(10.5,16.9,12.2),(16.9,21.9,18.35),(21.9,27.1,23.5),(27.1,32.3,28.65),(32.3,37.5,33.8),(37.5,42.3,38.95)):pierce(w,'stone',0,w.L,y0,y1,[rect(w,c,i%4,y,plain=True) for i,c in enumerate(cs)])
        pierce(w,'stone',0,w.L,42.3,47.1,[port(w,c) for c in cs])
    sweep(path,UCOR);sweep(path,STR)
B=[(18.5,49.8),(21.,61.6),(14.2,63.4),(16.4,75.4),(3.,76.9)];B_=[np.array(p) for p in B]
for sg in(-1,1):
    path=[Wall(mir(a,sg),mir(b,sg),mir((a+b)/2-np.array([0,60]),sg)) for a,b in zip(B_,B_[1:])]+[Wall(mir(B_[-1],sg),(0,76.9),(0,1))]
    for w in path:
        n=int(w.L/4.4);cs=[w.L*(i+.5)/n for i in range(n)]
        for y0,y1,y in((LOW,5.,1.2),(5.,10.5,6.7),(10.5,16.9,12.2),(16.9,22.2,18.5),(22.2,27.5,23.75),(27.5,32.7,29.)):pierce(w,'stone',0,w.L,y0,y1,[rect(w,c,i%4,y,plain=True) for i,c in enumerate(cs)])
    sweep(path,WCOR)
cap('roof',[mir(p,-1) for p in B_]+[p for p in B_[::-1]],33.15)
inn=lambda p:tuple(np.array(p)*np.array([.985,1])+np.array([0,.45]))
front=[inn(w.a) for w in WL]+[inn(w.a) for w in D]+[inn(w.a+w.d*w.L) for w in WR[::-1]]+[inn(WR[0].a)]
cap('roof',front+[tuple(p*np.array([.985,1])-np.array([0,.3])) for p in R_]+[tuple(mir(p,-1)*np.array([.985,1])-np.array([0,.3])) for p in R_[::-1]],47.95)
c=(0,26.);lathe('cream',*c,[(5.5,47.9),(5.5,50.6),(5.75,50.7),(5.75,51.1),(5.3,51.2)],40);t=np.linspace(0,math.pi/2,10);lathe('dome',*c,[(5.25*math.cos(a)+(.02 if a>1.5 else 0),51.15+3.7*math.sin(a)) for a in t],48,hard=60,uv=(4,));lathe('cream',*c,[(.5,54.7),(.62,55.),(.3,55.4),(.7,55.9),(.7,56.3),(.2,56.9),(.12,57.1)],14);lathe('pole',*c,[(.1,57.),(.07,64.),(.15,64.05),(0,64.25)],8)
xs=np.linspace(0,4.2,7);wav=lambda u:.22*math.sin(u*2.1)*min(1,u/1.2)
for m_,y0,y1 in(('red',63.2,63.9),('flagwhite',62.2,63.2),('green',61.5,62.2)):
    for u,v in zip(xs,xs[1:]):poly(m_,[(-.1-u,y0-u*.05,26+wav(u)),(-.1-v,y0-v*.05,26+wav(v)),(-.1-v,y1-v*.05,26+wav(v)),(-.1-u,y1-u*.05,26+wav(u))],(0,0,-1))
# ---- terrace, colonnade, flights, cascades
T1=np.array([77.9,-3.2]);T2=np.array([33.21,-3.2]);C1=np.array([25.2,4.47]);WP=[C1,np.array([22.3,6.65]),np.array([19.2,8.6]),np.array([16.,10.2]),np.array([12.9,11.4]),np.array([10.2,12.3])];FL=5.6
Q1=((3.72,-5.6),(2.35,8.6));Q2=((8.9,-3.0),(5.65,8.5));Q3=((13.9,1.2),(9.55,9.4))
def prism(m,a,b,ha,hb,w=.5,low=LOW):
    """wall along a-b with a sloping top"""
    a,b=np.array(a,float),np.array(b,float);d=(b-a)/np.hypot(*(b-a));n=np.array([-d[1],d[0]])*w/2;v=lambda p,y:(p[0],y,p[1]);g=(hb-ha)/np.hypot(*(b-a))
    for s in(1,-1):poly(m,[v(a+n*s,low),v(b+n*s,low),v(b+n*s,hb),v(a+n*s,ha)],(n[0]*s,0,n[1]*s))
    poly(m,[v(a+n,ha),v(b+n,hb),v(b-n,hb),v(a-n,ha)],(-d[0]*g,1,-d[1]*g));poly(m,[v(a+n,low),v(a-n,low),v(a-n,ha),v(a+n,ha)],(-d[0],0,-d[1]));poly(m,[v(b+n,low),v(b-n,low),v(b-n,hb),v(b+n,hb)],(d[0],0,d[1]))
def flight(b0,b1,t0,t1,n=36):
    b0,b1,t0,t1=(np.array(p,float) for p in(b0,b1,t0,t1));v=lambda p,y:(p[0],y,p[1]);mid=(t0+t1-b0-b1);f=-mid/np.hypot(*mid)
    for i in range(n):
        a,b=i/n,(i+1)/n;p,q,r,s=b0+(t0-b0)*a,b1+(t1-b1)*a,b1+(t1-b1)*b,b0+(t0-b0)*b;y0,y1=FL*a,FL*b;L=np.hypot(*(q-p))/1.8
        poly('step',[v(p,y0-(1.5 if i==0 else 0)),v(q,y0-(1.5 if i==0 else 0)),v(q,y1),v(p,y1)],(f[0],0,f[1]),[(0,a*3),(L,a*3),(L,a*3+.087),(0,a*3+.087)]);poly('step',[v(p,y1),v(q,y1),v(r,y1),v(s,y1)],(0,1,0),[(0,a*7.),(L,a*7.),(L,a*7.+.22),(0,a*7.+.22)])
flight((-3.45,-5.6),(3.45,-5.6),(-2.1,8.6),(2.1,8.6))
at=lambda Q,t:np.array(Q[0])+(np.array(Q[1])-np.array(Q[0]))*t
def lamp(x,z,y):
    """white lamp post with five candle-shaped lights"""
    lathe('lamp',x,z,[(.34,y),(.34,y+.35),(.16,y+.6),(.12,y+1.6),(.17,y+1.7),(.10,y+1.85),(.075,y+4.6),(.16,y+4.7),(.06,y+4.85),(.05,y+5.5)],10);cup=[(.03,0),(.13,.05),(.17,.3),(.13,.55),(.03,.82),(0,.86)]
    for i in range(4):
        a=i*math.pi/2+.4;e=np.array([math.cos(a),math.sin(a)]);p=[(x+e[0]*r,y+h,z+e[1]*r) for r,h in((.05,4.75),(.4,4.55),(.72,4.75),(.75,5.05))]
        for u,v in zip(p,p[1:]):
            u,v=np.array(u),np.array(v);d=v-u;s=np.cross(d,(0,1,0));s=s/np.linalg.norm(s)*.035;k=np.cross(s,d);k=k/np.linalg.norm(k)*.035
            for n in(s,-s,k,-k):o=np.cross(n,d);o=o/np.linalg.norm(o)*.035;poly('lamp',[u+n-o,u+n+o,v+n+o,v+n-o],n)
        lathe('bulb',x+e[0]*.75,z+e[1]*.75,[(r,y+5.05+h) for r,h in cup],8)
    lathe('bulb',x,z,[(r,y+5.5+h) for r,h in cup],8)
for sg in(-1,1):
    q=lambda p:mir(p,sg);flight(q(at(((9.15,-3.),(5.9,8.5)),0)),q(at(((13.65,1.2),(9.3,9.4)),0)),q((5.9,8.5)),q((9.3,9.4)))
    for Q,w in((Q1,.5),(Q2,.5),(Q3,.6)):prism('grey',q(Q[0]),q(Q[1]),.55,FL+.45,w);a=q(at(Q,-.02));urn(a[0],a[1],.55,1.1)
    for k,(a,b) in enumerate(((0,.34),(.34,.67),(.67,1.))):# grass steps between the flights
        p=[q(at(Q1,a)),q(at(Q2,a)),q(at(Q2,b)),q(at(Q1,b))];y0,y1=FL*a+.25,FL*b-.35;v=lambda c,y:(c[0],y,c[1]);poly('grey',[v(p[0],y0-2),v(p[1],y0-2),v(p[1],y0+.3),v(p[0],y0+.3)],(0,0,-1));g=(y1-y0-.3)/(4.7);poly('lawn',[v(p[0],y0+.3),v(p[1],y0+.3),v(p[2],y1),v(p[3],y1)],(0,1,-g))
    for t_ in(.24,.58):c=(at(Q1,t_)+at(Q2,t_))/2;c=q(c);lamp(c[0],c[1],FL*t_+.1)
    # closing wall under the terrace, terrace edge, balustrade
    solid=[Wall(q(a),q(b),q((-1,-2))) for a,b in zip(WP,WP[1:])]
    for w in solid:w.quad('stone',0,w.L,LOW,4.7)
    side=Wall(q(C1),q(C1+np.array([.727,-.687])*.0+np.array([.687,.727])*3.25),q((.727,-.687)));side.quad('stone',0,side.L,LOW,4.7)
    edge=[Wall(q((77.9,1.)),q(T1),q((1,0))),Wall(q(T1),q(T2),(0,-1)),Wall(q(T2),q(C1),q((-1,-1)))]+solid;sweep(edge,SLAB,'grey');rail(edge[:3]);rail(solid,posts=3.1)
    fr,ch=edge[1],edge[2]
    for i in range(7):p=.5+.75+5.94*(i+.5);c=fr.pt(p,-.18);bust(c[0],c[1],math.pi,i+10*(sg>0))
    for u,i in((3.,7),(8.6,8)):c=ch.pt(u,-.18);bust(c[0],c[1],math.atan2(ch.n[0],ch.n[1]),i+10*(sg>0))
    for k,i in((0,9),(2,10),(4,11)):w=solid[k];c=w.pt(w.L*.5,-.18);bust(c[0],c[1],math.atan2(w.n[0],w.n[1]),i+10*(sg>0))
    for u in [1.]+[.5+.75+5.94*i+e for i in range(1,7) for e in(-.46,.46)]+[fr.L-.9]:c=fr.pt(u,-.55);column(c[0],c[1],.45,4.62,.3,0,12)
    for u in(1.2,5.3,6.2,10.3):c=ch.pt(u,-.55);column(c[0],c[1],.45,4.62,.3,0,12)
    cap('soffit',[q(p) for p in((77.6,.05),(77.6,-2.9),(33.3,-2.9),(25.3,4.5),(27.5,6.8),(34.6,.05))],4.62,-1);fl=[q(p) for p in((77.9,.05),(77.9,-3.6),(33.,-3.6),(25.1,4.1),(27.5,6.8),(34.6,.05))];cap('grey',fl,.45)
    for i in range(3):
        for a_,b_,o_ in((fl[0],fl[1],q((1,0))),(fl[1],fl[2],(0,-1)),(fl[2],fl[3],q((-1,-1)))):w=Wall(a_,b_,o_);w.box('step',-.34*i*(o_[0]==0),w.L-(1.2 if i else 0),LOW,.45-i*.15,-.02,i*.34)
    # cascade: parallel tiled steps from the parapet to the wall, granite basin in front
    u=(np.array(Q3[1])-np.array(Q3[0]));u=u/np.hypot(*u);e=np.array([-u[1],u[0]]);e*=1 if e[0]>0 else -1;n=5
    def hit(p):
        best=None
        for a,b in zip(WP,WP[1:]):
            d=b-a;M=np.array([e,-d]).T;k=np.linalg.solve(M,a-p)
            if k[0]>0 and -1e-6<=k[1]<=1+1e-6:best=min(best or 99,k[0])
        return p+e*(best if best else 10.6)
    LV=[at(Q3,t_)+e*.28 for t_ in np.linspace(.03,.99,n+1)];v=lambda c,y:(q(c)[0],y,q(c)[1])
    for i in range(n):
        a,b=LV[i],LV[i+1];A,Bq=hit(a),hit(b);y0=.42+i*.98;y1=y0+.98;f=q(-u);poly('tile',[v(a,y0),v(A,y0),v(A,y1-.1),v(a,y1-.1)],(f[0],0,f[1]));mid=[c for c in WP if (c-a)@u>0 and (c-b)@u<0 and(c-a)@e>1]
        a2=a-u*.14;A2=A-u*.14;poly('tile',[v(a2,y1-.1),v(A2,y1-.1),v(A2,y1),v(a2,y1)],(f[0],0,f[1]));poly('tile',[v(a2,y1-.1),v(A2,y1-.1),v(A,y1-.1),v(a,y1-.1)],(0,-1,0));cap('tile',[q(c) for c in [a2,A2]+([A] if mid else [A])+mid[::-1][::-1]+[Bq,b]],y1)
    f0=np.array(Q3[0])+e*.3-u*.55;rim=[f0,f0+e*5.2,C1-np.array([.35,1.0]),C1+np.array([.35,-.35])];ws=[Wall(q(a),q(b),q((-1,-2))) for a,b in zip(rim,rim[1:])];sweep(ws,[(0,LOW),(0,.5),(.08,.52),(.08,.66),(-.35,.68),(-.35,.3)],'grey');cap('tile',[q(c) for c in rim+[WP[1],hit(LV[0]),LV[0]]],.42)
# terrace floor
half_=[(77.9,-3.2),(33.21,-3.2),*[tuple(p) for p in WP],(9.55,9.4),(5.65,8.5),(2.35,8.6)];fl=half_+[(-a,b) for a,b in half_[::-1]]+[(-77.9,1.),(-30.,1.),(-21.,18.5),(21.,18.5),(30.,1.),(77.9,1.)];cap('grey',fl,FL)
# concrete bowls with flowers along the service lane
for s in [-28.5+3.9*i for i in range(5)]+[9.5+4.2*i for i in range(5)]:
    z=-15.9+.004*s*s;lathe('grey',s,z,[(.42,-.1),(.48,.08),(.74,.36),(.86,.62),(.88,.68)],18);lathe('plaque',s,z,[(.88,.66),(.90,.68),(.90,.82),(.88,.84)],18);lathe('grey',s,z,[(.88,.84),(.97,.88),(.97,.96),(.84,.97)],18);lathe('bloom',s,z,[(.86,.93),(.84,1.08),(.66,1.24),(.36,1.33),(0,1.36)],12,hard=60)
# ---- materials
b,nm,r=T.stone();DEF={'stone':('libraryGranite',b,nm,r,None)}
DEF['white']=('libraryMoulding',*T.moulding((.87,.855,.81),512,3.,3,.03,.52),None);DEF['cream']=('libraryCornice',*T.moulding((.765,.735,.64),512,3.,13,.04,.6),None);DEF['grey']=('libraryCarvedGranite',*T.carved((.72,.715,.71)),None)
DEF['panes']=('libraryPanes',*T.panes());DEF['portal']=('libraryGlass',*T.portal(),None);DEF['step']=('librarySteps',*T.step(),None);DEF['tile']=('libraryCascadeTile',*T.tile(),None);DEF['lawn']=('libraryLawn',*T.lawn(),None);DEF['bloom']=('libraryFlowers',*T.blooms(),None);DEF['dome']=('libraryDome',*T.dome());DEF['sign']=('librarySign',*T.sign(),None)
FLAT=dict(lattice=('libraryLattice',.55,0,(.50,.40,.26)),soffit=('librarySoffit',.8,0,(.40,.37,.33)),roof=('libraryRoof',.9,0,(.38,.38,.37)),dark=('libraryDoors',.12,.4,(.035,.045,.055)),bronze=('libraryBronze',.42,.65,(.13,.155,.155)),plaque=('libraryGilt',.38,.6,(.58,.43,.19)),lamp=('libraryLampPost',.45,0,(.80,.80,.78)),bulb=('libraryLampShade',.4,0,(.86,.80,.62)),pole=('librarySteel',.3,.8,(.62,.62,.62)),red=('libraryFlagRed',.8,0,(.60,.03,.03)),flagwhite=('libraryFlagWhite',.8,0,(.85,.85,.83)),green=('libraryFlagGreen',.8,0,(.02,.30,.08)))
def export(path):
    prims=[];mats=[];imgs=[];tot=0
    for k in MATS:
        if not S[k].n:raise SystemExit('empty '+k)
        P,N,U,I=S[k].done();P=P.astype(np.float64)+np.array([AX,G,FZ])-POS;K=np.round(np.c_[P*2e3,N*300,U*4e3]).astype(np.int64);_,first,inv=np.unique(K,axis=0,return_index=True,return_inverse=True);I=inv.reshape(-1)[I];P,N,U=P[first],N[first],U[first];g=np.linalg.norm(np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]),axis=1);I=I[g>1e-7];tot+=len(I)
        if k in DEF:
            d=DEF[k];mt=d[4];m={'name':d[0],'doubleSided':True,'pbrMetallicRoughness':{'metallicFactor':1 if mt is not None else .35 if k=='portal' else 0,'roughnessFactor':1}}
            for key,im in(('normal',jpg(enc(d[2]),91)),('base',jpg(d[1],91)),('rough',png(orm(d[3],mt if mt is not None else 0.)[::2,::2]))):
                imgs.append((d[0]+'_'+key,'image/png' if key=='rough' else 'image/jpeg',im));t={'index':len(imgs)-1}
                if key=='normal':m['normalTexture']=t
                else:m['pbrMetallicRoughness']['baseColorTexture' if key=='base' else 'metallicRoughnessTexture']=t
        else:f=FLAT[k];m={'name':f[0],'doubleSided':True,'pbrMetallicRoughness':{'metallicFactor':f[2],'roughnessFactor':f[1],'baseColorFactor':[*f[3],1]}}
        mats.append(m);prims.append(('national_library_'+k,len(mats)-1,P,N,U if k in DEF else None,I));print(k,len(I),end=' ')
    src=GLB(sys.argv[1]);src.j.update(images=[],textures=[],materials=[],samplers=src.j.get('samplers') or [{}]);write(path,src,prims,imgs,mats);print('\ntriangles',tot,'bytes',os.path.getsize(path))
export(sys.argv[2])
