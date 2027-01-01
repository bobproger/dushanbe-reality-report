/** Optional photographic road-material variant, exact road geometry retained.
 * Actual Poly Haven CC0 Asphalt07, not site survey. Nonintrusive, fail closed.
 */
import * as T from 'three';
import {ktx2Twin} from './ktx2Textures';
const PREPARED_HASHES={
  "low": {
    "color": "0808eec6a24e2111cc63a096637e194bcad0bd36a4127e7acd4276a6365215ec",
    "normal": "aab64817d497a067f0842ab6eccda88b583223cff725f0462cc4d5bc6dc2e88b",
    "rough": "436924f6c2257cbdd7ace206135fc44d011c51ca5ae2318afeca1234a7f691db"
  },
  "high": {
    "color": "35f807c15f8279eede7efd0fddd0ab704cb4afc6bf3e65d370f8ad20388e143f",
    "normal": "52cdce964db6331be06c2e5b963ff726697ddb58b9973ff02ac67baac7dda38d",
    "rough": "436924f6c2257cbdd7ace206135fc44d011c51ca5ae2318afeca1234a7f691db"
  }
};
// Exact existing Stage15 texture manifest tile so road geometry UVs remain byte-identical.
const LEGACY_TILE_M=2.049999713897705,SCAN_TILE_M=2.5,SCAN_REPEAT=LEGACY_TILE_M/SCAN_TILE_M;
type MapKind='color'|'normal'|'rough';
type Mode='low'|'high';
type Spec={file:string,sha256:string,bytes:number,width:number,height:number,colorSpace:string};
type Audit={enabled:boolean,mode?:Mode,reason:string,bytes:number,estimatedMippedRGBA8Bytes:number,texelsPerMeter?:number,source?:string,geometryTileM?:number,physicalScanTileM?:number,effectiveScaleM?:number,textureRepeat?:number,maps?:Record<string,{width:number,height:number,hash:string,colorSpace:string,anisotropy:number,repeat:number[]}>};
export async function prepareRoadScanStage20(base:string,renderer:T.WebGLRenderer,high:boolean,requested:boolean,ktxRequested:boolean,ultra=false){
 const audit:Audit={enabled:false,reason:'disabled',bytes:0,estimatedMippedRGBA8Bytes:0};
 const final=(material:T.MeshStandardMaterial|null=null)=>({material,audit});
 if(!requested)return final();
 if(ktxRequested){audit.reason='existing external KTX2 experiment active; preserve accepted materials';return final();}
 if(!globalThis.crypto?.subtle){audit.reason='secure SHA256 unavailable; preserve accepted material';return final();}
 const mode:Mode=high&&renderer.capabilities.maxTextureSize>=2048?'high':'low';
 if(renderer.capabilities.maxTextureSize<1024){audit.reason='insufficient texture dimensions; preserve accepted material';return final();}
 const maps=new Map<MapKind,T.Texture>(),controller=new AbortController(),timer=setTimeout(()=>controller.abort(),25000);
 const folder=base+'textures/stage20_asphalt07/';
 const loader=new T.TextureLoader();
 try{
  const mf=await fetch(folder+'manifest.json',{signal:controller.signal});if(!mf.ok)throw Error('local scan manifest unavailable');
  const json=await mf.json();if(json.schema!=='dusti-stage20-road-scan/1'||json.id!=='stage20_asphalt07'||json.sizeM?.[0]!==2.5||json.sizeM?.[1]!==2.5||json.license!=='CC0 1.0')throw Error('manifest identity mismatch');
  const variant=json.variants?.[mode];if(!variant)throw Error('variant absent');
  const expected=PREPARED_HASHES[mode];const kinds:MapKind[]=['color','normal','rough'];
  const report:Audit['maps']={};
  // Sequential verified local decodes; no duplicate old/new GPU textures allocated
  // when selected before pbr() creates road material.
  for(const kind of kinds){
   const spec:Spec=variant.maps?.[kind],size=mode==='high'&&kind!=='rough'?2048:1024;
   if(!spec||spec.sha256!==expected[kind]||spec.width!==size||spec.height!==size||!/^[-_.a-zA-Z0-9]+$/.test(spec.file)||spec.bytes<1||spec.bytes>10000000||spec.colorSpace!==(kind==='color'?'SRGB':'NoColorSpace'))throw Error('invalid variant metadata '+kind);
   const twin=await ktx2Twin('textures/stage20_asphalt07/'+spec.file,spec.sha256);let t:T.Texture,hash=spec.sha256,blob={size:0};
   if(twin)t=twin;else{
   const response=await fetch(folder+spec.file,{signal:controller.signal});if(!response.ok)throw Error('local scan texture unavailable '+kind);
   const source=await response.blob();blob=source;if(source.size!==spec.bytes)throw Error('byte size changed '+kind);
   hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await source.arrayBuffer()))).map(v=>v.toString(16).padStart(2,'0')).join('');
   if(hash!==expected[kind])throw Error('texture digest changed '+kind);
   const url=URL.createObjectURL(source);
   const decode=loader.loadAsync(url);let onAbort:()=>void=()=>{};
   const canceled=new Promise<never>((_,reject)=>{onAbort=()=>reject(Error('local scan timeout'));if(controller.signal.aborted)onAbort();else controller.signal.addEventListener('abort',onAbort,{once:true});});
   try{t=await Promise.race([decode,canceled]);}catch(e){decode.then(late=>late.dispose(),()=>{});throw e;}finally{controller.signal.removeEventListener('abort',onAbort);URL.revokeObjectURL(url);}
   }
   const img=t.image as {width:number,height:number}|undefined;if(img?.width!==size||img?.height!==size){t.dispose();throw Error('decoded dimensions changed '+kind);}
   t.name='stage20-asphalt07-'+mode+'-'+kind;t.colorSpace=kind==='color'?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(SCAN_REPEAT,SCAN_REPEAT);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=!twin;t.anisotropy=Math.min(ultra?16:high?8:2,renderer.capabilities.getMaxAnisotropy());maps.set(kind,t);
   audit.bytes+=blob.size;report[kind]={width:size,height:size,hash,colorSpace:t.colorSpace,anisotropy:t.anisotropy,repeat:t.repeat.toArray()};
  }
  let estimated=0;for(const t of maps.values()){let n=(t.image as {width:number}).width;while(true){estimated+=n*n*4;if(n===1)break;n=Math.max(1,n/2);}}
  if(estimated!==(mode==='low'?16777212:50331644))throw Error('unexpected map memory estimate');
  const material=new T.MeshStandardMaterial({color:0xd3d3d3,metalness:0,roughness:1,map:maps.get('color'),normalMap:maps.get('normal'),roughnessMap:maps.get('rough')});
  material.normalScale.set(.98,.98);material.userData.tile=LEGACY_TILE_M;material.name='stage20-photographic-asphalt07-'+mode;
  Object.assign(audit,{enabled:true,mode,reason:'verified local CC0 scan maps',estimatedMippedRGBA8Bytes:estimated,texelsPerMeter:variant.texelsPerMeter,source:json.source,geometryTileM:LEGACY_TILE_M,physicalScanTileM:SCAN_TILE_M,effectiveScaleM:LEGACY_TILE_M/SCAN_REPEAT,textureRepeat:SCAN_REPEAT,maps:report});
  return final(material);
 }catch(e){for(const t of maps.values())t.dispose();audit.bytes=0;audit.reason='fail-closed: '+String(e);return final();}
 finally{clearTimeout(timer);}
}
