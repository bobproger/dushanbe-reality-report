"""Stage 38: telecom service complex, Rudaki 57 (OSM ways 1069549958/959/960 and podium 1069827450) after photographs of 2018-2026.
Plan positions are the OSM outlines. Heights, bays, entablature and the plan of the portal come from a joint camera fit of three photographs (one at night
from Rudaki, two of January 2024 from the monument, listed in PHOTO_SOURCES37.md); the scale was checked against people, cars and the lamps of the square.
The sides that no photograph shows repeat the visible ones on the towers and stay plain on the podium. Estimates, not a survey.
World metres (x east, y up, z south). Usage: python3 build_telecom.py <any glb, only its container is reused> <public/models>"""
import sys,os,math,json,numpy as np
HERE=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[os.path.join(HERE,'..','stage37'),HERE]
from glbkit import GLB,Soup,write
import telecom_textures as T
from parliament_textures import jpg,png,enc,orm
geo={b['id']:np.array(b['points'],float) for b in json.load(open(os.path.join(HERE,'../../../public/geo/local.json')))['buildings']}
POS={1069549958:(76.687,1.979,112.185),1069549959:(141.091,3.198,113.956),1069549960:(109.482,2.799,136.002),1069827450:(104.235,3.205,116.845)}
TILE=dict(panel=(3.7,3.7),screen=(1.2,1.2),granite=(3.8,3.8),plain=(3.8,3.8),pilaster=(3.8,3.8),plinth=(3.8,3.8))
MATS=('panel','curtain','screen','granite','plain','pilaster','plinth','window','sign','led','roof','dome','rib','pole','red','white','green','shade','pod')
S={}
def begin():S.clear();S.update({k:Soup(1/3.7) for k in MATS})
def poly(m,P,n,uv=None):
    P=np.array(P,float);n=np.array(n,float);n/=np.linalg.norm(n);g=np.zeros(3)
    for i in range(1,len(P)-1):g+=np.cross(P[i]-P[0],P[i+1]-P[0])
    if uv is None:
        t=TILE.get(m,(3.7,3.7));h=np.array([n[2],0,-n[0]]);l=np.linalg.norm(h);uv=np.c_[P@(h/l)/t[0],-P[:,1]/t[1]] if l>.3 else P[:,[0,2]]/t[0]
    S[m].add(P,np.tile(n,(len(P),1)),np.array(uv,float),[[0,i,i+1] if g@n>0 else [0,i+1,i] for i in range(1,len(P)-1)])
class Wall:
    """vertical plane from a to b (x,z); u runs from a, o = distance outwards"""
    def __init__(s,a,b,out):
        s.a=np.array(a,float);d=np.array(b,float)-s.a;s.L=float(np.hypot(*d));s.d=d/s.L;s.n=np.array([-s.d[1],s.d[0]]);s.n*=1 if s.n@(np.array(out,float))>0 else -1
    def at(s,u,y,o=0.):p=s.a+s.d*u+s.n*o;return(p[0],y,p[1])
    def N(s,u=0,y=0,o=1):q=s.d*u+s.n*o;return(q[0],y,q[1])
    def quad(s,m,u0,u1,y0,y1,o=0.,uv=None):
        if u1-u0<1e-3 or y1-y0<1e-3:return
        if m=='curtain':p=max(1,round((u1-u0)/1.25));k=round(u0/1.25)%4;uv=[(k/4,-y0/7.4),((k+p)/4,-y0/7.4),((k+p)/4,-y1/7.4),(k/4,-y1/7.4)]
        poly(m,[s.at(u0,y0,o),s.at(u1,y0,o),s.at(u1,y1,o),s.at(u0,y1,o)],s.N(),uv)
    def box(s,m,u0,u1,y0,y1,o0,o1,skip=''):
        s.quad(m,u0,u1,y0,y1,o1)
        if 'l' not in skip:poly(m,[s.at(u0,y0,o0),s.at(u0,y0,o1),s.at(u0,y1,o1),s.at(u0,y1,o0)],s.N(-1,0,0))
        if 'r' not in skip:poly(m,[s.at(u1,y0,o0),s.at(u1,y0,o1),s.at(u1,y1,o1),s.at(u1,y1,o0)],s.N(1,0,0))
        if 't' not in skip:poly(m,[s.at(u0,y1,o0),s.at(u1,y1,o0),s.at(u1,y1,o1),s.at(u0,y1,o1)],(0,1,0))
        if 'b' not in skip:poly(m,[s.at(u0,y0,o0),s.at(u1,y0,o0),s.at(u1,y0,o1),s.at(u0,y0,o1)],(0,-1,0))
    def shape(s,m,pts,o,uv=None):poly(m,[s.at(u,y,o) for u,y in pts],s.N(),uv)
def lathe(m,x,z,prof,n=16,hard=40,rot=0.,flat=False):
    th=np.arange(n+1)/n*2*np.pi+rot;c,si=np.cos(th),np.sin(th);pr=np.array(prof,float);d=np.diff(pr,axis=0);nr=np.stack([d[:,1],-d[:,0]],1);nr/=np.linalg.norm(nr,axis=1,keepdims=True);ang=np.degrees(np.arctan2(d[:,1],d[:,0]))
    if flat:
        for k in range(len(d)):
            for i in range(n):a=(th[i]+th[i+1])/2;q=[(x+r*math.cos(t),y,z+r*math.sin(t)) for r,y,t in((pr[k,0],pr[k,1],th[i]),(pr[k,0],pr[k,1],th[i+1]),(pr[k+1,0],pr[k+1,1],th[i+1]),(pr[k+1,0],pr[k+1,1],th[i]))];poly(m,[p for j,p in enumerate(q) if j<2 or pr[k+1,0]>1e-6 or j==2],(nr[k,0]*math.cos(a),nr[k,1],nr[k,0]*math.sin(a)))
        return
    for k in range(len(d)):
        A=[]
        for e,j in((0,k-1),(1,k+1)):
            q=nr[k]
            if 0<=j<len(d) and abs((ang[j]-ang[k]+180)%360-180)<hard:q=nr[k]+nr[j];q=q/np.linalg.norm(q)
            r,y=pr[k+e];A.append((np.stack([x+r*c,np.full(n+1,y),z+r*si],1),np.stack([q[0]*c,np.full(n+1,q[1]),q[0]*si],1),np.stack([th*max(pr[:,0])/3.8,np.full(n+1,-y/3.8)],1)))
        i=np.arange(n);I=np.r_[np.stack([i,i+n+2,i+1],1),np.stack([i,i+n+1,i+n+2],1)];P=np.r_[A[0][0],A[1][0]];N=np.r_[A[0][1],A[1][1]];g=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);f=(g*N[I[:,0]]).sum();I=I[np.linalg.norm(g,axis=1)>1e-7]
        S[m].add(P,N,np.r_[A[0][2],A[1][2]],I if f>0 else I[:,::-1])
def triang(P):
    """ear clipping of a simple polygon (x,z)"""
    P=[tuple(p) for p in P];A=sum(P[i][0]*P[(i+1)%len(P)][1]-P[(i+1)%len(P)][0]*P[i][1] for i in range(len(P)));V=list(range(len(P)));V=V if A>0 else V[::-1];o=[];cr=lambda a,b,c:(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    while len(V)>3:
        for k in range(len(V)):
            a,b,c=V[k-1],V[k],V[(k+1)%len(V)]
            if cr(P[a],P[b],P[c])<=1e-9:continue
            if any(cr(P[a],P[b],P[q])>=-1e-9 and cr(P[b],P[c],P[q])>=-1e-9 and cr(P[c],P[a],P[q])>=-1e-9 for q in V if q not in(a,b,c)):continue
            o.append((a,b,c));V.pop(k);break
        else:break
    return o+[tuple(V)]
def cap(m,P,y,up=1):
    for t in triang(P):poly(m,[(P[i][0],y,P[i][1]) for i in t],(0,up,0))
def outline(P):
    """walls of a closed plan; ea, eb: how far a face has to run on at 1 m in front of the wall to meet the next one at the corner"""
    c=np.mean(P,0);W=[Wall(P[i],P[(i+1)%len(P)],(np.array(P[i])+P[(i+1)%len(P)])/2-c) for i in range(len(P))]
    for a,b in zip(W,W[1:]+W[:1]):
        q=float(a.d@b.d);out=float(a.d@b.n)<0;t=math.sqrt(max(0,(1-q)/(1+q))) if out and q>-.9 else 0;a.eb=b.ea=t
    return W
D=.35   # the stone bays stand in front of the glass
Y0=21.5 # everything below is inside the podium; a floor there keeps the towers closed for the occlusion solids
def strips(w,spec,y0,y1,rev=False):
    """spec [(share of the face width, kind)]: w white bay, g glass, s perforated screen; returns the edges"""
    tot=sum(a for a,_ in spec);e=[0]
    for a,_ in spec:e.append(e[-1]+a/tot*w.L)
    k=[q for _,q in spec]
    if rev:e=[w.L-x for x in e[::-1]];k=k[::-1]
    for a,b,q in zip(e,e[1:],k):
        if q=='g':w.quad('curtain',a,b,y0,y1)
        elif q=='w':w.box('panel',a,b,y0,y1,0,D)
        else:w.quad('screen',a,b,y0,y1,D-.12)
    return e,k
def floor(P):
    cap('roof',[tuple(p) for p in P],Y0,-1)
    for w in outline(P):poly('panel',[w.at(0,Y0,0),w.at(w.L,Y0,0),w.at(w.L+D*w.eb,Y0,D),w.at(-D*w.ea,Y0,D)],(0,-1,0))
def crown(w,y0,y1,slits=0,raised=None):
    l,r=-D*w.ea,w.L+D*w.eb;w.quad('panel',l,r,y0,y1,D);poly('panel',[w.at(0,y0,0),w.at(w.L,y0,0),w.at(r,y0,D),w.at(l,y0,D)],(0,-1,0));w.box('panel',l-.06,r+.06,y1-.45,y1,-.5,D+.14)
    if slits:
        p=1.33*w.L/9.05;h=.33
        for i in range(slits):c=w.L/2+(i-(slits-1)/2)*p;w.quad('shade',c-h,c+h,92.8,94.9,D+.02)
    if raised:
        a,b,t=raised;w.box('panel',a,b,y0+1.2,t,-3.5,D+.22);w.box('panel',a-.1,b+.1,t-.4,t,-3.6,D+.34)
CH=[(2.05,'g'),(4.65,'w'),(2.3,'g')];MID=[(1.25,'g'),(2.5,'w'),(4.6,'g'),(2.5,'w'),(1.25,'g')];LONG=[(1.,'w'),(4.9,'s'),(1.,'w'),(1.1,'g'),(2.4,'w'),(3.2,'g'),(2.7,'w'),(2.4,'g')]
GT=91.7;BAND=(65.2,69.6)
def arched(w,a,b,y):
    """head of the middle glass bay: two small steps and a flat gable"""
    c=(a+b)/2;h=(b-a)/2;w.shape('curtain',[(a,GT),(b,GT),(b,y+1.3),(b-.45,y+1.5),(c+.9,y+2.1),(c-.9,y+2.1),(a+.45,y+1.5),(a,y+1.3)],D+.03,[(0,0),(1,0),(1,-.18),(.9,-.2),(.7,-.28),(.3,-.28),(.1,-.2),(0,-.18)])
def side_tower(i,mirror):
    begin();P=geo[i];P=P[:-1] if np.allclose(P[0],P[-1]) else P;W=outline(P)
    kind=('L','K','M','K','L','K','M','K') if not mirror else ('K','M','K','L','K','M','K','L')
    if not mirror:W=[W[7]]+W[:7];kind=('L','K','M','K','L','K','M','K')   # starts with the long north-west face
    for w,k in zip(W,kind):
        if k=='L':
            # the perforated screen stands at the northern end of the outer face and, by symmetry, at the southern end of the inner one
            north=w.a[1]<(w.a+w.d*w.L)[1];outer=(w.n[0]<0)!=mirror;strips(w,LONG,Y0,GT,rev=north!=outer);crown(w,GT,96.9,raised=(w.L*.30,w.L*.68,99.0))
        elif k=='K':
            for a,b in((Y0,BAND[0]),(BAND[1],GT)):strips(w,CH,a,b)
            w.quad('curtain',0,w.L,*BAND,.02);w.box('panel',0,w.L,BAND[1],BAND[1]+1.25,0,D+.2);w.box('panel',0,w.L,BAND[0]-1.25,BAND[0],0,D+.2);crown(w,GT,97.2,5)
        else:e,_=strips(w,MID,Y0,GT);crown(w,GT,97.0,raised=(w.L*.09,w.L*.91,99.4));arched(w,e[2],e[3],GT)
    floor(P);cap('roof',[tuple(p) for p in P],96.2);c=P.mean(0)
    lathe('pod',*c,[(7.9,96.2),(7.9,100.4),(8.3,100.5),(8.3,100.9),(5.2,102.4),(0,103.)],8,rot=math.pi/8,flat=True);lathe('pole',*c,[(.12,102.9),(.06,106.5),(0,106.5)],6)
def middle_tower():
    begin();P=geo[1069549960];P=P[:-1] if np.allclose(P[0],P[-1]) else P;W=outline(P);c=P.mean(0);GL=113.2;TOP=118.7
    for w in W:
        y=abs(w.d[0]);mid=(w.a+w.d*w.L/2)-c;front=abs(mid[1])>12
        if w.L>12:# side faces
            for a,b in((Y0,66.3),(70.5,GL)):strips(w,[(3.85,'w'),(3.1,'g'),(5.9,'w')],a,b,rev=w.d[1]>0)
        elif front and w.L<5.9 and y>.97:# shoulders beside the glass bay
            for a,b in((Y0,66.3),(70.5,GL)):strips(w,[(2.45,'w'),(1.05,'g'),(1.4,'w'),(.65,'g')],a,b,rev=(w.d[0]>0)==(mid[0]>0))
        else:w.quad('curtain',0,w.L,Y0,GL)
        o=.03 if w.L<5 or w.L>9 and w.L<10 else .2;l,r=-.2*w.ea-.01,w.L+.2*w.eb+.01;w.quad('curtain',l,r,66.3,70.5,o)
        for y_,u in((66.3,-1),(70.5,1)):poly('panel',[w.at(0,y_,-.05),w.at(w.L,y_,-.05),w.at(r,y_,o),w.at(l,y_,o)],(0,u,0))
        crown(w,GL,TOP)
        if front and 9<w.L<12:
            a,b=.9,w.L-.9;m=w.L/2;w.shape('curtain',[(a,GL),(b,GL),(b,GL+.5),(m+1.,GL+1.1),(m-1.,GL+1.1),(a,GL+.5)],D+.03,[(0,0),(1,0),(1,-.07),(.6,-.15),(.4,-.15),(0,-.07)])
            if w.n[1]<0:w.box('shade',m-3.7,m+3.7,70.2,89.9,.05,.5);w.quad('led',m-3.5,m+3.5,70.4,89.7,.52)
    floor(P);cap('roof',[tuple(p) for p in P],TOP-.7);x,z=c[0],c[1]-4.
    lathe('panel',x,z,[(7.3,118),(7.3,118.9),(6.9,119.1),(6.9,121.3),(7.25,121.5),(7.25,122.1),(6.9,122.2)],32,hard=30)
    for k in range(16):a=(k+.5)/16*2*math.pi;n=np.array([math.cos(a),math.sin(a)]);t=np.array([-n[1],n[0]]);p=np.array([x,z])+n*6.93;w=Wall(p-t*.55,p+t*.55,n);w.quad('shade',0,1.1,119.4,121.1,.02)
    q=np.linspace(0,math.pi/2,9);lathe('dome',x,z,[(6.85*math.cos(a),122.2+4.3*math.sin(a)) for a in q[:-1]]+[(.5,126.48)],32,hard=60);lathe('rib',x,z,[(.5,126.4),(.62,126.7),(.3,127.1),(.34,127.4),(.08,127.8),(0,130.2)],8)
    for k in range(16):
        a=k/16*2*math.pi;n=np.array([math.cos(a),math.sin(a)]);t=np.array([-n[1],n[0]])*.09
        for u,v in zip(q[:-1],q[1:]):r0,y0,r1,y1=6.93*math.cos(u),122.2+4.38*math.sin(u),6.93*math.cos(v),122.2+4.38*math.sin(v);A=np.array([x,z])+n*r0;B=np.array([x,z])+n*r1;poly('rib',[(*(A-t)[[0]],y0,(A-t)[1]),(*(A+t)[[0]],y0,(A+t)[1]),(*(B+t)[[0]],y1,(B+t)[1]),(*(B-t)[[0]],y1,(B-t)[1])],(n[0]*math.cos((u+v)/2),math.sin((u+v)/2),n[1]*math.cos((u+v)/2)))
    for a,b in(((99.2,123.2),(89.2,108.4)),((119.4,122.2),(127.6,109.4))):# bridges
        a,b=np.array(a),np.array(b);d=(b-a)/np.hypot(*(b-a));n=np.array([-d[1],d[0]])
        for s in(1,-1):w=Wall(a+n*s*2.4,b+n*s*2.4,n*s);w.quad('curtain',0,w.L,66.6,70.2);w.box('shade',0,w.L,70.2,70.6,-.3,.1);w.box('shade',0,w.L,66.0,66.6,-.3,.1)
        cap('roof',[tuple(a+n*2.4),tuple(b+n*2.4),tuple(b-n*2.4),tuple(a-n*2.4)],70.6);cap('roof',[tuple(a+n*2.4),tuple(b+n*2.4),tuple(b-n*2.4),tuple(a-n*2.4)],66.,-1)
# ---- podium. local plan: s towards the west along the front, n outwards (north)
M0=np.array([101.657,60.3]);SX=np.array([-.9971,.0765]);NX=np.array([-.0765,-.9971]);pl=lambda s,n:M0+SX*s+NX*n
TOP=24.5;UND=16.1;WT=22.7
def offset(path,o,closed=False):
    """path of Walls -> mitred corner points moved outwards by o"""
    n=len(path);out=[]
    for i in range(n+1):
        a=path[i-1] if i>0 else None;b=path[i] if i<n else None
        if a is None:out.append(b.a+b.n*o)
        elif b is None:out.append(a.a+a.d*a.L+a.n*o)
        else:m=a.n+b.n;k=m@a.n;out.append(b.a+m/k*o if k>.25 else b.a+b.n*o)
    return out
def sweep(path,prof,mat='plain'):
    """profile [(out,y)] bottom to top along consecutive Walls"""
    R=[offset(path,o) for o,_ in prof]
    for i,w in enumerate(path):
        for k in range(len(prof)-1):
            a,b,c,d=R[k][i],R[k][i+1],R[k+1][i+1],R[k+1][i];y0,y1=prof[k][1],prof[k+1][1];do=prof[k+1][0]-prof[k][0]
            if abs(y1-y0)+abs(do)<1e-6:continue
            n=(w.n[0]*(y1-y0),-do,w.n[1]*(y1-y0));poly(mat,[(a[0],y0,a[1]),(b[0],y0,b[1]),(c[0],y1,c[1]),(d[0],y1,d[1])],n,None if y1-y0>.05 else [(0,0),(w.L/3.8,0),(w.L/3.8,.1),(0,.1)])
ENT=[(-1.2,UND),(.0,UND),(.0,16.4),(.18,16.45),(.18,17.15),(.0,17.25),(.0,19.8),(.16,19.9),(.16,20.2),(.05,20.25),(.05,20.6),(.3,20.72),(.3,21.0),(.08,21.1),(.08,22.5),(.26,22.6),(.26,23.1),(.1,23.2),(.1,24.1),(.34,24.2),(.34,TOP),(-.8,TOP)]
WEN=[(-1.2,UND),(.0,UND),(.0,16.4),(.18,16.45),(.18,17.15),(.0,17.25),(.0,19.8),(.16,19.9),(.16,20.2),(.05,20.25),(.05,20.6),(.28,20.72),(.28,21.0),(.06,21.1),(.06,22.1),(.3,22.2),(.3,WT),(-.8,WT)]
def light(w,c,y0=17.75,y1=19.3,o=0.):w.box('plain',c-.56,c+.56,y0-.12,y1+.12,o,o+.07);w.quad('shade',c-.43,c+.43,y0,y1,o+.08)
def gable(w,c,o=.05):
    """raised moulding over the sign: steps up and meets in a low gable"""
    L=[(-3.9,20.05),(-3.3,20.05),(-3.3,21.15),(0,22.25),(3.3,21.15),(3.3,20.05),(3.9,20.05)]
    for (a,y0),(b,y1) in zip(L,L[1:]):
        t=np.array([b-a,y1-y0]);l=np.hypot(*t);t/=l;q=np.array([-t[1],t[0]])*.2;A=np.array([c+a,y0])-t*.18;B=np.array([c+b,y1])+t*.18
        p=[A-q,B-q,B+q,A+q];w.shape('plain',p,o+.36)
        for (e,f) in zip(p,p[1:]+p[:1]):g=f-e;m=np.array([g[1],-g[0]]);m/=np.hypot(*m);poly('plain',[w.at(*e,o-.1),w.at(*f,o-.1),w.at(*f,o+.36),w.at(*e,o+.36)],w.N(m[0],m[1],0))
def opening(w,c,wd,y0,ys,yt,o,rec=.55):
    """arched tall window in a wall plane at offset o; returns the head outline"""
    h=wd/2;r=[(-h,ys),(-h+.06*wd,ys+.45*(yt-ys)),(-h+.13*wd,ys+.5*(yt-ys)),(-.20*wd,ys+.9*(yt-ys)),(0,yt),(.20*wd,ys+.9*(yt-ys)),(h-.13*wd,ys+.5*(yt-ys)),(h-.06*wd,ys+.45*(yt-ys)),(h,ys)]
    P=[(c-h,y0),(c+h,y0)]+[(c+a,b) for a,b in r[::-1]];uv=[((u-c+h)/wd,1-(y-y0)/(yt-y0)) for u,y in P];w.shape('window',P,o-rec,uv)
    for (u0,v0),(u1,v1) in zip(P[1:]+P[:1],P[2:]+P[:2]):
        g=np.array([u1-u0,v1-v0]);l=np.hypot(*g)
        if l<1e-6 or v0==v1==y0:continue
        m=np.array([-g[1],g[0]])/l;poly('plain',[w.at(u0,v0,o-rec),w.at(u1,v1,o-rec),w.at(u1,v1,o),w.at(u0,v0,o)],w.N(m[0],m[1],0))
    return[(c+a,b) for a,b in r]
def pierced(w,m,u0,u1,y0,y1,holes,o):
    """wall [u0,u1]x[y0,y1] with arched openings [(c,wd,base,spring,top)]"""
    e=u0
    for c,wd,b,ys,yt in sorted(holes):
        h=opening(w,c,wd,b,ys,yt,o);w.quad(m,e,c-wd/2,y0,y1,o)
        if b>y0:w.quad(m,c-wd/2,c+wd/2,y0,b,o)
        for (a0,z0),(a1,z1) in zip(h,h[1:]):
            if a1-a0>1e-6:w.shape(m,[(a0,z0),(a1,z1),(a1,y1),(a0,y1)],o)
        e=c+wd/2
    w.quad(m,e,u1,y0,y1,o)
def column(w,c,o,r=.64,y0=0.,y1=UND):
    x,_,z=w.at(c,0,o);lathe('plinth',x,z,[(r*1.5,y0-2),(r*1.5,y0+1.5),(r*1.2,y0+1.6)],4,rot=math.atan2(w.d[1],w.d[0])+math.pi/4,flat=True);lathe('pilaster',x,z,[(r*1.18,y0+1.5),(r*1.18,y0+1.8),(r,y0+2.1),(r*.94,y1-1.7),(r*1.06,y1-1.62),(r*1.06,y1-1.45),(r*.94,y1-1.38),(r*.96,y1-1.),(r*1.3,y1-.55),(r*1.3,y1-.3)],16,hard=35);lathe('pilaster',x,z,[(r*1.75,y1-.3),(r*1.95,y1-.24),(r*1.95,y1)],4,rot=math.atan2(w.d[1],w.d[0])+math.pi/4,flat=True)
def podium_house():
    begin();P=geo[1069827450];G=-2.5
    a,b,c,d=(9.66,0.),(16.95,-7.15),(22.3,-6.65),(25.75,-14.05)
    for sg in(1,-1):
        q=lambda p:pl(sg*p[0],p[1]);A,B,C,E=q(a),q(b),q(c),q(d);wb=Wall(A,B,q((9,3))-q((0,-9)));wc=Wall(B,C,NX);we=Wall(C,E,SX*sg)
        # wing on the OSM direction, 2.8 m behind the corner pylon
        end=np.array((52.147,122.33) if sg>0 else (163.229,117.435));start=np.array((90.804,61.132) if sg>0 else (112.511,59.467));dr=(end-start)/np.hypot(*(end-start));nn=np.array([-dr[1],dr[0]]);nn*=1 if nn@(SX*sg)>0 else -1;f=E-nn*2.8;L=(end-f)@dr;ww=Wall(f,f+dr*L,nn)
        # chamfer: window, engaged column, deep corner under the entablature
        o=-.45;pierced(wb,'granite',0,6.85,1.,UND,[(3.1,2.5,1.2,13.0,14.6)],o);wb.box('plinth',0,6.85,G,1.,o-.6,o+.16,'lb');column(wb,6.15,-.35);
        J=wc.at(-5.0,0,0);J=np.array([J[0],J[2]]);k=wb.at(6.85,0,o);k=np.array([k[0],k[2]]);w2=Wall(k,J,wb.d);w2.quad('granite',0,w2.L,G,UND)
        poly('plain',[(A[0],UND,A[1]),(B[0],UND,B[1]),(J[0],UND,J[1]),(k[0],UND,k[1]),(*(A-wb.n*.6)[[0]],UND,(A-wb.n*.6)[1])],(0,-1,0))
        wc.quad('granite',-5.,wc.L,2.1,UND);wc.box('plinth',-5.,wc.L+.2,G,2.1,-.5,.2,'lb');wc.box('shade',-2.55,4.0,4.5,13.75,0,.28);wc.quad('led',-2.35,3.8,4.7,13.55,.3)
        we.quad('granite',0,we.L,2.1,UND);we.box('plinth',-.2,we.L+.2,G,2.1,-.5,.2,'lb')
        r=Wall(E,f,dr);r.quad('granite',0,r.L,2.1,UND);r.box('plinth',0,r.L,G,2.1,-.4,.2,'b')
        for i in range(4):light(wb,2.55+i*1.95)
        # wing: windows between round pilasters, attic lights in threes
        C0=[2.9+i*5.85 for i in range(3)];por=(20.6,40.2);rest=[u for u in(43.2,49.05,54.9) if u+2.9<L];
        pierced(ww,'granite',0,por[0],.8,UND,[(u,4.,.9,13.1,14.4) for u in C0],-.3);ww.box('plinth',0,por[0],G,.8,-.8,-.1,'b')
        pierced(ww,'granite',por[0],por[1],.8,UND,[(por[0]+2.9+5.6*i,4.,.9,13.1,14.4) for i in range(3)]+[(por[1]-2.6,3.4,.9,13.1,14.4)],-.9)
        pierced(ww,'granite',por[1],L,.8,UND,[(u,4.,.9,13.1,14.4) for u in rest],-.3);ww.box('plinth',por[0],L,G,.8,-1.2,-.1,'b')
        for u in [5.83,11.68,17.53]+[x+2.92 for x in rest]:
            if u<L-1:column(ww,u,-.25,.78)
        for u in C0+rest:
            for e in(-1.35,0,1.35):light(ww,u+e)
        pw=Wall(np.array(ww.at(por[0],0,2.6))[[0,2]],np.array(ww.at(por[1],0,2.6))[[0,2]],nn)
        for i in range(4):u=1.1+(pw.L-2.2)*i/3;pw.box('pilaster',u-.85,u+.85,1.4,UND-.6,-1.9,-.2,'tb');pw.box('pilaster',u-1.,u+1.,UND-.6,UND,-2.05,-.05,'t');pw.box('plinth',u-1.05,u+1.05,G,1.4,-2.1,0,'b')
        gable(pw,pw.L/2)
        for i in range(3):
            for e in(-1.35,0,1.35):
                if i!=1:light(pw,pw.L*(i+.5)/3+e)
        side=[Wall(np.array(ww.at(por[0],0,0))[[0,2]],pw.a,-dr),pw,Wall(np.array(pw.at(pw.L,0,0))[[0,2]],np.array(ww.at(por[1],0,0))[[0,2]],dr)]
        sweep([Wall(ww.a,side[0].a,nn)]+side+[Wall(side[2].a+side[2].d*side[2].L,ww.a+ww.d*L,nn)],WEN);cap('plain',[tuple(pw.a),tuple(pw.a+pw.d*pw.L),tuple(np.array(ww.at(por[1],0,-1))[[0,2]]),tuple(np.array(ww.at(por[0],0,-1))[[0,2]])],UND+.02,-1)
        if sg>0:west=(A,B,C,E,f,ww,wb,wc,we,r)
        else:east=(A,B,C,E,f,ww,wb,wc,we,r)
    # portal
    A,Al=west[0],east[0];wa=Wall(Al,A,NX);m=wa.L/2;pierced(wa,'granite',0,wa.L,1.,UND,[(m+x,3.4,1.2,13.2,14.9) for x in(-5.9,0,5.9)],-.45)
    for x in(-8.75,-2.95,2.95,8.75):column(wa,m+x,-.3)
    for i in range(6):wa.box('plinth',-.6-i*.05,wa.L+.6+i*.05,G if i==5 else 1.-i*.22-.22,1.-i*.22,-1,.35+(i+1)*.42,'b')
    wa.quad('sign',0,wa.L,17.0,20.0-.1,.035,[(0,1),(1,1),(1,0),(0,0)]);gable(wa,m)
    rev=lambda w:Wall(w.a+w.d*w.L,w.a,w.n)
    path=[rev(w) for w in(east[9],east[8],east[7],east[6])]+[wa]+[west[i] for i in(6,7,8,9)];sweep(path,ENT)
    top=[tuple(east[4])]+[tuple(w.a) for w in path[1:]]+[tuple(west[4])];cap('roof',top,TOP-.35)
    bk=Wall(west[4],east[4],-NX);bk.quad('plain',0,bk.L,WT-.5,TOP,0)
    # plain back of the podium and its roof
    Q=[tuple(west[5].a+west[5].d*west[5].L)]+[tuple(p) for p in P[2:-1] if not np.allclose(p,(163.229,117.435))]
    Q=[q for q in Q if not(abs(q[0]-90.804)<.01 or abs(q[0]-112.511)<.01)]+[tuple(east[5].a+east[5].d*east[5].L)];cen=P[:-1].mean(0)
    back=[Wall(p,q,(np.array(p)+q)/2-cen) for p,q in zip(Q,Q[1:])]
    for w in back:w.quad('granite',0,w.L,.8,UND,-.3);w.quad('plinth',0,w.L,G,.8,-.1)
    sweep(back,WEN);ins=lambda w,u:tuple(np.array(w.at(u,0,-.4))[[0,2]]);cap('roof',[tuple(west[4])]+Q+[tuple(east[4])],WT-.35)
    # dome with a flag mast
    x,z=103.6,75.3;lathe('plain',x,z,[(6.4,TOP-.5),(6.4,24.85),(6.05,25.)],40);R=6.0;H=5.75;q=np.linspace(0,math.pi/2,10);lathe('dome',x,z,[(R*math.cos(a),24.95+H*math.sin(a)) for a in q[:-1]]+[(.35,24.95+H)],40,hard=60)
    for k in range(16):
        a=k/16*2*math.pi;n=np.array([math.cos(a),math.sin(a)]);t=np.array([-n[1],n[0]])*.08
        for u,v in zip(q[:-1],q[1:]):r0,y0,r1,y1=(R+.07)*math.cos(u),24.95+(H+.07)*math.sin(u),(R+.07)*math.cos(v),24.95+(H+.07)*math.sin(v);A0=np.array([x,z])+n*r0;B0=np.array([x,z])+n*r1;poly('rib',[(A0[0]-t[0],y0,A0[1]-t[1]),(A0[0]+t[0],y0,A0[1]+t[1]),(B0[0]+t[0],y1,B0[1]+t[1]),(B0[0]-t[0],y1,B0[1]-t[1])],(n[0]*math.cos((u+v)/2),math.sin((u+v)/2),n[1]*math.cos((u+v)/2)))
    lathe('pole',x,z,[(.14,30.9),(.1,35.),(.07,41.4),(.16,41.5),(0,41.75)],8)
    xs=np.linspace(0,3.9,7);wav=lambda u:.22*math.sin(u*2.1)*min(1,u/1.2)
    for m_,y0,y1 in(('red',40.55,41.2),('white',39.9,40.55),('green',39.25,39.9)):
        for u,v in zip(xs,xs[1:]):poly(m_,[(x-.1-u,y0-u*.05,z+wav(u)),(x-.1-v,y0-v*.05,z+wav(v)),(x-.1-v,y1-v*.05,z+wav(v)),(x-.1-u,y1-u*.05,z+wav(u))],(0,0,-1))
# ---- materials, one shared definition for the four files
def maps(n,b,nm,r,mt=None,q=90,half=True):return n,dict(normal=jpg(enc(nm),q),base=jpg(b,q),rough=png(orm(r,mt if mt is not None else 0.)[::2,::2] if half else orm(r,mt if mt is not None else 0.)))
b,nm,r=T.podium();plain=T.podium(joints=False);DEF={}
DEF['panel']=('telecomPanel',*T.panels(),None);DEF['curtain']=('telecomGlass',*T.curtain(),None);DEF['screen']=('telecomLattice',*T.screen(),None);DEF['granite']=('telecomGranite',b,nm,r,None);DEF['plain']=('telecomPlain',plain[0],plain[1],plain[2],None)
DEF['pilaster']=('telecomPilaster',plain[0]*np.array([.97,.955,.93]),plain[1],plain[2],None);DEF['plinth']=('telecomPlinth',plain[0]*np.array([.76,.66,.59]),plain[1],plain[2]*.75,None);DEF['window']=('telecomShopfront',*T.window(),None);DEF['sign']=('telecomSign',*T.sign())
FLAT=dict(led=('telecomScreenOff',.34,.2,(.022,.027,.03)),roof=('telecomRoof',.85,0,(.40,.41,.41)),dome=('telecomDome',.46,.35,(.50,.36,.27)),rib=('telecomDomeRib',.5,.35,(.34,.25,.19)),pole=('telecomPole',.4,.6,(.62,.62,.60)),red=('telecomFlagRed',.8,0,(.60,.03,.03)),white=('telecomFlagWhite',.8,0,(.85,.85,.83)),green=('telecomFlagGreen',.8,0,(.02,.30,.08)),shade=('telecomDark',.35,.1,(.05,.06,.07)),pod=('telecomPlant',.55,.3,(.27,.31,.35)))
CACHE={k:(maps(*v[:4],v[4])[1]) for k,v in DEF.items()}
DOME2=('telecomDomeGrey',.5,.45,(.25,.27,.29));RIB2=('telecomDomeGreyRib',.5,.4,(.36,.37,.38))
def export(i,name):
    prims=[];mats=[];imgs=[];tex=[];pos=np.array(POS[i]);tot=0
    for k in MATS:
        if not len(S[k].P):continue
        P,N,U,I=S[k].done();P=P-pos;K=np.round(np.c_[P*2e3,N*300,(U if U is not None else np.zeros((len(P),2)))*4e3]).astype(np.int64);_,first,inv=np.unique(K,axis=0,return_index=True,return_inverse=True);I=inv.reshape(-1)[I];P,N,U=P[first],N[first],U[first] if U is not None else None
        g=np.linalg.norm(np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]),axis=1);I=I[g>1e-7];tot+=len(I)
        if k in DEF:
            m={'name':DEF[k][0],'doubleSided':True,'pbrMetallicRoughness':{'metallicFactor':1 if DEF[k][4] is not None else .35 if k=='curtain' else 0,'roughnessFactor':1}}
            for key in('normal','base','rough'):
                d=CACHE[k][key];imgs.append((DEF[k][0]+'_'+key,'image/png' if key=='rough' else 'image/jpeg',d));t={'index':len(imgs)-1}
                if key=='normal':m['normalTexture']=t
                else:m['pbrMetallicRoughness']['baseColorTexture' if key=='base' else 'metallicRoughnessTexture']=t
        else:
            f=(DOME2 if k=='dome' else RIB2) if i==1069549960 and k in('dome','rib') else FLAT[k];m={'name':f[0],'doubleSided':True,'pbrMetallicRoughness':{'metallicFactor':f[2],'roughnessFactor':f[1],'baseColorFactor':[*f[3],1]}}
        mats.append(m);prims.append((f'{name}_{k}',len(mats)-1,P,N,U if k in DEF else None,I))
    src=GLB(sys.argv[1]);src.j.update(images=[],textures=[],materials=[],samplers=src.j.get('samplers') or [{}]);p=os.path.join(sys.argv[2],name+'.glb');write(p,src,prims,imgs,mats);print(name,'triangles',tot,'bytes',os.path.getsize(p))
side_tower(1069549958,False);export(1069549958,'telecom_1069549958')
side_tower(1069549959,True);export(1069549959,'telecom_1069549959')
middle_tower();export(1069549960,'telecom_1069549960')
podium_house();export(1069827450,'telecom_podium')
