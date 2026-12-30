"""Sculpture construction tools, in metres relative to the top of the base.
For control points drawn on the N04 view, depth is estimated from the oblique views.
"""
from geo import *
from scipy.interpolate import CubicSpline,PchipInterpolator
origin=xyz([0,-13.76,6.10])
B='Bronze';G='Gilt';H='Gilt_edge'
C=json.loads((Path(__file__).resolve().parents[2]/'survey/frames.json').read_text())['N04']
def back(x,v,y):
 x,v,y=np.broadcast_arrays(x,v,y)
 q=np.stack((x-C['principal'][0],v-C['principal'][1],np.full_like(x,C['f_px'],dtype=float)),-1) @ xyz(C['R'])
 o=xyz(C['origin'])-origin
 return o+q*((y-o[1])/q[...,1])[...,None]
def samples(A,k):
 a=xyz(A)
 return CubicSpline(np.arange(len(a)),a)(np.linspace(0,len(a)-1,k))
def crest(name,path,r=.016,m=B,c=1,k=None,loop=False):
 if k is None:k=detail(9,7,5,4)
 tube(name,m,xyz(path)+origin,r,k,c,closed=loop)
def dome(name,o,r,m=B,c=1,M=None,k=None):
 if k is None:k=detail(16,10,8,6)
 f=trans(o,M) if M is not None else o
 oval(name,m,xyz(f)+origin,r,k,max(5,int(k*.64)),None if M is None else (M[0],origin-origin),c)
def gauss(t):
 return np.exp(-t*t)
def angular(a,b,w):
 return gauss(((a-b+pi)%tau-pi)/w)
def column(name,rings,k,rows,smooth=True,tint=1,func=None):
 # Sections in sculpt space. Z, X, Y, lateral radius, sagittal radius.
 r=xyz(rings);z=np.linspace(r[0,0],r[-1,0],rows)[:,None]
 x,y,w,d=np.moveaxis(CubicSpline(r[:,0],r[:,1:])(z),-1,0)
 a=np.arange(k)[None,:]*(tau/k)
 g=np.stack(np.broadcast_arrays(x+w*np.sin(a),y-d*np.cos(a),z),-1)
 if func is not None:g=func(g,a,z)
 g+=origin
 surface(name,B,g,True,s=smooth,c=tint)
 disk(name,B,g[0],True,tint)
 disk(name,B,g[-1],False,tint)
 return g-origin
def tendon(name,keys,k,steps,mod=None,c=1,m=B,axis=(1,0,0),roundends=True):
 # xyz, breadth, height. Parallel transport the moving normal frame.
 frames=samples(keys,steps);p=frames[:,:3];t=unit(np.gradient(p,axis=0))
 u=[unit(axis-np.dot(axis,t[0])*t[0])]
 for w in t[1:]:u.append(unit(u[-1]-np.dot(u[-1],w)*w))
 u=xyz(u);v=np.cross(t,u)
 a=tau/k*np.arange(k)[None,:,None]
 rel=frames[:,None,3,None]*np.cos(a)*u[:,None,:]+frames[:,None,4,None]*np.sin(a)*v[:,None,:]
 if mod is not None:rel*=mod(a,np.linspace(0,1,steps)[:,None,None])
 g=p[:,None]+rel+origin
 surface(name,m,g,True,s=True,c=c)
 if roundends:
  disk(name,m,g[0],True,c);disk(name,m,g[-1],False,c)
 return g-origin
def from_view(keys):
 a=xyz(keys);return np.column_stack((back(*a[:,:3].T),a[:,3:]))
def facing(points):
 """Nearest visible layer in a small neighbourhood of a vertical surface."""
 from scipy.spatial import cKDTree
 p=points
 region=p[(p[:,1]<-.26)&(p[:,2]<8.788)&(p[:,2]>7.595)]
 tree=cKDTree(region[:,[0,2]])
 def lookup(xz):
  d,j=tree.query(xz,k=11)
  # Minimise distance along frontal viewing axis. Ignore back-facing interior surfaces (mouth, nostrils).
  w=region[j,1]
  r=np.maximum(d-d[:,0,None],.0)
  return np.min(w+np.minimum(.98*r,28*r*r+.001),axis=1)
 return lookup
