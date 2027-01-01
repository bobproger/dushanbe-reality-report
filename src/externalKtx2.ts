/**
 * Experimental offline UASTC external-map test. It cannot alter any GLB, user
 * monument, grass color/normal, or other near detail. Only decoder-verified
 * target formats may be accepted; all other cases return original JPG path.
 */
import * as T from 'three';
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js';
const APPROVED:Record<string,{original:string,ktx:string}>={
 "dusti_asphalt_aggregate/color": {
  "original": "6c0fbadd22af14c17bbf45348bbc16cbd379bd51b59ae1fb8b248c19fef3ebf6",
  "ktx": "fedb09d93b3aa75a6c08a35507cb79bcc53e1a65ea8d8e5d398b884846d302d9"
 },
 "dusti_asphalt_aggregate/rough": {
  "original": "283582edfbbbb64a152a88d0295d18a513e4f923772d633f8293c489d1f91d89",
  "ktx": "34a6d9d2bb316e5e517ff5ecc715a6d79783ca086cbda784271227b25e4a26ef"
 }
};
const BASE_KEYS=Object.keys(APPROVED);
export type KtxAudit={enabled:boolean,loaded:string[],fallback:Record<string,string>,targetFormats:Record<string,number>,estimatedMippedBytes:number,estimatedOriginalRGBA8Bytes:number,reason:string};
function mipped(bytesPerLevel0:number){let w=1024,h=1024,s=0;while(true){s+=bytesPerLevel0===16?Math.ceil(w/4)*Math.ceil(h/4)*16:w*h*4;if(w===1&&h===1)return s;w=Math.max(1,w/2);h=Math.max(1,h/2);}}
export class ExternalKtx2 {
 private maps=new Map<string,T.CompressedTexture>();
 readonly audit:KtxAudit={enabled:false,loaded:[],fallback:{},targetFormats:{},estimatedMippedBytes:0,estimatedOriginalRGBA8Bytes:0,reason:'disabled'};
 static async prepare(renderer:T.WebGLRenderer,base:string,enabled:boolean,sourceManifest?:Map<string,any>){
  const result=new ExternalKtx2();
  if(!enabled)return result;
  const support=renderer.extensions.has('WEBGL_compressed_texture_astc');
  if(!support){result.audit.reason='no qualified ASTC support, original JPGs';return result;}
  if(!globalThis.crypto?.subtle){result.audit.reason='secure hash unavailable, original JPGs';return result;}
  let loader:KTX2Loader;try{loader=new KTX2Loader().setTranscoderPath(base+'basis_stage14/').setWorkerLimit(1).detectSupport(renderer);}catch{result.audit.reason='ASTC loader initialization failed, original JPGs';return result;}
  if(!(loader as any).workerConfig?.astcSupported){try{loader.dispose();}catch{}result.audit.reason='Three rejects ASTC capability (possibly emulated), original JPGs';return result;}
  const keys:string[]=[...BASE_KEYS];
  result.audit.reason='qualified block format only';
  const accepted=new Set<number>([T.RGBA_ASTC_4x4_Format]);
  const abort=new AbortController();
  const jobs=keys.map(async key=>{
   try{
    const [id,kind]=key.split('/'),approved=APPROVED[key];
    if(sourceManifest?.get(id)?.files?.[kind]?.sha256!==approved.original){result.audit.fallback[key]='source texture manifest changed; original JPG';return;}
    const response=await fetch(base+'textures_ktx2/'+key+'.ktx2',{signal:abort.signal});
    if(!response.ok)throw Error('missing local KTX2');
    const bytes=await response.arrayBuffer();
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
    if(hash!==approved.ktx){result.audit.fallback[key]='KTX2 bytes mismatched; original JPG';return;}
    const texture=await new Promise<T.CompressedTexture>((resolve,reject)=>loader.parse(bytes,resolve,reject));
    if(!result.audit.enabled&&result.audit.reason==='timeout, original JPGs'){texture.dispose();return;}
    const t=texture as T.CompressedTexture;
    if(!t.isCompressedTexture||!accepted.has(t.format)||t.image.width!==1024||t.image.height!==1024||t.mipmaps.length!==11||t.flipY!==false){t.dispose();result.audit.fallback[key]='unsupported transcode format or unexpected texture metadata';return;}
    // Original JPGs use TextureLoader.flipY=true; data was vertically flipped
    // at encode time. Keep compressed flipY=false and identical UVs, no map
    // transform or channel swizzle. Caller retains original sampler settings.
    t.colorSpace=key.endsWith('/color')?T.SRGBColorSpace:T.NoColorSpace;
    t.generateMipmaps=false;
    result.maps.set(key,t);
    result.audit.loaded.push(key);result.audit.targetFormats[key]=t.format;
    result.audit.estimatedMippedBytes+=mipped(16);result.audit.estimatedOriginalRGBA8Bytes+=mipped(4);
   }catch(e){result.audit.fallback[key]='failed local texture/transcoder, original JPG';}
  });
  let timer:ReturnType<typeof setTimeout>;
  const completed=await Promise.race([Promise.all(jobs).then(()=>true),new Promise<false>(resolve=>{timer=setTimeout(()=>resolve(false),15000);})]);clearTimeout(timer!);
  if(!completed){abort.abort();for(const t of result.maps.values())t.dispose();result.maps.clear();result.audit.loaded=[];result.audit.targetFormats={};result.audit.estimatedMippedBytes=result.audit.estimatedOriginalRGBA8Bytes=0;result.audit.reason='timeout, original JPGs';}
  try{loader.dispose();}catch{}
  result.audit.enabled=result.maps.size>0;
  if(completed&&!result.audit.enabled)result.audit.reason='no valid qualified texture, original JPGs';
  return result;
 }
 get(id:string,kind:string){const t=this.maps.get(id+'/'+kind);return t?.clone();}
}
