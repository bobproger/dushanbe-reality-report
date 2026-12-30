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
 a=.46*i+(i//5)*1.45
 if i>=9 and i<10:a+=1.45
 slab(0,-22.7+a*.5,35.6-2*a,29.4-a,0,.16*(i+1),red,7-.55*a,.008)
slab(0,-14,25,24,2.08,.09,red,2.5)
for sign in [-1,1]:
 for j in range(12):
  slab(sign*6.75,-12.8+.19*j,4.1,12-.38*j,2.17,.266*(j+1),red,.0,.008)
 slab(sign*11.15,-17.5,3.7,9.35,0,2.98,red)
 slab(sign*11.15,-18.8,3.08,6.24,2.98,.24,stone,b=.03)
 slab(sign*11.15,-18.8,2.92,6.1,3.22,.16,dark,b=.03)
 slab(sign*9.54,-13.85,1.47,7.22,1.4,2.5,red)
 slab(sign*8.82,-11.88,1.8,4.9,4.23,1.15,red)
 slab(sign*7.43,0,3.86,6.36,5.68,1.47,red,.09)
 slab(sign*11.62,0,4.35,6.48,5.68,.34,red,.13)
 for cx in [10.6,12.72]:
  for cy in [-2.3,0,2.3]:
   for z,t,r in [(6.02,.18,.295),(6.2,4.65,.165),(10.85,.34,.28)]:
    bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=r,depth=t,location=(cx*sign,cy,z+t*.5))
    bpy.context.object.data.materials.append(stone)
 for z,t,w,d in [(11.19,.18,4.54,6.47),(11.37,.58,4.26,6.3),(11.95,.18,4.64,6.7)]:
  slab(sign*11.6,0,w,d,z,t,stone,.1)
 for j in range(10):
  a=sign*(6.14+2.64*(j//5));b=-2.24+j%5*1.121
  for z,t,r,m in [(7.15,.49,.195,stone),(7.64,22.35,.139,gold),(29.99,1.25,.189,dark)]:
   bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=r,depth=t,location=(a,b,z+t/2))
   bpy.context.object.data.materials.append(m)
for i,(w,d,t) in enumerate([(8.8,8.68,3.42),(7.6,7.52,.42),(6.6,6.44,.59),(5.72,5.66,.38)]):
 slab(0,-13.94,w,d,[2.17,5.59,6.01,6.6][i],t,red if i<3 else dark,.14)
for i in range(4):
 slab(0,-18.35-i*.17,8.16-i*.56,.28,2.17,3.10-i*.263,red,b=.02)
slab(0,-20.27,2.07,1.6,2.17,.33,red,.13)
def arc(r):
 return [(r,7.15)]+[(r*cos(i*pi/96),31.25+r*sin(i*pi/96)) for i in range(97)]+[(-r,7.15)]
def band(r1,r2,depth,m):
 return sweep('Archivolt',arc(r2)+arc(r1)[::-1],-depth,depth,m,.018,True)
band(5.65,8.82,2.45,stone)
for r,d,w,m in [(8.74,2.89,.26,gold),(8.56,2.75,.2,red),(8.37,2.55,.21,gold),(6.25,2.64,.19,gold),(6.03,2.86,.24,red),(5.85,2.72,.2,gold),(5.65,2.55,.22,dark)]:band(r,r+w,d,m)
# stepped gold pendentives on the soffit
def facet(n,va,vb,m):
 N=len(va)
 f=[tuple(reversed(range(N))),tuple(range(N,2*N))]+[(j,(j+1)%N,(j+1)%N+N,j+N) for j in range(N)]
 return mesh(n,va+vb,f,m,.01)
for j in range(7):
 r=5.66-.395*j
 a=2.33-j*.332
 sweep('Inner band',arc(r)+arc(r-.395)[::-1],-a,a,gold,.022,True)
for j in range(7):
 r=5.66-j*.385
 for k in range(20):
  a=pi*(k+.5*(j%2))/20;b=a+.975*pi/20
  if b>pi:b=pi
  def sect(rad,y0,y1,l,u):
   return [(rad*cos(t),y,31.25+rad*sin(t)) for t,y in [(l,y0),(l,y1),(u,y1),(u,y0)]]
  y0=-2.35+j*.335;y1=2.35-j*.335
  facet('Muqarnas',sect(r+.05,y0,y1,a,b),sect(r-.59,y0+.05,y1-.05,a+.01,b-.01),gold)
for sign in [-1,1]:
 for i in range(8):
  x=sign*(3.03+i*.348)
  for yy in range(-2,3):
   z0=18.65-1.69*i+abs(yy)*.28
   slab(x,yy*.172*(i+1),.341,.169*(i+1),z0,31.25-z0,gold,b=.012)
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
folder='/workspace/scratch/progress/02/'
for i,(p,t,f) in enumerate([((5,-22,129),(0,-8,2),24),((3.5,-82,1.61),(0,-1,19.8),37),((6,-37.6,1.61),(12,-31,1.4),48)]):
 cam.location=p;cam.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler();cam.data.lens=f
 s.render.filepath=folder+'study'+str(i)+'.png'
 if i==1:bpy.ops.wm.save_as_mainfile(filepath=folder+'study.blend')
 bpy.ops.render.render(write_still=True)
