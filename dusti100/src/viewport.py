import bpy,os
from mathutils import Vector
def snap():
 import subprocess;subprocess.run(["import","-window","root",os.environ.get('VIEWPORT','/workspace/scratch/progress/window.png')])
 bpy.ops.wm.quit_blender()
def setup():
 for a in bpy.context.screen.areas:
  if a.type=='VIEW_3D':
   c=a.spaces.active
   c.region_3d.view_rotation=Vector(tuple(map(float,os.environ.get('V_DIR','-26,70,-24').split(',')))).to_track_quat('-Z','Y')
   c.region_3d.view_distance=float(os.environ.get('V_DIST',68))
   c.region_3d.view_location=tuple(map(float,os.environ.get('V_PT','0,-2,14').split(',')))
   c.region_3d.view_perspective='PERSP'
   c.overlay.show_overlays=False
   c.shading.color_type='MATERIAL'
   c.shading.show_cavity=True
   c.shading.cavity_type='BOTH'
   a.tag_redraw()
 bpy.app.timers.register(snap, first_interval=4)
bpy.app.timers.register(setup,first_interval=.5)
