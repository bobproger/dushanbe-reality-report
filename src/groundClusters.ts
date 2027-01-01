/**
 * Stage 35 static ground and backdrop: duplicate vertices are merged, coplanar triangles are joined within a few millimetres (the DEM grid
 * is flat between its samples), and the result is cut into cells that are frustum and occlusion tested. One static index per mesh.
 * Original meshes stay in the scene graph and are drawn again for every non-standard pass. ?groundClusters=0 keeps the former path.
 */
import * as T from 'three';
import {MeshoptSimplifier as S} from 'meshoptimizer/simplifier';
import {RangeGeometry} from './drawRanges';
import type {RasterOcclusion} from './rasterOcclusion';
type Entry={mesh:T.Mesh,source:T.BufferGeometry,geo:RangeGeometry,box:Float32Array,start:Int32Array,count:Int32Array,n:number,occlude:boolean};
export class GroundClusters{
 private entries:Entry[]=[];private audit={meshes:0,before:0,after:0,verticesBefore:0,verticesAfter:0,cells:0,ms:0};
 static async create(){if(!S.supported)return null;await S.ready;return new GroundClusters();}
 get info(){return{...this.audit};}
 has(m:T.Object3D){return this.entries.some(e=>e.mesh===m);}
 /** error: metres, either fixed or as a step function of the position */
 register(mesh:T.Mesh,cell:number,error:number|((x:number,z:number)=>number),occlude=true){
  const t0=performance.now(),source=mesh.geometry,mat=mesh.material as any;if(mesh instanceof T.InstancedMesh||Array.isArray(mat)||mat.transparent||mat.opacity!==1||mat.wireframe||mat.displacementMap||source.groups.length||source.morphAttributes.position?.length||source.drawRange.start!==0||source.drawRange.count!==Infinity)return false;
  const names=Object.keys(source.attributes),raw=names.map(k=>source.attributes[k] as T.BufferAttribute);if(!names.includes('position')||raw.some(a=>!(a instanceof T.BufferAttribute)))return false;
  const attrs=raw.map(a=>{if(a.array instanceof Float32Array)return a;const d=new Float32Array(a.count*a.itemSize);for(let i=0;i<a.count;i++)for(let k=0;k<a.itemSize;k++)d[i*a.itemSize+k]=a.getComponent(i,k);return new T.BufferAttribute(d,a.itemSize);});
  const P0=source.getAttribute('position') as T.BufferAttribute,nv=P0.count,ix=source.index,n=ix?ix.count:nv;if(n<300||n%3)return false;
  // The ground is shaded per triangle; neighbouring facets that differ by less than 7 degrees get a common normal, which hides the facets and lets flat areas merge.
  if(names.includes('normal')){const j=names.indexOf('normal'),src=attrs[j].array,N=new Float32Array(src.length),at=new Map<string,number[]>(),A=P0.array;for(let i=0;i<nv;i++){const k=Math.round(A[i*3]*1000)+','+Math.round(A[i*3+1]*1000)+','+Math.round(A[i*3+2]*1000);const l=at.get(k);if(l)l.push(i);else at.set(k,[i]);}
   for(const l of at.values()){let left=l;while(left.length){const a=left[0]*3,rest:number[]=[];let x=0,y=0,z=0;const mine:number[]=[];for(const i of left){const b=i*3;if(src[a]*src[b]+src[a+1]*src[b+1]+src[a+2]*src[b+2]>.9925){mine.push(i);x+=src[b];y+=src[b+1];z+=src[b+2];}else rest.push(i);}if(!mine.length){N.set(src.subarray(a,a+3),a);left=left.slice(1);continue;}const q=Math.hypot(x,y,z)||1;x=Math.round(x/q*2e3)/2e3;y=Math.round(y/q*2e3)/2e3;z=Math.round(z/q*2e3)/2e3;for(const i of mine){N[i*3]=x;N[i*3+1]=y;N[i*3+2]=z;}left=rest;}}
   attrs[j]=new T.BufferAttribute(N,3);}
  // weld identical vertices
  const width=attrs.reduce((a,b)=>a+b.itemSize,0),row=new Float32Array(width),bits=new Int32Array(row.buffer),remap=new Uint32Array(nv),size=1<<Math.ceil(Math.log2(nv*2)),hash=new Int32Array(size).fill(-1),order:number[]=[];
  const same=(a:number,b:number)=>{for(const q of attrs){const s=q.itemSize,A=q.array;for(let k=0;k<s;k++)if(Math.fround(Math.round(A[a*s+k]*4096)/4096)!==Math.fround(Math.round(A[b*s+k]*4096)/4096))return false;}return true;};
  for(let i=0;i<nv;i++){let o=0;for(const q of attrs)for(let k=0;k<q.itemSize;k++)row[o++]=Math.round(q.array[i*q.itemSize+k]*4096)/4096+0;let h=2166136261;for(let k=0;k<width;k++)h=Math.imul(h^bits[k],16777619)^(h>>>15);h=(h^(h>>>13))&(size-1);while(hash[h]>=0&&!same(order[hash[h]],i))h=(h+1)&(size-1);if(hash[h]<0){hash[h]=order.length;order.push(i);}remap[i]=hash[h];}
  const m=order.length,geo=new T.BufferGeometry();names.forEach((k,j)=>{const a=attrs[j],s=a.itemSize,d=new Float32Array(m*s);for(let i=0;i<m;i++)for(let q=0;q<s;q++)d[i*s+q]=a.array[order[i]*s+q];geo.setAttribute(k,new T.BufferAttribute(d,s,a.normalized));});
  const P=geo.getAttribute('position').array as Float32Array,idx=new Uint32Array(n);for(let i=0;i<n;i++)idx[i]=remap[ix?ix.getX(i):i];
  // cells in world space
  mesh.updateWorldMatrix(true,false);const M=mesh.matrixWorld,w=new Float32Array(m*3),v=new T.Vector3();for(let i=0;i<m;i++){v.fromArray(P,i*3).applyMatrix4(M);w[i*3]=v.x;w[i*3+1]=v.y;w[i*3+2]=v.z;}
  const pos=new Map<string,number>(),id=new Uint32Array(m);for(let i=0;i<m;i++){const k=Math.round(w[i*3]*2000)+','+Math.round(w[i*3+1]*2000)+','+Math.round(w[i*3+2]*2000);let q=pos.get(k);if(q===undefined)pos.set(k,q=i);id[i]=q;}
  const other=names.map((k,j)=>({k,a:geo.getAttribute(k).array as Float32Array,s:attrs[j].itemSize})).filter(q=>q.k!=='position'),aw=other.reduce((a,b)=>a+b.s,0),A=new Float32Array(Math.max(1,m*aw)),weights:string[]=[];{let o=0;for(const q of other){for(let k=0;k<q.s;k++)weights.push(q.k);for(let i=0;i<m;i++)for(let k=0;k<q.s;k++)A[i*aw+o+k]=q.a[i*q.s+k];o+=q.s;}}
  // zones of equal error are simplified as a whole (outlines and zone borders are locked), only then the result is cut into cells: no cracks
  const zones=new Map<number,number[]>();for(let i=0;i<n;i+=3){const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3,e=typeof error==='number'?error:error((w[a]+w[b]+w[c])/3,(w[a+2]+w[b+2]+w[c+2])/3);let q=zones.get(e);if(!q)zones.set(e,q=[]);q.push(idx[i],idx[i+1],idx[i+2]);}
  const lock=new Uint8Array(m);if(zones.size>1){const owner=new Int32Array(m).fill(-1);let z=0;for(const l of zones.values()){for(const i of l){const q=id[i];if(owner[q]===-1)owner[q]=z;else if(owner[q]!==z)owner[q]=-2;}z++;}for(let i=0;i<m;i++)if(owner[id[i]]===-2)lock[i]=1;}
  // Ground textures are world mapped, i.e. linear over any plane: they need no weight, and large UVs would drown the error in float32 noise.
  const uvLinear=new Map<string,boolean>();for(const q of other)if(q.k.startsWith('uv')){let ok=true;for(let k=0;k<q.s&&ok;k++){let sxx=0,sxz=0,szz=0,sx=0,sz=0,su=0,sxu=0,szu=0;const x0=w[0],z0=w[2],u0=q.a[k];for(let i=0;i<m;i++){const x=w[i*3]-x0,z=w[i*3+2]-z0,u=q.a[i*q.s+k]-u0;sx+=x;sz+=z;su+=u;sxx+=x*x;sxz+=x*z;szz+=z*z;sxu+=x*u;szu+=z*u;}
    const a=sxx-sx*sx/m,b=sxz-sx*sz/m,c=szz-sz*sz/m,d=sxu-sx*su/m,e=szu-sz*su/m,D=a*c-b*b;if(Math.abs(D)<1e-6){ok=false;break;}const X=(d*c-e*b)/D,Z=(a*e-b*d)/D,C=(su-X*sx-Z*sz)/m;for(let i=0;i<m;i++)if(Math.abs(X*(w[i*3]-x0)+Z*(w[i*3+2]-z0)+C-(q.a[i*q.s+k]-u0))>.004){ok=false;break;}}uvLinear.set(q.k,ok);}
  // otherwise one unit of texture shift counts as 0.05 m, a normal change of one radian as 3 x the limit, colours are kept within about 2 %
  const cells=new Map<string,number[]>();for(const[e,l]of zones){let out:Uint32Array=Uint32Array.from(l);const W=weights.map(k=>k==='normal'?e*3:k.startsWith('uv')?(uvLinear.get(k)?0:.05):e*50),[r]=S.simplifyWithAttributes(out,w,3,A,aw,W,lock,0,e,['ErrorAbsolute','LockBorder']);if(r.length&&r.length<out.length)out=r;
   for(let i=0;i<out.length;i+=3){const a=out[i]*3,b=out[i+1]*3,c=out[i+2]*3,k=Math.floor((w[a]+w[b]+w[c])/3/cell)+','+Math.floor((w[a+2]+w[b+2]+w[c+2])/3/cell);let q=cells.get(k);if(!q)cells.set(k,q=[]);q.push(out[i],out[i+1],out[i+2]);}}
  const parts:number[][]=[],box=new Float32Array(cells.size*6),start=new Int32Array(cells.size),count=new Int32Array(cells.size);let c=0,total=0;
  for(const l of cells.values()){let b0=Infinity,b1=Infinity,b2=Infinity,b3=-Infinity,b4=-Infinity,b5=-Infinity;for(const i of l){const x=w[i*3],y=w[i*3+1],z=w[i*3+2];if(x<b0)b0=x;if(y<b1)b1=y;if(z<b2)b2=z;if(x>b3)b3=x;if(y>b4)b4=y;if(z>b5)b5=z;}box.set([b0,b1-.05,b2,b3,b4+.05,b5],c*6);parts.push(l);start[c]=total;count[c]=l.length;total+=l.length;c++;}
  const index=new(m>65535?Uint32Array:Uint16Array)(total);{let o=0;for(const p of parts){index.set(p,o);o+=p.length;}}
  geo.boundingBox=source.boundingBox;geo.boundingSphere=source.boundingSphere;if(!geo.boundingSphere){source.computeBoundingSphere();geo.boundingSphere=source.boundingSphere;}
  this.entries.push({mesh,source,geo:new RangeGeometry(geo,index),box,start,count,n:cells.size,occlude});const u=this.audit;u.meshes++;u.before+=n/3;u.after+=total/3;u.verticesBefore+=nv;u.verticesAfter+=m;u.cells+=cells.size;u.ms+=performance.now()-t0;return true;
 }
 restore(){for(const e of this.entries){if(e.mesh.geometry!==e.source){e.mesh.geometry=e.source;}e.mesh.layers.mask=1;}}
 update(planes:T.Plane[],occ:RasterOcclusion|null){
  for(const e of this.entries){if(e.mesh.geometry!==e.source||!e.mesh.visible)continue;const b=e.box,r=e.geo.ranges;r.reset();
   for(let c=0;c<e.n;c++){const o=c*6,x0=b[o],y0=b[o+1],z0=b[o+2],x1=b[o+3],y1=b[o+4],z1=b[o+5];let out=false;for(let k=0;k<6;k++){const p=planes[k],n=p.normal;if(n.x*(n.x>0?x1:x0)+n.y*(n.y>0?y1:y0)+n.z*(n.z>0?z1:z0)+p.constant<0){out=true;break;}}if(out||e.occlude&&occ?.box(x0,y0,z0,x1,y1,z1))continue;r.add(e.start[c],e.count[c]);}
   if(r.n)e.mesh.geometry=e.geo.commit();else e.mesh.layers.mask=0;}
 }
}
