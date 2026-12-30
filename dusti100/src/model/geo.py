"""Geometry expressed in metres. A stage consists of mesh buffers; no Blender state in generators.
Rings are CCW when viewed from the positive end of the extrusion. UV values at this stage are metres.
"""
from pathlib import Path
import os,json,math,sys
import numpy as np
from math import sin,cos,pi,tau,sqrt,atan2,hypot,ceil,floor
from collections import defaultdict
from array import array
from itertools import chain
import mapbox_earcut
rng=np.random.default_rng(378539)
LOD=int(os.environ.get('LOD','0')) # 0 MASTER, 1/2/3 Unity
def detail(a,b,c,d):return (a,b,c,d)[LOD]
directory=Path(os.environ.get('STAGE','_stage/master'))
directory.mkdir(exist_ok=True,parents=True)
scene={}
layer='Study'
def group(name):
 global layer
 layer=name
def unit(a):
 a=np.asarray(a,float)
 return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-12)
def xyz(a):return np.asarray(a,dtype=np.float64)
def orient(o,u,v,t=0):
 u=unit(u);v=unit(v);n=np.cross(u,v)
 return np.stack((u*cos(t)+v*sin(t),v*cos(t)-u*sin(t),n)),xyz(o)
def trans(p,M):
 return xyz(p)@M[0]+M[1] if M is not None else xyz(p)
def change(M,origin):
 return (M[0],trans(origin,M)) if M is not None else (np.eye(3),xyz(origin))
def axis_frame(origin,z,extra=(1,0,0)):
 n=unit(z)
 if abs(np.dot(n,extra))>.995:extra=(0,1,0)
 y=unit(np.cross(n,extra));x=np.cross(y,n)
 return np.array([x,y,n]),xyz(origin)
def ear(loops):
 loops=[np.ascontiguousarray(a,dtype=np.float64) for a in loops]
 pts=np.concatenate(loops,axis=0)
 return pts,mapbox_earcut.triangulate_float64(pts,np.cumsum([len(l) for l in loops],dtype='u4')).reshape(-1,3)
def boxring(w,d,cut=0,r=0):
 a=w/2;b=d/2
 if cut>0:
  c=min(cut,a*.999,b*.999)
  return xyz([(-a+c,-b),(a-c,-b),(a,-b+c),(a,b-c),(a-c,b),(-a+c,b),(-a,b-c),(-a,-b+c)])
 if r>0:
  k=detail(4,3,2,2);c=min(r,a*.999,b*.999)
  return np.array([(x+c*cos(t),y+c*sin(t)) for j,(x,y) in enumerate(((a-c,b-c),(-a+c,b-c),(-a+c,-b+c),(a-c,-b+c))) for t in np.linspace(j*pi/2,(j+1)*pi/2,k)])
 return xyz([(-a,-b),(a,-b),(a,b),(-a,b)])
def area2(q):
 return (q[:,0]*np.roll(q[:,1],-1)-q[:,1]*np.roll(q[:,0],-1)).sum()
def inset(pts,delta):
 q=xyz(pts)
 if delta==0:return q
 d=unit(np.roll(q,-1,axis=0)-q);u=np.roll(d,1,axis=0)
 mid=(d+u)/(1+(u*d).sum(1,keepdims=True)).clip(.001)
 return q+delta*np.stack((-mid[:,1],mid[:,0]),1)
class Buffer:
 def __init__(self,name,mat):
  self.name=name;self.mat=mat
  self.vert=array('f');self.idx=array('i');self.size=array('B');self.uv=array('f');self.shade=array('B');self.tone=array('B')
 def add(self,v,f,uv=None,s=False,c=1):
  # homogeneous polygons (triangles, quadrilaterals)
  v=np.asarray(v,dtype='<f4').reshape((-1,3));f=np.asarray(f,dtype='<i4')
  if not f.size:return
  if uv is None:
   p=v[f];e=p[:,1]-p[:,0];g=p[:,-1]-p[:,0]
   normals=np.cross(e,g)
   dims=np.array([[1,2],[0,2],[0,1]])[np.abs(normals).argmax(1)]
   uv=np.take_along_axis(p,dims[:,None,:],2)
  self.idx.frombytes((f+len(self.vert)//3).astype('<i4',copy=False).tobytes())
  self.vert.frombytes(v.tobytes())
  self.size.frombytes(bytes([f.shape[1]])*len(f))
  self.uv.frombytes(np.asarray(uv,dtype='<f4').tobytes())
  self.shade.frombytes(bytes([int(s)])*len(f) if np.ndim(s)==0 else np.asarray(s,dtype='u1').tobytes())
  if np.ndim(c)==0:self.tone.frombytes(bytes([max(0,min(255,round(180*c)))])*len(f))
  else:self.tone.frombytes(np.clip(np.rint(np.asarray(c)*180),0,255).astype('u1').tobytes())
 def write(self,i):
  n=len(self.vert)//3
  if n==0:return None
  v=np.frombuffer(self.vert,dtype='<f4').reshape((-1,3));idx=np.frombuffer(self.idx,dtype='<i4')
  size=np.frombuffer(self.size,dtype='u1')
  uv=np.frombuffer(self.uv,dtype='<f4').reshape((-1,2))
  assert len(uv)==len(idx)==np.sum(size) and np.isfinite(v).all() and np.isfinite(uv).all() and len(size)==len(self.shade)==len(self.tone) and idx.max()<n and idx.min()>=0, self.name
  fn=f'mesh{i:04d}.npz'
  np.savez(directory/fn,vert=v,idx=idx,size=size,uv=uv,shade=np.frombuffer(self.shade,dtype='u1'),tone=np.frombuffer(self.tone,dtype='u1'))
  return dict(name=self.name,material=self.mat,file=fn,vertices=n,polygons=len(size),triangles=int(np.sum(size.astype('i8')-2)),bounds=[v.min(0).tolist(),v.max(0).tolist()])
def buf(name,m):
 key=(layer+'/'+name,m)
 if key not in scene:scene[key]=Buffer(*key)
 return scene[key]
def finish(meta=None):
 out={'lod':LOD,'metadata':meta or {},'buffers':[]}
 for i,k in enumerate(list(scene)):
  r=scene.pop(k).write(i)
  if r:out['buffers'].append(r)
 for key in ['vertices','polygons','triangles']:out[key]=sum(k[key] for k in out['buffers'])
 print('LODs',LOD,len(out['buffers']),'buffers',out['triangles'],'triangles',flush=True)
 (directory/'stage.json').write_text(json.dumps(out,indent=1))
def surface(n,m,p,closed=False,loop=False,flip=False,s=True,c=1.,uv=None,offset=(0,0)):
 # one strip per pair of successive rows. u = distance across, v = distance along.
 p=xyz(p);a,b,_=p.shape
 j,k=np.meshgrid(np.arange(a-1+loop),np.arange(b-1+closed),indexing='ij')
 j=j.ravel();k=k.ravel()
 I=np.stack((j,j,j+1,j+1),1);J=np.stack((k,k+1,k+1,k),1)
 if flip:I=I[:,::-1];J=J[:,::-1]
 f=(I%a)*b+J%b
 if uv is None:
  u=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p[a//2],axis=0,append=p[a//2,:1]),axis=-1))]
  w=np.r_[0,np.cumsum(np.mean(np.linalg.norm(np.diff(p,axis=0,append=p[:1]),axis=-1),axis=1))]
  uv=np.stack((u[J],w[I]),-1)+offset
 elif isinstance(uv,tuple):uv=np.stack((uv[0][J],uv[1][I]),-1)
 else:uv=xyz(uv)[I%a,J%b]
 buf(n,m).add(p,f,uv,s,c)
def disk(n,m,ring,flip=False,c=1,center=None,s=False):
 q=xyz(ring);k=len(q);ids=np.arange(k)
 a=np.column_stack((np.full(k,k),ids,(ids+1)%k))
 buf(n,m).add(np.vstack((q,q.mean(0) if center is None else center)),a[:,::-1] if flip else a,s=s,c=c)
def prism(n,m,q,z0,z1,b=0.,M=None,c=1.,off=None,ends=True):
 q=xyz(q)
 if area2(q)<0:q=q[::-1]
 h=z1-z0
 if h<=0:return
 b=min(b,h*.439) if LOD<2 else 0
 delta=(rng.random(2)*4 if off is None else xyz(off))
 r=inset(q,b);k=len(q)
 strips=[(r,z0),(q,z0+b),(q,z1-b),(r,z1)] if b else [(r,z0),(r,z1)]
 p=np.array([np.column_stack((ring,np.full(k,z))) for ring,z in strips])
 p=trans(p,M)
 surface(n,m,p,True,s=False,c=c,offset=delta)
 if ends:
  if k==4:tri=np.array([[0,1,2,3]])
  else:tri=ear([r])[1]
  for j,idx in [(0,tri[:,::-1]),(-1,tri)]:buf(n,m).add(p[j],idx,r[idx]+delta,False,c)
def box(n,m,loc,dim,b=0,cut=0,M=None,c=1,off=None,r=0):
 x,y,z=loc;w,d,h=dim
 if min(w,d,h)<=0:return
 q=boxring(w,d,cut,r)+[x,y];prism(n,m,q,z-h/2,z+h/2,min(b,w*.42,d*.42),M,c,off)
def lathe(n,m,origin,profile,k=32,M=None,c=1,caps=True,phase=0,s=True):
 # profile consists of positive radius, height pairs, bottom to top
 t=np.arange(k)*tau/k+phase;profile=xyz(profile);r=profile[:,0,None]
 g=np.stack((r*np.cos(t),r*np.sin(t),np.broadcast_to(profile[:,1,None],(len(profile),k))),-1)
 g=trans(g+origin,M)
 surface(n,m,g,True,s=s,c=c)
 if caps:disk(n,m,g[0],True,c);disk(n,m,g[-1],False,c)
def rod(n,m,a,b,r,k=12,r2=None,c=1,caps=True):
 a=xyz(a);b=xyz(b)
 if r2 is None:r2=r
 if np.linalg.norm(b-a)<1e-8:return
 lathe(n,m,[0,0,0],[(r,0),(r2,np.linalg.norm(b-a))],k,axis_frame(a,b-a),c,caps)
def tube(n,m,path,r,k=10,c=1,closed=False,caps=True,M=None,vec=None):
 p=xyz(path);w=np.roll(p,-1,axis=0)-np.roll(p,1,axis=0)
 if not closed:w[0]=p[1]-p[0];w[-1]=p[-1]-p[-2]
 w=unit(w)
 if vec is None:
  x=[axis_frame(p[0],w[0])[0][0]]
  for d in w[1:]:x.append(unit(x[-1]-np.dot(x[-1],d)*d))
  x=xyz(x)
 else:x=unit(np.cross(vec,w))
 y=np.cross(w,x)
 t=(tau/k)*np.arange(k)[None,:,None]
 rr=np.broadcast_to(r,(len(p),))[:,None,None]
 g=p[:,None,:]+rr*(np.cos(t)*x[:,None,:]+np.sin(t)*y[:,None,:])
 g=trans(g,M)
 surface(n,m,g,True,loop=closed,s=True,c=c)
 if not closed and caps:disk(n,m,g[0],True,c);disk(n,m,g[-1],False,c)
def torus(n,m,center,R,r,k=32,l=8,M=None,c=1):
 a=tau/k*np.arange(k)
 tube(n,m,xyz(center)+np.column_stack((R*np.cos(a),R*np.sin(a),a*0)),r,l,c,True,False,M,(0,0,1))
def oval(n,m,center,radii,k=16,l=10,M=None,c=1):
 t=np.arange(k)[None,:]*tau/k
 h=np.linspace(-pi/2,pi/2,l+1)[1:-1,None]
 g=np.stack((np.cos(h)*np.cos(t),np.cos(h)*np.sin(t),np.broadcast_to(np.sin(h),(l-1,k))),-1)
 g=trans(g*radii+center,M);surface(n,m,g,True,c=c)
 for j,sign in [(0,-1),(-1,1)]:disk(n,m,g[j],j==0,c,trans(xyz(center)+[0,0,radii[2]*sign],M),True)
def bezier(a,b,c,d,steps):
 t=np.linspace(0,1,steps)[:,None]
 return (1-t)**3*xyz(a)+3*t*(1-t)**2*xyz(b)+3*t*t*(1-t)*xyz(c)+t**3*xyz(d)
def blockset(n,m,center,size,angle=0.,b=0.,colors=1.,M=None,offsets=None,ends=True):
 """Vectorized masonry blocks. Chamfered verticals, separate upper arris; same units for all UV axes."""
 center=xyz(center).reshape((-1,3));N=len(center)
 if not N:return
 size=np.broadcast_to(size,(N,3)).astype(float)
 assert size.min()>0,(n,size.min())
 if N>5500:
  for i in range(0,N,4000):
   sl=slice(i,i+4000)
   blockset(n,m,center[sl],size[sl],np.broadcast_to(angle,(N,))[sl],b,np.broadcast_to(colors,(N,))[sl],M,None if offsets is None else offsets[sl],ends)
  return
 angle=np.broadcast_to(angle,(N,));colors=np.broadcast_to(colors,(N,))
 if offsets is None:offsets=rng.uniform(-3,3,(N,2))
 u=xyz([[-1,-1],[1,-1],[1,1],[-1,1]])
 w,d,h=(size*.5).T
 r=[(w,d,-h),(w,d,h)]
 if b and LOD<2:
  b1=np.minimum(b,np.minimum(np.minimum(w,d),h)*.48)
  r=[(w-b1,d-b1,-h),(w,d,-h+b1),(w,d,h-b1),(w-b1,d-b1,h)]
 rows=len(r)
 g=np.array([np.stack((ww[:,None]*u[None,:,0],dd[:,None]*u[None,:,1],np.broadcast_to(zz[:,None],(N,4))),2) for ww,dd,zz in r]).transpose((1,0,2,3))
 x=g[:,:,:,0].copy();y=g[:,:,:,1].copy()
 cs=np.cos(angle)[:,None,None];sn=np.sin(angle)[:,None,None]
 g[:,:,:,0]=x*cs-y*sn;g[:,:,:,1]=x*sn+y*cs
 idx=[];uv=[]
 for j in range(rows-1):
  for k in range(4):
   i=(k+1)%4
   f=[j*4+k,j*4+i,(j+1)*4+i,(j+1)*4+k];idx.append(f)
   r0=g.reshape(N,-1,3)[:,f,2]
   uv.append(np.stack(((x if k%2==0 else y).reshape(N,-1)[:,f]*(-1 if k in (2,3) else 1),r0),2))
 for j in ([-1,0] if ends else [-1]):
  f=[0,1,2,3] if j else [3,2,1,0]
  idx.append([a+4*(j%rows) for a in f]);uv.append(np.stack((x[:,j,f],y[:,j,f]),2))
 uvs=np.stack(uv,axis=1)+offsets[:,None,None,:]
 f=(np.array(idx)[None]+(np.arange(N)*4*rows)[:,None,None]).reshape((-1,4))
 buf(n,m).add(trans(g+center[:,None,None,:],M),f,uvs,False,np.repeat(colors,len(idx)))
