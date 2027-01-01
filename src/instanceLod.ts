/**
 * Stage 35: repeated detailed objects (lamp heads, columns, furniture) get per-instance frustum, occlusion and size culling plus index-only
 * levels chosen by projected error. Levels are made at load time from the original geometry; originals stay for every non-standard pass.
 */
import * as T from 'three';
import {MeshoptSimplifier as S} from 'meshoptimizer/simplifier';
import type {RasterOcclusion} from './rasterOcclusion';
const ERR=[0,.004,.012,.035,.09],CELL=6;
export type FarShape={geometry:T.BufferGeometry,error:number};
type Entry={mesh:T.InstancedMesh,levels:T.InstancedMesh[],errors:number[],spheres:Float32Array,first:Int32Array,n:number,matrices:Float32Array,pick:Int8Array,last:Int8Array,minPx:number};
export class InstanceLod{
 private entries:Entry[]=[];private audit={meshes:0,instances:0,before:0,levels:[] as string[]};get info(){return{...this.audit};}
 static async create(){if(!S.supported)return null;await S.ready;return new InstanceLod();}
 has(m:T.Object3D){return this.entries.some(e=>e.mesh===m);}
 /** Few instances are handled one by one, large fields (flower beds) in 6 m cells. `far` adds hand-made shapes after the generated levels. */
 register(mesh:T.InstancedMesh,far:FarShape[]=[]){
  const g=mesh.geometry,m=mesh.material as any,P=g.getAttribute('position') as T.BufferAttribute,N=g.getAttribute('normal') as T.BufferAttribute|undefined,tris=(g.index?g.index.count:P.count)/3;
  if(Array.isArray(m)||m.transparent&&!far.length||mesh.instanceColor||!mesh.count||!far.length&&(mesh.count>600||tris<100)||!(P.array instanceof Float32Array)||g.drawRange.start||g.drawRange.count!==Infinity)return false;
  for(let q:T.Object3D|null=mesh;q;q=q.parent)if(!q.visible)return false;
  const src=g.index?Uint32Array.from(g.index.array):Uint32Array.from({length:P.count},(_,i)=>i),I=new T.Matrix4();let scale=0;mesh.updateWorldMatrix(true,false);if(!g.boundingSphere)g.computeBoundingSphere();const s=new T.Sphere(),groups=new Map<string,{id:number[],s:T.Sphere}>();
  for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,I);I.premultiply(mesh.matrixWorld);scale=Math.max(scale,I.getMaxScaleOnAxis());s.copy(g.boundingSphere!).applyMatrix4(I);const k=mesh.count<=64?String(i):Math.floor(s.center.x/CELL)+','+Math.floor(s.center.z/CELL),q=groups.get(k);if(q){q.id.push(i);q.s.union(s);}else groups.set(k,{id:[i],s:s.clone()});}
  // instances are stored cell by cell, so a visible cell is one contiguous copy
  const n=groups.size,spheres=new Float32Array(n*4),first=new Int32Array(n+1),matrices=new Float32Array(mesh.count*16),A=mesh.instanceMatrix.array as Float32Array;let c=0,o=0;for(const q of groups.values()){spheres.set([q.s.center.x,q.s.center.y,q.s.center.z,q.s.radius],c*4);first[c++]=o;for(const i of q.id)matrices.set(A.subarray(i*16,i*16+16),o++*16);}first[c]=o;
  const levels:T.InstancedMesh[]=[],errors:number[]=[];const add=(q:T.BufferGeometry,e:number)=>{const o=new T.InstancedMesh(q,m,mesh.count);o.name=mesh.name+'-lod'+levels.length;o.frustumCulled=false;o.receiveShadow=mesh.receiveShadow;o.castShadow=false;o.count=0;o.layers.mask=0;o.renderOrder=mesh.renderOrder;o.matrixAutoUpdate=false;o.matrix.copy(mesh.matrix);o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.userData.stage35Lod=true;mesh.parent!.add(o);o.updateMatrixWorld(true);levels.push(o);errors.push(e);};
  let last=src.length;for(const e of ERR){if(far.length&&e>=far[0].error*scale)break;let ix:Uint32Array=src;if(e){const lim=e/scale,w=lim*4,[r]=S.simplifyWithAttributes(src,P.array as Float32Array,3,N&&N.array instanceof Float32Array?N.array:new Float32Array(P.count*3),3,[w,w,w],null,0,lim,['ErrorAbsolute']);if(r.length>last*.8||!r.length)continue;ix=r;}last=ix.length;
   const q=new T.BufferGeometry();for(const[k,a]of Object.entries(g.attributes))q.setAttribute(k,a as T.BufferAttribute);q.setIndex(new T.BufferAttribute(P.count>65535?ix:Uint16Array.from(ix),1));q.boundingBox=g.boundingBox;q.boundingSphere=g.boundingSphere;add(q,e);}
  for(const f of far)add(f.geometry,f.error*scale);
  this.entries.push({mesh,levels,errors,spheres,first,n,matrices,pick:new Int8Array(n).fill(-2),last:new Int8Array(n),minPx:mesh.count<=64?.7:0});const u=this.audit;u.meshes++;u.instances+=mesh.count;u.before+=tris*mesh.count;u.levels.push(mesh.count+'x'+levels.map(l=>(l.geometry.index?l.geometry.index.count:l.geometry.attributes.position.count)/3).join('/'));return true;
 }
 restore(){for(const e of this.entries){e.mesh.layers.mask=1;for(const l of e.levels)l.layers.mask=0;}}
 update(camera:T.PerspectiveCamera,planes:T.Plane[],occ:RasterOcclusion|null,height:number){
  const focal=height/(2*Math.tan(camera.fov*Math.PI/360))*camera.zoom,p=camera.matrixWorld.elements,x=p[12],y=p[13],z=p[14];
  for(const e of this.entries){const s=e.spheres;let changed=false;for(let i=0;i<e.n;i++){const o=i*4,X=s[o],Y=s[o+1],Z=s[o+2],R=s[o+3];let l=0;for(let k=0;k<6;k++){const q=planes[k],n=q.normal;if(n.x*X+n.y*Y+n.z*Z+q.constant<-R){l=-1;break;}}
    if(l===0){const d=Math.max(.1,Math.hypot(X-x,Y-y,Z-z)-R);if(R*2*focal/d<e.minPx||occ?.sphere(X,Y,Z,R))l=-1;else{for(let k=1;k<e.errors.length;k++)if(e.errors[k]*focal<=d*(k<=e.last[i]?1.07:1))l=k;e.last[i]=l;}}if(l!==e.pick[i]){e.pick[i]=l;changed=true;}}
   if(changed)e.levels.forEach((m,k)=>{const dst=m.instanceMatrix.array as Float32Array;let c=0;for(let i=0;i<e.n;i++)if(e.pick[i]===k){dst.set(e.matrices.subarray(e.first[i]*16,e.first[i+1]*16),c*16);c+=e.first[i+1]-e.first[i];}m.count=c;if(c){m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,c*16);m.instanceMatrix.needsUpdate=true;}});
   e.mesh.layers.mask=0;for(const m of e.levels)m.layers.mask=m.count?1:0;}
 }
}
/** Low cones with the outline of a whole flower head / leaf rosette, for beds where one plant is a few pixels wide. Seen from eye height the
 *  originals show their shaded sides and undersides as well, so the rims sit below the centre and their normals point outwards or down.
 *  Heights and normals were fitted to the mean colour of whole beds: 3.7 of 255 away from the original meshes at 10-36 m. */
export function flowerFarShapes(){
 const shape=(p:number[],q:number[])=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(q,3));g.computeBoundingSphere();return g;};
 const rim=(x:number,z:number,up:number)=>{const l=Math.hypot(x,z),m=Math.hypot(1,up);return[x/l/m,up/m,z/l/m];};
 const cone=(n:number,r:number,low:number,top:number,up:number)=>{const p:number[]=[],q:number[]=[],v=(k:number)=>{const a=k/n*Math.PI*2,s=r*(k%2?.86:1.06);return[Math.cos(a)*s,low,Math.sin(a)*s];};for(let k=0;k<n;k++){const a=v(k),b=v((k+1)%n);p.push(...b,...a,0,top,0);q.push(...rim(b[0],b[2],up),...rim(a[0],a[2],up),0,1,0);}return shape(p,q);};
 // separate petals / leaves: same outline as the originals
 const petals=(n:number,at:number,rx:number,rz:number,low:number,top:number,up:number)=>{const p:number[]=[],q:number[]=[],m=5;for(let k=0;k<n;k++){const t=k*Math.PI*2/n,c=Math.cos(t),s=Math.sin(t),P=(a:number)=>{const u=Math.cos(a)*rx+at,v=Math.sin(a)*rz;return[u*c-v*s,low,u*s+v*c];},N=(a:number)=>{const u=Math.cos(a),v=Math.sin(a);return rim(u*c-v*s,u*s+v*c,up);};for(let i=0;i<m;i++){const a=i/m*Math.PI*2,b=(i+1)/m*Math.PI*2;p.push(...P(b),...P(a),at*c,top,at*s);q.push(...N(b),...N(a),0,1,0);}}return shape(p,q);};
 return{head:[{geometry:petals(5,.038,.0667,.0435,-.022,.042,.1),error:.009},{geometry:cone(6,.088,-.025,.055,.1),error:.02},{geometry:cone(4,.086,-.025,.055,.1),error:.045}],leaf:[{geometry:petals(4,.1,.133,.083,-.035,.03,-.25),error:.016},{geometry:cone(8,.184,-.04,.01,-.9),error:.035},{geometry:cone(5,.18,-.04,.005,-1.2),error:.08}]};
}
/** Water jets: the same turned outline with three sides once a jet is about two pixels wide. `park` = jets of the long basins (y from 0 to 1). */
export function jetFarShapes(park:boolean):FarShape[]{
 const turn=(p:number[][],n:number)=>new T.LatheGeometry(p.map(v=>new T.Vector2(v[0]*1.12,v[1])),n),a=park?[[.025,0],[.023,.53],[.004,1]]:[[.046,-.5],[.046,-.1],[.027,.4],[.004,.5]],b=park?[[.025,0],[.004,1]]:[[.05,-.5],[.036,.5]];return[{geometry:turn(a,3),error:park?.012:.018},{geometry:turn(b,3),error:park?.03:.045}];
}
/** Whole objects (water sheets, kerbs, wires, paint) that are not covered by a finer system: occlusion test by world box. */
export class ObjectOcclusion{
 private list:{o:T.Mesh,b:T.Box3}[]=[];hidden=0;
 register(o:T.Mesh){const b=new T.Box3().setFromObject(o);if(b.isEmpty()||!Number.isFinite(b.min.x+b.max.x))return;b.expandByScalar(.25);this.list.push({o,b});}
 get size(){return this.list.length;}
 restore(){for(const e of this.list)e.o.layers.mask=1;}
 update(frustum:T.Frustum,occ:RasterOcclusion|null){this.hidden=0;if(!occ)return;for(const e of this.list){const{min:a,max:c}=e.b;if(!e.o.visible||!frustum.intersectsBox(e.b))continue;if(occ.box(a.x,a.y,a.z,c.x,c.y,c.z)){e.o.layers.mask=0;this.hidden++;}}}
}
