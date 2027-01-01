/**
 * Optional exact far-only index cull. Offline certified closed outward convex opaque
 * components can hide their own backfaces even when the source material is DoubleSide.
 * Never simplifies geometry or changes materials. No shadow/inspection/high/near pass.
 */
import * as T from 'three';
type G={normal:[number,number,number],minD:number,maxNormalDelta:number,n:number,id:number};
type P={mesh:number,primitive:number,remoteIndices:number,remoteIndexSha256:string,labelOffset:number,labelCount:number,groups:G[]};
type Model={sourceSha256:string,sourceLodSha256:string,bytes:number,sha256:string,primitives:P[]};
const enabledIds=[592240462,592240463];
const digest=async(data:ArrayBuffer|Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data as ArrayBuffer))).map(v=>v.toString(16).padStart(2,'0')).join('');
const Root='models/lod/closed/';
export class ClosedCull {
 public readonly labels:Uint16Array;public readonly source:T.BufferGeometry;
 private readonly groups:G[];private local=new T.Vector3();private readonly mask:Uint8Array;private direct:T.BufferGeometry|null=null;private signature='';private cellKey='';private selection:{mask:Uint8Array,signature:string}|null=null;private cell=new T.Box3();private center=new T.Vector3();
 constructor(source:T.BufferGeometry,labels:Uint16Array,groups:G[]){this.source=source;this.labels=labels;this.groups=groups;this.mask=new Uint8Array(groups.length+1)}
 /** Conservative grouped-plane negative test; each member plane is more negative than bound. */
 select(mesh:T.Mesh,camera:T.Camera){const m=mesh.material;if(Array.isArray(m)||m.transparent||m.opacity!==1||m.alphaTest>0||(m instanceof T.MeshPhysicalMaterial&&m.transmission>0))return null;
 if(!(camera instanceof T.PerspectiveCamera)||mesh.matrixWorld.determinant()<=1e-9)return null;
 camera.getWorldPosition(this.local);mesh.worldToLocal(this.local);const c=this.local;if(!Number.isFinite(c.length()))return null;
 const step=8,h=step/2,ix=Math.floor(c.x/step),iy=Math.floor(c.y/step),iz=Math.floor(c.z/step),key=ix+','+iy+','+iz;
 if(key===this.cellKey)return this.selection;
 this.cellKey=key;this.center.set(ix*step+h,iy*step+h,iz*step+h);const cc=this.center;
 this.cell.min.set(cc.x-h,cc.y-h,cc.z-h);this.cell.max.set(cc.x+h,cc.y+h,cc.z+h);
 if(!this.source.boundingBox||this.cell.intersectsBox(this.source.boundingBox)){this.selection=null;return null;}
 const mag=cc.length()+Math.sqrt(3)*h;
 this.mask.fill(0);let sig='';
 for(const p of this.groups){const [x,y,z]=p.normal;const upper=x*cc.x+y*cc.y+z*cc.z-p.minD+h*(Math.abs(x)+Math.abs(y)+Math.abs(z))+p.maxNormalDelta*mag;if(upper<-.02){this.mask[p.id]=1;sig+=p.id+',';}}
 return this.selection={mask:this.mask,signature:sig};
 }
 /** Small primitive path: no existing spatial bin; retain exact original index order. */
 packDirect(s:{mask:Uint8Array,signature:string}){const src=this.source;if(!s.signature)return src;if(!this.direct){const g=new T.BufferGeometry();for(const [k,a] of Object.entries(src.attributes))g.setAttribute(k,a);const a=src.index!.array;g.setIndex(new T.BufferAttribute(a instanceof Uint16Array?new Uint16Array(a.length):new Uint32Array(a.length),1).setUsage(T.DynamicDrawUsage));g.boundingBox=src.boundingBox;g.boundingSphere=src.boundingSphere;this.direct=g;this.signature='';}
 if(this.signature!==s.signature){const a=src.index!.array,b=this.direct.index!.array;let o=0;for(let i=0;i<a.length;i+=3){if(s.mask[this.labels[i/3]])continue;b[o++]=a[i];b[o++]=a[i+1];b[o++]=a[i+2];}this.direct.index!.needsUpdate=true;this.direct.setDrawRange(0,o);this.signature=s.signature;}return this.direct;
 }
}
export async function loadClosedModel(id:number,base:string,record:any,lodBytes:ArrayBuffer,allow:boolean){
 if(!allow||!enabledIds.includes(id)||!globalThis.crypto?.subtle)return null;
 try{const all=await fetch(base+Root+'closed_component_manifest.json').then(r=>{if(!r.ok)throw Error('manifest unavailable');return r.json()});
 const m=all.schema===1?all.models[String(id)] as Model|undefined:undefined;if(!m||m.sourceSha256!==record.sourceSha256||m.sourceLodSha256!==record.lodSha256||await digest(lodBytes)!==m.sourceLodSha256)return null;
 const bin=await fetch(base+Root+id+'.bin').then(r=>{if(!r.ok)throw Error('sidecar unavailable');return r.arrayBuffer()});if(bin.byteLength!==m.bytes||await digest(bin)!==m.sha256)return null;
 return {async assign(meshIndex:number,primitive:number,source:T.BufferGeometry){const p=m.primitives.find(x=>x.mesh===meshIndex&&x.primitive===primitive);if(!p||!source.index||p.remoteIndices!==source.index.count||p.labelCount*3!==source.index.count)return undefined;
 const indices=Uint32Array.from(source.index.array);if(await digest(indices.buffer)!==p.remoteIndexSha256)return undefined;
 const labels=new Uint16Array(bin,p.labelOffset,p.labelCount);if(p.groups.length>=65535||p.groups.some((g,i)=>g.id!==i+1||!g.normal.every(Number.isFinite)||Math.abs(Math.hypot(...g.normal)-1)>1e-7||!Number.isFinite(g.minD)||!Number.isFinite(g.maxNormalDelta)||g.maxNormalDelta<0||g.maxNormalDelta>.001)||labels.some(v=>v>p.groups.length))return undefined;
 const counts=new Uint32Array(p.groups.length+1);for(const v of labels)counts[v]++;if(p.groups.some(g=>counts[g.id]!==g.n))return undefined;
 return new ClosedCull(source,labels,p.groups);
 }};
 }catch(e){console.warn('Closed highrise cull fail-open',id,e);return null;}
}
