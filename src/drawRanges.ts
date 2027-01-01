/**
 * Draws many index ranges of ONE static index buffer. Nothing is uploaded when the visible set changes: with WEBGL_multi_draw the
 * ranges go out in a single call, otherwise as plain consecutive draws without any state change between them.
 * ?multiDraw=0 packs the ranges into a ring of dynamic index buffers instead (the former way, kept for comparison on real phones).
 */
import * as T from 'three';
export class DrawRanges{offsets:Int32Array;counts:Int32Array;n=0;total=0;private end=-1;
 constructor(readonly bytes:number,cap=64){this.offsets=new Int32Array(cap);this.counts=new Int32Array(cap);}
 reset(){this.n=this.total=0;this.end=-1;}
 /** start/count in indices. Small gaps are drawn as well: fewer ranges cost less than a few hidden triangles. */
 add(start:number,count:number,gap=96){if(!count)return;if(this.n&&start>=this.end&&start-this.end<=gap){const g=start-this.end+count;this.counts[this.n-1]+=g;this.total+=g;}else{if(this.n===this.offsets.length){const a=new Int32Array(this.n*2),b=new Int32Array(this.n*2);a.set(this.offsets);b.set(this.counts);this.offsets=a;this.counts=b;}this.offsets[this.n]=start*this.bytes;this.counts[this.n++]=count;this.total+=count;}this.end=start+count;}
}
const table=new WeakMap<T.BufferGeometry,DrawRanges>();
export const multiDrawAudit={mode:'off' as 'off'|'multi'|'loop'|'pack',ranges:0,draws:0};
let active:DrawRanges|null=null,single=false;
/** measurement only: 'loop' draws the ranges one by one although WEBGL_multi_draw exists */
export function setMultiDraw(m:typeof multiDrawAudit.mode){if(multiDrawAudit.mode==='pack'||multiDrawAudit.mode==='off')return;single=m==='loop';}
let installed:WeakSet<object>=new WeakSet();
export function installDrawRanges(renderer:T.WebGLRenderer,pack:boolean){
 if(installed.has(renderer))return;installed.add(renderer);const gl=renderer.getContext() as WebGL2RenderingContext;let ext=pack?null:gl.getExtension('WEBGL_multi_draw');multiDrawAudit.mode=pack?'pack':ext?'multi':'loop';if(pack)return;
 renderer.domElement.addEventListener('webglcontextrestored',()=>{ext=gl.getExtension('WEBGL_multi_draw');});
 const draw=gl.drawElements.bind(gl);gl.drawElements=(mode:number,count:number,type:number,offset:number)=>{const a=active;if(!a){draw(mode,count,type,offset);return;}multiDrawAudit.ranges+=a.n;multiDrawAudit.draws++;if(ext&&!single)ext.multiDrawElementsWEBGL(mode,a.counts,0,type,a.offsets,0,a.n);else for(let i=0;i<a.n;i++)draw(mode,a.counts[i],type,a.offsets[i]);};
 const direct=renderer.renderBufferDirect;renderer.renderBufferDirect=function(this:any,c:any,s:any,g:any,m:any,o:any,grp:any){const before=active;active=table.get(g)??null;try{direct.call(this,c,s,g,m,o,grp);}finally{active=before;}/* nested renders (environment prefilter) must not inherit the ranges */} as any;
}
/** Geometry that shares the vertex buffers of `full` and owns a static index with all levels. */
export class RangeGeometry{
 readonly geometry:T.BufferGeometry;readonly ranges:DrawRanges;private ring:T.BufferGeometry[]=[];private turn=0;private key='';
 constructor(private full:T.BufferGeometry,private index:Uint16Array|Uint32Array){this.geometry=this.share(new T.BufferAttribute(index,1));this.ranges=new DrawRanges(index.BYTES_PER_ELEMENT);table.set(this.geometry,this.ranges);}
 private share(ix:T.BufferAttribute){const g=new T.BufferGeometry();for(const[k,v]of Object.entries(this.full.attributes))g.setAttribute(k,v as T.BufferAttribute);g.setIndex(ix);g.boundingBox=this.full.boundingBox;g.boundingSphere=this.full.boundingSphere;return g;}
 /** call after the ranges were filled */
 commit():T.BufferGeometry{const r=this.ranges;if(multiDrawAudit.mode!=='pack'){this.geometry.setDrawRange(0,r.total);return this.geometry;}
  let k=r.n+':';for(let i=0;i<r.n;i++)k+=r.offsets[i].toString(36)+','+r.counts[i].toString(36)+';';if(k===this.key&&this.ring.length)return this.ring[this.turn];this.key=k;this.turn=(this.turn+1)%3;let g=this.ring[this.turn];
  if(!g||g.index!.count<r.total){g?.dispose();const A=this.index.constructor as any,ix=new T.BufferAttribute(new A(Math.ceil(r.total*1.25/3)*3),1).setUsage(T.DynamicDrawUsage);g=this.ring[this.turn]=this.share(ix);}
  const dst=g.index!.array as Uint32Array;let c=0;for(let i=0;i<r.n;i++){const s=r.offsets[i]/r.bytes;dst.set(this.index.subarray(s,s+r.counts[i]),c);c+=r.counts[i];}g.index!.clearUpdateRanges();g.index!.addUpdateRange(0,c);g.index!.needsUpdate=true;g.setDrawRange(0,c);return g;}
}
