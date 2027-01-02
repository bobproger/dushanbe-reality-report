"""Stage 38: the new parliament (OSM way 1375030279) after photographs of 2023-2025.
Plan: OSM outline (corner pavilion 14.7 m, wing 44.8 m, turned by 0.88 degrees). Heights, bays and the part beyond the map edge come from a three-photo
camera fit (photos listed in PHOTO_SOURCES37.md); the fit gives 70.7 m for the dome without its spire, the published height is 70 m. Estimates, not a survey.
Local metres while modelling: u = north along the west front from the south-west podium corner, v = east along the south front, y = up from the foot of the podium.
Usage: python3 build_parliament.py <any glb, only its container is reused> <out.glb>"""
import sys,os,math,json,numpy as np
sys.path[:0]=[os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','stage37'),os.path.dirname(os.path.abspath(__file__))]
from glbkit import GLB,Soup,write
import parliament_textures as T
UC=89.42;VC=29.7;SV=59.4;TILE=4.8
S={k:Soup(1/TILE) for k in('stone','smooth','frieze','band','lattice','mosaic','inscription','door','pane','glass','dark','roof')}
MIRROR=False
def W(u,v,y):return(v,y,-u)
def face(m,pts,n,uv=None):
    """planar polygon fan; pts (u,v,y) in any order around, n = outward direction (u,v,y)"""
    P=np.array([W(*p) for p in pts],float);N=np.array(W(*n),float);N/=np.linalg.norm(N);g=np.cross(P[1]-P[0],P[2]-P[0])
    if uv is None:
        k=np.argmax(abs(N));uv=P[:,[2,1]] if k==0 else P[:,[0,2]] if k==1 else P[:,[0,1]];uv=uv*[1,-1]/TILE
    I=[[0,i,i+1] if g@N>0 else [0,i+1,i] for i in range(1,len(P)-1)];S[m].add(P,np.tile(N,(len(P),1)),uv,I)
def box(m,u0,u1,v0,v1,y0,y1,skip=''):
    for k,n,p in(('-u',(-1,0,0),[(u0,v0,y0),(u0,v1,y0),(u0,v1,y1),(u0,v0,y1)]),('+u',(1,0,0),[(u1,v0,y0),(u1,v1,y0),(u1,v1,y1),(u1,v0,y1)]),('-v',(0,-1,0),[(u0,v0,y0),(u1,v0,y0),(u1,v0,y1),(u0,v0,y1)]),('+v',(0,1,0),[(u0,v1,y0),(u1,v1,y0),(u1,v1,y1),(u0,v1,y1)]),('+y',(0,0,1),[(u0,v0,y1),(u1,v0,y1),(u1,v1,y1),(u0,v1,y1)]),('-y',(0,0,-1),[(u0,v0,y0),(u1,v0,y0),(u1,v1,y0),(u0,v1,y0)])):
        if k not in skip:face(m,p,n)
def sweep(path,prof,closed=False,side=1,mat='smooth',cuts=()):
    """profile [(out, y)] from bottom to top along a ground path; side=1: outside is to the left of the walking direction in (u,v)
    cuts: {index of profile segment: (material, tile length, tile height)} for carved bands"""
    P=np.array(path,float);n=len(P);segs=[(i,(i+1)%n) for i in range(n if closed else n-1)];cuts=dict(cuts)
    N=[];L=[]
    for a,b in segs:d=P[b]-P[a];l=np.linalg.norm(d);d/=l;N.append(side*np.array([-d[1],d[0]]));L.append(l)
    off=[]
    for i in range(n):
        a=N[i-1] if(closed or i>0) else N[i];b=N[i] if(closed or i<n-1) and i<len(N) else N[i-1];m=a+b;off.append(m/(m@a))
    s=0
    for (a,b),nn,l in zip(segs,N,L):
        arc=prof[0][1]
        for k in range(len(prof)-1):
            (o0,y0),(o1,y1)=prof[k],prof[k+1];h=math.hypot(o1-o0,y1-y0)
            if h<1e-6:continue
            q=[(*(P[a]+off[a]*o0),y0),(*(P[b]+off[b]*o0),y0),(*(P[b]+off[b]*o1),y1),(*(P[a]+off[a]*o1),y1)];out=(nn[0]*(y1-y0),nn[1]*(y1-y0),-(o1-o0))
            if k in cuts:
                m,tl,th=cuts[k];c=max(1,round(l/tl*3))/3;uv=np.array([[0,1],[c,1],[c,0],[0,0]])
                if side<0:uv[:,0]=c-uv[:,0]
                face(m,q,out,uv)
            else:face(mat,q,out,np.array([[s,-arc],[s+l,-arc],[s+l,-arc-h],[s,-arc-h]])/TILE)
            arc+=h
        s+=l
def lathe(u,v,prof,n=16,mat='smooth',tile=None,hard=35,rot=0.):
    """prof [(r,y)] bottom to top, smooth where the slope changes by less than `hard` degrees"""
    th=np.arange(n+1)/n*2*np.pi+rot;c,s=np.cos(th),np.sin(th);pr=np.array(prof,float);d=np.diff(pr,axis=0);ang=np.degrees(np.arctan2(d[:,1],d[:,0]));nr=np.stack([d[:,1],-d[:,0]],1);nr/=np.linalg.norm(nr,axis=1,keepdims=True);arc=np.r_[0,np.cumsum(np.hypot(*d.T))]
    for k in range(len(d)):
        N=[nr[k],nr[k]]
        for e,j in((0,k-1),(1,k+1)):
            if 0<=j<len(d) and abs((ang[j]-ang[k]+180)%360-180)<hard:t=nr[k]+nr[j];N[e]=t/np.linalg.norm(t)
        A=[]
        for e in(0,1):r,y=pr[k+e];A.append((np.stack([v+r*s,np.full(n+1,y),-(u+r*c)],1),np.stack([N[e][0]*s,np.full(n+1,N[e][1]),-N[e][0]*c],1),np.stack([th*(tile[2] if tile else max(pr[:,0]))/(tile[0] if tile else TILE),np.full(n+1,-arc[k+e]/tile[1] if tile else -(arc[k+e]+pr[0,1])/TILE)],1)))
        i=np.arange(n);a,b=i,i+1;c2,d2=i+n+1,i+n+2;I=np.r_[np.stack([a,d2,b],1),np.stack([a,c2,d2],1)]
        P=np.r_[A[0][0],A[1][0]];NN=np.r_[A[0][1],A[1][1]];U=np.r_[A[0][2],A[1][2]]
        g=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);f=(g*NN[I[:,0]]).sum(1);I=I[np.linalg.norm(g,axis=1)>1e-7];
        if f.sum()<0:I=I[:,::-1]
        S[mat].add(P,NN,U,I)
def flutes(u,v,y0,y1,r0,r1,n=18):
    """fluted part of a shaft: every flute is a flat rib and a hollow"""
    step=2*np.pi/n;th=[];rr=[];na=[]
    for i in range(n):
        for a,r,t in((0,1,0),(.26,1,0),(.26,1,.55),(.63,.92,0),(1.,1,-.55)):th.append((i+a)*step);rr.append(r);na.append((i+a)*step-t)
    th,rr,na=map(np.array,(th,rr,na));A=[]
    for r,y in((r0,y0),(r1,y1)):A.append((np.stack([v+r*rr*np.sin(th),np.full(len(th),y),-(u+r*rr*np.cos(th))],1),np.stack([np.sin(na),np.zeros(len(th)),-np.cos(na)],1),np.stack([th*r/TILE,np.full(len(th),-y/TILE)],1)))
    m=len(th);I=[]
    for i in range(n):
        b=5*i
        for p,q in((b,b+1),(b+2,b+3),(b+3,b+4)):I+=[[p,q,q+m],[p,q+m,p+m]]
    P=np.r_[A[0][0],A[1][0]];N=np.r_[A[0][1],A[1][1]];I=np.array(I);g=np.cross(P[I[0,1]]-P[I[0,0]],P[I[0,2]]-P[I[0,0]])
    if g@N[I[0,0]]<0:I=I[:,::-1]
    S['smooth'].add(P,N,np.r_[A[0][2],A[1][2]],I)
def column(u,v,y0,y1,r=.72,plinth=True,n=18):
    """capital like a bell with a carved collar, fluted upper two thirds, plain banded foot (photo of 2024)"""
    t=r*.84;h=y1-y0;yb=y0
    if plinth:box('smooth',u-r*1.28,u+r*1.28,v-r*1.28,v+r*1.28,y0,y0+.34,'-y');yb+=.34
    ym=yb+(y1-yb)*.30
    lathe(u,v,[(r*1.22,yb),(r*1.24,yb+.14),(r*1.06,yb+.26),(r*1.1,yb+.38),(r,yb+.52),(r*.985,ym-.35),(r*1.05,ym-.28),(r*1.05,ym-.12),(r*.98,ym)],n,hard=50)
    flutes(u,v,ym,y1-1.15,r*.98,t,n);lathe(u,v,[(t,y1-1.15),(t*1.1,y1-1.08),(t*1.1,y1-.96),(t*.98,y1-.9),(t*1.06,y1-.72),(t*1.34,y1-.46),(t*1.5,y1-.34),(t*1.5,y1-.16),(t*1.36,y1-.14),(t*1.36,y1)],n,hard=50)
def finial(u,v,y,h=2.7,post=None,n=8):
    """urn with a bud on a square post"""
    if post:
        w,b=post;box('smooth',u-w/2,u+w/2,v-w/2,v+w/2,b,y-.12,'-y');box('smooth',u-w/2-.09,u+w/2+.09,v-w/2-.09,v+w/2+.09,y-.12,y)
    k=h/2.7;lathe(u,v,[(r*k,y+z*k) for r,z in((.20,0),(.17,.16),(.13,.30),(.44,.55),(.46,.72),(.26,.84),(.16,.92),(.33,1.10),(.34,1.28),(.17,1.50),(.11,1.62),(.20,1.76),(.17,2.02),(.07,2.34),(.0,2.7))],n,hard=70)
def arch(w,y0,y1,n=10):
    """outline of an arched opening of width w, springing so that the top is y1: list of (offset along the wall, y) from left foot over the top to the right foot"""
    r=w/2;ys=y1-r*1.06;return[(-r,y0)]+[(-r*math.cos(a),ys+r*1.06*math.sin(a)) for a in np.linspace(0,np.pi,n+1)]+[(r,y0)]
class Wall:
    """a vertical plane: o = ground point, d = direction along, n = outward normal (all axis parallel)"""
    def __init__(s,o,d,n):s.o,s.d,s.n=map(np.array,(o,d,n))
    def at(s,t,y,out=0.):q=s.o+s.d*t+s.n*out;return(q[0],q[1],y)
    def slab(s,m,t0,t1,y0,y1,o0,o1,skip='b'):
        """box standing out of the wall from o0 to o1"""
        A=s.at;N=(*s.n,0);D=(*s.d,0);M=(*-s.d,0)
        face(m,[A(t0,y0,o1),A(t1,y0,o1),A(t1,y1,o1),A(t0,y1,o1)],N);face(m,[A(t0,y0,o0),A(t0,y0,o1),A(t0,y1,o1),A(t0,y1,o0)],M);face(m,[A(t1,y0,o0),A(t1,y0,o1),A(t1,y1,o1),A(t1,y1,o0)],D)
        if 't' not in skip:face(m,[A(t0,y1,o0),A(t1,y1,o0),A(t1,y1,o1),A(t0,y1,o1)],(0,0,1))
        if 'b' not in skip:face(m,[A(t0,y0,o0),A(t1,y0,o0),A(t1,y0,o1),A(t0,y0,o1)],(0,0,-1))
    def sheet(s,m,t0,t1,y0,y1,holes=(),out=0.):
        """wall face with rectangular or arched holes [(centre, width, y0, y1, arched, depth)] and their reveals"""
        A=s.at;N=(*s.n,0);t=t0;q=lambda a,b,c,d:b-a>1e-6 and d-c>1e-6 and face(m,[A(a,c,out),A(b,c,out),A(b,d,out),A(a,d,out)],N)
        for c,w,h0,h1,ar,dep in sorted(holes):
            l,r=c-w/2,c+w/2;q(t,l,y0,y1);q(l,r,y0,h0)
            if ar:
                o=[(c+a,b) for a,b in arch(w,h0,h1)]
                for a,b in zip(o[1:-1],o[2:-1]):face(m,[A(a[0],a[1],out),A(b[0],b[1],out),A(b[0],y1,out),A(a[0],y1,out)],N)
            else:q(l,r,h1,y1);o=[(l,h0),(l,h1),(r,h1),(r,h0)]
            for a,b in zip(o,o[1:]+o[:1]):
                mid=((a[0]+b[0])/2-c,(a[1]+b[1])/2-(h0+h1)/2);dx,dy=b[0]-a[0],b[1]-a[1];nx,ny=dy,-dx
                if nx*mid[0]+ny*mid[1]>0:nx,ny=-nx,-ny
                face(m,[A(*a,out),A(*b,out),A(*b,out-dep),A(*a,out-dep)],(s.d[0]*nx,s.d[1]*nx,ny))
            t=r
        q(t,t1,y0,y1)
    def panel(s,m,c,w,y0,y1,out,ar=False,tile=None):
        A=s.at;o=[(c+a,b) for a,b in arch(w,y0,y1)] if ar else [(c-w/2,y0),(c-w/2,y1),(c+w/2,y1),(c+w/2,y0)];uv=None
        if tile:uv=np.array([[(a-c)/tile[0]+(tile[2] if len(tile)>2 else .5),-(b-y0)/tile[1]] for a,b in o])
        if ar:# fan from the middle of the foot keeps the triangles well shaped
            o=[(c,y0)]+o
            if tile:uv=np.r_[[[.5,0]],uv]
        face(m,[A(a,b,out) for a,b in o],(*s.n,0),uv)
    def ring(s,c,w,y0,y1,width,proud,out=0.,m='smooth'):
        """raised moulding around an arched opening"""
        a=[(c+x,y) for x,y in arch(w,y0,y1)];b=[(c+x,y) for x,y in arch(w+2*width,y0,y1+width)];A=s.at;N=(*s.n,0)
        for i in range(len(a)-1):
            face(m,[A(*a[i],out+proud),A(*a[i+1],out+proud),A(*b[i+1],out+proud),A(*b[i],out+proud)],N)
            for o,sg in((b,1),(a,-1)):
                p,q=o[i],o[i+1];mx,my=(p[0]+q[0])/2-c,(p[1]+q[1])/2-(y0+y1)/2;dx,dy=q[0]-p[0],q[1]-p[1];nx,ny=dy,-dx
                if(nx*mx+ny*my)*sg<0:nx,ny=-nx,-ny
                face(m,[A(*p,out),A(*q,out),A(*q,out+proud),A(*p,out+proud)],(s.d[0]*nx,s.d[1]*nx,ny))
    def grid(s,c,w,y0,y1,out,cols,rows,bar=.07,proud=.05,ar=False):
        """glass with white glazing bars (drawn in the texture, one tile per light) in a white frame"""
        s.panel('pane',c,w,y0,y1,out,ar,(w/cols,(y1-y0)/rows,cols/2));x=w/2
        for k in(-1,1):s.slab('smooth',c+min(k*x,k*(x-bar)),c+max(k*x,k*(x-bar)),y0,arch(w,y0,y1)[1][1] if ar else y1,out,out+proud,'bt')
ENT=[(-1.9,23.95),(0,23.95),(0,24.28),(.08,24.28),(.08,24.62),(.16,24.62),(.16,24.95),(.27,25.05),(.27,25.16),(.03,25.2),(.03,26.35),(.13,26.35),(.13,26.5),(.3,26.6),(.3,26.72),(.82,26.84),(.82,27.1),(.92,27.12),(.92,27.24),(1.04,27.42),(1.04,27.6),(-1.6,27.7)]
ECUT={9:('frieze',4.5,1.15)}
ENTW=[(-.7,23.3),(-.08,23.3),(-.08,23.55),(0,23.55),(0,23.8),(.1,23.88),(.1,23.97),(.02,24.0),(.02,25.05),(.11,25.05),(.11,25.17),(.24,25.25),(.24,25.33),(.68,25.43),(.68,25.65),(.78,25.67),(.78,25.77),(.9,25.9),(.9,26.02),(-2.2,26.1)]
WCUT={7:('frieze',4.5,1.05)}
LOW=[(-3.3,17.5),(0,17.5),(0,17.62),(.02,17.62),(.02,18.22),(.1,18.26),(.1,18.42),(.3,18.6),(.3,18.82),(.42,18.92),(.42,19.1),(-.6,19.2)]
LCUT={3:('band',2.4,.6)}
ENTU=[(-.6,31.15),(0,31.15),(0,31.5),(.08,31.5),(.08,31.85),(.2,31.95),(.2,32.05),(.03,32.1),(.03,33.05),(.12,33.05),(.12,33.45),(.55,33.52),(.55,33.6),(.72,33.62),(.72,33.95),(.84,33.98),(.84,34.12),(.98,34.38),(.98,34.58),(-1.6,34.7)]
UCUT={7:('frieze',4.5,.95)}
def shift(p,dy):return[(o,y+dy) for o,y in p]
def dentils(path,out,y0,y1,side=1,step=.55,w=.3,d=.24):
    for a,b in zip(path,path[1:]):
        a,b=map(np.array,(a,b));l=np.linalg.norm(b-a);D=(b-a)/l;n=side*np.array([-D[1],D[0]]);wl=Wall(a,D,n);k=max(1,int(l/step))
        for i in range(k):t=(i+.5)*l/k;wl.slab('smooth',t-w/2,t+w/2,y0,y1,out,out+d,'t')
def dome_unit(u,v,y,half=5.15):
    """attic of a pavilion with corner urns, drum, blue dome and lantern; y = top of the cornice below"""
    b=half;box('smooth',u-b-.15,u+b+.15,v-b-.15,v+b+.15,y,y+.55);o=b
    sweep([(u-b,v-b),(u+b,v-b),(u+b,v+b),(u-b,v+b)],[(0,y+.55),(-.05,y+1.0),(-.2,y+1.05),(-.28,y+1.55),(-.45,y+1.6),(-.55,y+2.1),(-.72,y+2.15),(-.8,y+2.5),(-.95,y+2.55)],True,-1)
    box('roof',u-b+.9,u+b-.9,v-b+.9,v+b-.9,y+2.4,y+2.56,'-y')
    for a in(-1,1):
        for c in(-1,1):finial(u+a*(b-.15),v+c*(b-.15),y+3.45,2.05,(.86,y))
    lathe(u,v,[(4.0,y+2.5),(4.0,y+2.95),(3.8,y+3.1),(3.8,y+3.6),(3.68,y+3.75),(3.68,y+4.1)],28);lathe(u,v,[(3.62,y+4.1),(3.62,y+4.7)],28,'band',(2.4,.6,3.82));lathe(u,v,[(3.74,y+4.7),(3.74,y+4.86),(3.6,y+4.95),(3.6,y+5.2),(3.5,y+5.3)],28)
    z=y+5.25;H=3.55;lathe(u,v,[(3.47*math.cos(t),z+H*math.sin(t)) for t in np.linspace(0,1.255,9)],28,'mosaic',(.9*1.01,.9*math.sqrt(3),3.47))
    k=z+H*math.sin(1.255);lathe(u,v,[(1.12,k-.06),(1.32,k+.04),(1.3,k+.16),(1.02,k+.3),(.9,k+.55),(.72,k+.75),(.74,k+.9),(.5,k+1.0),(.44,k+1.45),(.56,k+1.56),(.52,k+1.72),(.36,k+2.1),(.14,k+2.35),(.07,k+2.5),(.065,k+3.5),(0,k+4.5)],14,hard=40)
def bay_window(w,c,y0=20.05,y1=23.0,width=2.3,strips=True):
    """window of the upper floor: two lights with a broad mullion, moulded frame, sill and ribbed strips beside it"""
    l=(width-.5)/2
    for s in(-1,1):w.grid(c+s*(l/2+.25),l,y0,y1,-.38,2,3,.06,.05)
    w.slab('smooth',c-.25,c+.25,y0,y1,-.4,-.06,'bt');q=width/2
    for s in(-1,1):w.slab('smooth',min(c+s*q,c+s*(q+.2)),max(c+s*q,c+s*(q+.2)),y0,y1+.2,0,.1)
    w.slab('smooth',c-q,c+q,y1,y1+.2,0,.1,'');w.slab('smooth',c-q-.32,c+q+.32,y0-.24,y0,0,.2,'')
    if strips:
        for s in(-1,1):
            for a in(.46,.98):x=c+s*(q+a+.16);w.slab('smooth',x-.17,x+.17,19.2,23.3,0,.13,'bt');w.slab('smooth',x-.23,x+.23,22.95,23.15,0,.2,'')
def tall_window(w,c,y0=5.5,y1=16.1,width=2.6,cols=4,rows=10):
    w.grid(c,width,y0,y1,-.3,cols,rows,.075,.06);q=width/2
    for s in(-1,1):w.slab('smooth',min(c+s*q,c+s*(q+.3)),max(c+s*q,c+s*(q+.3)),y0,y1+.3,0,.14)
    w.slab('smooth',c-q,c+q,y1,y1+.3,0,.14,'');w.slab('smooth',c-q-.45,c+q+.45,y1+.3,y1+.5,0,.3,'')
def balustrade(w,t0,t1,y,posts,thick=.3,out=0.):
    """solid foot, turned balusters, hand rail, urns on posts"""
    a=thick/2;w.slab('smooth',t0,t1,y,y+.85,out-a,out+a,'b');w.slab('smooth',t0,t1,y+2.35,y+2.68,out-a-.06,out+a+.06,'')
    face('smooth',[w.at(t0,y,out-a),w.at(t1,y,out-a),w.at(t1,y+.85,out-a),w.at(t0,y+.85,out-a)],(*-w.n,0));face('smooth',[w.at(t0,y+2.35,out-a),w.at(t1,y+2.35,out-a),w.at(t1,y+2.68,out-a),w.at(t0,y+2.68,out-a)],(*-w.n,0))
    k=int((t1-t0)/.42)
    for i in range(k):
        t=t0+(i+.5)*(t1-t0)/k
        if any(abs(t-p)<.5 for p in posts):continue
        u,v,_=w.at(t,0,out);lathe(u,v,[(.08,y+.85),(.13,y+1.25),(.06,y+1.9),(.1,y+2.35)],5,hard=80)
    for p in posts:u,v,_=w.at(p,0,out);finial(u,v,y+2.95,2.7,(.78,y))
def podium_window(w,c,y0=1.55,y1=3.35):
    """pair of small lights with a rosette above each, hood and sill"""
    w.slab('smooth',c-1.25,c+1.25,y1+.15,y1+.38,0,.3,'');w.slab('smooth',c-1.1,c+1.1,y0-.3,y0-.1,0,.2,'')
    for s in(-1,1):
        x=c+s*.48;w.slab('dark',x-.31,x+.31,y0,y1-.62,-.0,.02,'bt');w.panel('lattice',x,.62,y1-.62,y1,.02,False,(1.3,2.2517));
        for q in(-1,1):w.slab('smooth',x+q*.36-.06,x+q*.36+.06,y0-.1,y1+.15,0,.14,'bt')
PODW=(-.0,)
def podium(path,side):
    """rusticated base: courses of 0.57 m with open joints; starts 4 m below the foot because the ground falls"""
    prof=[(0,-4.)]
    for i in range(7):y=i*.57;prof+=[(0,y+.50),(-.06,y+.515),(-.06,y+.555),(0,y+.57)]
    prof+=[(0,4.02),(.1,4.06),(.1,4.14),(.3,4.3),(.3,4.46),(.22,4.52),(-9,4.52)];sweep(path,prof[:-1],False,side);return prof
def lattice_wall(w,c,y0=5.2,y1=21.95,width=3.9):
    w.panel('lattice',c,width,y0,y1,-.5,True,(1.3,1.3*math.sqrt(3)));w.ring(c,width,y0,y1,.42,.12);w.ring(c,width+1.3,y0+15.2,y1+.65,.16,.07)
    w.slab('smooth',c-.34,c+.34,y1-.35,y1+1.55,.0,.34,'');w.slab('smooth',c-.5,c+.5,y1+1.3,y1+1.55,.0,.44,'')
    for s in(-1,1):w.slab('smooth',min(c+s*(width/2+.62),c+s*(width/2+.9)),max(c+s*(width/2+.62),c+s*(width/2+.9)),8.2,18.6,0,.1)
def pedestal(u,v,du,dv,y0=4.52,y1=8.15):
    box('smooth',u-du-.14,u+du+.14,v-dv-.14,v+dv+.14,y0,y0+.55,'-y');box('smooth',u-du,u+du,v-dv,v+dv,y0+.55,y1-.3,'-y+y');box('smooth',u-du-.12,u+du+.12,v-dv-.12,v+dv+.12,y1-.3,y1)
def corner_pavilion(south,west):
    """wall block 2.9 m behind the podium edge; near corner at (0,0)"""
    a,b=2.9,11.9;c=(a+b)/2;ww=Wall((0,a),(1,0),(0,-1));ws=Wall((a,0),(0,1),(-1,0))
    for w,on in((ww,west),(ws,south)):
        w.sheet('stone',a,b,4.52,23.95,[(c,3.9,5.2,21.95,True,.5)] if on else [])
        if on:
            lattice_wall(w,c)
            for t in(3.6,11.15):
                u,v,_=w.at(t,0,.55);column(u,v,8.15,23.95,.76,False)
            w.slab('smooth',2.75,4.55,4.52,8.0,0,1.45,'b');w.slab('smooth',2.63,4.67,7.82,8.15,0,1.57,'');w.slab('smooth',2.6,4.7,4.52,5.05,0,1.6,'b');w.slab('smooth',10.25,12.05,4.52,8.0,0,1.45,'b');w.slab('smooth',10.13,12.17,7.82,8.15,0,1.57,'');w.slab('smooth',10.1,12.2,4.52,5.05,0,1.6,'b')
    face('stone',[(b,a,4.52),(b,14,4.52),(b,14,27),(b,a,27)],(1,0,0));face('stone',[(a,b,4.52),(14,b,4.52),(14,b,27),(a,b,27)],(0,1,0))
    e0,e1=1.2,13.3;sweep([(e0,e0),(e1,e0),(e1,e1),(e0,e1)],ENT,True,-1,cuts=ECUT);box('roof',e0,e1,e0,e1,27.5,27.72,'-y');dome_unit(7.1,7.1,27.66)
def centre_pavilion():
    u0,u1,f=58.5,70.9,-3.6;c=64.5;a=f+2.75;L,Rr=c-4.15,c+4.15;w=Wall((0,a),(1,0),(0,-1));w.sheet('stone',L,Rr,4.52,23.95,[(c,3.75,5.2,21.95,True,.5)]);lattice_wall(w,c,width=3.75)
    for t in(c-3.15,c+3.15):
        column(t,a-.55,8.15,23.95,.76,False);w.slab('smooth',t-.9,t+.9,4.52,8.0,0,1.45,'b');w.slab('smooth',t-1.02,t+1.02,7.82,8.15,0,1.57,'');w.slab('smooth',t-1.05,t+1.05,4.52,5.05,0,1.6,'b')
    s=Wall((L,0),(0,1),(-1,0));d=2.95;s.sheet('stone',a,9,4.52,23.95,[(d,3.6,5.2,21.95,True,.5)]);lattice_wall(s,d,width=3.6);column(L-.55,a+.72,8.15,23.95,.76,False);s.slab('smooth',a-.1,a+1.7,4.52,8.0,0,1.45,'b');s.slab('smooth',a-.22,a+1.82,7.82,8.15,0,1.57,'')
    face('stone',[(Rr,a,4.52),(Rr,5,4.52),(Rr,5,23.95),(Rr,a,23.95)],(1,0,0))
    e=f+1.35;E0,E1=u0+1.15,u1-.95;sweep([(UC,-1.45),(E1,-1.45),(E1,e),(E0,e),(E0,16.5)],ENT,False,1,cuts={9:('frieze',4.5,1.15)})
    # upper storey of the pavilion
    g=e+.35;A0,A1=E0+.35,E1-.35;w=Wall((0,g),(1,0),(0,-1));w.sheet('stone',A0,A1,27.6,31.2);s=Wall((A0,0),(0,1),(-1,0));s.sheet('stone',g,16.5,27.6,31.2)
    for q,m in((w,(A0+A1)/2),(s,g+5.3)):
        q.slab('smooth',m-1.2,m+1.2,28.2,31.0,0,.1,'');q.panel('lattice',m,1.7,28.5,30.7,.13,False,(1.3,2.2517))
        for k in(-1,1):
            for a2 in(1.75,2.35,2.95):q.slab('smooth',m+k*a2-.2,m+k*a2+.2,27.7,31.15,0,.14,'bt')
    path=[(UC,-1.1),(A1+.25,-1.1),(A1+.25,g),(A0,g),(A0,16.5)];sweep(path,ENTU,False,1,cuts=UCUT);dentils(path,.12,33.08,33.44,1)
    dome_unit((A0+A1)/2,g+5.35,34.66)
def portico():
    """half of the central loggia: five arched windows, paired columns on shared pedestals, three doors"""
    pp=8.13;bk=Wall((0,2.9),(1,0),(0,-1));L=68.6;cen=[UC-2*pp-.1,UC-pp,UC];holes=[(c,4.0,5.0,21.8,True,.55) for c in cen]
    bk.sheet('stone',L,UC,4.52,23.95,holes[:2]+[(UC-1.0,2.0,5.0,21.8,False,.55)][:0]);H=Wall((0,2.9),(1,0),(0,-1))
    return cen,bk
def build(south):
    # podium
    P=[(UC,-2.2),(70.9,-2.2),(70.9,-3.6),(58.5,-3.6),(58.5,3.6),(14.7,3.6),(14.7,0),(0,0)];P+=[(0,14.7),(1.7,14.7),(1.7,15.3),(-2,15.3),(-2,44.1),(1.7,44.1),(1.7,44.7),(0,44.7),(0,SV),(UC,SV)] if south else [(0,SV)];podium(P,1)
    for r in((0,14.7,0,SV),(14.7,58.5,3.6,SV),(58.5,70.9,-3.6,SV),(70.9,UC,-2.2,SV)):face('smooth',[(r[0],r[2],4.52),(r[1],r[2],4.52),(r[1],r[3],4.52),(r[0],r[3],4.52)],(0,0,1))
    if south:face('smooth',[(-2,15.3,4.52),(0,15.3,4.52),(0,44.1,4.52),(-2,44.1,4.52)],(0,0,1))
    w0=Wall((0,0),(1,0),(0,-1));podium_window(w0,7.2)
    if south:
        s0=Wall((0,0),(0,1),(-1,0));podium_window(s0,7.2);podium_window(s0,SV-7.2)
    corner_pavilion(south,True)
    if south:# south-east pavilion: the same unit turned
        k={m:len(s.P) for m,s in S.items()};corner_pavilion(True,False)
        for m,s in S.items():
            for i in range(k[m],len(s.P)):p=s.P[i].copy();p[:,0]=SV-p[:,0];n=s.N[i].copy();n[:,0]*=-1;s.P[i]=p;s.N[i]=n;s.I[i]=s.I[i][:,::-1]
    # west wing
    cols=[13.2+5.75*k for k in range(9)];bays=[(a+b)/2 for a,b in zip(cols,cols[1:])];wp=Wall((0,3.6),(1,0),(0,-1))
    for c in bays[1:-1]:podium_window(wp,c)
    box('smooth',11.9,61,4.3,7.7,4.52,5.25,'-y-u+u');back=Wall((0,7.6),(1,0),(0,-1));back.sheet('stone',11.9,61,5.25,17.5,[(c,2.6,5.5,16.1,False,.3) for c in bays]);up=Wall((0,4.95),(1,0),(0,-1));up.sheet('stone',11.9,61,19.1,23.4,[(c,2.3,20.05,23.0,False,.4) for c in bays])
    for c in bays:tall_window(back,c);bay_window(up,c)
    for c in cols:column(c,5.4,5.25,17.5,.72);back.slab('smooth',c-.55,c+.55,5.25,17.5,0,.35,'bt')
    sweep([(61,4.45),(11.9,4.45)],LOW,False,1,cuts=LCUT);sweep([(61,4.4),(11.9,4.4)],ENTW,False,1,cuts=WCUT);balustrade(Wall((0,5.1),(1,0),(0,-1)),12.6,60.2,26.05,cols[1:-1])
    # centre
    centre_pavilion();pp=8.13;bk=Wall((0,2.9),(1,0),(0,-1));cen=[UC-2*pp-.1,UC-pp]
    bk.sheet('stone',68.6,UC-2,4.52,23.95,[(c,4.0,5.0,21.8,True,.55) for c in cen]);half=[(x,y) for x,y in arch(4.0,5.0,21.8) if x<=1e-6]
    for a,b in zip(half[1:],half[2:]):face('stone',[(UC+a[0],2.9,a[1]),(UC+b[0],2.9,b[1]),(UC+b[0],2.9,23.95),(UC+a[0],2.9,23.95)],(0,-1,0))
    for c in cen+([UC] if south else []):
        bk.grid(c,4.0,8.75 if c>75 else 5.0,21.8,-.5,6,18 if c>75 else 22,.07,.06,True);bk.ring(c,4.0,5.0,21.8,.42,.16)
        if c>75:bk.panel('door',c,3.1,4.55,8.4,-.3,False,(3.1,3.85));bk.slab('smooth',c-2.0,c+2.0,8.4,8.8,-.5,-.1,'');[bk.slab('smooth',c+k*1.8-.25,c+k*1.8+.25,4.55,8.4,-.5,-.12,'b') for k in(-1,1)]
    for c in(UC-1.5*pp,UC-.5*pp):
        pedestal(c,-.45,1.85,1.0)
        for d in(-.84,.84):column(c+d,-.45,8.15,23.95,.66,False);column(c+d,2.75,8.15,23.95,.6,False,10) if 0 else None
        bk.slab('smooth',c-1.5,c+1.5,4.52,23.95,0,.3,'bt')
    pedestal(70.05,-.45,.95,1.0);column(70.05,-.45,8.15,23.95,.66,False)
    w=Wall((0,-1.45),(1,0),(0,-1));face('smooth',[(69.9,-1.45+1.9,23.95),(UC,-1.45+1.9,23.95),(UC,2.9,23.95),(69.9,2.9,23.95)],(0,0,-1))
    at=Wall((0,-1.1),(1,0),(0,-1));ac=[UC-2*pp,UC-pp]+([UC] if south else []);at.sheet('stone',69.6,UC-1.4,27.6,31.2,[(c,2.7,28.0,30.3,False,.4) for c in ac[:2]]);at.sheet('stone',UC-1.4,UC-1.35,27.6,31.2)
    face('stone',[(UC-1.35,-1.1,27.6),(UC,-1.1,27.6),(UC,-1.1,28.0),(UC-1.35,-1.1,28.0)],(0,-1,0));face('stone',[(UC-1.35,-1.1,30.3),(UC,-1.1,30.3),(UC,-1.1,31.2),(UC-1.35,-1.1,31.2)],(0,-1,0));face('stone',[(UC-1.35,-1.1,28.0),(UC-1.35,-.7,28.0),(UC-1.35,-.7,30.3),(UC-1.35,-1.1,30.3)],(1,0,0))
    for c in ac:bay_window(at,c,28.0,30.3,2.7,False)
    for c in(UC-1.5*pp,UC-.5*pp):
        for d in(-1.9,-1.35,-.3,.3,1.35,1.9):at.slab('smooth',c+d-.17,c+d+.17,27.7,31.15,0,.13,'bt')
    # roofs and inner walls
    box('roof',2.9,UC,5.2,SV-3,25.9,26.0,'-y');face('roof',[(59.9,-2,34.6),(UC,-2,34.6),(UC,16.5,34.6),(59.9,16.5,34.6)],(0,0,1));face('stone',[(59.9,16.5,26),(UC,16.5,26),(UC,16.5,34.6),(59.9,16.5,34.6)],(0,1,0))
    face('stone',[(1.5,SV-3,4.5),(UC,SV-3,4.5),(UC,SV-3,26),(1.5,SV-3,26)],(0,1,0))
    # west stairs: broad middle flight between parapets, narrower outer flight
    stairs(70.2 if 0 else 76.2,UC,68.1);
    if south:south_front()
    tower()
def stairs(ui,uc,uo):
    n=32;h=4.52/28;t=.32;v0=-2.2
    for i in range(n):
        y=4.52-h*(i+1);v=v0-t*i;face('smooth',[(uo,v,y+h),(uc,v,y+h),(uc,v,y),(uo,v,y)],(0,-1,0));face('smooth',[(uo,v,y),(uc,v,y),(uc,v-t,y),(uo,v-t,y)],(0,0,1))
    for a,b in((ui-.55,ui+.55),(uo-1.1,uo)):
        prof=[(-2.2,5.5),(-4.2,5.5),(-4.2,4.75),(-7.6,3.15),(-9.2,3.15),(-9.2,2.45),(-11.6,1.35),(-12.6,1.35)]
        for p,q in zip(prof,prof[1:]):
            d=(0,-(q[1]-p[1]) and -abs(q[1]-p[1]),abs(q[0]-p[0]));face('smooth',[(a,*p),(b,*p),(b,*q),(a,*q)],d if abs(q[0]-p[0])>1e-6 else (0,-1,0))
            if abs(q[0]-p[0])>1e-6:
                for s,nn in((a,-1),(b,1)):face('smooth',[(s,p[0],-4),(s,q[0],-4),(s,*q),(s,*p)],(nn,0,0))
        face('smooth',[(a,-12.6,-4),(b,-12.6,-4),(b,-12.6,1.35),(a,-12.6,1.35)],(0,-1,0))
        for v,y in((-3.0,5.5),(-8.4,3.15),(-12.0,1.35)):finial((a+b)/2,v,y,1.9)
def south_front():
    s=lambda v:Wall((v,0),(0,1),(-1,0));pc=[18.1+7.733*k for k in range(4)];bays=[VC-15.25,VC-7.95,VC,VC+7.95,VC+15.25];bk=s(5.6)
    bk.sheet('stone',11.9,SV-11.9,4.52,17.5,[(c,2.9,8.75 if c==VC else 5.0,16.4,False,.3) for c in bays])
    for c in bays:
        if c==VC:
            bk.grid(c,2.9,8.75,16.4,-.3,4,8,.075,.06);bk.panel('door',c,3.3,4.55,8.45,.1,False,(3.3,3.9));bk.slab('smooth',c-2.1,c+2.1,8.45,8.8,0,.45,'')
            for k in(-1,1):bk.slab('smooth',c+k*1.85-.2,c+k*1.85+.2,4.55,8.45,0,.35,'b')
        else:tall_window(bk,c,5.0,16.4,2.9,4,11)
    up=s(4.95);ub=[bays[0],bays[-1]];up.sheet('stone',11.9,17.2,19.1,23.4,[(ub[0],2.3,20.05,23.0,False,.4)]);up.sheet('stone',SV-17.2,SV-11.9,19.1,23.4,[(ub[1],2.3,20.05,23.0,False,.4)])
    for c in ub:bay_window(up,c,strips=False)
    for a,b in((11.9,17.2),(SV-17.2,SV-11.9)):sweep([(4.45,a),(4.45,b)],LOW,False,1,cuts=LCUT);sweep([(4.4,a),(4.4,b)],ENTW,False,1,cuts=WCUT)
    for c in pc:column(-.1,c,4.52,17.5,.74);column(5.45,c,4.52,17.5,.62,True,12)
    # upper floor of the porch, carried by the columns
    a,b=17.0,SV-17.0;f=s(-1.0);f.sheet('stone',a,b,19.1,23.7,[(c,2.7,19.95,23.05,False,.4) for c in(VC-8.1,VC,VC+8.1)])
    for c in(VC-8.1,VC,VC+8.1):bay_window(f,c,19.95,23.05,2.7)
    for v,n in((a,-1),(b,1)):face('stone',[(-1,v,19.1),(5.5,v,19.1),(5.5,v,23.7),(-1,v,23.7)],(0,n,0))
    face('smooth',[(-1.2,a,17.5),(5.6,a,17.5),(5.6,b,17.5),(-1.2,b,17.5)],(0,0,-1));path=[(5.0,a-.2),(-1.2,a-.2),(-1.2,b+.2),(5.0,b+.2)];sweep(path,[(-.3,17.5),(0,17.5)]+LOW[2:],False,1,cuts=LCUT);sweep(path,shift(ENT,-.55),False,1,cuts=ECUT);box('roof',-1,6,a,b,27.0,27.1,'-y')
    balustrade(s(-.15),a+.6,b-.6,27.1,pc);
    for v in(a+.35,b-.35):balustrade(Wall((0,v),(1,0),(0,-1 if v<VC else 1)),.3,4.6,27.1,[])
    # stairs to the south, flat slope, parapets with groups of urns
    n=33;h=4.52/29;t=.385;A,B=20.7,SV-20.7
    for i in range(n):
        y=4.52-h*(i+1);u=-2-t*i;face('smooth',[(u,A,y+h),(u,B,y+h),(u,B,y),(u,A,y)],(-1,0,0));face('smooth',[(u,A,y),(u,B,y),(u-t,B,y),(u-t,A,y)],(0,0,1))
    for a,b in((19.5,A),(B,SV-19.5)):
        prof=[(-1.6,5.45),(-3.6,5.45),(-3.6,4.95),(-7.4,3.3),(-9.2,3.3),(-9.2,2.8),(-12.4,1.45),(-13.7,1.45)]
        for p,q in zip(prof,prof[1:]):
            fl=abs(q[0]-p[0])>1e-6;face('smooth',[(p[0],a,p[1]),(p[0],b,p[1]),(q[0],b,q[1]),(q[0],a,q[1])],(-abs(q[1]-p[1]),0,abs(q[0]-p[0])) if fl else (-1,0,0))
            if fl:
                for s_,nn in((a,-1),(b,1)):face('smooth',[(p[0],s_,-4),(q[0],s_,-4),(q[0],s_,q[1]),(p[0],s_,p[1])],(0,nn,0))
        face('smooth',[(-13.7,a,-4),(-13.7,b,-4),(-13.7,b,1.45),(-13.7,a,1.45)],(-1,0,0))
        for u,y in((-2.1,5.45),(-3.1,5.45),(-7.9,3.3),(-8.7,3.3),(-13.0,1.45)):finial(u,(a+b)/2,y,1.9)
    for v in(16.0,17.3,SV-16.0,SV-17.3):finial(-1.2,v,5.3,1.9,(.8,4.5))
def tower():
    """southern half of the central tower with a deep window field on every side, and half of the dome"""
    h=12.6;u0=UC-h;v0,v1=VC-h,VC+h;k,d=2.7,1.15;walls=[Wall((u0,0),(0,1),(-1,0)),Wall((0,v0),(1,0),(0,-1)),Wall((0,v1),(1,0),(0,1))]
    walls[0].sheet('stone',v0+k,v1-k,26,47,[(VC,14.4,37.6,46.1,False,1.7)]);deco(walls[0],VC,0)
    for w,y in((walls[1],34.6),(walls[2],26)):
        w.sheet('stone',u0+k,UC-7.2,y,47);face('stone',[w.at(UC-7.2,46.1),w.at(UC,46.1),w.at(UC,47),w.at(UC-7.2,47)],(*w.n,0));face('stone',[w.at(UC-7.2,y),w.at(UC,y),w.at(UC,37.6),w.at(UC-7.2,37.6)],(*w.n,0));face('stone',[w.at(UC-7.2,37.6),w.at(UC-7.2,37.6,-1.7),w.at(UC-7.2,46.1,-1.7),w.at(UC-7.2,46.1)],(1,0,0));face('smooth',[w.at(UC-7.2,46.1),w.at(UC,46.1),w.at(UC,46.1,-1.7),w.at(UC-7.2,46.1,-1.7)],(0,0,-1));face('smooth',[w.at(UC-7.2,37.6),w.at(UC,37.6),w.at(UC,37.6,-1.7),w.at(UC-7.2,37.6,-1.7)],(0,0,1))
        if w is walls[1]:deco(w,UC,1)
        else:w.panel('glass',UC-3.6,7.2,37.6,46.1,-1.7)
    for v,sg in((v0,1),(v1,-1)):# recessed corners
        V=lambda a:v+sg*a;face('stone',[(u0,V(k),26),(u0+d,V(k),26),(u0+d,V(k),47),(u0,V(k),47)],(0,-sg,0));face('stone',[(u0+d,V(k),26),(u0+d,V(d),26),(u0+d,V(d),47),(u0+d,V(k),47)],(-1,0,0));face('stone',[(u0+d,V(d),26),(u0+k,V(d),26),(u0+k,V(d),47),(u0+d,V(d),47)],(0,-sg,0));face('stone',[(u0+k,V(d),26),(u0+k,V(0),26),(u0+k,V(0),47),(u0+k,V(d),47)],(-1,0,0))
    E=[(-2.5,46.7),(0,46.7),(0,47.2),(.12,47.2),(.12,47.75),(.26,47.9),(.26,48.1),(.05,48.15),(.05,50.0),(.15,50.0),(.15,50.45),(.3,50.5),(.75,50.62),(.75,51.05),(.9,51.1),(.9,51.25),(1.25,51.65),(1.25,51.9),(-2,52.1)]
    p=[(UC,v0),(u0,v0),(u0,v1),(UC,v1)];sweep(p,E,False,1,cuts={7:('frieze',4.5*1.6,1.85)});dentils(p,.15,50.05,50.42,1,.62,.34,.28);face('roof',[(u0,v0,52.05),(UC,v0,52.05),(UC,v1,52.05),(u0,v1,52.05)],(0,0,1))
def deco(w,c,half):
    """arched lights between pilasters in the tower field"""
    for i in range(-2,3):
        x=c+i*2.85
        if half and i>0:continue
        w.grid(x,1.5,38.6,44.9,-1.55,3,8,.06,.05,True);w.ring(x,1.5,38.6,44.9,.2,.12,-1.7)
    w.panel('stone',c-(3.6 if half else 0),7.2 if half else 14.4,37.6,46.1,-1.7)
    for i in((-2,-1) if half else (-2,-1,0,1)):x=c+(i+.5)*2.85;w.slab('smooth',x-.36,x+.36,37.6,46.1,-1.7,-1.0,'bt');w.slab('smooth',x-.48,x+.48,45.5,46.1,-1.7,-.85,'t')
def main_dome():
    y=52.0;lathe(UC,VC,[(11.2,y),(11.2,y+.7),(10.9,y+.9),(10.9,y+1.3)],56);lathe(UC,VC,[(10.75,y+1.3),(10.75,y+2.3)],56,'band',(4.0,1.0,10.75));lathe(UC,VC,[(10.95,y+2.3),(10.95,y+2.6),(10.7,y+2.75)],56);lathe(UC,VC,[(10.72,y+2.75),(10.74,y+3.0)],56,'door',(40,40,10.7))
    n=36
    for i in range(n):# ring of small curled leaves
        a=i/n*2*np.pi;w=Wall((UC+10.62*math.cos(a),VC+10.62*math.sin(a)),(-math.sin(a),math.cos(a)),(math.cos(a),math.sin(a)));A=w.at;N=(math.cos(a),math.sin(a),.25)
        L=[(.50,0,.10),(.46,.45,.16),(.30,.85,.36),(.20,1.15,.68),(.22,1.38,.92),(.12,1.5,1.05)]
        for (w0,z0,o0),(w1,z1,o1) in zip(L,L[1:]):
            n2=(N[0]*(z1-z0),N[1]*(z1-z0),-(o1-o0));face('smooth',[A(-w0,y+3+z0,o0),A(w0,y+3+z0,o0),A(w1,y+3+z1,o1),A(-w1,y+3+z1,o1)],n2);face('smooth',[A(-w0,y+3+z0,o0-.2),A(w0,y+3+z0,o0-.2),A(w1,y+3+z1,o1-.2),A(-w1,y+3+z1,o1-.2)],tuple(-q for q in n2))
            for e in(-1,1):face('smooth',[A(e*w0,y+3+z0,o0-.2),A(e*w0,y+3+z0,o0),A(e*w1,y+3+z1,o1),A(e*w1,y+3+z1,o1-.2)],(-e*math.sin(a),e*math.cos(a),0))
    K=np.array([(10.55,55.0),(10.5,56.4),(10.25,58.0),(9.75,59.6),(8.95,61.3),(7.85,62.9),(6.6,64.15),(5.55,65.05),(4.1,66.3),(2.7,67.5)]);d=np.r_[0,np.cumsum(np.hypot(*np.diff(K,axis=0).T))]
    q=np.linspace(0,d[7],15);lathe(UC,VC,list(zip(np.interp(q,d,K[:,0]),np.interp(q,d,K[:,1]))),56,'stone',(TILE,TILE,10.55));lathe(UC,VC,[(5.62,64.96),(5.66,65.08),(5.48,65.2)],56);lathe(UC,VC,[(5.5,65.09),(4.1,66.3),(2.7,67.5)],56,'mosaic',(.9*1.01,.9*math.sqrt(3),4.4))
    k=67.45;lathe(UC,VC,[(2.6,k-.1),(2.9,k+.02),(2.9,k+.25),(2.6,k+.4),(2.5,k+.75),(1.9,k+1.05),(1.95,k+1.25),(1.3,k+1.4),(1.05,k+2.1),(1.25,k+2.25),(1.2,k+2.5),(.8,k+3.1),(.4,k+3.45),(.15,k+3.6),(.12,k+7.5),(.05,k+12.0),(0,k+12.1)],20,hard=40)
def inscription():
    L=30.5;y0,y1=25.2,26.35;v=-1.45-.035;face('inscription',[(UC+L/2,v-.005,y0),(UC-L/2,v-.005,y0),(UC-L/2,v-.005,y1),(UC+L/2,v-.005,y1)],(0,-1,0),np.array([[0,1],[1,1],[1,0],[0,0]],float))
def mirror(k):
    for m,s in S.items():
        for i in range(k[m],len(s.P)):p=s.P[i].copy();p[:,2]=-(2*UC+p[:,2]);n=s.N[i].copy();n[:,2]*=-1;s.P[i]=p;s.N[i]=n;s.I[i]=s.I[i][:,::-1]
build(True);main_dome();inscription();k={m:len(s.P) for m,s in S.items()};build(False);mirror(k)
# turn by the OSM azimuth, move into the local frame of overrides.json
a=.0154;O=np.array([192.674,0,-164.724]);pos=np.array([204.224,1.256,-210.856]);base=1.62
prims=[];mats=[];imgs=[];tex=[]
def add(name,maps,rough=None,**f):
    m={'name':name,'doubleSided':True,'pbrMetallicRoughness':{'metallicFactor':f.pop('metal',0),'roughnessFactor':1 if rough is None else rough,**f}}
    for key,b in(maps or {}).items():
        imgs.append((name+'_'+key,'image/png' if b[:4]==b'\x89PNG' else 'image/jpeg',b));tex.append(len(imgs)-1);t={'index':len(tex)-1}
        if key=='normal':m['normalTexture']=t
        elif key=='base':m['pbrMetallicRoughness']['baseColorTexture']=t
        else:m['pbrMetallicRoughness']['metallicRoughnessTexture']=t;m['pbrMetallicRoughness']['metallicFactor']=1 if name in('parliamentLattice',) else 0
    mats.append(m);return len(mats)-1
b,n,r=T.granite(1024,TILE,True);M={'stone':add('parliamentStone',{'normal':T.jpg(T.enc(n),90),'base':T.jpg(b),'rough':T.png(T.orm(r)[::2,::2])})}
b,n,r=T.granite(512,TILE,False);M['smooth']=add('parliamentSmooth',{'base':T.jpg(b)},.66)
b,n,r=T.frieze();M['frieze']=add('parliamentFrieze',{'normal':T.jpg(T.enc(n),90),'base':T.jpg(b)},.66)
b,n,r=T.band();M['band']=add('parliamentBand',{'normal':T.jpg(T.enc(n),90),'base':T.jpg(b)},.66)
b,n,r,mt,_=T.lattice();M['lattice']=add('parliamentLattice',{'normal':T.jpg(T.enc(n),90),'base':T.jpg(b,90),'rough':T.png(T.orm(r,mt)[::2,::2])})
b,n,r,_=T.mosaic();M['mosaic']=add('parliamentMosaic',{'normal':T.jpg(T.enc(n),90),'base':T.jpg(b,90)},.3)
b,n,r=T.inscription();M['inscription']=add('parliamentInscription',{'normal':T.jpg(T.enc(n),90),'base':T.jpg(b,90)},.6)
b,n,r=T.door();M['door']=add('parliamentDoor',{'normal':T.jpg(T.enc(n),90),'base':T.jpg(b,90)},.48)
b,n,r=T.pane();M['pane']=add('parliamentPane',{'normal':T.jpg(T.enc(n),90),'base':T.jpg(b,90),'rough':T.png(T.orm(r))})
M['glass']=add('parliamentGlass',None,.16,metal=.3,baseColorFactor=[.10,.155,.20,1]);M['dark']=add('parliamentDark',None,.7,baseColorFactor=[.05,.06,.07,1]);M['roof']=add('parliamentRoof',None,.85,baseColorFactor=[.46,.46,.45,1])
src=GLB(sys.argv[1]);src.j.update(images=[],textures=[],materials=[],samplers=src.j.get('samplers') or [{}])
c,s_=math.cos(a),math.sin(a);tot=0
for m,q in S.items():
    P,N,U,I=q.done();R=np.array([[c,0,-s_],[0,1,0],[s_,0,c]])
    P=P@R.T;N=N@R.T  # north axis (-z) leans east
    P=P+O-pos+[0,base,0];K=np.round(np.c_[P,N*100,U if U is not None else 0]*[1e4]*1 if 0 else np.c_[P*1e4,N*1e3,U*1e5]).astype(np.int64);_,first,inv=np.unique(K,axis=0,return_index=True,return_inverse=True);I=inv.reshape(-1)[I];o=np.argsort(first);rk=np.empty_like(o);rk[o]=np.arange(len(o));P,N,U,I=P[first[o]],N[first[o]],U[first[o]],rk[I]
    g=np.linalg.norm(np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]),axis=1);I=I[g>1e-7];tot+=len(I);prims.append(('new_parliament_'+mats[M[m]]['name'],M[m],P,N,U if 'Texture' in json.dumps(mats[M[m]]) else None,I));print(m,len(P),len(I))
write(sys.argv[2],src,prims,imgs,mats);print('triangles',tot,'bytes',os.path.getsize(sys.argv[2]))
