import * as T from 'three';

export type FrozenSunAudit={requested:boolean,ready:boolean,enabled:boolean,allowed:boolean,reason:string,bakes:number,passCount:number,casterMeshes:number,casterTriangles:number,instanceCasters:number,alphaTestMeshes:number,receiverMeshes:number,receiverTriangles:number,depthSize:number,atlasSize:number,atlasBytes:number,approxGpuBytesWithMipmaps:number,shadowedTexels:number,partialTexels:number,lightTexels:number,min:number,max:number,bakeMs:number,cached:boolean,cacheOnly:boolean,cacheStatus:string,sourceFingerprint:string|null,sunDirection:number[],bounds:number[],strength:number,depthBiasM:number};
type BakeOptions={renderer:T.WebGLRenderer,casterGroups:T.Object3D[],receiverGroups:T.Object3D[],receivers:T.MeshStandardMaterial[],sunDirection:T.Vector3,requested:boolean,high:boolean,bounds?:[number,number,number,number],depthSize?:number,atlasSize?:number,cacheBase?:string,cacheOnly?:boolean,cacheStem?:'frozen_sun_stage13'|'frozen_sun_stage14'|'frozen_sun_stage34'};
const STRENGTH=.86, BIAS_M=.16;
const AO_REPLACEMENT='#include <lights_fragment_end>';
const PROJECTION_REPLACEMENT='#include <project_vertex>';
export function frozenSunPolicy(q:URLSearchParams,high:boolean,base:string){
 const mode=q.get('frozenSun'),explicit=mode==='1';
 if(high)return{requested:explicit,cacheOnly:false,cacheBase:undefined as string|undefined};
 if(mode!==null&&!explicit)return{requested:false,cacheOnly:false,cacheBase:undefined as string|undefined};
 const cacheOnly=mode===null&&q.get('frozenSunCache')!=='0';
 return{requested:explicit||cacheOnly,cacheOnly,cacheBase:cacheOnly||explicit&&q.get('frozenSunCache')==='1'?base:undefined as string|undefined};
}
type FrozenMeta={schema:string,fingerprint:string,atlasSize:number,sha256:string,bytes:number};
export function validCacheMeta(meta:any,atlasSize:number):meta is FrozenMeta{
 return !!meta&&meta.schema==='dusti-frozen-sun-r8-v1'&&meta.atlasSize===atlasSize&&meta.bytes===atlasSize*atlasSize&&typeof meta.fingerprint==='string'&&/^[a-f0-9]{64}$/.test(meta.fingerprint)&&typeof meta.sha256==='string'&&/^[a-f0-9]{64}$/.test(meta.sha256);
}
async function fetchCache<T>(url:string,ms:number,read:(r:Response)=>Promise<T>){const ac=new AbortController(),id=setTimeout(()=>ac.abort(),ms);try{const r=await fetch(url,{signal:ac.signal});if(!r.ok)throw Error('cache HTTP '+r.status);return await read(r);}finally{clearTimeout(id);}}
export const atlasUV=(x:number,z:number,b:[number,number,number,number])=>[(x-b[0])/(b[2]-b[0]),(b[3]-z)/(b[3]-b[1])];
const finiteBox=(b:T.Box3)=>!b.isEmpty()&&[...b.min.toArray(),...b.max.toArray()].every(Number.isFinite);
const materials=(m:T.Mesh)=>Array.isArray(m.material)?m.material:[m.material];
function allowedOpaque(m:T.Material){const x=m as any;return m.visible!==false&&!m.transparent&&m.opacity===1&&!x.transmission&&!x.wireframe&&!x.alphaHash&&!x.displacementMap&&!m.clippingPlanes?.length&&m.depthWrite&&m.depthTest&&!x.isShaderMaterial}
function sourceVisible(o:T.Object3D){for(let p:T.Object3D|null=o;p;p=p.parent)if(!p.visible)return false;return true;}
function chunkCorners(b:T.Box3){const out:T.Vector3[]=[];for(let i=0;i<8;i++)out.push(new T.Vector3(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z));return out;}
export function makeSunProjection(bounds:T.Box3,dir:T.Vector3){if(!finiteBox(bounds)||dir.y<=0)throw Error('invalid sun bounds/direction');const direction=dir.clone().normalize(),center=bounds.getCenter(new T.Vector3()),d=bounds.getSize(new T.Vector3()).length()+40,camera=new T.OrthographicCamera(-1,1,1,-1,.1,d*3);
 camera.position.copy(center).addScaledVector(direction,d);camera.up.set(0,1,0);camera.lookAt(center);camera.updateMatrixWorld(true);
 const projected=new T.Box3().makeEmpty();for(const p of chunkCorners(bounds))projected.expandByPoint(p.applyMatrix4(camera.matrixWorldInverse));
 camera.left=projected.min.x-3;camera.right=projected.max.x+3;camera.bottom=projected.min.y-3;camera.top=projected.max.y+3;
 camera.near=Math.max(.1,-projected.max.z-4);camera.far=-projected.min.z+4;camera.updateProjectionMatrix();return {camera,viewProjection:new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),span:camera.far-camera.near};
}
export function makeGroundProjection(bounds:[number,number,number,number],yMin:number,yMax:number){const [x0,z0,x1,z1]=bounds,w=x1-x0,h=z1-z0;if(w<=0||h<=0||yMax<yMin)throw Error('invalid ground bounds');const c=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,1,yMax-yMin+20);c.position.set((x0+x1)/2,yMax+10,(z0+z1)/2);c.up.set(0,0,-1);c.lookAt((x0+x1)/2,yMin,(z0+z1)/2);c.updateMatrixWorld(true);c.updateProjectionMatrix();return c;}
function meshTriangles(o:T.Mesh,include?:T.Material[]){const n=o.geometry.index?.count??o.geometry.attributes.position?.count??0;const start=Math.max(0,o.geometry.drawRange.start),end=Math.min(n,start+o.geometry.drawRange.count);let count=Math.max(0,end-start);
 if(Array.isArray(o.material)){count=0;for(const g of o.geometry.groups)if(o.material[g.materialIndex]?.visible!==false&&(!include||include.includes(o.material[g.materialIndex])))count+=Math.max(0,Math.min(end,g.start+g.count)-Math.max(start,g.start));}
 return count/3*(o instanceof T.InstancedMesh?o.count:1);
}
function proxyMesh(o:T.Mesh,material:T.Material|T.Material[]){let p:T.Mesh;
 if(o instanceof T.InstancedMesh){const g=new T.InstancedMesh(o.geometry,material,o.count);g.instanceMatrix.array.set((o.instanceMatrix.array as Float32Array).subarray(0,o.count*16));g.instanceMatrix.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();p=g;}else p=new T.Mesh(o.geometry,material);
 p.name=o.name;p.matrixAutoUpdate=false;p.matrix.copy(o.matrixWorld);p.frustumCulled=true;p.updateMatrixWorld(true);return p;
}
function proxyBounds(o:T.Mesh){const box=o instanceof T.InstancedMesh?o.boundingBox:o.geometry.boundingBox;if(!box){if(o instanceof T.InstancedMesh)o.computeBoundingBox();else o.geometry.computeBoundingBox();}return (o instanceof T.InstancedMesh?o.boundingBox:o.geometry.boundingBox)!.clone().applyMatrix4(o.matrixWorld);}
function texReady(t:T.Texture){const im:any=t.image;return !!im&&((im.width||im.videoWidth||im.naturalWidth||0)>0)&&((im.height||im.videoHeight||im.naturalHeight||0)>0);}
async function waitAlpha(ts:Set<T.Texture>,maxMs=6000){const deadline=performance.now()+maxMs;while([...ts].some(t=>!texReady(t))&&performance.now()<deadline)await new Promise(r=>setTimeout(r,50));if([...ts].some(t=>!texReady(t)))throw Error('alpha-tested caster texture unavailable');}
function casterSources(groups:T.Object3D[]){const out:T.Mesh[]=[],seen=new Set<T.Mesh>();for(const g of groups)g.traverse(o=>{if(!(o instanceof T.Mesh)||seen.has(o)||!sourceVisible(o)||o instanceof T.SkinnedMesh||o.geometry.morphAttributes.position?.length||!o.geometry.attributes.position||o instanceof T.InstancedMesh&&!o.count)return;seen.add(o);if(materials(o).some(allowedOpaque))out.push(o);});return out;}
async function sha(data:string|ArrayBufferView){if(!globalThis.crypto?.subtle)throw Error('WebCrypto unavailable');const bytes=typeof data==='string'?new TextEncoder().encode(data):new Uint8Array(data.buffer,data.byteOffset,data.byteLength).slice();const digest=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');}
/** Content fingerprint for optional pre-baked cache. Sorted mesh signatures ignore async GLB
 * load ordering; no object UUID/name trust. All source positions, indices, UVs, transforms,
 * full instance matrices, alpha-cutout textures and receiver-material masks are covered.
 */
export async function sceneFingerprint(casters:T.Mesh[],receivers:T.Mesh[],approved:Set<T.Material>,cfg:any){try{
 const geometryHashes=new Map<T.BufferGeometry,Promise<string>>(),texHashes=new Map<T.Texture,Promise<string>>();
 function geom(g:T.BufferGeometry){if(!geometryHashes.has(g))geometryHashes.set(g,(async()=>{const attr=async(a:any)=>{if(!a)return null;const ar=a.isInterleavedBufferAttribute?a.data.array:a.array;return{data:await sha(ar),itemSize:a.itemSize,count:a.count,stride:a.isInterleavedBufferAttribute?a.data.stride:a.itemSize,offset:a.offset||0,normalized:!!a.normalized};};return sha(JSON.stringify({p:await attr(g.getAttribute('position')),uv:await attr(g.getAttribute('uv')),uv1:await attr(g.getAttribute('uv1')),uv2:await attr(g.getAttribute('uv2')),uv3:await attr(g.getAttribute('uv3')),index:await attr(g.index),groups:g.groups,range:g.drawRange}));})());return geometryHashes.get(g)!;}
 function tex(t:T.Texture){if(!texHashes.has(t))texHashes.set(t,(async()=>{if((t as any).isCompressedTexture&&t.userData.twin)return sha('twin:'+t.userData.twin);const im:any=t.image,w=im?.width||im?.naturalWidth||0,h=im?.height||im?.naturalHeight||0;if(!w||!h)throw Error('alpha image unavailable');let ar:ArrayBufferView;if(im.data&&ArrayBuffer.isView(im.data))ar=im.data;else{const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('no alpha image canvas');ctx.drawImage(im,0,0,w,h);ar=ctx.getImageData(0,0,w,h).data;}return sha(JSON.stringify({w,h,pixels:await sha(ar),flip:t.flipY,wrapS:t.wrapS,wrapT:t.wrapT,channel:t.channel,repeat:t.repeat.toArray(),offset:t.offset.toArray(),center:t.center.toArray(),rotation:t.rotation,matrix:t.matrixAutoUpdate?null:t.matrix.toArray()}));})());return texHashes.get(t)!;}
 const records=[] as string[];for(const [source,kind] of [[casters,'caster'],[receivers,'receiver']] as const)for(const o of source){const src=materials(o),mats=[];for(const m of src){const a=m as any;if(kind==='receiver'){mats.push(approved.has(m)?'ground':'skip');continue;}if(!allowedOpaque(m)){mats.push('skip');continue;}mats.push({side:m.side,alphaTest:a.alphaTest||0,map:a.alphaTest>0&&a.map?await tex(a.map):null,alphaMap:a.alphaTest>0&&a.alphaMap?await tex(a.alphaMap):null});}records.push(JSON.stringify({kind,geometry:await geom(o.geometry),world:o.matrixWorld.elements,mats,instance:o instanceof T.InstancedMesh?await sha((o.instanceMatrix.array as Float32Array).subarray(0,o.count*16)):null}));}
 records.sort();return await sha(JSON.stringify({config:cfg,records}));
 }catch(e){console.warn('[frozenSun] cache fingerprint unavailable; runtime bake only',e);return null;}
}
export function attachReceiver(m:T.MeshStandardMaterial,uniforms:{enabled:{value:number},atlas:{value:T.Texture},bounds:{value:T.Vector4},strength:{value:number}},onFailure:()=>void){const previous=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey();
 m.onBeforeCompile=(shader,r)=>{previous(shader,r);if(!shader.vertexShader.includes(PROJECTION_REPLACEMENT)||!shader.fragmentShader.includes(AO_REPLACEMENT)){onFailure();return;}
  shader.uniforms.uFrozenSunEnabled=uniforms.enabled;shader.uniforms.uFrozenSunAtlas=uniforms.atlas;shader.uniforms.uFrozenSunBounds=uniforms.bounds;shader.uniforms.uFrozenSunStrength=uniforms.strength;
  shader.vertexShader='varying vec2 vFrozenSunWorldXZ;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace(PROJECTION_REPLACEMENT,PROJECTION_REPLACEMENT+'\nvec4 fsWorld=vec4(transformed,1.0);\n#ifdef USE_BATCHING\nfsWorld=batchingMatrix*fsWorld;\n#endif\n#ifdef USE_INSTANCING\nfsWorld=instanceMatrix*fsWorld;\n#endif\nvFrozenSunWorldXZ=(modelMatrix*fsWorld).xz;');
  shader.fragmentShader='uniform float uFrozenSunEnabled; uniform sampler2D uFrozenSunAtlas; uniform vec4 uFrozenSunBounds; uniform float uFrozenSunStrength; varying vec2 vFrozenSunWorldXZ;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace(AO_REPLACEMENT,AO_REPLACEMENT+'\nif(uFrozenSunEnabled>0.5){ vec2 suv=(vFrozenSunWorldXZ-uFrozenSunBounds.xy)/(uFrozenSunBounds.zw-uFrozenSunBounds.xy); suv.y=1.0-suv.y; if(suv.x>=0.0&&suv.x<=1.0&&suv.y>=0.0&&suv.y<=1.0){ float sunVisibility=mix(1.0,texture2D(uFrozenSunAtlas,suv).r,uFrozenSunStrength); reflectedLight.directDiffuse*=sunVisibility; reflectedLight.directSpecular*=sunVisibility; }}\n');
 };m.customProgramCacheKey=()=>key+':frozen-sun-ground-r8-v1';m.needsUpdate=true;
}
export class FrozenSun {
 audit:FrozenSunAudit; private texture:T.DataTexture|null=null;private bytes:Uint8Array|null=null;private enabled={value:0};private desired=false;private contextLost=false;private priorReason:string|null=null;
 constructor(requested=false,high=false,bounds:[number,number,number,number]=[-250,-250,250,250],direction=new T.Vector3(145,240,280).normalize()){this.desired=requested&&!high;this.audit={requested,ready:false,enabled:false,allowed:false,reason:high?'HIGH unchanged':requested?'not baked':'off',bakes:0,passCount:0,casterMeshes:0,casterTriangles:0,instanceCasters:0,alphaTestMeshes:0,receiverMeshes:0,receiverTriangles:0,depthSize:0,atlasSize:0,atlasBytes:0,approxGpuBytesWithMipmaps:0,shadowedTexels:0,partialTexels:0,lightTexels:0,min:255,max:255,bakeMs:0,cached:false,cacheOnly:false,cacheStatus:'not attempted',sourceFingerprint:null,sunDirection:direction.toArray(),bounds,strength:STRENGTH,depthBiasM:BIAS_M};}
 set(on:boolean){this.desired=!!on&&this.audit.ready;this.audit.enabled=this.desired;if(!this.desired)this.enabled.value=0;return this.desired;}
 guard(allowed:boolean){this.audit.allowed=this.desired&&allowed&&this.audit.ready&&!this.contextLost;this.enabled.value=this.audit.allowed?1:0;}
 exportAtlas(){return this.bytes?this.bytes.slice():null;}
 async prepare(opt:BakeOptions){
  if(!opt.requested||opt.high)return this.audit;const started=performance.now(),r=opt.renderer,gl=r.getContext(),bounds=opt.bounds??[-250,-250,250,250],depthSize=opt.depthSize??1536,atlasSize=opt.atlasSize??1024;this.audit.bounds=bounds;this.audit.depthSize=depthSize;this.audit.atlasSize=atlasSize;this.audit.cacheOnly=!!opt.cacheOnly;
  const failCache=(why:string)=>{this.set(false);this.audit.ready=false;this.audit.reason='cache-only: '+why+'; fail-open';this.audit.cacheStatus='rejected';this.audit.bakeMs=performance.now()-started;return this.audit;};
  if(gl.isContextLost()||r.capabilities.maxTextureSize<(opt.cacheOnly?atlasSize:Math.max(depthSize,atlasSize))||r.shadowMap.enabled||r.xr.enabled){if(opt.cacheOnly)return failCache('unsupported renderer');this.audit.reason='unsupported renderer';return this.audit;}
  let meta:FrozenMeta|null=null;
  if(opt.cacheOnly&&(!opt.cacheBase||!globalThis.crypto?.subtle))return failCache('cache path or WebCrypto unavailable');
  if(opt.cacheBase){try{const x=await fetchCache(opt.cacheBase+'geo/'+(opt.cacheStem??'frozen_sun_stage13')+'.json',1600,r=>r.json());if(!validCacheMeta(x,atlasSize))throw Error('metadata schema or dimensions mismatch');meta=x;this.audit.cacheStatus='metadata valid';}catch(e){this.audit.cacheStatus='metadata unavailable';if(opt.cacheOnly)return failCache(e instanceof Error?e.message:String(e));}}
  const oldTarget=r.getRenderTarget(),oldClear=r.getClearColor(new T.Color()),oldAlpha=r.getClearAlpha(),oldViewport=r.getViewport(new T.Vector4()),oldScissor=r.getScissor(new T.Vector4()),oldScissorTest=r.getScissorTest(),oldAutoClear=r.autoClear,oldAutoColor=r.autoClearColor,oldAutoDepth=r.autoClearDepth,oldAutoStencil=r.autoClearStencil;
  const casterScene=new T.Scene(),groundScene=new T.Scene(),ownedMaterials=new Set<T.Material>(),world=new T.Box3().makeEmpty(),groundBounds=new T.Box3().makeEmpty();let depthRT:T.WebGLRenderTarget|null=null,atlasRT:T.WebGLRenderTarget|null=null;
  const receiverSet=new Set<T.Material>(opt.receivers);
  const acceptAtlas=(data:Uint8Array,cached:boolean)=>{let dark=0,light=0,partial=0,min=255,max=0;for(const v of data){min=Math.min(min,v);max=Math.max(max,v);if(v<26)dark++;else if(v>244)light++;else partial++;}
   if(data.byteLength!==atlasSize*atlasSize||gl.isContextLost()||light<data.length*.03||(dark+partial)<data.length*.001||max<245||min>244)throw Error('visibility atlas invalid or empty');
   const tex=new T.DataTexture(data,atlasSize,atlasSize,T.RedFormat,T.UnsignedByteType);tex.name='frozen-sun-derived-ground-R8';tex.colorSpace=T.NoColorSpace;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.unpackAlignment=1;tex.flipY=false;tex.needsUpdate=true;
   this.texture=tex;this.bytes=data;const uniforms={enabled:this.enabled,atlas:{value:tex as T.Texture},bounds:{value:new T.Vector4(...bounds)},strength:{value:STRENGTH}};for(const m of receiverSet)if(m instanceof T.MeshStandardMaterial)attachReceiver(m,uniforms,()=>{this.set(false);this.audit.ready=false;this.audit.reason='receiver shader anchor changed; fail-open';});
   this.audit.bakes=cached?0:1;this.audit.cached=cached;this.audit.atlasBytes=data.byteLength;this.audit.approxGpuBytesWithMipmaps=Math.ceil(data.byteLength*4/3);this.audit.shadowedTexels=dark;this.audit.partialTexels=partial;this.audit.lightTexels=light;this.audit.min=min;this.audit.max=max;this.audit.ready=true;this.audit.reason=cached?'verified content-matched static atlas cache':'static geometry sun atlas baked once';this.set(true);
   r.domElement.addEventListener('webglcontextlost',()=>{if(this.contextLost)return;this.contextLost=true;this.priorReason=this.audit.reason;this.guard(false);this.audit.reason='context lost: retained CPU atlas, fail-open while unavailable';});
   r.domElement.addEventListener('webglcontextrestored',()=>{if(!this.contextLost)return;this.contextLost=false;if(!this.texture||!this.bytes||!this.audit.ready||r.getContext().isContextLost()||r.capabilities.maxTextureSize<this.audit.atlasSize){this.set(false);this.audit.ready=false;this.audit.reason='context restored: invalid retained atlas; fail-open';return;}this.texture.needsUpdate=true;this.guard(false);this.audit.reason=this.priorReason??'verified retained CPU atlas';this.priorReason=null;});};
  try{
   const sourceCasters=casterSources(opt.casterGroups),sourceReceivers=casterSources(opt.receiverGroups).filter(o=>materials(o).some(m=>receiverSet.has(m)));
   if(!sourceCasters.length||!sourceReceivers.length)throw Error('no source casters/receivers');
   const alphaTextures=new Set<T.Texture>();for(const o of sourceCasters)for(const m of materials(o)){const x=m as any;if(!allowedOpaque(m)||!(x.alphaTest>0))continue;if(x.map)alphaTextures.add(x.map);if(x.alphaMap)alphaTextures.add(x.alphaMap);}
   await waitAlpha(alphaTextures,opt.cacheOnly?1200:6000);
   this.audit.casterMeshes=sourceCasters.length;this.audit.casterTriangles=sourceCasters.reduce((n,o)=>n+meshTriangles(o,materials(o).filter(allowedOpaque)),0);this.audit.instanceCasters=sourceCasters.reduce((n,o)=>n+(o instanceof T.InstancedMesh?o.count:0),0);this.audit.alphaTestMeshes=sourceCasters.filter(o=>materials(o).some(m=>allowedOpaque(m)&&(m as any).alphaTest>0)).length;
   this.audit.receiverMeshes=sourceReceivers.length;this.audit.receiverTriangles=sourceReceivers.reduce((n,o)=>n+meshTriangles(o,materials(o).filter(m=>receiverSet.has(m))),0);
   if(this.audit.alphaTestMeshes===0)throw Error('no alpha-tested source tree casters');
   this.audit.sourceFingerprint=await sceneFingerprint(sourceCasters,sourceReceivers,receiverSet,{algorithm:'dusti-frozen-sun-r8-v1',bounds,depthSize,atlasSize,direction:opt.sunDirection.toArray(),depthBias:BIAS_M});
   if(meta){try{
    if(!this.audit.sourceFingerprint||meta.fingerprint!==this.audit.sourceFingerprint)throw Error('content fingerprint mismatch');
    const cachedBuffer:ArrayBuffer=await fetchCache(opt.cacheBase!+'geo/'+(opt.cacheStem??'frozen_sun_stage13')+'.r8',3500,r=>r.arrayBuffer());const data=new Uint8Array(cachedBuffer);
    if(data.byteLength!==atlasSize*atlasSize||await sha(data)!==meta.sha256)throw Error('cache bytes SHA mismatch');
    acceptAtlas(data,true);this.audit.cacheStatus='verified hit';return this.audit;
   }catch(e){this.audit.cacheStatus='rejected';if(opt.cacheOnly)return failCache(e instanceof Error?e.message:String(e));console.info('[frozenSun] validated cache unavailable; explicit bake permitted');}}
   // Hard guard: no default/cache-only request can allocate a caster depth render target.
   if(opt.cacheOnly)return failCache('verified cache unavailable');
   
   const depthMaterials=new Map<T.Material,T.MeshDepthMaterial>(),skipDepth=new T.MeshDepthMaterial();skipDepth.visible=false;ownedMaterials.add(skipDepth);
   function depthFor(m:T.Material){if(!allowedOpaque(m))return skipDepth;let dst=depthMaterials.get(m);if(dst)return dst;const x=m as any;dst=new T.MeshDepthMaterial({depthPacking:T.BasicDepthPacking,side:m.side,depthTest:true,depthWrite:true,colorWrite:false,alphaTest:x.alphaTest||0});if(x.alphaTest>0){dst.map=x.map??null;dst.alphaMap=x.alphaMap??null;}depthMaterials.set(m,dst);ownedMaterials.add(dst);return dst;}
   for(const o of sourceCasters){const src=materials(o),arr=src.map(depthFor);if(arr.every(m=>!m.visible))continue;const p=proxyMesh(o,Array.isArray(o.material)?arr:arr[0]),b=proxyBounds(p);if(!finiteBox(b))throw Error('nonfinite caster bounds');world.union(b);casterScene.add(p);}
   const depth=new T.DepthTexture(depthSize,depthSize,T.UnsignedIntType);depth.format=T.DepthFormat;depth.minFilter=depth.magFilter=T.NearestFilter;depth.generateMipmaps=false;depth.compareFunction=null;
   depthRT=new T.WebGLRenderTarget(depthSize,depthSize,{format:T.RGBAFormat,type:T.UnsignedByteType,depthBuffer:true,stencilBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false,depthTexture:depth});
   depthRT.texture.colorSpace=T.NoColorSpace;const sub=new T.ShaderMaterial({name:'frozen-sun-derived-visibility',side:T.DoubleSide,depthTest:true,depthWrite:true,transparent:false,toneMapped:false,
    uniforms:{uDepth:{value:depth},uSunPV:{value:new T.Matrix4()},uStep:{value:1/depthSize},uBias:{value:0}},vertexShader:'varying vec3 vW; void main(){ vec4 p=vec4(position,1.0); #ifdef USE_INSTANCING\n p=instanceMatrix*p;\n #endif\n vec4 w=modelMatrix*p; vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }'.replace('; #ifdef',';\n#ifdef'),
    fragmentShader:'uniform sampler2D uDepth; uniform mat4 uSunPV; uniform float uStep; uniform float uBias; varying vec3 vW; void main(){ vec4 ndc=uSunPV*vec4(vW,1.0); vec3 p=ndc.xyz/ndc.w*0.5+0.5; vec3 dx=dFdx(p),dy=dFdy(p);float visibility=1.0; if(p.x>uStep*2.0&&p.x<1.0-uStep*2.0&&p.y>uStep*2.0&&p.y<1.0-uStep*2.0&&p.z>0.0&&p.z<1.0){ float sum=0.0; float det=dx.x*dy.y-dx.y*dy.x;vec2 grad=vec2(0.0);if(abs(det)>1.e-10){grad=clamp(vec2((dx.z*dy.y-dy.z*dx.y)/det,(dy.z*dx.x-dx.z*dy.x)/det),vec2(-3.0),vec2(3.0));}for(int i=-1;i<=1;i++){for(int j=-1;j<=1;j++){vec2 tap=p.xy+vec2(float(i),float(j))*uStep;vec2 center=(floor(tap/uStep)+vec2(.5))*uStep;float receiverDepth=p.z+dot(grad,center-p.xy);float d=texture2D(uDepth,tap).r;sum+=step(receiverDepth-uBias,d);}} visibility=sum/9.0;} gl_FragColor=vec4(visibility,visibility,visibility,1.0); }'});
   const skip=new T.ShaderMaterial({visible:false});ownedMaterials.add(sub);ownedMaterials.add(skip);
   for(const o of sourceReceivers){const src=materials(o),arr=src.map(m=>receiverSet.has(m)?sub:skip);if(arr.every(m=>!m.visible))continue;const p=proxyMesh(o,Array.isArray(o.material)?arr:arr[0]),b=proxyBounds(p);if(!finiteBox(b))throw Error('nonfinite receiver bounds');groundBounds.union(b);world.union(b);groundScene.add(p);}
   if(!finiteBox(world)||!finiteBox(groundBounds)||this.audit.alphaTestMeshes===0)throw Error('incomplete static caster geometry (including alpha-tested trees)');
   const sun=makeSunProjection(world,opt.sunDirection);sub.uniforms.uSunPV.value.copy(sun.viewProjection);sub.uniforms.uBias.value=BIAS_M/sun.span;
   const groundCamera=makeGroundProjection(bounds,groundBounds.min.y,groundBounds.max.y);
   r.autoClear=true;r.autoClearColor=r.autoClearDepth=true;r.autoClearStencil=false;r.setScissorTest(false);r.setClearColor(0xffffff,1);
   r.setRenderTarget(depthRT);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('sun depth framebuffer incomplete');r.clear(true,true,false);r.render(casterScene,sun.camera);this.audit.passCount++;
   atlasRT=new T.WebGLRenderTarget(atlasSize,atlasSize,{format:T.RGBAFormat,type:T.UnsignedByteType,depthBuffer:true,stencilBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false});atlasRT.texture.colorSpace=T.NoColorSpace;
   r.setRenderTarget(atlasRT);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('ground atlas framebuffer incomplete');r.clear(true,true,false);r.render(groundScene,groundCamera);this.audit.passCount++;
   const rgba=new Uint8Array(atlasSize*atlasSize*4);r.readRenderTargetPixels(atlasRT,0,0,atlasSize,atlasSize,rgba);const data=new Uint8Array(atlasSize*atlasSize);for(let i=0;i<data.length;i++)data[i]=rgba[i*4];
   acceptAtlas(data,false);
  }catch(e){this.set(false);this.audit.ready=false;this.audit.reason=(opt.cacheOnly?'cache-only: ':'fallback: ')+(e instanceof Error?e.message:String(e))+(opt.cacheOnly?'; fail-open':'');if(opt.cacheOnly){this.audit.cacheStatus='rejected';console.info('[frozenSun] '+this.audit.reason);}else console.warn('[frozenSun] '+this.audit.reason);this.texture?.dispose();this.texture=null;this.bytes=null;}
  finally{r.setRenderTarget(oldTarget);r.setViewport(oldViewport);r.setScissor(oldScissor);r.setScissorTest(oldScissorTest);r.setClearColor(oldClear,oldAlpha);r.autoClear=oldAutoClear;r.autoClearColor=oldAutoColor;r.autoClearDepth=oldAutoDepth;r.autoClearStencil=oldAutoStencil;atlasRT?.dispose();depthRT?.dispose();for(const material of ownedMaterials)material.dispose();for(const scene of [casterScene,groundScene]){for(const o of scene.children)if(o instanceof T.InstancedMesh)o.dispose();scene.clear();}this.audit.bakeMs=performance.now()-started;}
  return this.audit;
 }
}
