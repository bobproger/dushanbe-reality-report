/**
 * Stage 34 clipped hedges and ornamental shrubs. Foliage clusters are baked from a ready-made
 * photorealistic bush; one instance = a few dozen outward facing cards with crown normals and baked
 * occlusion. Same roots as the former card blobs, per-instance frustum test, two LODs, two draws.
 */
import * as T from 'three';
import {foliageMaterial,type FoliageLight} from './foliageShader';
export type ShrubSpot={x:number,z:number,r:number,hedge:boolean};
type Item={matrix:T.Matrix4,sphere:T.Sphere,x:number,y:number,z:number,tint:number};
const rngOf=(s:number)=>()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
function cluster(seed:number,cards:number,size:number,boxy:number){
 const r=rngOf(seed),P:number[]=[],N:number[]=[],U:number[]=[],C:number[]=[],I:number[]=[],v=new T.Vector3(),n=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),golden=Math.PI*(3-Math.sqrt(5));
 for(let k=0;k<cards;k++){const t=(k+.5)/cards,ny=1-1.28*t,rad=Math.sqrt(Math.max(0,1-ny*ny)),ph=k*golden+r()*.5;n.set(Math.cos(ph)*rad,ny,Math.sin(ph)*rad).normalize();
  // rounded box for hedges, ellipsoid for shrubs; unit footprint +-1, height 0..1
  const m=Math.max(Math.abs(n.x),Math.abs(n.y),Math.abs(n.z)),k2=1+(1/m-1)*boxy;v.copy(n).multiplyScalar(k2*(.70+.1*r()));v.y=.5+v.y*.5;if(v.y<.16)v.y=.16+r()*.08;
  const face=n.clone().add(new T.Vector3((r()-.5)*.7,(r()-.5)*.7,(r()-.5)*.7)).normalize();a.set(0,1,0).cross(face);if(a.lengthSq()<.01)a.set(1,0,0);a.normalize();b.copy(face).cross(a).normalize();const tw=(r()-.5)*1.1,c=Math.cos(tw),s=Math.sin(tw),ax=a.clone().multiplyScalar(c).addScaledVector(b,s),by=b.clone().multiplyScalar(c).addScaledVector(a,-s),q=size*(.85+.35*r()),tile=Math.floor(r()*4),u0=(tile%2)*.5,v0=(tile>>1)*.5,base=P.length/3,lum=.86+.22*r();
  for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const x=v.x+(ax.x*sx+by.x*sy)*q,y=v.y+(ax.y*sx+by.y*sy)*q*.62,z=v.z+(ax.z*sx+by.z*sy)*q;P.push(x,Math.max(.015,y),z);
   const o=new T.Vector3(x,(y-.42)*1.7,z).normalize();N.push(o.x*.85+face.x*.15,o.y*.85+face.y*.15+.12,o.z*.85+face.z*.15);U.push(u0+.006+(sx>0?.488:0),v0+.006+(sy>0?0:.488));const ao=(.36+.64*Math.min(1,Math.max(0,y)*1.15))*lum;C.push(ao*.97,ao,ao*.94);}
  I.push(base,base+1,base+2,base+2,base+1,base+3);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(N),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(U),2));g.setAttribute('color',new T.BufferAttribute(new Float32Array(C),3));g.setIndex(I);g.computeBoundingBox();g.computeBoundingSphere();return g;
}
const q12=(v:number)=>Math.round(v*4096)/4096;
export class RealShrubs{
 readonly group=new T.Group();readonly casterGroup=new T.Group();readonly metrics={total:0,inView:0,near:0,far:0};
 private sets:{items:Item[],near:T.InstancedMesh,far:T.InstancedMesh,sig:string}[]=[];
 constructor(map:T.Texture,spots:ShrubSpot[],level:(x:number,z:number)=>number,private shadows:boolean,private range:number,light:FoliageLight,smooth=false){
  this.group.name='realistic-hedges-stage34';this.metrics.total=spots.length;
  const mat=foliageMaterial({name:'hedge-foliage',map,alphaTest:.42,light,translucency:.45,coverage:shadows||smooth});
  for(const hedge of [true,false]){const own=spots.filter(s=>s.hedge===hedge);if(!own.length)continue;const near=cluster(hedge?11:23,hedge?52:44,hedge?.34:.36,hedge?.62:.12),far=cluster(hedge?12:24,15,.58,hedge?.62:.12);
   const items=own.map((s,i)=>{const r=rngOf(Math.round(s.x*97+s.z*57)+i*7919+5);r();const h=hedge?1.18+r()*.16:s.r*(1.15+r()*.35),w=hedge?.98+r()*.16:s.r*(.95+r()*.2),d=hedge?.62+r()*.1:w,yaw=hedge?Math.floor(r()*2)*Math.PI:Math.floor(r()*32)/32*Math.PI*2,c=Math.cos(yaw),n=Math.sin(yaw),y=level(s.x,s.z)+.06;
    return{matrix:new T.Matrix4().set(q12(c*w),0,q12(n*d),q12(s.x),0,q12(h),0,q12(y),q12(-n*w),0,q12(c*d),q12(s.z),0,0,0,1),sphere:new T.Sphere(new T.Vector3(s.x,y+h*.5,s.z),Math.max(w,h)*1.5),x:s.x,y,z:s.z,tint:.86+.26*r()};});
   const mk=(g:T.BufferGeometry,name:string)=>{const m=new T.InstancedMesh(g,mat,items.length);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(items.length*3),3).setUsage(T.DynamicDrawUsage);m.count=0;m.visible=false;m.frustumCulled=false;m.receiveShadow=shadows;m.castShadow=shadows;m.name=name;m.raycast=()=>{};this.group.add(m);return m;};
   this.sets.push({items,near:mk(near,'real-hedge-near'),far:mk(far,'real-hedge-far'),sig:''});
   const caster=new T.InstancedMesh(far,new T.MeshStandardMaterial(),items.length);items.forEach((t,i)=>caster.setMatrixAt(i,t.matrix));this.casterGroup.add(caster);}
 }
 update(camera:T.Camera,frustum:T.Frustum|null,hidden:(s:T.Sphere)=>boolean){const p=camera.position;let inView=0,nn=0,nf=0;
  for(const s of this.sets){const a:number[]=[],b:number[]=[];s.items.forEach((t,i)=>{if(frustum&&(!frustum.intersectsSphere(t.sphere)||hidden(t.sphere)))return;const d=Math.hypot(t.x-p.x,t.z-p.z,t.y-p.y);if(d>this.range*9)return;(d<this.range?a:b).push(i);});inView+=a.length+b.length;nn+=a.length;nf+=b.length;
   const sig=a.join()+'|'+b.join();if(sig===s.sig)continue;s.sig=sig;for(const [m,l] of [[s.near,a],[s.far,b]] as const){const M=m.instanceMatrix.array as Float32Array,C=m.instanceColor!.array as Float32Array;l.forEach((i,j)=>{const t=s.items[i];t.matrix.toArray(M,16*j);C[3*j]=t.tint*1.02;C[3*j+1]=t.tint;C[3*j+2]=t.tint*.96;});m.count=l.length;m.visible=l.length>0;if(l.length)for(const x of [m.instanceMatrix,m.instanceColor!]){x.clearUpdateRanges();x.addUpdateRange(0,l.length*x.itemSize);x.needsUpdate=true;}}}
  Object.assign(this.metrics,{inView,near:nn,far:nf});}
}
