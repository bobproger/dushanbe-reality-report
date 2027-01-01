/** Optional approximate distant-only index LOD of the accepted National Library dome.
 * All material/attribute objects remain exactly shared; never changes libTrim, libFrame,
 * libGlassBlue, libGlassDark, or domeRib. Conservative geometric projection bound,
 * not a claim of identical pixels or normals. */
import * as T from 'three';
const root='models/lod/library_remote/';
const EXPECTED_SOURCE='ff4715f20d1bba9d45df5697fab510fa741ccc453a3ea8427686c558d2bc4c8d';
const EXPECTED_INDEX_COUNT=3768*3,EXPECTED_ORIGINAL=14336*3;
const CERTIFIED=.085,DELTA=.086,MIN_DISTANCE=180,ENTER=.85,EXIT=.95;
type Manifest={schema:number,sourceGLBSha256:string,sourceBytes:number,node:string,material:string,sourceTriangles:number,positionCount:number,normalCount:number,sourceIndexSha256U32:string,remoteTriangles:number,indexCount:number,bytes:number,indexSha256:string,geometrySurfaceBoundM:number};
async function digest(data:ArrayBuffer){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data))).map(v=>v.toString(16).padStart(2,'0')).join('');}
/** Exact perspective projection Lipschitz expression for either visible surface point, given
 * symmetric Euclidean surface error DELTA and minimum distance d to all original geometry.
 * For p visible, r=||p.xy||/p.z≤rmax. For ||q−p||≤delta, difference≤f*delta*(1+rmax²)/(d−delta*(1+sqrt(1+rmax²))).
 * Use actual drawing-buffer pixels and effective FOV, not CSS viewport.
 */
export function projectedLibraryError(d:number,height:number,fov:number,aspect:number,delta=DELTA){
 if(![d,height,fov,aspect,delta].every(Number.isFinite)||d<=0||height<=0||fov<=0||fov>=150||aspect<=0||delta<=0)return Infinity;
 const t=Math.tan(T.MathUtils.degToRad(fov/2)),r2=t*t*(1+aspect*aspect),s=Math.sqrt(1+r2),den=d-delta*(1+s);
 return den>0?height/(2*t)*delta*(1+r2)/den:Infinity;
}
function rigid(m:T.Matrix4){
 const e=m.elements,a=new T.Vector3(e[0],e[1],e[2]),b=new T.Vector3(e[4],e[5],e[6]),c=new T.Vector3(e[8],e[9],e[10]);
 return [a.lengthSq(),b.lengthSq(),c.lengthSq()].every(x=>Math.abs(x-1)<1e-6)&&Math.abs(a.dot(b))<1e-6&&Math.abs(a.dot(c))<1e-6&&Math.abs(b.dot(c))<1e-6&&Math.abs(m.determinant()-1)<1e-6;
}
export class LibraryRemoteLOD {
 private enabled=true;private active=false;private reason='prepared';private pixels:number|null=null;private distance:number|null=null;
 private readonly bounds:T.Box3;private readonly initialWorld:T.Matrix4;private readonly originalMaterial:T.Material|T.Material[];private readonly boxCenter:T.Vector3;private readonly boxRadius:number;private worldPos=new T.Vector3();private size=new T.Vector2();
 private constructor(private group:T.Group,private mesh:T.Mesh,private original:T.BufferGeometry,private remote:T.BufferGeometry){group.updateWorldMatrix(true,true);this.bounds=new T.Box3().setFromObject(group);this.initialWorld=mesh.matrixWorld.clone();this.originalMaterial=mesh.material;this.boxCenter=this.bounds.getCenter(new T.Vector3());this.boxRadius=this.bounds.getSize(new T.Vector3()).length()*.5;}
 static async prepare(group:T.Group|null,base:string,verifiedSourceSha256:string,enabled:boolean):Promise<LibraryRemoteLOD|null>{
  if(!enabled||!group||verifiedSourceSha256!==EXPECTED_SOURCE||!globalThis.crypto?.subtle)return null;
  try{
   const m:Manifest=await fetch(base+root+'manifest.json').then(r=>{if(!r.ok)throw Error('missing manifest');return r.json()});
   if(m.schema!==1||m.sourceGLBSha256!==EXPECTED_SOURCE||m.sourceBytes!==12876308||m.node!=='national_library_dome'||m.material!=='dome'||m.indexCount!==EXPECTED_INDEX_COUNT||m.remoteTriangles!==3768||m.sourceTriangles!==14336||m.geometrySurfaceBoundM!==CERTIFIED||m.positionCount!==7616||m.normalCount!==7616||m.bytes!==EXPECTED_INDEX_COUNT*2)throw Error('manifest mismatch');
   const mesh=group.getObjectByName(m.node);if(!(mesh instanceof T.Mesh)||Array.isArray(mesh.material)||mesh.material.name!==m.material||mesh.material.transparent||mesh.geometry.getAttribute('position')?.count!==m.positionCount||mesh.geometry.getAttribute('normal')?.count!==m.normalCount||mesh.geometry.index?.count!==EXPECTED_ORIGINAL)throw Error('original dome mismatch');
   const original=mesh.geometry as T.BufferGeometry,canonical=Uint32Array.from(original.index!.array);
   if(await digest(canonical.buffer)!==m.sourceIndexSha256U32)throw Error('original index mismatch');
   const bytes=await fetch(base+root+'dome_indices.bin').then(r=>{if(!r.ok)throw Error('missing index sidecar');return r.arrayBuffer()});
   if(bytes.byteLength!==m.bytes||await digest(bytes)!==m.indexSha256)throw Error('sidecar checksum mismatch');
   const index=new Uint16Array(bytes);if(index.length!==EXPECTED_INDEX_COUNT||index.some(x=>x>=m.positionCount))throw Error('index range mismatch');
   if(!original.boundingBox)original.computeBoundingBox();if(!original.boundingSphere)original.computeBoundingSphere();
   const remote=new T.BufferGeometry();for(const [k,v] of Object.entries(original.attributes))remote.setAttribute(k,v);remote.setIndex(new T.BufferAttribute(index,1));remote.boundingBox=original.boundingBox;remote.boundingSphere=original.boundingSphere;
   return new LibraryRemoteLOD(group,mesh,original,remote);
  }catch(e){console.warn('Library remote LOD fail-open',e);return null;}
 }
 set(enabled:boolean){this.enabled=!!enabled;if(!this.enabled)this.restore('toggle off');}
 private restore(reason:string){if(this.mesh.geometry===this.remote)this.mesh.geometry=this.original;this.active=false;this.reason=reason;}
 update(camera:T.Camera,renderer:T.WebGLRenderer,allowed:boolean){
  if(!this.enabled||!allowed||renderer.shadowMap.enabled||renderer.xr.enabled||renderer.clippingPlanes.length||!this.group.visible||!(camera instanceof T.PerspectiveCamera)){this.pixels=null;this.distance=null;this.restore('guard/default/full');return;}
  // Source geometry immutable; avoid replacing unknown external modifications.
  if(this.mesh.geometry!==this.original&&this.mesh.geometry!==this.remote){this.active=false;this.reason='unexpected geometry';return;}
  if(!rigid(this.mesh.matrixWorld)||!this.mesh.matrixWorld.equals(this.initialWorld)||this.mesh.material!==this.originalMaterial){this.restore('changed transform/material');return;}
  // Static library uses immutable conservative original bounds, no per-frame scene traversal.
  camera.getWorldPosition(this.worldPos);
  const d=this.bounds.distanceToPoint(this.worldPos);renderer.getDrawingBufferSize(this.size);
  const fov=camera.getEffectiveFOV(),aspect=camera.aspect,t=Math.tan(T.MathUtils.degToRad(fov/2)),s=Math.sqrt(1+t*t*(1+aspect*aspect));
  const pix=projectedLibraryError(d,this.size.y,fov,aspect);this.distance=d;this.pixels=Number.isFinite(pix)?pix:null;
  const far=this.boxCenter.distanceTo(this.worldPos)+this.boxRadius;
  if(d<MIN_DISTANCE||!Number.isFinite(pix)||camera.near>=(d-DELTA)/s-DELTA||!Number.isFinite(camera.far)||camera.far<=far+DELTA){this.restore('distance or clip guard');return;}
  if(pix>(this.active?EXIT:ENTER)){this.restore('projected error above threshold');return;}
  this.mesh.geometry=this.remote;this.active=true;this.reason='projected bound accepted';
 }
 get info(){return {enabled:this.enabled,active:this.active,reason:this.reason,screenErrorUpperPixels:this.pixels,distanceM:this.distance,enterPx:ENTER,exitPx:EXIT,minDistanceM:MIN_DISTANCE,surfaceBoundM:CERTIFIED,projectionSafetyBoundM:DELTA,originalTriangles:14336,remoteTriangles:3768,triangleReduction:10568,attributesShared:Object.entries(this.original.attributes).every(([k,v])=>this.remote.attributes[k]===v),materialUnchanged:this.mesh.material===this.originalMaterial,extraDrawCalls:0,extraTextures:0};}
}
