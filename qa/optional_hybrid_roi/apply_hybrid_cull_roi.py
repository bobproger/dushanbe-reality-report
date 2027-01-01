"""Stage33 HYBRID exact-cull refinement. No change to camera, map, color, or LOD tiers."""
import sys
from pathlib import Path
P=Path(sys.argv[1]);p=P/'src/main.ts';s=p.read_text()
def rep(a,b):
 global s
 if s.count(a)!=1:raise ValueError('anchor mismatch '+str(s.count(a))+' '+a[:120])
 s=s.replace(a,b)
rep("const materialHigh=high||hybrid;", "const materialHigh=high||hybrid;const hybridFineCull=hybrid&&q.get('hybridFineCull')==='1';")
rep("if(child instanceof T.Mesh)exactStatic.register(child,hybrid?HYBRID_POLICY.staticChunkM:24);for(const child of scene.children)", "if(child instanceof T.Mesh)exactStatic.register(child,hybrid?HYBRID_POLICY.staticChunkM:24);if(hybridFineCull&&libraryDistanceGroup)libraryDistanceGroup.traverse(child=>{if(child instanceof T.Mesh)exactStatic.register(child,12,500);});for(const child of scene.children)")
# The existing large-mesh path retains all legacy behavior. Only enable additional
# small dispersed primitives with meaningful world extent and nonzero source bounds.
rep("const ix=source.index,position=source.getAttribute('position');if(!ix||ix.count<18000||", "const ix=source.index,position=source.getAttribute('position');let dispersed=false;if(hybridFineCull&&ix&&ix.count>=3000&&ix.count<18000){if(!source.boundingBox)source.computeBoundingBox();if(source.boundingBox){item.mesh.updateWorldMatrix(true,false);const size=source.boundingBox.clone().applyMatrix4(item.mesh.matrixWorld).getSize(new T.Vector3());dispersed=Math.max(size.x,size.y,size.z)>=12;}}if(!ix||ix.count<18000&&!dispersed||")
rep("secondaryMaps:hybridFullMaps?'2k opt-in':'1k verified local',materialHigh:true,staticShadowOnly:true", "secondaryMaps:hybridFullMaps?'2k opt-in':'1k verified local',materialHigh:true,staticShadowOnly:true,fineCull:hybridFineCull,libraryDistanceExact:hybridFineCull,dispersedPrimitiveMinimumTriangles:hybridFineCull?1000:6000")
p.write_text(s)
