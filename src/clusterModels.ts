/**
 * Stage 35 cluster renderer for the landmark models (the idea behind Nanite / GPU-driven pipelines, sized for WebGL2 phones).
 * A model is cut offline into octree cells with their own detail levels (scripts/assets/build_clusters.mjs). Per frame every cell is
 * tested against the view frustum and the software occlusion buffer, gets the coarsest level whose geometric error stays below
 * MAX_PX pixels at ITS distance, and wall groups that face away are skipped. Index-only over the untouched source vertices; source
 * SHA-256 mismatch, a missing file or ?clusters=0 keep the former tiers.
 */
import * as T from 'three';
import {RangeGeometry} from './drawRanges';
import type {RasterOcclusion} from './rasterOcclusion';
const MAX_PX=1,MAX_PX_FAR=1.15,KEEP=1.07;
type SetRec={entries:number,cell:number,level:number};
type PrimRec={mesh:number,primitive:number,original:number,vertices:number,sets:SetRec[],ranges:number,count:number,wide:boolean,range:number,cone:number,index:number};
type ModelRec={scale?:number,url:string,sourceSha256:string,sha256:string,bytes:number,grids:{cells:number,box:number}[],primitives:PrimRec[]};
type Manifest={schema:string,errorsM:number[][],models:Record<string,ModelRec>};
type Grid={src:Float32Array,n:number,keep:Uint8Array,hid:Uint8Array,errors:number[],box:Float32Array,level:Int8Array,last:Int8Array,dist:Float32Array};
type Prim={mesh:T.Mesh,full:T.BufferGeometry,geo:RangeGeometry,sets:{n:number,cell:Int32Array,level:Int32Array}[],range:Int32Array,cone:Float32Array};
export const clusterAudit={models:0,fallbacks:0,cells:0,visible:0,occluded:0,triangles:0,ms:0};
let manifest:Promise<Manifest|null>|null=null;
export class ClusterModel{
 private grids:Grid[];private prims:Prim[]=[];private far=false;private inverse=new T.Matrix4();private scale=1;private eye=new T.Vector3();private cam=new T.Vector3();private place=new T.Matrix4();private seen=new T.Matrix4();readonly stat={cells:0,visible:0,triangles:0};
 private constructor(private root:T.Object3D,bin:ArrayBuffer,private rec:ModelRec,errors:number[][],meshes:Map<string,T.Mesh>,private strict:number){
  // model space of the builder = scaled source space; world boxes of all cells are computed once, for a vehicle after every move
  this.grids=rec.grids.map((g,i)=>({src:new Float32Array(bin,g.box,g.cells*6),n:g.cells,keep:new Uint8Array(g.cells),hid:new Uint8Array(g.cells),errors:errors[i],box:new Float32Array(g.cells*6),level:new Int8Array(g.cells),last:new Int8Array(g.cells).fill(-1),dist:new Float32Array(g.cells)}));root.updateWorldMatrix(true,false);this.move();
  for(const p of rec.primitives){const mesh=meshes.get(p.mesh+':'+p.primitive),full=mesh?.geometry;if(!mesh||!full||full.index?.count!==p.original||full.attributes.position.count!==p.vertices)throw Error('primitive mismatch '+p.mesh+':'+p.primitive);
   if(!full.boundingBox)full.computeBoundingBox();if(!full.boundingSphere)full.computeBoundingSphere();
   this.prims.push({mesh,full,geo:new RangeGeometry(full,p.wide?new Uint32Array(bin,p.index,p.count):new Uint16Array(bin,p.index,p.count)),sets:p.sets.map((s,i)=>({n:s.entries,cell:new Int32Array(bin,s.cell,s.entries),level:new Int32Array(bin,s.level,s.entries*errors[i].length*2)})),range:new Int32Array(bin,p.range,p.ranges*2),cone:new Float32Array(bin,p.cone,p.ranges*5)});}
  for(const g of this.grids)clusterAudit.cells+=g.n;
 }
 private move(){
  const{root,place}=this;if(this.rec.scale)place.copy(root.matrixWorld).scale(new T.Vector3().setScalar(1/this.rec.scale));else place.compose(root.position,root.quaternion,new T.Vector3(1,1,1));this.seen.copy(root.matrixWorld);this.inverse.copy(place).invert();
  const m=place.elements;for(const g of this.grids)for(let c=0;c<g.n;c++){const o=c*6,s=g.src;for(let r=0;r<3;r++){let mid=m[12+r],half=0;for(let q=0;q<3;q++){const e=m[q*4+r];mid+=e*(s[o+q]+s[o+3+q])*.5;half+=Math.abs(e)*(s[o+3+q]-s[o+q])*.5;}g.box[o+r]=mid-half;g.box[o+3+r]=mid+half;}}
 }
 /** rigid body of a moving model; the wheels keep their own meshes */
 static async loadMoving(base:string,url:string,key:string,root:T.Object3D,parser:any){const m:Manifest|null=await fetch(base+url).then(r=>r.ok?r.json():null).then(j=>j?.schema==='dusti-clusters-v1'?j:null).catch(()=>null);return m?.models[key]?.scale?ClusterModel.open(base,key,m,m.models[key],root,parser,1):null;}
 static async load(base:string,id:number,sourceSha:string,root:T.Object3D,parser:any,strict=1):Promise<ClusterModel|null>{
  manifest??=fetch(base+'models/clusters35/manifest.json').then(r=>r.ok?r.json():null).then(j=>j?.schema==='dusti-clusters-v1'?j:null).catch(()=>null);const m=await manifest,rec=m?.models[id];if(!m||!rec||rec.sourceSha256!==sourceSha)return null;return ClusterModel.open(base,id,m,rec,root,parser,strict);
 }
 private static async open(base:string,id:number|string,m:Manifest,rec:ModelRec,root:T.Object3D,parser:any,strict:number):Promise<ClusterModel|null>{
  try{const r=await fetch(base+rec.url);if(!r.ok)throw Error('status '+r.status);const bin=await r.arrayBuffer();if(bin.byteLength!==rec.bytes)throw Error('byte count');if(globalThis.crypto?.subtle){const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bin)),x=>x.toString(16).padStart(2,'0')).join('');if(h!==rec.sha256)throw Error('SHA mismatch');}
   const meshes=new Map<string,T.Mesh>();root.traverse((o:any)=>{if(!o.isMesh)return;const a=parser.associations.get(o);if(a?.meshes!==undefined)meshes.set(a.meshes+':'+(a.primitives??0),o);});const c=new ClusterModel(root,bin,rec,m.errorsM,meshes,strict);clusterAudit.models++;return c;
  }catch(e){clusterAudit.fallbacks++;console.warn('Clusters unavailable, former tiers kept',id,e);return null;}
 }
 /** Cells that can be seen through a real opening of their own building (found by scripts/assets/verify_occluders.cjs) are never occluded. */
 keep(lists:number[][]|undefined){this.grids.forEach((g,i)=>{g.keep.fill(0);for(const c of lists?.[i]??[])if(c<g.n)g.keep[c]=1;});}
 /** debug: cells hidden by the occlusion buffer in the last frame */
 hidden(){const i=this.far?1:0,o:number[]=[];this.grids[i].hid.forEach((v,c)=>{if(v)o.push(c);});return{grid:i,cells:o};}
 /** usable only while the primitives still draw their source geometry */
 get intact(){return this.prims.every(p=>p.mesh.geometry===p.full||p.mesh.geometry===p.geo.geometry);}
 restore(){for(const p of this.prims){p.mesh.geometry=p.full;p.mesh.layers.mask=1;}}
 update(camera:T.PerspectiveCamera,planes:T.Plane[],occ:RasterOcclusion|null,height:number){
  if(this.rec.scale&&!this.seen.equals(this.root.matrixWorld))this.move();const before=clusterAudit.visible,drawn=clusterAudit.triangles;
  const focal=height/(2*Math.tan(camera.fov*Math.PI/360))*camera.zoom,eye=this.cam.setFromMatrixPosition(camera.matrixWorld),{x,y,z}=eye;this.eye.copy(eye).applyMatrix4(this.inverse);
  let near=Infinity;{const b=this.grids[1].box;for(let c=0;c<this.grids[1].n;c++){const o=c*6,dx=Math.max(b[o]-x,0,x-b[o+3]),dy=Math.max(b[o+1]-y,0,y-b[o+4]),dz=Math.max(b[o+2]-z,0,z-b[o+5]);near=Math.min(near,dx*dx+dy*dy+dz*dz);}near=Math.sqrt(near);}
  this.far=this.grids[1].errors[0]*focal<=near*MAX_PX_FAR*this.strict*(this.far?KEEP:1);
  const gi=this.far?1:0,g=this.grids[gi],{box:b,level,last,errors}=g,L=errors.length,px=(gi?MAX_PX_FAR:MAX_PX)*this.strict;
  for(let c=0;c<g.n;c++){const o=c*6,x0=b[o],y0=b[o+1],z0=b[o+2],x1=b[o+3],y1=b[o+4],z1=b[o+5];let out=false;for(let k=0;k<6;k++){const p=planes[k],n=p.normal;if(n.x*(n.x>0?x1:x0)+n.y*(n.y>0?y1:y0)+n.z*(n.z>0?z1:z0)+p.constant<0){out=true;break;}}
   g.hid[c]=0;if(out){level[c]=-1;continue;}if(occ&&!g.keep[c]&&occ.box(x0,y0,z0,x1,y1,z1)){level[c]=-1;g.hid[c]=1;clusterAudit.occluded++;continue;}
   const dx=Math.max(x0-x,0,x-x1),dy=Math.max(y0-y,0,y-y1),dz=Math.max(z0-z,0,z-z1),d=Math.sqrt(dx*dx+dy*dy+dz*dz);let l=0;for(let e=1;e<L;e++)if(errors[e]*focal<=d*px*(e<=last[c]?KEEP:1))l=e;level[c]=last[c]=l;g.dist[c]=d;clusterAudit.visible++;}
  const ex=this.eye.x,ey=this.eye.y,ez=this.eye.z;
  for(const p of this.prims){const s=p.sets[gi],r=p.geo.ranges;r.reset();for(let i=0;i<s.n;i++){const c=s.cell[i],l=level[c];if(l<0)continue;const q=(i*L+l)*2,first=s.level[q],end=first+s.level[q+1];
    const o=c*6,reach=Math.hypot(b[o+3]-b[o],b[o+4]-b[o+1],b[o+5]-b[o+2])+g.dist[c];
    for(let k=first;k<end;k++){const a=k*5,t=p.cone[a+4];if(t<1e6&&p.cone[a+3]-(ex*p.cone[a]+ey*p.cone[a+1]+ez*p.cone[a+2])>=t*reach+1e-3)continue;r.add(p.range[k*2],p.range[k*2+1]);}}
   if(!r.n){p.mesh.layers.mask=0;continue;}p.mesh.layers.mask=1;p.mesh.geometry=p.geo.commit();clusterAudit.triangles+=r.total/3;}
  this.stat.cells=g.n;this.stat.visible=clusterAudit.visible-before;this.stat.triangles=clusterAudit.triangles-drawn;
 }
}
