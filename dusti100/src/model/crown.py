"""Stepped crown and bronze funnel. Geometry from photographs Silkadv 0_2_img_3013 and Commons 09.
No sky, sun, halo or optical highlight is baked into it.
"""
from geo import *
def make():
 group('04 | Crown')
 z=40.00
 G='Gilt';B='Gilt_shadow';H='Gilt_edge';D='Cast'
 K=detail(120,72,48,24)
 # Flared base, not a sphere. Concentric courses visible from below.
 profile=[(.666,z-.08),(.75,40.06),(.812,40.18),(.921,40.34),(1.063,40.54),(1.27,40.79),(1.51,41.016),(1.78,41.18),(2.02,41.30),(2.188,41.34),(2.229,41.38)]
 lathe('Stem',B,[0,0,0],profile,K)
 for j,(r,h) in enumerate(profile[1:-1]):
  if LOD<2:torus('Stem rims',B,(0,0,h),r,.009,K,5)
 if LOD<2:
  for j in range(24):
   a=tau*j/24;tube('Radial ribs',B,[(r*cos(a),r*sin(a),h) for r,h in profile],.014,6)
 lathe('Drum',G,(0,0,0),[(2.222,41.337),(2.25,41.37),(2.25,42.126),(2.27,42.18)],K)
 # Coping and cap strips
 for rad,h in [(2.25,41.369),(2.25,41.486),(2.25,42.049),(2.256,42.172)]:
  torus('Rolled rim',H,(0,0,h),rad,.017,K,detail(8,6,5,4))
 for h in [41.43,42.115]:
  if LOD<2:
   for j in range(144):
    a=tau*j/144
    oval('Rim studs',H,(2.255*cos(a),2.255*sin(a),h),(.038,.038,.038),detail(9,6,5,4),detail(6,4,4,4))
 def axial(a,r,h,tilt=0):
  t=np.array([-sin(a),cos(a),0]);u=np.array([cos(a),sin(a),0]);v=np.array([0,0,1])
  return (np.array([t,u*sin(tilt)+v*cos(tilt),u*cos(tilt)-v*sin(tilt)]),u*r+v*h)
 def rosette(name,T,x,y,r,offset):
  T=change(T,[x,y,offset])
  lathe(name,G,[0,0,0],[(r,-.012),(r,.012),(.83*r,.03),(.68*r,.05),(.64*r,.042),(.46*r,.075),(.32*r,.091),(.2*r,.099)],detail(32,20,12,8),T)
  if LOD<=1:
   torus(name,H,(0,0,.024),.825*r,.011,24,6,T)
   oval(name,H,(0,0,.089),(.19*r,.19*r,.03),10,6,T)
   for j in range(16):
    a=tau*j/16
    oval(name+' pearls',H,(r*.856*cos(a),r*.856*sin(a),.039),(r*.108,r*.108,r*.101),detail(7,5,4,4),detail(5,4,3,3),T)
 for i in range(12):
  a=i*pi/6-pi/2;T=axial(a,2.252,41.769)
  rosette('Belt medallion',T,0,0,.181,0)
  if LOD<=1:
   for sign in [-1,1]:
    # faceted arrows pointing away from the rosette
    u=[[.205,-.131],[.279,0],[.205,.131],[.489,0]]
    v=[[x*sign,y,-x*x/4.5] for x,y in u]+[[.291*sign,0,.037]]
    f=np.array([[0,3,4],[3,2,4],[2,1,4],[1,0,4]])
    buf('Chased triangles',G).add(trans(v,T),f if sign>0 else f[:,::-1])
    for zz in [-.161,.161]:
     oval('Pearls',H,(.449*sign,zz,-.038),(.036,.036,.033),8,5,T)
   M=axial(a+pi/12,2.26,41.762)
   box('Belt fillets',H,(0,0,0),(.074,.55,.035),.006,M=M)
   for h in np.linspace(-.206,.206,5):oval('Pearls',G,(0,h,.017),(.032,.032,.029),7,5,M)
 # Six stepped crest plates, inclined slightly outwards. Each is curved onto the drum.
 top=[(-.985,0),(-.985,.536),(-.637,.536),(-.637,.994),(-.303,.994),(-.303,1.411),(.303,1.411),(.303,.994),(.637,.994),(.637,.536),(.985,.536),(.985,0)]
 off=[(-.934,.014),(-.934,.484),(-.587,.484),(-.587,.941),(-.252,.941),(-.252,1.363),(.252,1.363),(.252,.941),(.587,.941),(.587,.484),(.934,.484),(.934,.014)]
 for i in range(6):
  a=i*pi/3-pi/2
  def polar(t,h,r=0):
   rad=2.255+h*.141+r
   return xyz((cos(a+t/2.25)*rad,sin(a+t/2.25)*rad,42.127+h))
  for x0,x1,h in [(-.985,-.637,.536),(-.637,-.303,.994),(-.303,.303,1.411),(.303,.637,.994),(.637,.985,.536)]:
   xx=np.linspace(x0,x1,detail(7,5,3,2))
   q=xyz([[polar(x,y,rr) for x in xx] for y,rr in [(0,0),(h,0),(h,-.05),(0,-.05)]])
   surface('Crests',G,q,loop=True,s=False,c=.94+.04*(i%3))
   buf('Crests',G).add(q[:,0],[[0,3,2,1]])
   buf('Crests',G).add(q[:,-1],[[0,1,2,3]])
  tube('Crest edge',H,[polar(x,y,.004) for x,y in top],.019,detail(9,7,5,4))
  rosette('Crest heart',axial(a,2.255+.315*.141,42.442,.14),0,0,.206,0)
  if LOD<3:
   for x,h in [(-.809,.208),(-.466,.595),(0,1.03),(.466,.595),(.809,.208)]:
    T=axial(a+x/2.25,2.255+h*.141,42.127+h,.14)
    lathe('Buttons',H,(0,0,0),[(.077,-.009),(.077,.012),(.057,.019),(.05,.047),(.025,.058)],detail(16,10,6,5),T)
  if LOD<2:
   for p,w in zip(off,off[1:]):
    p=xyz(p);w=xyz(w)
    for z0 in np.linspace(0,1,max(2,round(hypot(*(w-p))/.098)),endpoint=False):
     pos=polar(*(p+(w-p)*z0),.015)
     oval('Crest studs',H,pos,(.032,.032,.032),detail(8,5,4,4),detail(5,4,3,3))
 # central dark core and hardware in side photos
 lathe('Core',D,(0,0,0),[(1.08,42.09),(1.08,42.15),(.97,42.16),(.97,42.54),(.99,42.56)],K)
 if LOD<2:
  for a in np.arange(10)*tau/10:
   M=axial(a,1.13,40.)
   box('Uplight backs',D,(0,.028,0),(.342,.08,.197),.018,M=M)
   box('Uplight glass','Opal',(0,.072,0),(.307,.016,.163),.006,M=M)
