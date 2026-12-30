"""Scored cheek and chin hair on the monument, in relief on its fitted anatomical surface."""
from bronze import *
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d
def cut(surface_points):
 p=surface_points
 region=p[(p[:,1]<-.243)&(p[:,2]<8.778)&(p[:,2]>7.595)]
 locate=facing(surface_points)
 def project(points,offset=0,sigma=1.13):
  q=xyz(points)
  D=locate(q)
  return np.stack((q[:,0],gaussian_filter1d(D,sigma)+offset,q[:,1]),-1)
 def arch(center,r,tilt,tone):
  a=np.linspace(0,1,len(center))
  k=detail(10,7,6,5)
  r=r*(.152+np.sin(a*pi)**.568*.848)
  q=project(center,.003)
  crest('Swept facial hair',q,r,c=tone,k=k)
  if not LOD:
   for j in range(-4,5):
    p1=center.copy()
    p1[:,1]+=.197*r*j
    g=project(p1,-r*(.838-.021*j*j)+.011)
    crest('Chased facial hair',g,.0011+.00253*np.sin(pi*a),c=.889+.049*sin(j),k=5)
 for side in [-1,1]:
  dx=side*.010
  v=xyz([[.042,8.39],[.089,8.409],[.163,8.436],[.244,8.46],[.308,8.436]])
  v[:,0]=v[:,0]*side-.052
  arch(samples(v,detail(38,23,16,8)),.032,.8,.816)
  v=xyz([[.0,8.039],[.046,8.063],[.101,8.031],[.14,7.986],[.18,7.921]])
  v[:,0]=v[:,0]*side-.023
  arch(samples(v,detail(31,19,13,8)),.033,.74,.806)
  if LOD<=1:
   for i in range(14):
    t=i/14
    x=-.052+side*(.053+t*.246);z=8.401+.026*np.sin(t*2.7)+.021*t
    q=samples([(x,z-.015),(x+side*.017,z+.009),(x+.034*side,z+.029),(x+.052*side,z+.039)],9)
    crest('Brow scoring',project(q,-.008),.0024+.0062*np.sin(np.linspace(0,pi,9)),c=.886,k=6)
   # Closely cropped beard. Strands run in two short courses from cheek to jaw.
   rng=np.random.default_rng(9371)
   for i in range(detail(70,23,5,3)):
    t=(i+.5)/detail(70,23,5,3)
    x=-.037+side*(.002+.36*t);z=7.853+.218*t**2.76+.014*np.cos(t*6)+rng.uniform(-.012,.012)
    for j in range(2 if not LOD else 1):
     h=.092+.015*np.sin(7*t)+j*.034
     x0=x+.005*j*side
     q=samples([(x0,z+.004*j),(x0-.009*side,z-h*.29),(x0-.019*side,z-h*.71),(x0-.023*side,z-h)],8)
     path=project(q,-.001+j*.001)
     if np.abs(np.diff(path[:,1])).max()>.076:continue
     crest('Jaw scoring',path,.0027+.0055*np.sin(np.linspace(0,pi,8)),c=rng.uniform(.828,1.089),k=5)
