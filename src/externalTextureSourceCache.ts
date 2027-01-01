/**
 * Experimental exact external image-source sharing — no image resampling.
 * Material Texture objects intentionally stay independent. Three WebGLTextures
 * caches uploads by Source and compatible sampler/format/colorSpace key,
 * not by transform. Only use immutable source assets with this cache.
 */
import * as T from 'three';
type Entry={source:T.Texture['source']|null,waiting:T.Texture[],failed:boolean};
export class ExternalTextureSourceCache {
 private entries=new Map<string,Entry>();
 private requests=0;private loads=0;private reused=0;private failures=0;private consumers:T.Texture[]=[];
 constructor(private loader:T.TextureLoader){}
 load(url:string,semantic:string){
  this.requests++;
  // Same path and role only; every material keeps its own sampler and UV
  // fields. Three will make distinct GPU allocations when samplers disagree.
  const key=url+'|'+semantic;
  const consumer=new T.Texture();this.consumers.push(consumer);
  const old=this.entries.get(key);
  const adopt=(t:T.Texture,s:T.Texture['source'])=>{t.source=s;t.needsUpdate=true;};
  if(old&&!old.failed){
   this.reused++;
   if(old.source)adopt(consumer,old.source);else old.waiting.push(consumer);
   return consumer;
  }
  const entry:Entry={source:null,waiting:[consumer],failed:false};
  this.entries.set(key,entry);this.loads++;
  this.loader.load(url,master=>{
   entry.source=master.source;
   for(const t of entry.waiting)adopt(t,master.source);
   entry.waiting.length=0;
  },undefined,()=>{
   entry.failed=true;this.failures++;this.entries.delete(key);
   // If shared loading fails, retry each original image independently. Preserve
   // each material's existing texture object and its configured sampler.
   for(const t of entry.waiting)this.loader.load(url,master=>adopt(t,master.source));
   entry.waiting.length=0;
  });
  return consumer;
 }
 get stats(){
  const ready=this.consumers.filter(t=>!!(t.image as any)?.width&&!!(t.image as any)?.height);
  const sources=new Set(ready.map(t=>t.source.uuid));
  // Mirrors installed Three r188 WebGLTextures.getTextureCacheKey, including
  // format and sampler flags. UV repeat/offset/rotation are per-use uniforms.
  const keys=new Set(ready.map(t=>[t.source.uuid,t.wrapS,t.wrapT,(t as any).wrapR||0,t.magFilter,t.minFilter,t.anisotropy,t.internalFormat,t.format,t.type,t.generateMipmaps,t.mipmapsAutoUpdate,t.premultiplyAlpha,t.flipY,t.unpackAlignment,t.colorSpace].join('|')));
  return {requests:this.requests,sourceLoadAttempts:this.loads,duplicateRequestsReused:this.reused,sourceEntries:this.entries.size,readySources:sources.size,readyTextureObjects:ready.length,compatibleUniqueGLImageKeys:keys.size,potentialAvoidedDuplicateUploads:ready.length-keys.size,failures:this.failures,diagnostic:'actual Texture.Source identity + compatible sampler cache key; not measured driver residency'};
 }
}
