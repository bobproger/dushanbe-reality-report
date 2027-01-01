/**
 * Stage 34 ready-made traffic lights (public/models/signals/LICENSES.md) at the mapped OSM nodes.
 * One instanced draw per model/LOD. Lamps are switched by a phase uniform through a lens mask, so a
 * phase change costs no geometry, no texture upload and no extra draw. Timing is illustrative.
 */
import * as T from 'three';
import {sharedKtx2} from './sharedKtx2';
type Packed={count:number,tris:number,p:[number,number],n:[number,number],uv:[number,number],i:[number,number],lo:number[],hi:number[]};
type Kind='vertical'|'cantilever'|'pedestrian';const KINDS:Kind[]=['vertical','cantilever','pedestrian'];
export type SignalSpot={id:number|string,kind:Kind,x:number,y:number,z:number,yaw:number,mirror?:boolean,group:0|1};
export type SignalAssets={geometry:Record<Kind,T.BufferGeometry[]>,textures:Map<string,T.Texture>};
export async function loadSignalAssets(base:string,renderer:T.WebGLRenderer,anisotropy:number):Promise<SignalAssets>{
 const dir=base+'models/signals/',loader=sharedKtx2(base,renderer);
 const names=KINDS.flatMap(k=>[k+'_base',k==='vertical'?k+'_normal':k+'_mr',k+'_lamp',k+'_mask']);
 try{const [meta,buf,...tex]=await Promise.all([fetch(dir+'signals.json').then(r=>{if(!r.ok)throw Error('signals.json');return r.json();}) as Promise<{schema:string,models:Record<Kind,Packed[]>}>,fetch(dir+'signals.bin').then(r=>{if(!r.ok)throw Error('signals.bin');return r.arrayBuffer();}),...names.map(n=>loader.loadAsync(dir+n+'.ktx2'))]);
  if(meta.schema!=='dusti-signals-v1')throw Error('signal asset schema');const textures=new Map<string,T.Texture>();names.forEach((n,i)=>{const t=tex[i] as T.Texture;t.colorSpace=/_(base|lamp)$/.test(n)?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=anisotropy;t.name='signal-'+n;textures.set(n,t);});
  const geometry={} as SignalAssets['geometry'];for(const k of KINDS)geometry[k]=meta.models[k].map(g=>{const b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(new Float32Array(buf,g.p[0],g.p[1]),3));b.setAttribute('normal',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Int8Array(buf,g.n[0],g.n[1]),4),3,0,true));b.setAttribute('uv',new T.BufferAttribute(new Float32Array(buf,g.uv[0],g.uv[1]),2));b.setIndex(new T.BufferAttribute(new Uint16Array(buf,g.i[0],g.i[1]),1));b.computeBoundingBox();b.computeBoundingSphere();return b;});
  return{geometry,textures};}finally{/* shared transcoder is released by main.ts */}
}
/** Main road green 20 s, amber 3 s, all-red 2 s, then the crossing direction. Mask channels: red, green, amber. */
const CYCLE=50;
function phase(t:number,group:number){const s=((t+(group?25:0))%CYCLE+CYCLE)%CYCLE;return s<20?1:s<23?2:0;}
export class RealSignals{
 readonly group=new T.Group();readonly audit:any[];readonly metrics={signals:0,inView:0,near:0,far:0};
 private phases=[new T.Vector3(1,0,0),new T.Vector3(0,1,0)];private current=[0,1];private sets:{spots:{m:T.Matrix4,s:T.Sphere,g:number}[],near:T.InstancedMesh,far:T.InstancedMesh,sig:string}[]=[];
 constructor(a:SignalAssets,spots:SignalSpot[],shadows:boolean,private range:number){
  this.group.name='ready-made-signals-stage34';this.metrics.signals=spots.length;this.audit=spots;
  for(const k of KINDS)for(const mirror of [false,true]){const own=spots.filter(s=>s.kind===k&&!!s.mirror===mirror);if(!own.length)continue;
   const mat=new T.MeshStandardMaterial({map:a.textures.get(k+'_base')!,normalMap:k==='vertical'?a.textures.get('vertical_normal')!:null,roughness:k==='vertical'?.52:1,metalness:k==='vertical'?.25:.55,roughnessMap:k==='vertical'?null:a.textures.get(k+'_mr')!,metalnessMap:k==='vertical'?null:a.textures.get(k+'_mr')!});mat.name='signal-'+k;
   mat.onBeforeCompile=sh=>{sh.uniforms.uLamp={value:a.textures.get(k+'_lamp')};sh.uniforms.uMask={value:a.textures.get(k+'_mask')};sh.uniforms.uPhase={value:this.phases};
    sh.vertexShader='attribute float aGroup;varying float vGroup;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vGroup=aGroup;');
    sh.fragmentShader='uniform sampler2D uLamp,uMask;uniform vec3 uPhase[2];varying float vGroup;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 vec3 lens=texture2D(uMask,vMapUv).rgb,ph=vGroup<.5?uPhase[0]:uPhase[1];float lit=min(1.,dot(lens,ph)),isLens=max(lens.r,max(lens.g,lens.b));diffuseColor.rgb*=1.-isLens*${k==='vertical'?'.45':'.86'};`)
     .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n totalEmissiveRadiance+=texture2D(uLamp,vMapUv).rgb*lit*${k==='vertical'?'2.6':'2.0'};`);};
   mat.customProgramCacheKey=()=>'real-signal-v1:'+k;
   const items=own.map(s=>{const m=new T.Matrix4().makeRotationY(s.yaw).setPosition(s.x,s.y,s.z);const g=a.geometry[k][0].boundingSphere!;return{m,s:new T.Sphere(new T.Vector3(s.x,s.y+g.center.y,s.z),g.radius+Math.abs(g.center.x)+.5),g:s.group};});
   const mk=(geo:T.BufferGeometry,n:string)=>{const g=mirror?mirrored(geo):geo.clone();g.setAttribute('aGroup',new T.InstancedBufferAttribute(new Float32Array(own.length),1).setUsage(T.DynamicDrawUsage));const o=new T.InstancedMesh(g,mat,own.length);o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.name=`signal-${k}-${n}`;o.frustumCulled=false;o.receiveShadow=shadows;o.castShadow=shadows;o.raycast=()=>{};items.forEach((t,i)=>{o.setMatrixAt(i,t.m);g.attributes.aGroup.setX(i,t.g);});o.count=n==='near'?0:own.length;this.group.add(o);return o;};
   this.sets.push({spots:items,near:mk(a.geometry[k][0],'near'),far:mk(a.geometry[k][1],'far'),sig:'init'});}
 }
 /** Returns true only when a lamp actually switches, so the demand renderer can keep sleeping. */
 tick(seconds:number){let changed=false;for(const g of [0,1]){const p=phase(seconds,g);if(p!==this.current[g]){this.current[g]=p;this.phases[g].set(p===0?1:0,p===1?1:0,p===2?1:0);changed=true;}}return changed;}
 update(camera:T.Camera,frustum:T.Frustum|null,hidden:(s:T.Sphere)=>boolean,castAll:boolean){let inView=0,a=0,b=0;const p=camera.position;
  for(const s of this.sets){const near:number[]=[],far:number[]=[];s.spots.forEach((t,i)=>{const seen=!frustum||frustum.intersectsSphere(t.s)&&!hidden(t.s);if(!seen&&!castAll)return;if(seen)inView++;(t.s.center.distanceTo(p)<this.range?near:far).push(i);});a+=near.length;b+=far.length;const sig=near.join()+'|'+far.join();if(sig===s.sig)continue;s.sig=sig;
   for(const [o,l] of [[s.near,near],[s.far,far]] as const){l.forEach((i,j)=>{o.setMatrixAt(j,s.spots[i].m);o.geometry.attributes.aGroup.setX(j,s.spots[i].g);});o.count=l.length;o.visible=l.length>0;o.instanceMatrix.needsUpdate=true;o.geometry.attributes.aGroup.needsUpdate=true;}}
  Object.assign(this.metrics,{inView,near:a,far:b});}
}
function mirrored(g:T.BufferGeometry){const c=new T.BufferGeometry(),p=g.attributes.position,n=g.attributes.normal,P=new Float32Array(p.count*3),N=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){P.set([-p.getX(i),p.getY(i),p.getZ(i)],3*i);N.set([-n.getX(i),n.getY(i),n.getZ(i)],3*i);}c.setAttribute('position',new T.BufferAttribute(P,3));c.setAttribute('normal',new T.BufferAttribute(N,3));c.setAttribute('uv',g.attributes.uv);const ix=(g.index!.array as Uint16Array).slice();for(let i=0;i<ix.length;i+=3){const t=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=t;}c.setIndex(new T.BufferAttribute(ix,1));return c;}
