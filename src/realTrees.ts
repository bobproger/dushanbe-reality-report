/**
 * Stage 34 realistic trees. Ready-made tree models (see public/models/trees/LICENSES.md) replace the
 * former card clusters at exactly the same mapped / inferred roots and heights.
 *
 * Runtime budget follows the usual open-world vegetation scheme:
 *  - per-tree frustum + conservative occlusion test, nothing outside the view is submitted;
 *  - full mesh near the camera, reduced mesh at middle range, one lit impostor quad further away;
 *  - every tree of one species/LOD is a single instanced draw, all impostors together are ONE draw;
 *  - a dithered cross-fade of .35 s hides the LOD switch (Stage 35: by time, so a standing camera never shows a half-dissolved tree);
 *  - instance buffers are re-uploaded only when the visible selection changes.
 */
import * as T from 'three';
import {sharedKtx2} from './sharedKtx2';
import {FADE_DISCARD,WIND,foliageMaterial,impostorMaterial,type FoliageLight} from './foliageShader';

export type TreeSpot={x:number,z:number,h:number,r:number,t:number};
type Packed={scale:number,count:number,tris:number,p:[number,number],n:[number,number],uv:[number,number],c?:[number,number],i:[number,number],wide:boolean};
type SpeciesMeta={radius:number,alphaTest:number,lods:{leaf:Packed,bark:Packed}[],impostor:{row:number,R:number,rows:{lo:number,hi:number,elev:number}[]},mask:{size:number,offset:number,bytes:number}};
type Meta={schema:string,species:Record<string,SpeciesMeta>,impostor:{columns:number,order:string[],alphaTest:number}};
export type TreeAssets={meta:Meta,geometry:Record<string,{leaf:T.BufferGeometry,bark:T.BufferGeometry,core:T.BufferGeometry|null}[]>,textures:Map<string,T.Texture>,masks:Record<string,T.DataTexture>};
export type TreeTier='low'|'hybrid'|'hybrid2k'|'high'|'ultra';
const SPECIES=['plane','urban','ash','poplar','cypress','spruce'] as const;type Species=typeof SPECIES[number];
/** [end of full mesh, end of reduced mesh] in metres. */
const RANGE:Record<TreeTier,[number,number]>={low:[7,22],hybrid:[11,32],hybrid2k:[16,45],high:[28,75],ultra:[40,110]};
/** Generated ash leaves are far brighter than the scanned species; brought to the same summer green. */
const TONE:Partial<Record<Species,number>>={ash:.66};
const FADE_STEPS=24,FADE_S=.35;

/** Outer leaf cards first: inner ones then fail the early depth test instead of being shaded. */
function outerFirst(g:T.BufferGeometry){const p=g.attributes.position as T.BufferAttribute,ix=g.index!.array,n=ix.length/3,key=new Float32Array(n);for(let i=0;i<n;i++){let m=0;for(let k=0;k<3;k++){const v=ix[3*i+k];m+=Math.hypot(p.getX(v),p.getZ(v));}key[i]=m;}
 const order=Array.from({length:n},(_,i)=>i).sort((a,b)=>key[b]-key[a]),out=ix.slice();order.forEach((o,i)=>{for(let k=0;k<3;k++)out[3*i+k]=ix[3*o+k];});g.setIndex(new T.BufferAttribute(out as Uint16Array,1));return g;}
/** Opaque dark heart of a dense conifer crown. Drawn first, it rejects the whole far half of the needles. */
function crownCore(g:T.BufferGeometry,k:number){const p=g.attributes.position as T.BufferAttribute,B=12,rad=Array.from({length:B},()=>[] as number[]);let lo=1e9,hi=-1e9;for(let i=0;i<p.count;i++){lo=Math.min(lo,p.getY(i));hi=Math.max(hi,p.getY(i));}
 for(let i=0;i<p.count;i++)rad[Math.min(B-1,Math.floor((p.getY(i)-lo)/(hi-lo)*B))].push(Math.hypot(p.getX(i),p.getZ(i)));const R=rad.map(a=>{a.sort((x,y)=>x-y);return(a[Math.floor(a.length*.72)]||0)*k;});
 const at=(t:number)=>{const f=Math.max(0,Math.min(B-1.001,t*B-.5)),q=Math.floor(f);return R[q]+(R[q+1]-R[q])*(f-q);};
 const pts:T.Vector2[]=[];for(const [t,w] of [[.13,0],[.15,.55],[.24,.9],[.36,1],[.48,1],[.58,.92],[.66,.7],[.73,0]])pts.push(new T.Vector2(at(t)*w,lo+(hi-lo)*t));const c=new T.LatheGeometry(pts,8);c.computeBoundingSphere();return c;}
export async function loadTreeAssets(base:string,renderer:T.WebGLRenderer):Promise<TreeAssets>{
 const dir=base+'models/trees/';
 const loader=sharedKtx2(base,renderer);
 const names=['impostor_color','impostor_normal','shrub_leaf',...SPECIES.flatMap(s=>[s+'_leaf',s+'_bark',...(s==='spruce'?[]:[s+'_bark_n'])])];
 try{
  const [meta,buf,...tex]=await Promise.all([fetch(dir+'trees.json').then(r=>{if(!r.ok)throw Error('trees.json');return r.json();}) as Promise<Meta>,fetch(dir+'trees.bin').then(r=>{if(!r.ok)throw Error('trees.bin');return r.arrayBuffer();}),...names.map(n=>loader.loadAsync(dir+n+'.ktx2'))]);
  if(meta.schema!=='dusti-trees-v1'||SPECIES.some(s=>!meta.species[s]?.impostor))throw Error('tree asset schema');
  const textures=new Map<string,T.Texture>();names.forEach((n,i)=>{const t=tex[i] as T.Texture;const normal=/_n$|normal$/.test(n);t.colorSpace=normal?T.NoColorSpace:T.SRGBColorSpace;t.wrapS=t.wrapT=n.startsWith('impostor')||n.endsWith('_leaf')?T.ClampToEdgeWrapping:T.RepeatWrapping;t.anisotropy=n.startsWith('impostor')?1:n.endsWith('_leaf')?2:4;t.name='tree-'+n;textures.set(n,t);});
  const geo=(g:Packed)=>{const b=new T.BufferGeometry(),q=new Int16Array(buf,g.p[0],g.p[1]),p=new Float32Array(g.count*3),k=g.scale/32767;for(let i=0;i<g.count;i++){p[3*i]=q[4*i]*k;p[3*i+1]=q[4*i+1]*k;p[3*i+2]=q[4*i+2]*k;}
   b.setAttribute('position',new T.BufferAttribute(p,3));b.setAttribute('normal',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Int8Array(buf,g.n[0],g.n[1]),4),3,0,true));b.setAttribute('uv',new T.BufferAttribute(new Float32Array(buf,g.uv[0],g.uv[1]),2));
   if(g.c)b.setAttribute('color',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Uint8Array(buf,g.c[0],g.c[1]),4),3,0,true));b.setIndex(new T.BufferAttribute(g.wide?new Uint32Array(buf,g.i[0],g.i[1]):new Uint16Array(buf,g.i[0],g.i[1]),1));b.computeBoundingBox();b.computeBoundingSphere();return b;};
  const geometry:TreeAssets['geometry']={},masks:TreeAssets['masks']={};
  for(const s of SPECIES){const m=meta.species[s];geometry[s]=m.lods.map(l=>{const leaf=outerFirst(geo(l.leaf));return{leaf,bark:geo(l.bark),core:s==='spruce'||s==='cypress'?crownCore(leaf,s==='spruce'?.60:.52):null};});
   // 1-bit leaf masks: the static sun atlas needs CPU-readable alpha, GPU-compressed blocks are not.
   const bits=new Uint8Array(buf,m.mask.offset,m.mask.bytes),n=m.mask.size,d=new Uint8Array(n*n*4);for(let i=0;i<n*n;i++){const v=bits[i>>3]>>(7-(i&7))&1?255:0;d[4*i]=d[4*i+1]=d[4*i+2]=d[4*i+3]=v;}const t=new T.DataTexture(d,n,n);t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;masks[s]=t;}
  return{meta,geometry,textures,masks};
 }finally{/* shared transcoder is released by main.ts */}
}
const hash=(x:number,z:number,k:number)=>{let h=Math.imul(Math.round(x*64)|0,73856093)^Math.imul(Math.round(z*64)|0,19349663)^Math.imul(k+1,83492791);h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>12,0x297a2d39);return((h^h>>>15)>>>0)/4294967296;};
const q12=(v:number)=>Math.round(v*4096)/4096; // platform-stable matrices for the content-hashed sun atlas
/** t 0-3 broadleaf, 4 conifer, 5 columnar, 6 plane tree, 7 dark evergreen magnolia (plane crown, darker), 8 garden thuja (cypress, may be wider), 9 spruce: families come from the existing plan, species are a visual choice, not a tree survey. */
function speciesOf(p:TreeSpot):Species{const k=hash(p.x,p.z,1);if(p.t===6||p.t===7)return'plane';if(p.t===5||p.t===8)return'cypress';if(p.t===9)return'spruce';if(p.t===4)return k<.8?'spruce':'cypress';return k<.45?'plane':k<.70?'ash':k<.89?'urban':'poplar';}
type Tree={species:Species,si:number,matrix:T.Matrix4,sphere:T.Sphere,x:number,y:number,z:number,h:number,sx:number,yaw:number,tint:number,context:boolean};
type Batch={leaf:T.InstancedMesh,bark:T.InstancedMesh,core:T.InstancedMesh|null,fade:T.InstancedBufferAttribute,list:number[]};
export class RealTrees{
 readonly group=new T.Group();readonly casterGroup=new T.Group();
 private trees:Tree[]=[];private batches:Batch[][]=[];private impostor!:T.InstancedMesh;private impA!:T.InstancedBufferAttribute;private impB!:T.InstancedBufferAttribute;
 private state:Int16Array;private next:Int16Array;private dist:Float32Array;/** place on the axis full 0 .. reduced S .. impostor 2S; -1 = was not in view */private pos:Float32Array;private clock=0;/** a switch is running: keep rendering */fading=false;private uTime={value:0};private shadowCasters:{leaf:T.InstancedMesh,bark:T.InstancedMesh,ids:number[],count:number}[]=[];
 /** HIGH/ULTRA: alpha-to-coverage leaves, PBR trunks at every LOD and real cast shadows. All tiers share one foliage shader, so near trees match their impostors. */private readonly rich:boolean;
 private range:[number,number];private visibleCount=0;
 readonly metrics={trees:0,inView:0,full:0,reduced:0,impostors:0,culled:0,uploads:0,tier:'' as string,range:[0,0]};
 constructor(private assets:TreeAssets,spots:TreeSpot[],contextSpots:TreeSpot[],level:(x:number,z:number)=>number,readonly tier:TreeTier,private wind:boolean,private light:FoliageLight,private smooth=false){this.rich=tier==='high'||tier==='ultra';
  this.group.name='realistic-trees-stage34';this.casterGroup.name='realistic-tree-casters';this.range=RANGE[tier];this.metrics.tier=tier;this.metrics.range=this.range;
  const all=[...spots.map(s=>({s,context:false})),...contextSpots.map(s=>({s,context:true}))];
  for(const {s,context} of all){const species=speciesOf(s),m=assets.meta.species[species],yaw=Math.floor(hash(s.x,s.z,2)*64)/64*Math.PI*2,h=q12(s.h*(species==='poplar'?1.12:1)),sx=q12(T.MathUtils.clamp(s.r/(m.radius*h),.84,s.t===8?1.9:1.22)*(.96+.08*hash(s.x,s.z,3))),y=q12(level(s.x,s.z)+.05),c=Math.cos(yaw),n=Math.sin(yaw),k=h*sx;
   const matrix=new T.Matrix4().set(q12(c*k),0,q12(n*k),q12(s.x),0,h,0,y,q12(-n*k),0,q12(c*k),q12(s.z),0,0,0,1);const half=Math.max(.53,m.impostor.R*sx)*h*1.06;
   this.trees.push({species,si:SPECIES.indexOf(species),matrix,sphere:new T.Sphere(new T.Vector3(s.x,y+h*.5,s.z),half),x:s.x,y,z:s.z,h,sx,yaw,tint:(.9+.2*hash(s.x,s.z,4))*(TONE[species]??1)*(s.t===7?.6:s.t===8?.72:1),context});}
  this.state=new Int16Array(this.trees.length).fill(-1);this.next=new Int16Array(this.trees.length);this.dist=new Float32Array(this.trees.length);this.pos=new Float32Array(this.trees.length).fill(-1);this.metrics.trees=spots.length;
  this.buildMeshes();this.buildImpostors();
 }
 private leafMaterial(s:Species,lod:number){const m=this.assets.meta.species[s],conifer=s==='spruce'||s==='cypress',map=this.assets.textures.get(s+'_leaf')!;return foliageMaterial({name:`tree-${s}-leaf-${lod}`,map,alphaTest:m.alphaTest,light:this.light,translucency:conifer?.34:.62,wind:this.wind?this.uTime:null,fade:true,coverage:this.rich||this.smooth});}
 private barkMaterial(s:Species,lod:number){const t=this.assets.textures;if(!this.rich&&lod===1)return foliageMaterial({name:`tree-${s}-bark-1`,map:t.get(s+'_bark')!,alphaTest:0,light:this.light,translucency:0,fade:true,bark:true});const mat=new T.MeshStandardMaterial({map:t.get(s+'_bark')!,normalMap:lod===0?t.get(s+'_bark_n')??null:null,roughness:.94,metalness:0,envMapIntensity:.5});mat.name=`tree-${s}-bark-${lod}`;
  mat.onBeforeCompile=sh=>{sh.vertexShader='attribute float aFade;varying float vFade;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vFade=aFade;');
   // crown shade: the trunk darkens towards the canopy, grounded at the root
   sh.vertexShader='varying float vBarkY;\n'+sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vBarkY=position.y;');
   sh.fragmentShader='varying float vFade;varying float vBarkY;\n'+sh.fragmentShader.replace('#include <map_fragment>',FADE_DISCARD+'#include <map_fragment>\n diffuseColor.rgb*=mix(1.,.62,smoothstep(.18,.62,vBarkY))*mix(.72,1.,smoothstep(0.,.03,vBarkY));');};
  mat.customProgramCacheKey=()=>'real-bark-v1';return mat;}
 private coreMaterial(){return foliageMaterial({name:'tree-crown-core',map:null,color:0x2b3a1e,alphaTest:0,light:this.light,translucency:0,fade:true,bark:true});}
 private buildMeshes(){const shadows=this.tier==='high'||this.tier==='ultra';
  SPECIES.forEach((s,si)=>{const own=this.trees.map((t,i)=>i).filter(i=>this.trees[i].si===si),n=Math.max(1,own.length);this.batches[si]=[];
   for(const lod of [0,1]){const g=this.assets.geometry[s][lod],fade=new T.InstancedBufferAttribute(new Float32Array(n),1).setUsage(T.DynamicDrawUsage);const lg=g.leaf.clone(),bg=g.bark.clone();for(const k of ['position','normal','uv','color'])if(g.leaf.attributes[k])lg.setAttribute(k,g.leaf.attributes[k]);for(const k of ['position','normal','uv'])bg.setAttribute(k,g.bark.attributes[k]);lg.setIndex(g.leaf.index);bg.setIndex(g.bark.index);lg.setAttribute('aFade',fade);bg.setAttribute('aFade',fade);
    const leaf=new T.InstancedMesh(lg,this.leafMaterial(s,lod),n),bark=new T.InstancedMesh(bg,this.barkMaterial(s,lod),n);bark.instanceMatrix=leaf.instanceMatrix;leaf.instanceMatrix.setUsage(T.DynamicDrawUsage);leaf.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage);
    for(const o of [leaf,bark]){o.count=0;o.visible=false;o.frustumCulled=false;o.receiveShadow=shadows;o.castShadow=false;o.raycast=()=>{};}leaf.name=`real-tree-${s}-leaf-lod${lod}`;bark.name=`real-tree-${s}-bark-lod${lod}`;this.group.add(bark,leaf);bark.renderOrder=-1;
    let core:T.InstancedMesh|null=null;if(g.core){const cg=g.core.clone();cg.setAttribute('aFade',fade);core=new T.InstancedMesh(cg,this.coreMaterial(),n);core.instanceMatrix=leaf.instanceMatrix;core.count=0;core.visible=false;core.frustumCulled=false;core.renderOrder=-1;core.raycast=()=>{};core.name=`real-tree-${s}-core-lod${lod}`;this.group.add(core);}
    this.batches[si][lod]={leaf,bark,core,fade,list:[]};}
   if(!own.length)return;const g=this.assets.geometry[s][1],alphaTest=this.assets.meta.species[s].alphaTest;
   if(shadows){// every tree near the sun frustum casts, also those outside the camera view; zero instances in the main pass
    const mk=(geo:T.BufferGeometry,map:T.Texture|null)=>{const m=new T.InstancedMesh(geo,new T.MeshStandardMaterial({map,alphaTest:map?alphaTest:0,side:map?T.DoubleSide:T.FrontSide,colorWrite:false,depthWrite:false}),n);m.count=0;m.frustumCulled=false;m.castShadow=true;m.raycast=()=>{};m.name='real-tree-shadow-'+s;this.group.add(m);return m;};
    const leaf=mk(g.leaf,this.assets.textures.get(s+'_leaf')!),bark=mk(g.bark,null);bark.instanceMatrix=leaf.instanceMatrix;const c={leaf,bark,ids:own,count:0};for(const o of [leaf,bark]){o.onBeforeShadow=()=>{o.count=c.count;};o.onAfterShadow=()=>{o.count=0;};}this.shadowCasters.push(c);
   }else{const ids=own.filter(i=>!this.trees[i].context);if(!ids.length)return;const mk=(geo:T.BufferGeometry,mat:T.Material)=>{const m=new T.InstancedMesh(geo,mat,ids.length);ids.forEach((id,j)=>m.setMatrixAt(j,this.trees[id].matrix));this.casterGroup.add(m);return m;};
    mk(g.leaf,new T.MeshStandardMaterial({map:this.assets.masks[s],alphaTest:.5,side:T.DoubleSide}));mk(g.bark,new T.MeshStandardMaterial());}
  });}
 private buildImpostors(){const n=Math.max(1,this.trees.length),{columns,order,alphaTest}=this.assets.meta.impostor,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,0,0,1,0,0,-1,1,0,1,1,0]),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array([0,0,1,0,0,1,0,0,1,0,0,1]),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array([0,0,1,0,0,1,1,1]),2));g.setIndex([0,1,2,2,1,3]);
  this.impA=new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage);this.impB=new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage);g.setAttribute('aImpA',this.impA);g.setAttribute('aImpB',this.impB);
  const mat=impostorMaterial({color:this.assets.textures.get('impostor_color')!,normal:this.assets.textures.get('impostor_normal')!,columns,rows:order.length*2,alphaTest,light:this.light,translucency:.5,shade:1,coverage:this.rich||this.smooth});
  this.impostor=new T.InstancedMesh(g,mat,n);this.impostor.instanceMatrix.setUsage(T.DynamicDrawUsage);this.impostor.name='real-tree-impostors';this.impostor.count=0;this.impostor.visible=false;this.impostor.frustumCulled=false;this.impostor.castShadow=this.impostor.receiveShadow=false;this.impostor.raycast=()=>{};this.group.add(this.impostor);}
 /** Packs only the trees that are really in view. frustum=null keeps everything (secondary cameras). */
 update(camera:T.Camera,frustum:T.Frustum|null,hidden:(s:T.Sphere)=>boolean,showContext:boolean,time:number,off?:(i:number)=>boolean){
  this.uTime.value=time;const [l0,l1]=this.range,b0=l0*.16,b1=l1*.12,p=camera.position,S=FADE_STEPS,step=S*Math.min(.12,Math.max(0,time-this.clock))/FADE_S;let changed=false,inView=0;if(frustum){this.clock=time;this.fading=false;}
  for(let i=0;i<this.trees.length;i++){const t=this.trees[i];let code=0,seen=false;
   if(!(off&&off(i))&&(!t.context||showContext)&&(!frustum||frustum.intersectsSphere(t.sphere)&&!hidden(t.sphere))){inView++;
    const dy=Math.max(0,Math.abs(p.y-(t.y+t.h*.5))-t.h*.5),d=Math.hypot(p.x-t.x,p.z-t.z,dy)*(12/Math.max(6,t.h));this.dist[i]=d;
    // code 1: full, 2..S: full->reduced, 101: reduced, 102..100+S: reduced->impostor, 201: impostor
    if(!frustum)code=201;else{seen=true;const was=this.pos[i],lod=was<0?-1:was<S*.5?0:was<S*1.5?1:2,a=l0-b0*(lod===0?.3:.7),b=l1-b1*(lod===2?.7:.3),goal=d<a?0:d<b?S:2*S;
     // off-screen trees and still captures switch at once, visible ones dissolve
     let v=goal;if(was>=0&&time>0&&was!==goal){v=was<goal?Math.min(goal,was+step):Math.max(goal,was-step);if(v!==goal)this.fading=true;}this.pos[i]=v;code=v<S?1+Math.floor(v):v<2*S?101+Math.floor(v-S):201;}}
   if(frustum&&!seen)this.pos[i]=-1;
   this.next[i]=code;if(code!==this.state[i])changed=true;}
  this.metrics.inView=inView;this.metrics.culled=this.trees.length-inView;if(!changed)return;
  [this.state,this.next]=[this.next,this.state];this.metrics.uploads++;
  for(const b of this.batches)for(const l of b)l.list.length=0;const far:number[]=[];
  for(let i=0;i<this.trees.length;i++){const c=this.state[i];if(!c)continue;const b=this.batches[this.trees[i].si];if(c<100)b[0].list.push(i);if(c>1&&c<200)b[1].list.push(i);if(c>101)far.push(i);}
  const near=(a:number,b:number)=>this.dist[a]-this.dist[b];let full=0,reduced=0;
  for(const b of this.batches)for(let lod=0;lod<2;lod++){const l=b[lod],n=l.list.length;l.leaf.count=l.bark.count=n;l.leaf.visible=l.bark.visible=n>0;if(l.core){l.core.count=n;l.core.visible=n>0;}if(lod)reduced+=n;else full+=n;if(!n)continue;l.list.sort(near);const m=l.leaf.instanceMatrix.array as Float32Array,f=l.fade.array as Float32Array,col=l.leaf.instanceColor!.array as Float32Array;
   for(let j=0;j<n;j++){const t=this.trees[l.list[j]],c=this.state[l.list[j]];t.matrix.toArray(m,j*16);const warm=(t.tint-1)*.35;col[3*j]=t.tint*(1+warm);col[3*j+1]=t.tint;col[3*j+2]=t.tint*(1-warm);
    f[j]=lod===0?(c===1?1:1-(c-1)/S):c<100?-(1-(c-1)/S):c===101?1:1-(c-101)/S;if(f[j]===0)f[j]=.0001;}
   for(const a of [l.leaf.instanceMatrix,l.fade,l.leaf.instanceColor!]){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true;}}
  far.sort(near);const m=this.impostor.instanceMatrix.array as Float32Array,A=this.impA.array as Float32Array,B=this.impB.array as Float32Array;
  far.forEach((i,j)=>{const t=this.trees[i],c=this.state[i],im=this.assets.meta.species[t.species].impostor;t.matrix.toArray(m,j*16);A.set([im.row,im.R,c===201?1:-(1-(c-101)/S),t.tint],4*j);B.set([im.rows[0].lo,im.rows[0].hi,im.rows[1].lo,im.rows[1].hi],4*j);});
  this.impostor.count=far.length;this.impostor.visible=far.length>0;if(far.length)for(const a of [this.impostor.instanceMatrix,this.impA,this.impB]){a.clearUpdateRanges();a.addUpdateRange(0,far.length*a.itemSize);a.needsUpdate=true;}
  Object.assign(this.metrics,{full,reduced,impostors:far.length});}
 /** HIGH/ULTRA: trees inside the current sun frustum only. */
 updateCasters(x:number,z:number,extent:number,showContext:boolean){for(const c of this.shadowCasters){let n=0;const r=extent*1.45+18;for(const i of c.ids){const t=this.trees[i];if(t.context&&!showContext||Math.hypot(t.x-x,t.z-z)>r)continue;c.leaf.setMatrixAt(n++,t.matrix);}c.count=n;c.leaf.instanceMatrix.needsUpdate=true;}}
 /** the trees round a point, for a separate sun map */
 near(x:number,z:number,r:number,cb:(species:string,m:T.Matrix4)=>void){for(const t of this.trees)if(Math.abs(t.x-x)<r&&Math.abs(t.z-z)<r)cb(t.species,t.matrix);}
 get speciesCount(){const o:Record<string,number>={};for(const t of this.trees)if(!t.context)o[t.species]=(o[t.species]||0)+1;return o;}
}
