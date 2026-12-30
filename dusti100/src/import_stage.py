"""Read the intermediate scene arrays, including face tint, topology, explicit UV0 and normals."""
from pathlib import Path
import bpy,numpy as np,json
def ingest(path,materials,metres=None):
 stage=Path(path)
 data=json.loads((stage/'stage.json').read_text())
 metres=metres or {}
 collections={}
 for spec in data['buffers']:
  layer,name=spec['name'].split('/',1);m=spec['material']
  if layer not in collections:
   coll=bpy.data.collections.new(layer)
   bpy.context.scene.collection.children.link(coll)
   collections[layer]=coll
  with np.load(stage/spec['file']) as z:
   a=z['vert'];f=z['idx'];s=z['size'];uv=z['uv']
   mesh=bpy.data.meshes.new(name)
   mesh.vertices.add(len(a));mesh.vertices.foreach_set('co',a.ravel())
   mesh.loops.add(len(f));mesh.loops.foreach_set('vertex_index',f)
   mesh.polygons.add(len(s))
   mesh.polygons.foreach_set('loop_start',np.cumsum(s,dtype=np.int32)-s)
   mesh.polygons.foreach_set('use_smooth',z['shade'].astype(bool))
   mesh.uv_layers.new(name='UV0').data.foreach_set('uv',(uv/np.float32(metres.get(m,1.))).ravel())
   shade=mesh.attributes.new('Masonry','FLOAT','FACE');shade.data.foreach_set('value',z['tone'].astype('f')/180.)
   mesh.update(calc_edges=True)
   mesh.materials.append(materials[m])
   obj=bpy.data.objects.new(name,mesh);collections[layer].objects.link(obj)
   obj['finish']=m
 return data
