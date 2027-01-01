/**
 * Exact Float32 bulk copy for immutable LOW tree-cell prefix matrices.
 * Existing Matrix4 objects, ordering, distance/frustum/occlusion tests, LOD
 * prefix lengths, optional exact-subcell ordinals and signature logic stay unchanged.
 * Only common contiguous selected prefix copy uses a prepacked typed array.
 */
import * as T from 'three';
export type TreePrefixBuffer={source:T.Matrix4[],values:Float32Array};
export const TREE_PREFIX_MIN_MATRICES=96;
export function makeTreePrefixBuffer(matrices:T.Matrix4[],min=TREE_PREFIX_MIN_MATRICES):TreePrefixBuffer|null {
 if(matrices.length<min)return null;
 try{
  const values=new Float32Array(matrices.length*16);
  // Matrix4.toArray(Float32Array, offset) is exactly InstancedMesh.setMatrixAt's
  // conversion; source already derives from Float32 instanceMatrix via getMatrixAt.
  for(let i=0;i<matrices.length;i++)matrices[i].toArray(values as unknown as number[],i*16);
  return {source:matrices,values};
 }catch{return null;}
}
/** Returns next instance cursor on success, null to select original per-matrix path.
 * This helper is used only for the full ordered prefix (ordinals===null). */
export function copyTreePrefix(mesh:T.InstancedMesh,matrices:T.Matrix4[],prefix:TreePrefixBuffer|null|undefined,count:number,cursor:number):number|null {
 const dst=mesh.instanceMatrix.array;
 if(!prefix||prefix.source!==matrices||prefix.values.length!==matrices.length*16||!(dst instanceof Float32Array)||!Number.isInteger(count)||count<0||count>matrices.length||!Number.isInteger(cursor)||cursor<0||(cursor+count)*16>dst.length)return null;
 try{dst.set(count===matrices.length?prefix.values:prefix.values.subarray(0,count*16),cursor*16);return cursor+count;}catch{return null;}
}
