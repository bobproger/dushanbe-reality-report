"""First metric study using OSM 1375034135 and Commons frames 00/09. Run inside Blender."""
import bpy,math,os
from mathutils import Vector
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.unit_settings.system='METRIC'
s.render.engine='CYCLES'
s.cycles.samples=9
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
for k in range(5):
 slab(0,1,48-k*2.7,29-k*2.35,k*1.17,1.17,red,6.7-.55*k)
for i in range(14):
 a=.36*i+1*(i//5)
 slab(0,-17+a*.5,34-2*a,24-a,0,.15*(i+1),red,4.7-.18*i,.008)
for i in range(12):
 slab(0,-14.5+.35*i,26-i*.7,11-i*.7,0,2.1+.145*(i+1),red,4-.2*i,.008)
for sign in [-1,1]:
 for j in range(12):
  slab(sign*5.4,-11.7+.19*j,3.2,6-.38*j,3.84+j*.17,.17,red,.0,.008)
 slab(sign*9.3,-12,3.1,7,0,4.64,red)
 slab(sign*6.68,0,3.75,6.1,5.85,1.3,red)
for i,(w,d,t) in enumerate([(7,9,2.4),(6.6,8,.35),(5.7,6.9,.48),(4.7,5.3,.35)]):
 slab(0,-10.8,w,d,[3.84,6.24,6.59,7.07][i],t,red if i<3 else dark,.14)
def arc(r):
 return [(r,7.15)]+[(r*cos(i*pi/96),26.8+r*sin(i*pi/96)) for i in range(97)]+[(-r,7.15)]
def band(r1,r2,depth,m):
 return sweep('Archivolt',arc(r2)+arc(r1)[::-1],-depth,depth,m,.018,True)
band(5.32,8.2,2.82,stone)
for r,d,w,m in [(8.13,3.12,.21,gold),(7.91,3.06,.12,red),(7.75,2.95,.12,gold),(5.46,2.95,.18,gold),(5.22,3.09,.22,red),(5.02,3.02,.2,gold),(4.83,2.91,.2,dark)]:band(r,r+w,d,m)
for j in range(7):
 r=4.84-.302*j
 sweep('Inner band',arc(r)+arc(r-.3)[::-1],-2.7+j*.34,2.7-j*.34,gold,.03,True)
for sign in [-1,1]:
 for i in range(6):
  x=sign*(2.87+i*.35)
  slab(x,0,.34,1.2+i*.57,16.4-1.48*i,10.4+1.48*i,gold,b=.05)
for j in range(6):
 bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=[.92,1.26,1.68,2.12,2.25,2.27][j],depth=.29,location=(0,0,35.14+.28*j))
 bpy.context.object.data.materials.append(dark if j<4 else gold)
for i in range(8):
 a=i*pi/4
 for j,w in enumerate([1.46,.94,.48]):
  o=slab(2.1*cos(a),2.1*sin(a),.25,w,36.68+.35*j,.37,gold)
  for v in o.data.vertices:
   x,y=v.co.x-2.1*cos(a),v.co.y-2.1*sin(a)
   v.co.x=2.1*cos(a)+x*cos(a)-y*sin(a);v.co.y=2.1*sin(a)+x*sin(a)+y*cos(a)
bpy.ops.object.light_add(type='SUN',location=(16,-38,55))
sun=bpy.context.object;sun.rotation_euler=Vector((.6,.58,-1)).to_track_quat('-Z','Y').to_euler();sun.data.energy=3.8;sun.data.angle=.033
bpy.ops.object.camera_add()
cam=s.camera=bpy.context.object
folder='/workspace/scratch/progress/'
for i,(p,t,f) in enumerate([((5,-22,129),(0,-8,2),24),((3.5,-57,1.61),(0,-1,16.3),29),((10,-25,2.4),(11,-19,2),52)]):
 cam.location=p;cam.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler();cam.data.lens=f
 s.render.filepath=folder+'study'+str(i)+'.png'
 if i==1:bpy.ops.wm.save_as_mainfile(filepath=folder+'study.blend')
 bpy.ops.render.render(write_still=True)
