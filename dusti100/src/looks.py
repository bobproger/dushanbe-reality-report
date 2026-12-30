"""Physical shaders. Textures in sRGB only for Base Color, all other channels stored as data."""
import bpy,os,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sets={
 'Ivory':('Ivory',(1.03,1.065,1.084),1.,.00),
 'Gilt':('Gilding',(.98,1.,1.04),1.,.0),
 'Gilt_edge':('Gilding',(1.12,1.19,1.24),.87,0.),
 'Gilt_shadow':('Gilding',(.55,.44,.34),1.41,.015),
 'Buff':('Buff',(1.,.93,.84),1.,0.),
 'Cast':('Bronze',(.42,.47,.57),1.03,.02),
 'Bronze':('Bronze',(.947,.989,1.011),1.02,.021),
 'Opal':('Ivory',(1.32,1.42,1.56),.64,.001),
 'Joint':('Honed',(.112,.092,.079),1.,.03),
 'Dowel':('Honed',(.24,.23,.20),.99,0.),
 'Porphyry':('Porphyry',(1.,1.,1.),1.,.0),
 'Paving':('Paving',(1.,1.,1.),.98,.0),
 'Honed':('Honed',(1.,1.,1.),1.,.0),
 'Grass':('Grass',(1.,1.,1.),1.,.0),
 'Bark':('Bark',(1.,1.,1.),1.,.0),
 'Soil':('Soil',(1.,1.,1.),1.,.0)}
def library(names,size=0):
 mats={};meters={}
 path=ROOT/'_stage/proxies'/str(size) if size else ROOT/'assets/textures'
 for name in sorted(names):
  base,tint,rough,radd=sets[name]
  meta=json.loads((ROOT/'assets/textures'/base/'map.json').read_text())
  meters[name]=meta['uv_metres']
  mat=mats[name]=bpy.data.materials.new(name)
  mat.use_nodes=True
  mat.diffuse_color=(*[min(1,t*v) for t,v in zip(tint,{'Gilding':(.87,.52,.14),'Bronze':(.29,.16,.079),'Porphyry':(.318,.151,.119),'Grass':(.09,.15,.046),'Ivory':(.65,.60,.52)}.get(base,(.39,.29,.22)))],1)
  nt=mat.node_tree;nt.nodes.clear()
  def node(n,x,y,label=None):
   p=nt.nodes.new('ShaderNode'+n);p.location=(x,y)
   if label:p.name=label;p.label=label
   return p
  L=nt.links.new
  def tex(slot,y):
   n=node('TexImage',-1250,y,slot)
   n.image=bpy.data.images.load(str(path/meta['files'][slot]['path']),check_existing=True)
   n.image.colorspace_settings.name='sRGB' if slot=='BaseColor' else 'Non-Color'
   n.interpolation='Linear';n.extension='REPEAT'
   return n.outputs[0]
  def mul(x,y,a,b,label,factor=1):
   n=node('MixRGB',x,y,label);n.blend_type='MULTIPLY';n.inputs[0].default_value=factor
   L(a,n.inputs[1])
   if isinstance(b,(tuple,list)):n.inputs[2].default_value=(*b,1)
   else:L(b,n.inputs[2])
   return n.outputs[0]
  p=node('BsdfPrincipled',50,460);o=node('OutputMaterial',398,403)
  L(p.outputs[0],o.inputs['Surface'])
  diff=tex('BaseColor',760);orm=tex('ORM',353);nor=tex('NormalGL',-10);height=tex('Height',-383)
  split=node('SeparateColor',-893,320,'Occlusion • Roughness • Metallic')
  L(orm,split.inputs[0])
  tintslot=node('Attribute',-913,911,'Individual slabs');tintslot.attribute_name='Masonry'
  t=mul(-852,674,diff,tint,'Material variant')
  t=mul(-610,672,t,tintslot.outputs['Fac'],'Individual colour',.89)
  t=mul(-379,670,t,split.outputs[0],'Fine occlusion',.69)
  L(t,p.inputs['Base Color']);L(split.outputs[2],p.inputs['Metallic'])
  v=node('Math',-606,270,'Finish');v.operation='MULTIPLY_ADD';v.inputs[1].default_value=rough;v.inputs[2].default_value=radd
  v.use_clamp=True;L(split.outputs[1],v.inputs[0]);L(v.outputs[0],p.inputs['Roughness'])
  normal=node('NormalMap',-818,-45,'OpenGL tangent space');normal.uv_map='UV0'
  L(nor,normal.inputs['Color'])
  b=node('Bump',-343,-92,'Pores and surface relief');b.inputs['Strength'].default_value=.32;b.inputs['Distance'].default_value=meta['displacement_m']
  L(height,b.inputs['Height']);L(normal.outputs['Normal'],b.inputs['Normal']);L(b.outputs['Normal'],p.inputs['Normal'])
  dis=node('Displacement',0,-524,'Metric displacement')
  dis.inputs['Scale'].default_value=meta['displacement_m'];dis.inputs['Midlevel'].default_value=.5
  L(height,dis.inputs['Height']);L(dis.outputs[0],o.inputs['Displacement'])
  if hasattr(mat,'displacement_method'):mat.displacement_method='BOTH'
  mat['coverage_m']=meters[name];mat['source_set']=base
 return mats,meters
