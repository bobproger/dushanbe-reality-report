"""Load an external numeric stage into Blender 4.3+, set up cameras & lights, and save the editable project."""
import sys,os,math,json,bpy
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(ROOT/'src'),str(ROOT/'src/measure')]
import import_stage,looks,cameras
bpy.ops.wm.read_factory_settings(use_empty=True)
def setcam(spec,scene):
 scene.camera=bpy.data.objects[spec]
 scene.render.resolution_x,scene.render.resolution_y=scene.camera['dimensions']
def camera(coll,name,loc,look,f,w=1600,h=1067):
 data=bpy.data.cameras.new(name)
 data.sensor_fit='HORIZONTAL';data.sensor_width=36;data.lens=f
 data.clip_start=.007;data.clip_end=1800.;data.display_size=.48
 obj=bpy.data.objects.new(name,data);coll.objects.link(obj)
 obj.location=loc;obj.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
 obj['dimensions']=[w,h]
 return obj
def collection(name):
 c=bpy.data.collections.new(name);bpy.context.scene.collection.children.link(c);return c
def daylight(s):
 s.world=bpy.data.worlds.new('Dusti | Overhead sky')
 s.world.use_nodes=True;w=s.world.node_tree
 tex=w.nodes.new('ShaderNodeTexEnvironment')
 tex.image=bpy.data.images.load(str(next((ROOT/'assets/lighting').glob('*.hdr'))))
 tex.location=(-540,80)
 tex.name='Sky | CC0'
 bg=w.nodes['Background']
 w.links.new(tex.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=.91
 coords=w.nodes.new('ShaderNodeTexCoord');coords.location=(-1090,75)
 mp=w.nodes.new('ShaderNodeMapping');mp.location=(-843,78);mp.inputs['Rotation'].default_value[2]=1.73
 w.links.new(coords.outputs['Generated'],mp.inputs[0]);w.links.new(mp.outputs[0],tex.inputs[0])
 sun=bpy.data.lights.new('Sun | AM','SUN');sun.color=(1.,.917,.812);sun.energy=4.2;sun.angle=.011
 ob=bpy.data.objects.new('Sun | AM',sun);collection('91 | Light').objects.link(ob)
 ob.location=(-28,-36,51)
 ob.rotation_euler=Vector((.63,1.12,-.763)).to_track_quat('-Z','Y').to_euler()
 s.view_settings.view_transform='AgX'
 s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=-.22
def compose():
 s=bpy.context.scene;s.name='Dusti | 100 m'
 s.unit_settings.system='METRIC';s.unit_settings.scale_length=1;s.unit_settings.length_unit='METERS'
 s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=128;s.cycles.use_adaptive_sampling=True
 s.cycles.adaptive_threshold=.017;s.cycles.use_denoising=False
 s.cycles.max_bounces=7;s.cycles.glossy_bounces=5;s.cycles.diffuse_bounces=3;s.cycles.transmission_bounces=6
 s.cycles.transparent_max_bounces=10;s.cycles.sample_clamp_indirect=6.
 s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.resolution_percentage=100
 stage=Path(os.environ.get('STAGE',ROOT/'_stage/master'))
 cfg=json.loads((stage/'stage.json').read_text())
 mats,metres=looks.library({row['material'] for row in cfg['buffers']},int(os.environ.get('PROXY','0')))
 import_stage.ingest(stage,mats,metres)
 coll=collection('90 | Cameras');cameras.cameras(ROOT/'survey/frames.json')
 cameras.crop('N04','N04H',573*667/1365,430*1000/2048,277*667/1365,261*1000/2048,6.144)
 cameras.crop('N04','N04T',410*667/1365,111*1000/2048,559*667/1365,822*1000/2048,3.072)
 camera(coll,'Aerial',(5,-22,137),(0,0,4),29,1800,1560)
 camera(coll,'Eye',(-4.65,-48.7,1.64),(0,-5.1,16.3),21,1700,1800)
 camera(coll,'Vault',(.56,-13.83,16.7),(0,0,30.4),36,1792,1462)
 camera(coll,'Crown',(4.75,-12.5,38.5),(0,0,42.46),65)
 camera(coll,'Approach',(-18.75,-39.49,2.58),(-3.52,-25.2,2.1),39)
 camera(coll,'Landing',(-6.8,-27.09,3.42),(-1.22,-15.3,3.49),43)
 camera(coll,'Stairs',(-9.5,-37.89,1.30),(-11.35,-35.928,.324),53)
 camera(coll,'Flank',(-35.5,-24.45,1.68),(-13.5,-2.4,5.5),38)
 camera(coll,'Bust',(-.62,-23.8,13.247),(-.271,-14.01,13.37),70,1700,1540)
 camera(coll,'Face',(-.82,-17.97,13.26),(-.063,-13.97,14.452),69,1700,1800)
 camera(coll,'Medal',(-2.62,-18.83,16.63),(-1.745,-15.646,16.979),59,1690,1580)
 camera(coll,'Clasp',(-1.232,-17.41,11.846),(.051,-14.56,11.562),64,1690,1320)
 camera(coll,'Hem',(-1.26,-16.585,6.64),(-.28,-14.42,6.681),52,1690,1220)
 daylight(s);setcam('Eye',s)
 s['territory']='100.000 x 100.000 m';s['axes']='X north, Y west, Z up'
 s['origin_lat']=38.5739417095;s['origin_lon']=68.7853031605;s['LOD']=cfg['lod']
 for screen in bpy.data.screens:
  for area in screen.areas:
   if area.type=='VIEW_3D':
    v=area.spaces.active
    v.region_3d.view_distance=71.;v.region_3d.view_location=(0,-4,10.3)
    v.region_3d.view_rotation=Vector((32,71,-36)).to_track_quat('-Z','Y')
    v.clip_end=2000;v.clip_start=.03
    v.overlay.show_overlays=False;v.shading.color_type='MATERIAL';v.shading.show_cavity=True;v.shading.cavity_type='WORLD'
 path=Path(os.environ.get('BLEND',ROOT/'Dusti_MASTER.blend')).resolve();path.parent.mkdir(exist_ok=True,parents=True)
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=os.environ.get('COMPRESS','0')=='1',relative_remap=True)
 for frame in os.environ.get('VIEWS','').split(','):
  if not frame:continue
  name,dim,count=frame.split(':')
  label='REF '+name if bpy.data.objects.get('REF '+name) else name
  setcam(label,s);s.cycles.samples=int(count);s.cycles.max_bounces=4
  s.render.resolution_y=round(int(dim)*s.render.resolution_y/s.render.resolution_x);s.render.resolution_x=int(dim)
  s.render.filepath=str(path.parent/(name+'.png'))
  bpy.ops.render.render(write_still=True)
if __name__=='__main__':compose()
