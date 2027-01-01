/** National Library exterior granite stairs: authenticated material scope.
 * Replaces ONLY the existing stairStone material's three image maps using
 * a licensed photographed stone scan, no new geometry, lights or shader taps.
 * Full and authored-distance objects share one original material; restoration
 * returns exact original texture references and scalar values. */
import * as T from 'three';
import {ktx2Twin} from './ktx2Textures';
const expected={position:'dbbbed318198eeb17a292bd1ad63f250537aa3862ad25235179e1e664e5342f2',normal:'a60612397e0c45897b62cb788b34e1091a8a9275c4967a08b9d052ca774fca59',uv:'9b8fc94b682d73580de0b65b1218ae7bd61c5eb4a217a6f1dede5de0ef2f9ef5',index:'e373b5ebcb41aa2a60be50031d70322dad841d8d808dbd7f378d75169f59fc24'};
const maps={
 low:{color:[1024,440325,'98ba92057017750daa4038db0311dd842cdd9e91353612d0af1a989fa62c0361'],normal:[1024,317729,'7ac0fcab631dd46b38f2fb44adc7aae122538432690d576ea1d6053fd7b76077'],rough:[512,17374,'45416f7cb2652017b9844f4de2772461fb7df92740e2231d169f084e4942ee8b']},
 high:{color:[2048,1879695,'4f455b32f05df5924f6711dff115ab2893129095d66671b633b4da3987467865'],normal:[2048,1442670,'53b2aa41b8aa171c9110d834b509ba4d9b34b2bfa182598fe2a4b11ff9b99120'],rough:[1024,102512,'2da2669221055fbeba454588e7b7dea0747a9a4b2485c429d96c183da2cd1aaa']}
} as const;
type Role='color'|'normal'|'rough';
type Bundle=Record<Role,T.Texture>;
type GraphicsEpoch=Pick<T.WebGLRenderer,'properties'|'getContext'>;
const roles=['color','normal','rough'] as const;
const ratio=2.3/1.8; // Original baked box-face UV in exactly 2.3m, scan width 1.8m.
async function digest(data:ArrayBuffer|ArrayBufferView){const bytes=data instanceof ArrayBuffer?new Uint8Array(data):new Uint8Array(data.buffer,data.byteOffset,data.byteLength).slice();return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');}
async function verifyGeometry(g:T.BufferGeometry){
 for(const key of ['position','normal','uv'] as const){const a=g.getAttribute(key);if(!(a instanceof T.BufferAttribute)||a.normalized||a.count!==1752||a.itemSize!==(key==='uv'?2:3)||!(a.array instanceof Float32Array)||await digest(a.array)!==expected[key])return false;}
 return !!g.index&&g.index.count===2628&&await digest(Uint32Array.from(g.index.array))===expected.index;
}
function disposeTexture(t:T.Texture){t.dispose();const im=t.image as any;if(typeof im?.close==='function')im.close();}
async function decode(bytes:ArrayBuffer):Promise<ImageBitmap|HTMLImageElement>{
 const blob=new Blob([bytes],{type:'image/jpeg'});
 if(typeof createImageBitmap==='function'){try{return await createImageBitmap(blob,{imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none'});}catch{/* HTMLImageElement fallback on older WebView */}}
 const url=URL.createObjectURL(blob);try{const im=new Image();im.decoding='async';await new Promise<void>((ok,fail)=>{im.onload=()=>ok();im.onerror=()=>fail(Error('JPEG decode'));im.src=url;});return im;}finally{URL.revokeObjectURL(url);}
}
export class LibraryStairPBR{
 private targets:T.Mesh[]=[]; private material:T.MeshStandardMaterial|null=null;
 private original:{map:T.Texture|null,normalMap:T.Texture|null,roughnessMap:T.Texture|null,metalnessMap:T.Texture|null,normalScale:T.Vector2,roughness:number,metalness:number}|null=null;
 private bundle:Bundle|null=null;private pending:Promise<Bundle|null>|null=null;private desired=false;private enabled=false;private reason='not checked';private signatureVerified=false;private bundleEpoch:unknown=null;private staleBundleRetained=false;
 private constructor(private readonly base:string,private readonly profile:'low'|'high',private readonly aniso:number,private readonly graphics?:GraphicsEpoch){}
 static async prepare(full:T.Group|null,distance:T.Group|null,base:string,high:boolean,aniso:number,graphics?:GraphicsEpoch){
  const state=new LibraryStairPBR(base,high?'high':'low',aniso,graphics);
  if(!full||!globalThis.crypto?.subtle){state.reason='source/verification unavailable: original retained';return state;}
  try{
   const f=full.getObjectByName('national_library_stairStone');
   if(!(f instanceof T.Mesh)||!(f.material instanceof T.MeshStandardMaterial)||f.material.name!=='stairStone'||f.material.transparent||f.material.alphaTest||f.material.metalness!==0||!f.material.map||!f.material.normalMap||!f.material.roughnessMap||!await verifyGeometry(f.geometry))throw Error('accepted full stairStone mismatch');
   const set=[f];
   if(distance){const d=distance.getObjectByName('national_library_stairStone');if(!(d instanceof T.Mesh)||d.material!==f.material||!await verifyGeometry(d.geometry))throw Error('accepted distance stairStone/material-sharing mismatch');set.push(d);}
   // No broad material names; ensure this object is not shared with unrelated meshes.
   for(const group of [full,distance])group?.traverse(o=>{if(o instanceof T.Mesh&&(Array.isArray(o.material)?o.material.includes(f.material):o.material===f.material)&&!set.includes(o))throw Error('stairStone material unexpectedly shared');});
   const m=f.material;state.targets=set;state.material=m;
   state.original={map:m.map,normalMap:m.normalMap,roughnessMap:m.roughnessMap,metalnessMap:m.metalnessMap,normalScale:m.normalScale.clone(),roughness:m.roughness,metalness:m.metalness};
   state.signatureVerified=true;state.reason='ready (exact original material and geometry signatures)';
  }catch(e){state.reason=String(e)+'; original retained';}
  return state;
 }
 private async load():Promise<Bundle|null>{
  const out:Partial<Bundle>={};
  // Serial/atomic preparation avoids overlapping peak RGBA image allocations
  // and prevents partial replacement on corrupt/missing files.
  try{
   for(const role of roles){
    const [size,byteCount,sha]=maps[this.profile][role],url=this.base+'textures/library_stair_granite03/'+this.profile+'/'+role+'.jpg';
    const twin=await ktx2Twin('textures/library_stair_granite03/'+this.profile+'/'+role+'.jpg',sha);
    const setup=(tex:T.Texture)=>{tex.name='libraryGranite03-'+role;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(ratio,ratio);tex.flipY=false;tex.colorSpace=role==='color'?T.SRGBColorSpace:T.NoColorSpace;tex.generateMipmaps=!twin;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.anisotropy=this.aniso;tex.needsUpdate=true;out[role]=tex;};
    if(twin){setup(twin);continue;}
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),12000);
    let bytes:ArrayBuffer;
    try{const response=await fetch(url,{signal:abort.signal});if(!response.ok)throw Error('map status '+response.status);bytes=await response.arrayBuffer();}finally{clearTimeout(timer);}
    if(bytes.byteLength!==byteCount||await digest(bytes)!==sha)throw Error('map checksum mismatch '+role);
    const image=await decode(bytes);
    if(image.width!==size||image.height!==size){if('close' in image)image.close();throw Error('map dimensions mismatch '+role);}
    setup(new T.Texture(image));
   }
   return out as Bundle;
  }catch(e){for(const t of Object.values(out))if(t)disposeTexture(t);this.reason='map load failed: '+String(e);return null;}
 }
 private restore(){
  const m=this.material,o=this.original;if(m&&o&&this.enabled){m.map=o.map;m.normalMap=o.normalMap;m.roughnessMap=o.roughnessMap;m.metalnessMap=o.metalnessMap;m.normalScale.copy(o.normalScale);m.roughness=o.roughness;m.metalness=o.metalness;m.needsUpdate=true;}
  this.enabled=false;
  if(this.bundle){
   // Three r188 creates new WebGLTextures/properties on context restoration,
   // without detaching old Texture 'dispose' listeners. Never dispatch dispose
   // on a texture which may carry stale old-epoch GL handles.
   const unsafe=this.staleBundleRetained||!!this.graphics&&(this.graphics.getContext().isContextLost()||this.graphics.properties!==this.bundleEpoch);
   if(unsafe){this.staleBundleRetained=true;}
   else{for(const t of Object.values(this.bundle))disposeTexture(t);this.bundle=null;this.bundleEpoch=null;}
  }
 }
 private activate(b:Bundle){
  // Keep original allocation epoch when reusing a stale bundle; it is never
  // explicitly disposed after context loss. One bounded cache only.
  if(!this.bundle){this.bundle=b;this.bundleEpoch=this.graphics?.properties??null;this.staleBundleRetained=false;}
  const m=this.material!;m.map=b.color;m.normalMap=b.normal;m.roughnessMap=b.rough;
  m.metalnessMap=null;m.metalness=0;m.roughness=1;const strength=this.profile==='high'?.8:.65;
  // GLTFLoader flips Y on derivative tangent meshes. Preserve that existing
  // coordinate convention for the new OpenGL normal texture (flipY=false).
  m.normalScale.set(Math.sign(this.original!.normalScale.x||1)*strength,Math.sign(this.original!.normalScale.y||1)*strength);
  m.needsUpdate=true;this.enabled=true;this.reason='active: verified three CC0 scan maps'+(this.staleBundleRetained?' (context-restored retained bundle)':'');
 }
 async set(on:boolean){
  this.desired=!!on;
  if(!on){this.restore();if(this.signatureVerified)this.reason=this.staleBundleRetained?'original restored; one decoded bundle retained to avoid stale GL dispose listener':'ready: restored original texture references';return false;}
  if(!this.material||!this.original||!this.signatureVerified)return false;
  if(this.targets.some(o=>o.material!==this.material)){this.reason='target material changed externally; original retained';return false;}
  if(this.enabled)return true;
  if(this.bundle){this.activate(this.bundle);return true;}
  // One transition owns all newly decoded images. Toggle-off during a fetch
  // is honored before assignment; textures never attached to a material have
  // no renderer dispose callbacks, so they may be released safely.
  if(!this.pending)this.pending=(async()=>{
   const b=await this.load();if(!b)return null;
   if(!this.desired||this.targets.some(o=>o.material!==this.material)){
    for(const t of Object.values(b))disposeTexture(t);this.reason='original retained (toggle or external change during load)';return null;
   }
   this.activate(b);return b;
  })().finally(()=>{this.pending=null;});
  await this.pending;return this.enabled&&this.desired;
 }
 get info(){const m=this.material,o=this.original,p=maps[this.profile],active=this.enabled?this.bundle:null, gpu=Math.round(roles.reduce((sum,k)=>sum+p[k][0]**2*4*4/3,0));return{enabled:this.enabled,desired:this.desired,reason:this.reason,profile:this.profile,source:'Poly Haven granite_tile_03 (CC0)',physicalScanM:1.8,sourceUvM:2.3,repeatFactor:ratio,verifiedGeometry:this.signatureVerified,affectedMeshes:this.targets.length,sharedMaterial:this.targets.every(v=>v.material===m),originalMaterialObjectPreserved:!!m&&this.targets.every(v=>v.material===m),sourceTexturesRestored:!!o&&!!m&&m.map===o.map&&m.normalMap===o.normalMap&&m.roughnessMap===o.roughnessMap&&m.metalnessMap===o.metalnessMap,extraGpuBytesEstimatedRGBA8Mips:this.bundle?gpu:0,staleContextBundleRetained:this.staleBundleRetained,disabledRetainedTextureCount:!this.enabled&&this.bundle?3:0,disabledRetainedRGBA8MipsEstimate:!this.enabled&&this.bundle?gpu:0,requestedTextureBytes:roles.reduce((sum,k)=>sum+p[k][1],0),activeTextures:active?roles.map(k=>({role:k,uuid:active[k].uuid,width:(active[k].image as {width:number}).width,height:(active[k].image as {height:number}).height,colorSpace:active[k].colorSpace,flipY:active[k].flipY,repeat:active[k].repeat.toArray()})):[],normalScale:m?.normalScale.toArray(),metalness:m?.metalness,roughness:m?.roughness,extraDrawCalls:0,geometryChanged:false};}
}
