/**
 * Experimental CPU-side analytic occlusion. Exact visibility is never inferred from an
 * arbitrary GLB AABB: only explicitly registered, opaque closed generic extrusions
 * are permitted as occluders, with inscribed oriented interiors and a strict margin.
 * All target tests are conservative convex-volume containment, no ray sampling.
 * Use LOW main camera only. Keep disabled unless an actual before/after pixel audit passes.
 */
import * as T from 'three';
import type {RasterOcclusion} from './rasterOcclusion';
type P=[number,number];
type SolidSpec={id:number;poly:P[];holes?:P[][];group:T.Group;wall:T.Mesh;roof:T.Mesh;yMin:number;yMax:number};
type Plane={n:T.Vector3};
type Certificate={id:number;group:T.Group;wall:T.Mesh;roof:T.Mesh;poly:P[];outer:T.Box3;outerRadius:number;corners:T.Vector3[];area:number;wallGeo:T.BufferGeometry;roofGeo:T.BufferGeometry;wallMatrix:T.Matrix4;roofMatrix:T.Matrix4;wallVersion:number;roofVersion:number};
type Active={certificate:Certificate;planes:Plane[];farDepth:number};
type Target={id:number;group:T.Group;bounds:T.Box3;matrix:T.Matrix4};
type Kind='group'|'modelChunk'|'treeCell';
type Metrics={enabled:boolean;chunks:boolean;reason:string;certificates:number;active:number;tests:number;group:number;modelChunk:number;treeCell:number;ms:number;hiddenIds:number[];smart?:boolean;filteredOutside?:number;filteredSmall?:number;prepassMs?:number};
const EDGE_MARGIN=.48, Y_MARGIN=.50, PLANE_MARGIN=.13, DEPTH_MARGIN=.50;
const finite=(p:P)=>Number.isFinite(p[0])&&Number.isFinite(p[1]);
const squaredDistance=(a:P,b:P)=>(a[0]-b[0])**2+(a[1]-b[1])**2;
function cross(a:P,b:P,c:P){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
export function pointInPolygon(p:P,poly:P[]){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
function onSegment(a:P,b:P,p:P){return Math.abs(cross(a,b,p))<1e-8&&p[0]>=Math.min(a[0],b[0])-1e-7&&p[0]<=Math.max(a[0],b[0])+1e-7&&p[1]>=Math.min(a[1],b[1])-1e-7&&p[1]<=Math.max(a[1],b[1])+1e-7;}
function segmentIntersection(a:P,b:P,c:P,d:P){
 const x=cross(a,b,c),y=cross(a,b,d),z=cross(c,d,a),w=cross(c,d,b);
 return (x*y<0&&z*w<0)||onSegment(a,b,c)||onSegment(a,b,d)||onSegment(c,d,a)||onSegment(c,d,b);
}
function ringValid(poly:P[]){
 if(poly.length<3||poly.some(p=>!finite(p)))return false;let area=0;
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length];if(squaredDistance(a,b)<.0001)return false;
  area+=a[0]*b[1]-a[1]*b[0];
  for(let k=i+1;k<poly.length;k++){if(k===i+1||(i===0&&k===poly.length-1))continue;if(segmentIntersection(a,b,poly[k],poly[(k+1)%poly.length]))return false;}
 }
 return Math.abs(area)>.01;
}
function normalizeRing(points:P[]){const p=points.map(a=>[Number(a[0]),Number(a[1])] as P);if(p.length<4||squaredDistance(p[0],p.at(-1)!)>.0009)return null;p.pop();return ringValid(p)?p:null;}
export type Rect={x0:number;x1:number;z0:number;z1:number};
/** A rectangle expanded by EDGE_MARGIN may not intersect any source polygon boundary,
 * including a concave boundary entering the rect. For a simple closed ring and corners
 * on the inside this proves the closed rectangle is entirely inside the footprint. */
function rectInside(poly:P[],r:Rect,margin=EDGE_MARGIN){
 const p:P[]=[[r.x0-margin,r.z0-margin],[r.x1+margin,r.z0-margin],[r.x1+margin,r.z1+margin],[r.x0-margin,r.z1+margin]];
 if(!p.every(q=>pointInPolygon(q,poly)))return false;
 const x0=p[0][0],x1=p[2][0],z0=p[0][1],z1=p[2][1];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length];if(a[0]>=x0&&a[0]<=x1&&a[1]>=z0&&a[1]<=z1)return false;
  for(let k=0;k<4;k++){if(segmentIntersection(a,b,p[k],p[(k+1)%4]))return false;}
 }
 return true;
}
export function buildInscribedRects(poly:P[],grid=14){
 // Local U axis along longest observed exterior edge.
 let u:P=[1,0],long=0;
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>long){u=[(b[0]-a[0])/l,(b[1]-a[1])/l];long=l;}}
 const v:P=[-u[1],u[0]],local=poly.map(p=>[p[0]*u[0]+p[1]*u[1],p[0]*v[0]+p[1]*v[1]] as P);
 const minX=Math.min(...local.map(p=>p[0])),maxX=Math.max(...local.map(p=>p[0])),minZ=Math.min(...local.map(p=>p[1])),maxZ=Math.max(...local.map(p=>p[1]));
 const sx=(maxX-minX)/grid,sz=(maxZ-minZ)/grid;if(sx<.05||sz<.05)return [];
 const cells=Array.from({length:grid},(_,i)=>Array.from({length:grid},(_,k)=>rectInside(local,{x0:minX+i*sx,x1:minX+(i+1)*sx,z0:minZ+k*sz,z1:minZ+(k+1)*sz})));
 const result:{rect:Rect,u:P,v:P,area:number}[]=[];
 for(let pass=0;pass<2;pass++){
  let best={area:0,i0:0,i1:0,k0:0,k1:0};
  for(let i0=0;i0<grid;i0++){const live=Array(grid).fill(true);
   for(let i1=i0;i1<grid;i1++){for(let k=0;k<grid;k++)live[k]&&=cells[i1][k];let k0=-1;for(let k=0;k<=grid;k++){if(k<grid&&live[k]){if(k0<0)k0=k;}else if(k0>=0){const area=(i1-i0+1)*sx*(k-k0)*sz;if(area>best.area&&(i1-i0+1)*sx>=2.2&&(k-k0)*sz>=2.2)best={area,i0,i1,k0,k1:k-1};k0=-1;}}}
  }
  if(best.area<12)break;const r={x0:minX+best.i0*sx,x1:minX+(best.i1+1)*sx,z0:minZ+best.k0*sz,z1:minZ+(best.k1+1)*sz};
  // Revalidate union rectangle. This is the core certificate; if uncertain, return no blocker.
  if(!rectInside(local,r))break;
  result.push({rect:r,u,v,area:best.area});
  for(let i=best.i0;i<=best.i1;i++)for(let k=best.k0;k<=best.k1;k++)cells[i][k]=false;
 }
 return result;
}
function opaque(o:T.Mesh){
 if(!o.visible||Array.isArray(o.material))return false;
 const m:any=o.material;return !!m&&m.visible!==false&&m.transparent===false&&m.opacity>=1&&m.alphaTest<=0&&!m.alphaMap&&!m.wireframe&&(m.transmission??0)===0&&m.depthWrite===true&&m.depthTest===true&&m.colorWrite===true&&(m.depthFunc===T.LessEqualDepth||m.depthFunc===T.LessDepth)&&!m.alphaHash&&!m.alphaToCoverage&&!m.displacementMap&&!m.clippingPlanes?.length;
}
function visibleParents(o:T.Object3D){for(let a:T.Object3D|null=o;a;a=a.parent)if(!a.visible)return false;return true;}
function boxCorners(b:T.Box3){const a=b.min,c=b.max,out:T.Vector3[]=[];for(let i=0;i<8;i++)out.push(new T.Vector3(i&1?c.x:a.x,i&2?c.y:a.y,i&4?c.z:a.z));return out;}
function convexHull(points:P[]){const p=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(p.length<3)return[];const a:P[]=[],b:P[]=[];for(const v of p){while(a.length>=2&&cross(a.at(-2)!,a.at(-1)!,v)<=1e-12)a.pop();a.push(v);}for(const v of p.slice().reverse()){while(b.length>=2&&cross(b.at(-2)!,b.at(-1)!,v)<=1e-12)b.pop();b.push(v);}return [...a.slice(0,-1),...b.slice(0,-1)];}
export class ConservativeOcclusion {
 /** Stage35: software depth buffer with occluder fusion; when ready it replaces the single-solid analytic proof. */
 raster:RasterOcclusion|null=null;
 enabled=false;chunks=false;private certs:Certificate[]=[];private active:Active[]=[];private targets:Target[]=[];private hidden:T.Group[]=[];
 private position=new T.Vector3();private right=new T.Vector3();private up=new T.Vector3();private forward=new T.Vector3();private start=0;
 metrics:Metrics={enabled:false,chunks:false,reason:'disabled (safe default)',certificates:0,active:0,tests:0,group:0,modelChunk:0,treeCell:0,ms:0,hiddenIds:[]};
 private readonly smart:boolean;private smartExcludedTargets=new Set<T.Group>();private smartFrustum=new T.Frustum();private smartPV=new T.Matrix4();
 constructor(enabled=false,chunks=false,smart=false){this.enabled=enabled;this.chunks=chunks;this.smart=smart;}
 setOptions(enabled:boolean,chunks=this.chunks){this.restore();this.enabled=!!enabled;this.chunks=!!chunks;}
 registerSolid(s:SolidSpec){
  const poly=normalizeRing(s.poly);if(!poly||s.holes?.length||!opaque(s.wall)||!opaque(s.roof)||!Number.isFinite(s.yMin)||!Number.isFinite(s.yMax)||s.yMax-s.yMin<2.4)return 0;
  // Generator's wall shell has six non-indexed vertices per closed edge. Refuse if a gap was omitted.
  const wall=s.wall.geometry.getAttribute('position'),roof=s.roof.geometry.getAttribute('position');
  if(!(wall instanceof T.BufferAttribute)||wall.count!==poly.length*6||!(roof instanceof T.BufferAttribute)||roof.count!==(poly.length-2)*3)return 0;
  // Geometry is static, opaque, closed shell produced by this explicit generator. yMin/yMax correspond to actual walls.
  const outer=new T.Box3(new T.Vector3(Math.min(...poly.map(p=>p[0])),s.yMin,Math.min(...poly.map(p=>p[1]))),new T.Vector3(Math.max(...poly.map(p=>p[0])),s.yMax,Math.max(...poly.map(p=>p[1]))));
  s.group.updateWorldMatrix(true,true);let count=0;for(const rec of buildInscribedRects(poly)){const {rect,u,v,area}=rec,corners:T.Vector3[]=[];for(let i=0;i<8;i++){const x=i&1?rect.x1:rect.x0,z=i&4?rect.z1:rect.z0,y=i&2?s.yMax-Y_MARGIN:s.yMin+Y_MARGIN;corners.push(new T.Vector3(x*u[0]+z*v[0],y,x*u[1]+z*v[1]));}this.certs.push({id:s.id,group:s.group,wall:s.wall,roof:s.roof,poly,outer,outerRadius:outer.getSize(new T.Vector3()).length()*.5,corners,area,wallGeo:s.wall.geometry,roofGeo:s.roof.geometry,wallMatrix:s.wall.matrixWorld.clone(),roofMatrix:s.roof.matrixWorld.clone(),wallVersion:wall.version,roofVersion:roof.version});count++;}
  return count;
 }
 registerTargets(entries:Iterable<[number,T.Group]>){this.targets=[];for(const [id,group] of entries){group.updateWorldMatrix(true,true);const bounds=new T.Box3().setFromObject(group);if(!bounds.isEmpty()&&Number.isFinite(bounds.min.x)&&Number.isFinite(bounds.max.x))this.targets.push({id,group,bounds,matrix:group.matrixWorld.clone()});}}
 certificates(){return this.certs.map(c=>({id:c.id,area:c.area,outer:[c.outer.min.toArray(),c.outer.max.toArray()],inner:c.corners.map(p=>p.toArray())}));}
 begin(camera:T.Camera,allowed:boolean,reason='allowed'){
  this.restore();this.start=performance.now();this.active=[];this.smartExcludedTargets.clear();this.metrics={enabled:this.enabled&&allowed,chunks:this.chunks,reason:this.enabled?reason:'disabled (safe default)',certificates:this.certs.length,active:0,tests:0,group:0,modelChunk:0,treeCell:0,ms:0,hiddenIds:[],smart:this.smart,filteredOutside:0,filteredSmall:0,prepassMs:0};
  if(this.raster)this.raster.ready=false;
  if(!this.enabled||!allowed||!(camera instanceof T.PerspectiveCamera))return;
  if(this.raster?.enabled){camera.updateMatrixWorld(true);this.raster.begin(camera);if(this.raster.ready)return;}
  camera.updateMatrixWorld(true);this.position.setFromMatrixPosition(camera.matrixWorld);this.right.setFromMatrixColumn(camera.matrixWorld,0).normalize();this.up.setFromMatrixColumn(camera.matrixWorld,1).normalize();this.forward.setFromMatrixColumn(camera.matrixWorld,2).normalize().negate();
  // Optional smart mode only removes candidates from the existing proof.
  // It cannot create a new occluder or new hidden target. Ignore off-frustum
  // or very small angular candidates to avoid expensive hull/plane work in
  // open plazas and distant overview. Legacy path is identical when smart off.
  const frustum=this.smart?this.smartFrustum.setFromProjectionMatrix(this.smartPV.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)):null;
  const scratch=new T.Vector3();for(const c of this.certs){
   const wallPos=c.wall.geometry.getAttribute('position'),roofPos=c.roof.geometry.getAttribute('position');if(!(wallPos instanceof T.BufferAttribute)||!(roofPos instanceof T.BufferAttribute))continue;
   if(!visibleParents(c.group)||!visibleParents(c.wall)||!visibleParents(c.roof)||!opaque(c.wall)||!opaque(c.roof)||!c.wall.layers.test(camera.layers)||!c.roof.layers.test(camera.layers))continue;if(c.wall.geometry!==c.wallGeo||c.roof.geometry!==c.roofGeo||!c.wall.matrixWorld.equals(c.wallMatrix)||!c.roof.matrixWorld.equals(c.roofMatrix)||wallPos.version!==c.wallVersion||roofPos.version!==c.roofVersion)continue;
   // Near plane may clip the actual exterior wall. Skip the entire certified volume unless
   // all corners of the *outer* wall AABB are beyond near + guard.
   const outerDistance=c.outer.distanceToPoint(this.position);
   if(outerDistance<camera.near+1.2)continue;
   if(frustum&&!frustum.intersectsBox(c.outer)){this.metrics.filteredOutside!++;this.smartExcludedTargets.add(c.group);continue;}
   if(this.smart&&outerDistance>0&&c.outerRadius/outerDistance<.24){this.metrics.filteredSmall!++;this.smartExcludedTargets.add(c.group);continue;}
   if(boxCorners(c.outer).some(v=>scratch.subVectors(v,this.position).dot(this.forward)<=camera.near+.8))continue;
   if(pointInPolygon([this.position.x,this.position.z],c.poly)&&this.position.y>c.outer.min.y-1&&this.position.y<c.outer.max.y+1)continue;
   const projected:P[]=[];let farDepth=-Infinity,valid=true;
   for(const corner of c.corners){scratch.subVectors(corner,this.position);const d=scratch.dot(this.forward);if(d<=camera.near+.5||!Number.isFinite(d)){valid=false;break;}farDepth=Math.max(farDepth,d);projected.push([scratch.dot(this.right)/d,scratch.dot(this.up)/d]);}
   if(!valid)continue;const hull=convexHull(projected);if(hull.length<3)continue;
   const planes:Plane[]=[];for(let i=0;i<hull.length;i++){const a=hull[i],b=hull[(i+1)%hull.length],dx=b[0]-a[0],dy=b[1]-a[1];const A=-dy,B=dx,C=dy*a[0]-dx*a[1];const n=this.right.clone().multiplyScalar(A).addScaledVector(this.up,B).addScaledVector(this.forward,C);if(n.lengthSq()<1e-15){valid=false;break;}n.normalize();planes.push({n});}
   if(valid)this.active.push({certificate:c,planes,farDepth});
  }
  this.metrics.active=this.active.length;this.metrics.prepassMs=Math.max(0,performance.now()-this.start);
 }
 private test(center:T.Vector3,support:(n:T.Vector3)=>number,kind:Kind,skipId?:number){
  if(!this.active.length||!this.metrics.enabled)return false;this.metrics.tests++;
  const dx=center.x-this.position.x,dy=center.y-this.position.y,dz=center.z-this.position.z,dot=(n:T.Vector3)=>n.x*dx+n.y*dy+n.z*dz;
  const nearest=dot(this.forward)-support(this.forward);
  for(const a of this.active){if(a.certificate.id===skipId||nearest<=a.farDepth+DEPTH_MARGIN)continue;
   // Target's entire enclosing convex volume must lie strictly within every angular occlusion plane.
   // Strict far-depth and plane-margin separation + source opaque shell gives conservative proof.
   if(a.planes.every(p=>dot(p.n)-support(p.n)>PLANE_MARGIN+.0015*nearest)){this.metrics[kind]++;return true;}
  }return false;
 }
 testSphere(s:T.Sphere,kind:'modelChunk'|'treeCell',skipId?:number){
  if(this.raster?.ready){if(!this.chunks||!(s.radius>=0))return false;this.metrics.tests++;const c=s.center,hit=this.raster.sphere(c.x,c.y,c.z,s.radius);if(hit)this.metrics[kind]++;return hit;}
  if(!this.chunks||!this.metrics.enabled||!this.active.length||!Number.isFinite(s.radius)||s.radius<0)return false;
  this.metrics.tests++;const x=s.center.x-this.position.x,y=s.center.y-this.position.y,z=s.center.z-this.position.z,r=s.radius;
  const f=this.forward,near=f.x*x+f.y*y+f.z*z-r,margin=PLANE_MARGIN+.0015*near;
  for(const a of this.active){if(a.certificate.id===skipId||near<=a.farDepth+DEPTH_MARGIN)continue;let all=true;
   for(const {n} of a.planes){if(n.x*x+n.y*y+n.z*z-r<=margin){all=false;break;}}
   if(all){this.metrics[kind]++;return true;}
  }return false;
 }
 testBox(b:T.Box3,skipId?:number){
  if(!this.metrics.enabled||!this.active.length||b.isEmpty())return false;const c=b.getCenter(new T.Vector3()),h=b.getSize(new T.Vector3()).multiplyScalar(.5);return this.test(c,n=>Math.abs(n.x)*h.x+Math.abs(n.y)*h.y+Math.abs(n.z)*h.z,'group',skipId);
 }
 hideGroups(){if(this.raster?.ready){for(const e of this.targets){if(!visibleParents(e.group)||!e.group.matrixWorld.equals(e.matrix))continue;const{min:a,max:b}=e.bounds;if(this.raster.box(a.x,a.y,a.z,b.x,b.y,b.z)){e.group.visible=false;this.hidden.push(e.group);this.metrics.group++;this.metrics.hiddenIds.push(e.id);}}return;}if(!this.metrics.enabled||!this.active.length)return;for(const e of this.targets){if(!visibleParents(e.group)||!e.group.matrixWorld.equals(e.matrix)||this.active.some(a=>a.certificate.group===e.group)||(this.smart&&this.smartExcludedTargets.has(e.group)))continue;if(this.testBox(e.bounds,e.id)){e.group.visible=false;this.hidden.push(e.group);this.metrics.hiddenIds.push(e.id);}}}
 restore(){for(const g of this.hidden)g.visible=true;this.hidden=[];if(this.start){this.metrics.ms=Math.max(0,performance.now()-this.start);this.start=0;}}
}
