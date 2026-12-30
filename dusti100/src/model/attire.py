"""Patterned cast-metal embroidery and insignia on the Somoni bronze.
Profiles are modelled in local relief, visible in the cutout of the May 2025 photograph.
"""
from bronze import *
from somoni import cloth,overlap,shape
F=detail(8,6,5,4)
def plaque(o,M,r,n,ornate=True):
 # The small shoulder clasp repeats the ornamental relief around the belt buckle.
 name='Shoulder fibula' if n<10 else 'Belt clasp'
 frame=M,xyz(o)+origin
 k=detail(68,36,23,14)
 lathe(name,B,(0,0,0),[(r*.59,-r*.37),(r*.95,-r*.203),(r,-r*.08),(1.01*r,.047*r),(.977*r,.13*r),
    (.894*r,.18*r),(.862*r,.131*r),(.73*r,.159*r),(.35*r,.209*r),(.22*r,.295*r),(.04*r,.34*r)],k,frame,c=1.074)
 for t,d in [(.94,.136),(.815,.138),(.394,.236)]:
  torus(name+' • rim',B,(0,0,r*d),r*t,.031*r,k,F,frame,c=1.255)
 if LOD>1:return
 if ornate:
  lathe(name+' • boss',B,(0,0,0),[(.376*r,.188*r),(.332*r,.272*r),(.263*r,.273*r),(.22*r,.322*r),(.168*r,.391*r),(.062*r,.449*r)],k//2,frame,c=1.18)
  for a in tau*np.arange(n)/n:
   q=np.arange(detail(18,11,8,6))*tau/detail(18,11,8,6)
   rad=.617+.192*np.cos(q);tan=.111*np.sin(q)*(.73+.233*np.cos(q))
   path=np.column_stack(((rad*cos(a)-tan*sin(a))*r,(rad*sin(a)+tan*cos(a))*r,r*(.209-.07*(rad-.43))))
   tube(name+' • petals',B,path,r*.036,F,1.231,True,False,frame,vec=(0,0,1))
   oval(name+' • beading',B,(.672*r*cos(a),.672*r*sin(a),.153*r),(.056*r,.056*r,.056*r),9,6,frame,c=.739)
def belt(a,v):
 # Independent elliptical belt, slight frontal rise at the clasp
 z=5.436+.142*v+.048*np.cos(a-.128)
 x,y,w,d=np.moveaxis(shape(z),-1,0)
 f=np.sin(a);g=np.cos(a)
 return np.stack(np.broadcast_arrays(x+f*(.883+.024*(v*v)),y-g*(.72+.052*f*f+.01*v*v),z),-1)
def bsurf(a,v,d=0):
 a,v,d=np.broadcast_arrays(a,v,d)
 p=belt(a,v)
 return p+d[...,None]*unit(np.stack((np.sin(a),-np.cos(a)*1.197,a*0),-1))
def sash():
 group('08 | Somoni • belt')
 a=tau*np.arange(detail(202,111,63,34))/detail(202,111,63,34)
 # rolled thickness including a recessed central channel
 profile=[(-1.045,-.085),(-1.047,-.011),(-.996,.006),(-.96,.022),(-.86,.023),(-.783,.005),(-.682,.002),(-.65,.016),(-.56,.003),(.56,.002),(.66,.017),(.729,.002),(.825,.003),(.864,.021),(1,.022),(1.036,-.012),(1.029,-.094)]
 v,d=xyz(profile).T
 surface('Sash section',B,bsurf(a[None],v[:,None],d[:,None])+origin,True,s=True,c=.955)
 a0=.101
 o=bsurf(a0,0,.072)
 M=orient(o,(.997,.081,0),(0,0,1))[0]
 plaque(o,M,.212,16)
 for h in [-.851,.844]:
  p=bsurf(a,h,.027+.002*np.sin(81*a))
  crest('Twisted belt edging',p,.012,c=1.254,loop=True)
 for i in range(1,8):
  a1=a0+tau*i/8
  M=orient(o,(cos(a1),sin(a1),0),(0,0,1))[0]
  o1=bsurf(a1,0,.02)
  if LOD<2:
   m=M,o1+origin
   torus('Roundels',B,(0,0,0),.082,.011,detail(32,17,11,8),F,m,1.18)
   oval('Roundels',B,(0,0,0),(.0711,.0711,.022),detail(20,13,9,6),detail(12,8,6,4),m,1.191)
   if LOD==0:
    for t in tau*np.arange(15)/15:
     oval('Roundel beading',B,(.046*cos(t),.046*sin(t),.017),(.009,.009,.009),7,5,m,c=1.196)
  else:dome('Roundels',o1,(.083,.083,.03),M=(M,np.zeros(3)))
 if LOD<2:
  for j in range(8):
   for n in (0,1,2):
    p=a0+tau*(j+.257+n*.244)/8
    if min((p-a0)%tau,(a0-p)%tau)<.239:continue
    u=np.array([-.053,.053,.053,-.053])+p
    v=np.array([-.575,-.575,.599,.599])
    crest('Champlevé cells',bsurf(u,v,.013),.012,c=1.066,loop=True)
    crest('Champlevé cells',bsurf(np.full(2,p),np.array([-.331,.335]),.022),.019,c=1.172)
def leafline(a,z,off,mult=1):
 return cloth(a,z,off*mult)
def embroidery():
 group('08 | Somoni • embroidery')
 # narrow patterned strip following the upper edge of the wrapped robe
 def place(v,z,d=0):
  # Upwards turn into the right side of the neckline visible on N04
  dr=.024+np.abs(z-2.4)*.006
  a=overlap(z)+.171+.043*gauss((z-2.72)/.74)+.156*gauss((z-6.706)/.379)+v
  return leafline(a,z,d)
 # curling band goes under turned back lapel below the knee
 z=np.linspace(1.97,6.829,detail(172,86,43,22))[:,None];v=np.linspace(-.133,.133,detail(12,6,4,2))[None]
 p=place(v,z,.006)
 surface('Woven galloon',B,p+origin,c=.789)
 if LOD==3:return
 # Two interlacing strands with alternating patinated joints and petal buds.
 for side in [-1,1]:
  Z=np.linspace(2.046,6.784,detail(851,356,136,66))
  U=(Z-2.046)*tau/.233
  A=.067*side*np.sin(U)*(.68+.32*np.tanh(4*(Z-2.33)))
  D=.027+.012*side*np.cos(U)
  p=place(A,Z,D)
  crest('Interlaced vine',p,.015,c=1.288)
  if LOD<2:
   for i in range(20):
    z=2.161+i*.235
    if 5.323<z<5.642:continue
    t=np.linspace(0,tau,detail(26,15,9,6),endpoint=False)
    scale=np.clip((z-1.91)*1.3,.42,1.)
    a=side*(.092+.048*np.cos(t)+.017*np.sin(t))*scale
    p=place(a,z+.044*np.sin(t)+.022*np.cos(t),.027+.005*np.cos(t))
    crest('Acanthus petals',p,.0144,c=1.232,loop=True)
    if not LOD:
     q=place(side*.068,z-.058,.019)
     dome('Chased berry',q,(.026,.022,.026),c=1.15,k=9)
     q=place(side*.146,z+.061,.021);dome('Chased berry',q,(.023,.017,.019),c=1.138,k=9)
  Z=np.linspace(2.081,6.76,detail(92,49,33,16))
  crest('Piping',place(.028*side,Z,.018),.009,c=1.181)
 # flared, rolled hem, two narrow rim bands with a similar scrolling relief
 def hem(a,t,s=0):
  e=.120+.326*gauss((a+.141)/.829)+.014*np.sin(a*7.16)
  return cloth(a,.011+t*e,.025+s)
 if LOD<=1:
  a=np.linspace(-1.885,.53,detail(589,282,114,47))
  for h in [.086,.907]:
   crest('Hem braid',hem(a,h,.006),.009,c=1.23)
  for i in range(3):
   t=a*tau/.201+i*pi
   v=.213+.277*i+.067*np.sin(t)+.02*np.cos(2*t)
   crest('Hem braid',hem(a,v,.012+.006*np.cos(t)),.012,c=1.227)
   for j in range(11):
    a0=-1.606+j*.199+.045*(i%2)
    t=tau*np.arange(detail(16,10,7,5))/detail(16,10,7,5)
    g=hem(a0+.057*np.cos(t)+.014*np.sin(2*t),.243+.266*i+.097*np.sin(t),.018+.005*np.cos(t))
    crest('Damask loops',g,.011,c=1.198,loop=True)
def mantle():
 group('08 | Somoni • collar')
 # Folded fabric at the shoulder. Clasp is placed over both panels.
 a=back(359,359,-.826)
 for contour in [[(281,330,.169,.074,.077),(286,322,.07,.138,.145),(305,323,-.205,.152,.134),(323,333,-.406,.144,.092),(347,351,-.603,.078,.076),(359,359,-.799,.041,.064)],
   [(387,357,.142,.134,.119),(395,349,-.064,.157,.15),(391,348,-.273,.105,.16),(378,353,-.51,.116,.113),(361,359,-.798,.077,.07)]]:
  p=from_view(contour);g=tendon('Gathered cape',p,detail(36,19,10,6),detail(49,24,15,9),lambda a,u:1+.156*np.sin(5*a+2*u)+.036*np.sin(9*a+1.1*u),c=.986,axis=(0,0,1))
  v=samples(p[:,:3],len(g))
  q=np.argmin(g[:,:,1],axis=1);v=g[np.arange(len(q)),q]
  crest('Mantle cord',v,.023,c=1.127)
 # Pectoral chain, paired cords and short left-hand leafwork
 for j,path in enumerate([[(316,324,-.197),(328,331,-.407),(342,343,-.528),(351,352,-.698),(359,359,-.831)],
                           [(376,334,-.301),(373,340,-.413),(369,347,-.546),(364,354,-.704),(359,359,-.831)]]):
  x=back(*xyz(path).T)
  q=samples(x,detail(68,34,20,12))
  crest('Gorget',q,.043,c=1.231)
  if LOD<2:
   for s in (-1,1):
    d=np.gradient(q,axis=0);u=unit(np.cross(d,[0,-1,0]))
    crest('Gorget edging',q+s*.038*u,.0098,c=1.182)
   for point in q[::detail(9,5,3,2)]:dome('Clasp rivets',point+[0,-.031,0],(.018,.024,.018),c=.676,k=9)
 plaque(a,orient((0,0,0),(.99,.016,0),(.0,.0,1))[0],.122,7,False)
 if LOD<=1:
  base=back(*xyz([(321,337,-.425),(338,348,-.585),(350,362,-.729),(348,379,-.784),(347,391,-.774)]).T)
  q=samples(base,detail(100,42,28,13))
  crest('Pendant stem',q,.017,c=1.215)
  for i in range(11):
   t=(i+.75)/12
   center=q[round(t*(len(q)-1))]
   for direction in [-1,1]:
    a=np.linspace(0,tau,detail(15,9,7,6),endpoint=False)
    offset=np.column_stack(((.036+.037*np.cos(a)+.012*np.sin(a))*direction,.006*np.cos(2*a),.021*np.sin(a)-.021*np.cos(a)))
    crest('Pendant leaves',center+offset,.011,c=1.218,loop=True)
def wrist():
 group('08 | Somoni • cuffs')
 p=back(249,225,-1.565);v=unit(back(249,211,-1.651)-back(251,244,-1.446))
 mark=set(scene)
 M=axis_frame(p+origin,v)
 profile=[(.221,-.114),(.251,-.104),(.251,-.091),(.235,-.078),(.236,-.068),(.239,-.062),(.232,.056),(.242,.068),(.233,.083),(.251,.093),(.249,.11),(.21,.119)]
 k=detail(68,37,21,12)
 lathe('Wristband',B,(0,0,0),profile,k,M,1.217)
 if LOD>1:return
 for z in (-.077,.078):torus('Cuff edging',B,(0,0,z),.243,.009,k,F,M,1.176)
 for i in range(9):
  t=i*tau/9
  a=t+xyz([-.352,0,.352,0])
  g=np.stack((.238*np.cos(a),.238*np.sin(a),[0,.07,0,-.07]),-1)
  tube('Cuff engraving',B,g,.011,F,1.24,True,False,M)
  M2=axis_frame(trans([.234*cos(t),.234*sin(t),0],M),xyz([cos(t),sin(t),0])@M[0])
  torus('Cuff boss',B,(0,0,0),.024,.0078,detail(15,10,8,6),F,M2,1.212)
  oval('Cuff boss',B,(0,0,0),(.011,.011,.013),9,7,M2,.737)
 for layer in set(scene)-mark:
  xyz0=np.frombuffer(scene[layer].vert,dtype="f4").reshape((-1,3))
  xyz0[:]=(xyz0-M[1])*[1.102,1.196,1.018]+M[1]
def make():
 sash();embroidery();mantle();wrist()
