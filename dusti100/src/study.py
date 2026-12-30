"""First metric study using OSM 1375034135 and Commons frames 00/09. Run inside Blender."""
import bpy,math,os
from mathutils import Vector
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.unit_settings.system='METRIC'
s.render.engine='CYCLES'
s.cycles.samples=4
s.cycles.use_denoising=False
s.cycles.max_bounces=3
s.render.resolution_percentage=100
s.render.resolution_x=680
s.render.resolution_y=460
s.world=bpy.data.worlds.new('Sky')
s.world.use_nodes=True
s.world.node_tree.nodes['Background'].inputs[0].default_value=(.58,.72,.95,1)
s.world.node_tree.nodes['Background'].inputs[1].default_value=.75
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
def material(n,c,m=0):
 a=bpy.data.materials.new(n);a.use_nodes=True;a.diffuse_color=(*c,1)
 p=a.node_tree.nodes['Principled BSDF']
 p.inputs[0].default_value=(*c,1);p.inputs['Metallic'].default_value=m;p.inputs['Roughness'].default_value=.38
 return a
red=material('Rose granite',(.26,.125,.089));pale=material('Paving',(.61,.49,.38));stone=material('Ivory',(.63,.53,.43));gold=material('Gilding',(.85,.48,.12),.84);dark=material('Bronze',(.13,.085,.06),.64)
def mesh(n,v,f,m,b=.0):
 d=bpy.data.meshes.new(n);d.from_pydata(v,[],f);d.update();d.materials.append(m)
 o=bpy.data.objects.new(n,d);s.collection.objects.link(o)
 if b:
  mod=o.modifiers.new('Edge','BEVEL');mod.width=b;mod.segments=2;mod.limit_method='ANGLE'
 return o
def sweep(n,ring,lo,hi,m,b=.0,vertical=False):
 N=len(ring)
 v=[(x,y,h) if not vertical else (x,h,y) for h in [lo,hi] for x,y in ring]
 f=[tuple(reversed(range(N))),tuple(range(N,2*N))]+[(j,(j+1)%N,(j+1)%N+N,j+N) for j in range(N)]
 if vertical:f=[tuple(reversed(r)) for r in f]
 return mesh(n,v,f,m,b)
def slab(x,y,w,d,z,t,m,cut=.0,b=.015):
 l,r=x-w/2,x+w/2;q,u=y-d/2,y+d/2
 ring=[(l,q),(r,q),(r,u),(l,u)] if not cut else [(l+cut,q),(r-cut,q),(r,q+cut),(r,u-cut),(r-cut,u),(l+cut,u),(l,u-cut),(l,q+cut)]
 return sweep('Plinth',ring,z,z+t,m,b)
slab(0,-8,100,100,-.32,.32,pale)
# Aerial image + physical dimensions, second iteration
for k in range(4):
 slab(0,1.7,46.6-k*4.12,35.4-k*4.0,k*1.42,1.42,red,6.65-.56*k)
for i in range(13):
 a=.424*i+1.6*(int(i>=5)+int(i>=9))

 slab(0,-22.7+a*.5,34.78-1.54*a,29.4-a,0,.173*(i+1),red,7.05-.537*a,.008)
slab(0,-15,19.1,23,0,2.255,red,2.5)
for sign in [-1,1]:
 for j in range(12):
  slab(sign*5.56,-12.8+.19*j,3.6,12-.38*j,2.25,.248*(j+1),red,.0,.008)
 slab(sign*9.20,-17.5,3.5,10.7,0,2.76,red)
 slab(sign*9.20,-18.8,3.08,6.24,2.76,.16,stone,b=.03)
 slab(sign*9.20,-18.8,2.92,6.1,2.92,.16,dark,b=.03)
 slab(sign*8.14,-13.85,1.47,7.22,1.4,2.5,red)
 slab(sign*8.04,-11.88,1.8,4.9,4.23,1.15,red)
 slab(sign*7.08,0,3.68,5.64,5.68,.92,red,.09)
 slab(sign*10.4,0,3.4,5.6,5.68,.34,red,.13)
 for cx in [9.66,11.17]:
  for cy in [-2.3,0,2.3]:
   for z,t,r in [(6.02,.18,.295),(6.2,4.65,.165),(10.85,.34,.28)]:
    bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=r,depth=t,location=(cx*sign,cy,z+t*.5))
    bpy.context.object.data.materials.append(stone)
 for z,t,w,d in [(11.19,.18,3.15,5.11),(11.37,.58,3.00,5.0),(11.95,.18,3.26,5.25)]:
  slab(sign*10.4,0,w,d,z,t,stone,.1)
 for j in range(10):
  a=sign*(5.87+2.54*(j//5));b=-2.24+j%5*1.121
  for z,t,r,m in [(6.60,.49,.195,stone),(7.09,22.90,.139,gold),(29.99,1.25,.189,dark)]:
   bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=r,depth=t,location=(a,b,z+t/2))
   bpy.context.object.data.materials.append(m)
for i,(w,d,t) in enumerate([(6.27,6.51,2.856),(5.36,5.4,.21),(4.22,4.55,.32),(3.36,3.9,.46)]):
 slab(0,-13.79,w,d,[2.25,5.106,5.316,5.636][i],t,red if i<3 else dark,.047)
for i in range(4):
 slab(0,-17.116+i*.042,5.96-i*.58,.096,2.254,2.709-i*.271,red,b=.013)
slab(0,-18.21,1.89,1.41,2.25,.34,red,.05)
# Rear map terrace
for j in range(7):
 slab(0,35.7-j*.19,20-j*.72,17-j*.38,0,.156*(j+1),red,b=.015)
slab(0,36,8.05,8.05,1.092,.005,stone,b=.001)
for j in range(12):slab(0,11+j*.175,6.5,7.65+j*.35,0,5.72-.387*j,red,b=.016)
def arc(r):
 return [(r,6.60)]+[(r*cos(i*pi/96),31.22+r*sin(i*pi/96)) for i in range(97)]+[(-r,6.60)]
def band(r1,r2,depth,m):
 return sweep('Archivolt',arc(r2)+arc(r1)[::-1],-depth,depth,m,.018,True)
band(5.29,8.57,2.11,stone)
for r,d,w,m in [(8.48,2.45,.26,gold),(8.31,2.37,.2,red),(8.16,2.25,.21,gold),(5.93,2.28,.19,gold),(5.7,2.45,.24,red),(5.48,2.34,.2,gold),(5.28,2.26,.22,dark)]:band(r,r+w,d,m)
# stepped gold pendentives on the soffit
def facet(n,va,vb,m):
 N=len(va)
 f=[tuple(reversed(range(N))),tuple(range(N,2*N))]+[(j,(j+1)%N,(j+1)%N+N,j+N) for j in range(N)]
 return mesh(n,va+vb,f,m,.01)
for j in range(7):
 r=5.28-.36*j
 a=2.33-j*.332
 sweep('Inner band',arc(r)+arc(r-.36)[::-1],-a,a,gold,.022,True)
for j in range(7):
 r=5.29-j*.353
 for k in range(20):
  a=pi*(k+.5*(j%2))/20;b=a+.975*pi/20
  if b>pi:b=pi
  def sect(rad,y0,y1,l,u):
   return [(rad*cos(t),y,31.22+rad*sin(t)) for t,y in [(l,y0),(l,y1),(u,y1),(u,y0)]]
  y0=-2.35+j*.335;y1=2.35-j*.335
  facet('Muqarnas',sect(r+.05,y0,y1,a,b),sect(r-.59,y0+.05,y1-.05,a+.01,b-.01),gold)
for sign in [-1,1]:
 for i in range(8):
  x=sign*(2.913+i*.314)
  for yy in range(-2,3):
   z0=19.41-1.69*i+abs(yy)*.28
   slab(x,yy*.172*(i+1),.311,.169*(i+1),z0,31.22-z0,gold,b=.012)
for j in range(6):
 bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=[.92,1.26,1.68,2.12,2.25,2.27][j],depth=.35,location=(0,0,40.38+.344*j))
 bpy.context.object.data.materials.append(dark if j<4 else gold)
for i in range(8):
 a=i*pi/4
 for j,w in enumerate([1.46,.94,.48]):
  o=slab(2.1*cos(a),2.1*sin(a),.25,w,42.26+.731*j,.752,gold)
  for v in o.data.vertices:
   x,y=v.co.x-2.1*cos(a),v.co.y-2.1*sin(a)
   v.co.x=2.1*cos(a)+x*cos(a)-y*sin(a);v.co.y=2.1*sin(a)+x*sin(a)+y*cos(a)
bpy.ops.object.light_add(type='SUN',location=(16,-38,55))
sun=bpy.context.object;sun.rotation_euler=Vector((.6,.58,-1)).to_track_quat('-Z','Y').to_euler();sun.data.energy=3.8;sun.data.angle=.033
bpy.ops.object.camera_add()
cam=s.camera=bpy.context.object
import sys,os
from pathlib import Path
folder=os.environ.get('PROGRESS',str(Path(__file__).resolve().parents[1]/"qa"/"survey"))+"/"
Path(folder).mkdir(parents=True,exist_ok=True)
sys.path.insert(0,str(Path(__file__).parent/'measure'))
import cameras
frames=cameras.cameras(Path(__file__).resolve().parents[1]/'survey'/'frames.json')
cameras.select('A00')
bpy.ops.wm.save_as_mainfile(filepath=folder+'study.blend')
for key,scale in [('A00',.87),('P09',.33),('F07',.68)]:
 cameras.select(key,scale);s.render.filepath=folder+key+'.png'
 bpy.ops.render.render(write_still=True)
cam.location=(10,-28.5,2.7);cam.rotation_euler=(Vector((9,-21.6,3.09))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens=57;s.camera=cam;s.render.resolution_x=712;s.render.resolution_y=474
s.render.filepath=folder+'detail.png'
bpy.ops.render.render(write_still=True)
