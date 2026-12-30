"""Cut-stone courses and slab layout. Only exposed edges receive a facing course."""
from geo import *
from shapely.geometry import Polygon,MultiPolygon,box as rect,LineString
from shapely.affinity import rotate
import shapely
P='Porphyry';M='Ivory';B='Buff';H='Honed';J='Joint';T='Paving'
def octagon(x,y0,y1,cut,backcut=None):
 b=backcut if backcut is not None else cut
 return Polygon([(-x+cut,y0),(x-cut,y0),(x,y0+cut),(x,y1-b),(x-b,y1),(-x+b,y1),(-x,y1-b),(-x,y0+cut)])
def octfront(x,half,y0,y1):
 return Polygon([(-half,y0),(half,y0),(x,y0+x-half),(x,y1),(-x,y1),(-x,y0+x-half)])
def polys(q,threshold=.00008):
 if q is None or q.is_empty or q.area<threshold:return
 if q.geom_type=='Polygon':yield q
 elif hasattr(q,'geoms'):
  for a in q.geoms:yield from polys(a,threshold)
def flat(n,m,p,z,c=1,rev=False):
 for a in polys(p):
  pts,faces=ear([np.array(r.coords)[:-1] for r in [a.exterior,*a.interiors]])
  if rev:faces=faces[:,::-1]
  buf(n,m).add(np.column_stack((pts,np.full(len(pts),z))),faces,pts[faces],False,c)
def wall(n,m,coords,z0,z1,c=1):
 q=xyz(coords);k=len(q)
 if k<2:return
 ps=np.vstack([np.column_stack((q,np.full(k,z))) for z in (z0,z1)])
 j=np.arange(k-1)
 faces=np.stack([j,j+1,j+k+1,j+k],axis=1)
 d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]
 uv=np.array([[[d[i],z0],[d[i+1],z0],[d[i+1],z1],[d[i],z1]] for i in j])
 buf(n,m).add(ps,faces,uv,False,c)
def solid(n,m,p,z0,z1,c=1,bottom=False):
 if z1<=z0:return
 for a in polys(p):
  a=shapely.orient_polygons(a)
  flat(n,m,a,z1,c)
  if bottom:flat(n,m,a,z0,c,True)
  for ring in [a.exterior,*a.interiors]:wall(n,m,ring.coords,z0,z1,c)
def plates(n,m,poly,z,w=1.,d=.65,th=.037,gap=.004,b=.0025,c=.055,angle=0.,brick=False,origin=(0,0),backing=True,reverse=False,threshold=.003):
 if not poly or poly.is_empty or poly.area<threshold:return
 # Tile boundaries on one grid. Vectorized interior tiles use explicit 3D chamfers.
 if LOD>=2:flat(n,m,poly,z);return
 if backing:flat(n+' | bed',J,poly,z-min(th*.4,.009))
 if angle:poly=rotate(poly,-angle,origin=(0,0),use_radians=True)
 minx,miny,maxx,maxy=poly.bounds
 i0=floor((minx-origin[0])/w)-1;i1=ceil((maxx-origin[0])/w)+1
 j0=floor((miny-origin[1])/d);j1=ceil((maxy-origin[1])/d)
 cols,rows=np.meshgrid(np.arange(i0,i1),np.arange(j0,j1))
 cx=(cols.ravel()+.5+(rows.ravel()%2)*(.5 if brick else 0))*w+origin[0]
 cy=(rows.ravel()+.5)*d+origin[1]
 ww=w-gap;dd=d-gap
 tiles=shapely.box(cx-ww/2,cy-dd/2,cx+ww/2,cy+dd/2)
 shapely.prepare(poly)
 full=shapely.contains(poly,tiles);margins=~full & shapely.intersects(poly,tiles)
 # yaw transform from grid to site
 ca=cos(angle);sa=sin(angle)
 if np.any(full):
  x=cx[full];y=cy[full]
  points=np.stack((x*ca-y*sa,x*sa+y*ca,np.full(len(x),z-th/2)),axis=1)
  blockset(n,m,points,(ww,dd,th),angle,b,rng.uniform(1-c,1+c,len(x)),ends=False)
 parts=shapely.intersection(tiles[margins],poly)
 for cell in parts:
  for cut in polys(cell,threshold):
   if angle:cut=rotate(cut,angle,origin=(0,0),use_radians=True)
   if len(cut.interiors):solid(n,m,cut,z-th,z,rng.uniform(1-c,1+c));continue
   q=np.array(cut.exterior.coords)[:-1]
   if len(q)<3:continue
   # Reject near-zero segments, which can invert an inset at a trimmed corner
   q=q[np.linalg.norm(np.roll(q,1,axis=0)-q,axis=1)>.00015]
   if len(q)<3:continue
   bevel=0 if (len(q)>5 or cut.area<.015 or cut.minimum_clearance<.016) else min(b,cut.minimum_clearance*.07)
   prism(n,m,q,z-th,z,bevel,c=rng.uniform(1-c,1+c))
def fascias(n,m,coords,z0,z1,step=1.24,rise=.7,th=.041,gap=.004,b=.002,c=.06,skip=None):
 # coords follow the outer loop CCW, so the external normal is on the right
 if z1<=z0:return
 if LOD>=2:wall(n,m,coords,z0,z1);return
 loc=[];dim=[];ang=[]
 q=xyz(coords)
 rows=max(1,round((z1-z0)/rise));h=(z1-z0)/rows
 for i,(a1,a2) in enumerate(zip(q,q[1:])):
  if skip and i in skip:continue
  dx,dy=a2-a1;length=hypot(dx,dy)
  if length<.015:continue
  co=dx/length;si=dy/length
  count=max(1,round(length/step))
  for j in range(count):
   x,y=a1+(a2-a1)*((j+.5)/count)
   for k in range(rows):
    loc.append((x-si*(th*.5-.001),y+co*(th*.5-.001),z0+h*(k+.5)))
    dim.append((length/count-gap,th,h-gap));ang.append(atan2(dy,dx))
 if loc:blockset(n,m,loc,dim,ang,b,rng.uniform(1-c,1+c,len(loc)))
def veneer(n,m,q,z0,z1,step=1.2,rise=.7,gap=.0045,top=None):
 for a in polys(q):
  a=shapely.orient_polygons(a)
  fill=a.buffer(-.021,join_style='mitre')
  if LOD<2:solid(n+' | substructure',J,fill,z0,z1-.012 if top is not None else z1-.031)
  for r in [a.exterior,*a.interiors]:fascias(n,m,r.coords,z0,z1,step,rise,gap=gap)
  if top is not None:plates(n+' | deck',m,a if top is True else top,z1)
def band(n,m,pts,width,z0,z1):
 g=LineString(pts).buffer(width/2,join_style='mitre',cap_style='flat')
 solid(n,m,g,z0,z1)
