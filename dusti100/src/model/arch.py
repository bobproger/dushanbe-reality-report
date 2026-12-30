"""Paired colonnette shafts, marble panels, vaulted lining, voussoirs and suspended gold soffits.
See survey/frames.json keys P09, F07, A00, S12, B59, supplementary detailed view Y09.
"""
from geo import *
S=31.25
Z=6.60
D=2.45
R=8.75
G='Gilt';H='Gilt_edge';B='Gilt_shadow';M='Ivory';I='Buff';J='Joint';P='Porphyry';A='Cast'
def wedge(n,m,r0,r1,y0,y1,a=0,b=pi,k=0,tone=1.,flip=False):
 # tangent points toward the top at right spring; y points west. cross(tangent,y) points radially inward
 if not k:k=max(1,ceil((b-a)*detail(51,29,16,9)))
 t=np.linspace(a,b,k+1);co=np.cos(t);si=np.sin(t)
 pp=xyz([np.stack((r*co,np.full(k+1,y),r*si+S),axis=1) for r,y in [(r0,y0),(r1,y0),(r1,y1),(r0,y1)]])
 # Hinge at profile corners to preserve sharp silhouettes and allow UV seams
 for i in range(4):
  j=(i+1)%4
  uv=((t-a)*(r0+r1)/2+rng.random(),np.array([0.,abs(r1-r0) if i%2==0 else abs(y1-y0)])+rng.random())
  surface(n,m,pp[[i,j]],flip=not flip,s=True,c=tone,uv=uv)
 buf(n,m).add(pp[:,0],[[3,2,1,0]],c=tone)
 buf(n,m).add(pp[:,-1],[[0,1,2,3]],c=tone)
def longwall(n,m,x0,x1,y0,y1,h0,h1,b=0.,c=1):
 box(n,m,((x0+x1)/2,(y0+y1)/2,(h0+h1)/2),(abs(x1-x0),abs(y1-y0),h1-h0),b,c=c)
def panels():
 # Hidden dark backing provides real joint depth
 wedge('Arch core',J,5.21,8.596,-2.231,2.231)
 for sign in [-1,1]:
  longwall('Pylon core',J,sign*5.21,sign*8.596,-2.23,2.23,Z,S)
 # Curved cladding is cut into individual pieces including radial joints
 if LOD<2:
  steps=detail(52,42,24,12)
  for f in [-1,1]:
   for r0,r1 in [(6.278,6.807),(6.812,7.343),(7.348,7.879)]:
    for i in range(steps):
     ya,yb=sorted([f*2.214,f*2.296])
     wedge('Face voussoirs',M,r0,r1,ya,yb,pi*i/steps+.00034,pi*(i+1)/steps-.00034,detail(4,2,1,1),rng.uniform(.932,1.05))
  for i in range(32):
   for j in range(6):
    wedge('Crown cladding',M,8.55,8.657,-1.8+j*.60+.003,-1.8+(j+1)*.60-.003,i*pi/32+.00048,(i+1)*pi/32-.00048,detail(6,3,2,1),rng.uniform(.94,1.05))
 else:wedge('Ivory cladding',M,6.273,8.662,-2.297,2.297)
 # Line and face mouldings on both elevations
 bands=[(5.185,5.34,2.275,2.425,B),(5.285,5.449,2.415,2.447,I),(5.446,5.609,2.247,2.306,B),(5.589,5.781,2.288,2.398,I),(5.76,5.891,2.376,2.468,H),(5.88,6.159,2.228,2.385,I),(6.149,6.232,2.222,2.431,H),(6.225,6.284,2.216,2.311,I),(7.876,7.974,2.22,2.366,H),(7.966,8.286,2.223,2.414,I),(8.275,8.385,2.247,2.463,H),(8.38,8.581,2.238,2.346,B),(8.572,8.75,1.78,2.453,I)]
 for f in [-1,1]:
  for j,(a,b,y0,y1,m) in enumerate(bands):
   ys=sorted((f*y0,f*y1));wedge('Archivolt %02d'%j,m,a,b,*ys)
   for sign in (-1,1):
    if j in [0,1,2,3,4,5,6,9,10,11,12]:
     longwall('Capital backing',m,sign*a,sign*b,*ys,S-1.03,S,.01)
    if j in [5,6,7,8,9]:
     longwall('Margin strips',m,sign*a,sign*b,*ys,Z,S-1.03,.008)
 for s in (-1,1):
  loc=[];sz=[];an=[];anchors=[];anchor_d=[]
  k=detail(24,24,12,4);d=(S-Z)/k
  for i in range(k):
   z=Z+(i+.5)*d
   for f in (-1,1):
    for j in range(3):
     x=s*(6.28+.533*(j+.5));y=f*2.255
     loc.append((x,y,z));sz.append((.528,.084,d-.006));an.append(0)
     if not LOD:
      for yy in [-1,1]:
       for xx in [-1,1]:
        anchors.append((x+xx*.171,y+f*.0425,z+yy*(d/2-.115)));anchor_d.append((.014,.003,.014))
   for j in range(6):
    loc.append((8.62*s,-1.80+(j+.5)*.6,z));sz.append((.086,.594,d-.006));an.append(0)
   for f in [-1,1]:
    loc.append((8.65*s,1.83*f,z));sz.append((.156,.119,d-.004));an.append(0)
  blockset('Rainscreen',M,loc,sz,an,.0025,rng.uniform(.937,1.043,len(loc)))
  if anchors:blockset('Dowel caps','Dowel',anchors,anchor_d)
  # colonnette pairs, inner and outer pier. Vertical sleeve breaks align with marble courses.
  for f in [-1,1]:
   for j,x in enumerate([5.353,5.655,8.276,8.578]):
    y=2.324*f
    o=(x*s,y,0);kk=detail(28,16,10,7)
    h0=7.13;h1=S-1.19
    lathe('Column bases',I,o,[(.161,Z),(.164,Z+.195),(.151,Z+.21),(.151,Z+.23),(.168,Z+.271),(.141,Z+.315),(.137,Z+.386),(.158,Z+.427),(.156,Z+.467),(.148,h0)],kk)
    lathe('Colonnette shafts',G,o,[(.132,h0-.01),(.137,h0+.03),(.139,h1)],kk)
    if LOD<=1:
     for h in np.linspace(h0,h1,10):
      torus('Sleeve joints',B,(o[0],y,h),.138,.005,kk,5)
    lathe('Capital bells',A,o,[(.139,h1),(.159,h1+.025),(.156,h1+.087),(.142,h1+.114),(.157,h1+.19),(.163,h1+.43),(.18,h1+.51),(.201,h1+.583),(.19,h1+.602),(.19,h1+.64),(.208,h1+.673),(.204,h1+.743)],kk)
    if LOD<=1:
     for a in np.arange(9)*tau/9:
      o1=axis_frame((o[0]+.157*cos(a),y+.157*sin(a),h1+.356),(cos(a),sin(a),0),(0,0,1))
      oval('Capital leaves',I,(0,0,0),(.204,.054,.034),8,6,o1)
      oval('Capital leaves',B,(.119,0,.043),(.036,.037,.047),8,5,o1)
    box('Capital tile',I,(x*s,y,h1+.95),(.319,.31,.458),.016)
 # continuous warm lateral edges to side faces
 for sign in [-1,1]:
  for f in [-1,1]:longwall('Side reveal',I,8.61*sign,8.685*sign,1.78*f,2.28*f,Z,S-1.02,.005)
def soffit():
 # The interior does NOT extend straight to ground. Seven staggered tiers recede as the shaft descends.
 rows=7
 for j in range(rows):
  inner=2.756+j*.3535;outer=inner+.359
  depth=.32+j*.326
  # straight gilded, folded soffits with staggered returns, visible on side photos
  zbase=19.42-j*1.96
  for s in [-1,1]:
   lo,hi=sorted((inner*s,outer*s))
   longwall('Recessed gold box',B,lo,hi,-depth+.041,depth-.041,zbase+.08,S)
   for f in [-1,1]:
    base=zbase+.03
    for p in range(3):
     x=s*(inner+.112+p*.094)
     h=zbase+p*.516+.23
     a,b=sorted((depth*f,(depth-.08)*f))
     longwall('Pendant tips',B,x-.069,x+.069,a,b,h-.141,h,.004)
    # Horizontal joints in the fins
    dz=(S-base)/max(2,round((S-base)/2.14))
    for i in range(round((S-base)/dz)):
     z=base+i*dz
     a,b=sorted(((depth-.04)*f,(depth+.015)*f))
     longwall('Clad flutes',G,lo,hi,a,b,z+.005,z+dz-.004,.003,rng.uniform(.87,1.09))
    z2=25.83+(j%3)*.31
    for z in [z2,S-1.76-j*.134]:
     a,b=sorted(((depth-.012)*f,(depth+.17)*f))
     longwall('Sleeve',H,lo,hi,a,b,z,z+.65,.009,rng.uniform(.82,1.03))
     if LOD<2:
      longwall('Tab shadow',B,lo,hi,a,b,z-.092,z,.003)
      a,b=sorted(((depth-.012)*f,(depth+.155)*f))
      longwall('Tab ends',G,lo+.126,hi-.119,a,b,z-.285,z-.072,.004)
    # side cladding visible across the portal
    lo1,hi1=sorted((s*(inner-.015),s*(inner+.017)))
    for i in range(round((S-base)/dz)):
     z=base+i*dz;ya,yb=sorted((f*max(0,depth-.41),depth*f))
     longwall('Intradós',G,lo1,hi1,ya,yb,z+.005,z+dz-.004,.006,rng.uniform(.85,1.05))
   # slotted smaller feathers leading down to the jamb
   if j>0:
    for k in range(1,j+1):
     yy=depth-.33*k+.03
     for f in [-1,1]:
      x=s*(inner+.176)
      box('Suspended scales',G,(x,f*yy,zbase+.33-k*.078),(.347,.368,.715+.14*k),.012)
  # shaded arch shell follows the stair profile of the seven courses
  wedge('Gold vault substrate',B,inner+.087,outer+.062,-depth+.02,depth-.02)
 # Stalactites: two faces and bottom return, alternating stagger from one course to the next
 for side in [-1,1]:
  for j in range(7):
   r=2.739+j*.356
   count=13+j*2
   edges=np.clip((np.arange(count+2)-.5*(j%2))/count,0,1)*pi
   y0=.03+j*.325
   for i,(a,b) in enumerate(zip(edges[:-1],edges[1:])):
    if b-a<.01:continue
    a+=.006;b-=.006;da=(b-a)*.145
    def p(rr,yy,ang):return (rr*cos(ang),side*yy,S+rr*sin(ang))
    inside=r-.06
    q=xyz([[p(rr,yy,an) for rr,yy in [(r+.423,y0-.056),(r+.423,y0+.349),(r+.269,y0+.443),(r+.094,y0+.408),(inside,y0+.264),(inside,y0-.056)]] for an in (a,b)])
    if side<0:q=q[::-1]
    # Profile is CCW in the radial,depth plane. Viewed along increasing angle.
    surface('Muqarnas | courses',G,q,True,s=False,c=rng.uniform(.79,1.09))
    faces=np.array([[0,1,2],[0,2,3],[0,3,4],[0,4,5]])
    buf('Muqarnas | return',B).add(q[0],faces[:,::-1]);buf('Muqarnas | return',B).add(q[1],faces)
    if LOD<2:
     y1,y2=sorted((side*(y0+.418),side*(y0+.453)))
     wedge('Muqarnas | lip',H,r+.234,r+.295,y1,y2,a+da*.18,b-da*.18,3,rng.uniform(.81,1.08))
 # The dark joint on the centre line is only millimetres wide
 wedge('Keystone return',B,2.726,2.824,-.094,.094)
def make():
 group('02 | Travertine arch')
 panels()
 group('03 | Gold soffit')
 soffit()
