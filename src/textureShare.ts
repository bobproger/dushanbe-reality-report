/** Only byte-identical, verified model image sources are shared. Texture objects and all
 * per-material sampler/UV/colorSpace fields stay independent; Three caches GPU upload by Source
 * and compatible format/sampler key. No re-encoding, downsampling or changing user model bytes. */
import * as T from 'three';
type Entry={sha256:string,w:number,h:number,mime:string};
export type TextureModelRecord={bytes:number,sha256:string,images:Record<string,Entry>};
export class ShareGLTFImages {
 readonly sources=new Map<string,T.Texture['source']>();
 matches=0; scanned=0; verifiedModels=0; skippedModels=0;
 async verify(bytes:ArrayBuffer,rec:TextureModelRecord|undefined){if(!rec||rec.bytes!==bytes.byteLength||!globalThis.crypto?.subtle){this.skippedModels++;return false;}try{const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(hash!==rec.sha256){this.skippedModels++;return false;}this.verifiedModels++;return true;}catch{this.skippedModels++;return false;}}
 apply(result:any, rec:TextureModelRecord){
  const parser=result.parser;if(!parser?.json?.textures||!parser.associations)return;
  const seen=new Set<T.Texture>();
  result.scene.traverse((o:any)=>{if(!o.isMesh)return;const materials=Array.isArray(o.material)?o.material:[o.material];for(const mat of materials)for(const v of Object.values(mat||{})){
   if(!(v instanceof T.Texture)||seen.has(v)||v instanceof T.CompressedTexture||v.isRenderTargetTexture||v instanceof T.DataTexture)continue;
   seen.add(v);const ref=parser.associations.get(v);if(!Number.isInteger(ref?.textures))continue;
   const t=parser.json.textures[ref.textures];if(!Number.isInteger(t?.source)||t.extensions)continue;
   const e=rec.images[String(t.source)], data=v.source?.data;
   if(!e||!data||data.width!==e.w||data.height!==e.h||!['image/png','image/jpeg','image/webp'].includes(e.mime))continue;
   this.scanned++;
   const key=[e.sha256,e.mime,e.w,e.h].join(':');
   const old=this.sources.get(key);
   if(old&&old!==v.source){v.source=old;v.needsUpdate=true;this.matches++;}
   else if(!old)this.sources.set(key,v.source);
  }});
 }
 get stats(){return {sharedSources:this.sources.size,textureObjectsExamined:this.scanned,duplicateSourcesReused:this.matches,verifiedModels:this.verifiedModels,skippedModels:this.skippedModels};}
}
