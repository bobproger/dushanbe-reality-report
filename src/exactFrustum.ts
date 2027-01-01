import * as T from 'three';

/** Exact primitive preservation: only omit geometry whose conservative WORLD AABB
 * is strictly outside the main camera frustum. No changes to visible vertex data,
 * materials, roots, transforms, LOD prefix policy or object identity.
 * This module does not apply to shadow / XR / inspection / context passes.
 */
export type StaticMetrics={registered:number,sourceTriangles:number,selectedTriangles:number,skippedTriangles:number,cells:number,repacked:number,skippedUnchanged:number,enabled:boolean,reason:string};
type StaticEntry={mesh:T.Mesh,source:T.BufferGeometry,packed:T.BufferGeometry,world:T.Matrix4,material:T.Material,position:T.BufferAttribute,positionVersion:number,sourceIndex:T.BufferAttribute|null,indexVersion:number,cellBoxes:T.Box3[],triangleCells:Uint32Array,original:ArrayLike<number>|null,count:number,mask:Uint8Array,key:string,selected:number};
function finiteBox(b:T.Box3){return !b.isEmpty()&&[...b.min.toArray(),...b.max.toArray()].every(Number.isFinite)}
function parentVisible(o:T.Object3D){for(let p:T.Object3D|null=o;p;p=p.parent)if(!p.visible)return false;return true}
function safeMat(m:T.Material){const x=m as any;return m.visible!==false&&!m.transparent&&m.opacity===1&&!x.wireframe&&!x.displacementMap&&!x.transmission&&!m.clippingPlanes?.length&&(x.isMeshStandardMaterial||x.isMeshBasicMaterial)}
function binOf(x:number,y:number,z:number,cell:number){return Math.floor(x/cell)+':'+Math.floor(y/cell)+':'+Math.floor(z/cell)}
export class ExactStaticFrustum {
 entries:StaticEntry[]=[];metrics:StaticMetrics={registered:0,sourceTriangles:0,selectedTriangles:0,skippedTriangles:0,cells:0,repacked:0,skippedUnchanged:0,enabled:false,reason:'not evaluated'};
 register(mesh:T.Mesh,cell=24,minTriangles=700):boolean{
  if(mesh instanceof T.InstancedMesh||Array.isArray(mesh.material)||!safeMat(mesh.material)||mesh.geometry.morphAttributes.position?.length||mesh.geometry.groups.length||mesh.geometry.drawRange.start!==0)return false;
  const source=mesh.geometry,p=source.getAttribute('position'),ix=source.index;
  if(!(p instanceof T.BufferAttribute)||p.itemSize!==3||p.normalized||p.count<3||ix&&!(ix instanceof T.BufferAttribute))return false;
  const n=ix?.count??p.count;if(n%3||n/3<minTriangles||source.drawRange.count<n)return false;
  mesh.updateWorldMatrix(true,false);const world=mesh.matrixWorld.clone(),cells=new Map<string,number>(),cellBoxes:T.Box3[]=[],triangleCells=new Uint32Array(n/3),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  const get=(offset:number,v:T.Vector3)=>v.fromBufferAttribute(p,ix?ix.getX(offset):offset).applyMatrix4(world);
  for(let i=0;i<n;i+=3){get(i,a);get(i+1,b);get(i+2,c);if(![...a.toArray(),...b.toArray(),...c.toArray()].every(Number.isFinite))return false;
   const k=binOf((a.x+b.x+c.x)/3,(a.y+b.y+c.y)/3,(a.z+b.z+c.z)/3,cell);let id=cells.get(k);if(id===undefined){id=cellBoxes.length;cells.set(k,id);cellBoxes.push(new T.Box3());}
   triangleCells[i/3]=id;cellBoxes[id].expandByPoint(a).expandByPoint(b).expandByPoint(c);
  }
  if(cellBoxes.length<2)return false;for(const b of cellBoxes){if(!finiteBox(b))return false;b.expandByScalar(cell>1000?2:.28);}
  const packed=new T.BufferGeometry();for(const [k,v] of Object.entries(source.attributes))packed.setAttribute(k,v);const index=new T.BufferAttribute(p.count<=65535?new Uint16Array(n):new Uint32Array(n),1).setUsage(T.DynamicDrawUsage);packed.setIndex(index);if(!source.boundingBox)source.computeBoundingBox();if(!source.boundingSphere)source.computeBoundingSphere();packed.boundingBox=source.boundingBox;packed.boundingSphere=source.boundingSphere;
  this.entries.push({mesh,source,packed,world,material:mesh.material,position:p,positionVersion:p.version,sourceIndex:ix,indexVersion:ix?.version??0,cellBoxes,triangleCells,original:ix?.array??null,count:n,mask:new Uint8Array(cellBoxes.length),key:'',selected:n});return true;
 }
 restore(){for(const e of this.entries)if(e.mesh.geometry===e.packed)e.mesh.geometry=e.source;}
 apply(frustum:T.Frustum,allowed:boolean,reason:string){
  this.restore();const m:StaticMetrics={registered:this.entries.length,sourceTriangles:0,selectedTriangles:0,skippedTriangles:0,cells:0,repacked:0,skippedUnchanged:0,enabled:allowed,reason};
  for(const e of this.entries){if(!parentVisible(e.mesh))continue;const n=e.count;m.sourceTriangles+=n/3;m.cells+=e.cellBoxes.length;const valid=allowed&&e.mesh.geometry===e.source&&e.mesh.matrixWorld.equals(e.world)&&e.mesh.material===e.material&&safeMat(e.material)&&e.source.drawRange.start===0&&e.source.drawRange.count>=e.count&&e.source.getAttribute('position')===e.position&&e.position.version===e.positionVersion&&e.source.index===e.sourceIndex&&(e.sourceIndex?.version??0)===e.indexVersion;
   if(!valid){m.selectedTriangles+=n/3;continue;}
   let visible=0,key='';for(let i=0;i<e.cellBoxes.length;i++){const on=frustum.intersectsBox(e.cellBoxes[i]);e.mask[i]=on?1:0;visible+=+on;key+=on?'1':'0';}
   if(visible===e.cellBoxes.length){m.selectedTriangles+=n/3;continue;}
   if(key!==e.key){let cursor=0;const dst=e.packed.index!.array as Uint32Array|Uint16Array,orig=e.original;for(let t=0;t<e.triangleCells.length;t++)if(e.mask[e.triangleCells[t]]){const offset=t*3;dst[cursor++]=orig?orig[offset]:offset;dst[cursor++]=orig?orig[offset+1]:offset+1;dst[cursor++]=orig?orig[offset+2]:offset+2;}e.selected=cursor;e.key=key;e.packed.setDrawRange(0,cursor);if(cursor){e.packed.index!.clearUpdateRanges();e.packed.index!.addUpdateRange(0,cursor);e.packed.index!.needsUpdate=true;}m.repacked++;}
   else m.skippedUnchanged++;
   e.mesh.geometry=e.packed;m.selectedTriangles+=e.selected/3;m.skippedTriangles+=(n-e.selected)/3;
  }this.metrics=m;
 }
}
export type InstanceSubcells={boxes:T.Box3[],membership:Uint16Array|Uint32Array,world:T.Matrix4};
export function buildInstanceSubcells(matrices:T.Matrix4[],bounds:T.Box3,world:T.Matrix4,size=10):InstanceSubcells|null{
 if(!finiteBox(bounds)||matrices.length<16)return null;const bins=new Map<string,number>(),boxes:T.Box3[]=[],membership=new Uint32Array(matrices.length),box=new T.Box3(),combined=new T.Matrix4();
 for(let i=0;i<matrices.length;i++){const m=matrices[i];combined.multiplyMatrices(world,m);box.copy(bounds).applyMatrix4(combined);if(!finiteBox(box))return null;const p=box.getCenter(new T.Vector3()),key=Math.floor(p.x/size)+':'+Math.floor(p.z/size);let id=bins.get(key);if(id===undefined){id=boxes.length;bins.set(key,id);boxes.push(new T.Box3());}boxes[id].union(box);membership[i]=id;}if(boxes.length<2)return null;for(const b of boxes)b.expandByScalar(.32);return{boxes,membership,world:world.clone()};
}
/** Original Stage10 sorted cell prefix and original ordering remain unchanged.
 * null means use full original prefix; array contains retained prefix ordinals.
 */
export function selectInstancePrefix(sub:InstanceSubcells|null|undefined,limit:number,world:T.Matrix4,frustum:T.Frustum,allowed:boolean):number[]|null{
 if(!allowed||!sub||!world.equals(sub.world)||limit<=0||limit>sub.membership.length)return null;
 const visible=sub.boxes.map(b=>frustum.intersectsBox(b));if(visible.every(Boolean))return null;
 const out:number[]=[];for(let i=0;i<limit;i++)if(visible[sub.membership[i]])out.push(i);return out.length===limit?null:out;
}
