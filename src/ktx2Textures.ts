/**
 * Stage 34 GPU-compressed twins of the map textures (ASTC / ETC2 on phones, BC on desktop).
 * Source JPG/PNG/GLB files are never modified: a twin is addressed by source path or GLB image index,
 * its name carries the SHA-256 prefix of the source image, and every miss falls back to the original.
 */
import * as T from 'three';
import type {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {sharedKtx2} from './sharedKtx2';
type Entry=[name:string,width:number,height:number,bytes:number];
let files:Record<string,Entry>={},active=false,dir='',getLoader:(()=>ReturnType<typeof sharedKtx2>)|null=null;
const cache=new Map<string,Promise<T.CompressedTexture>>(),ready=new Map<string,T.CompressedTexture>();
export const ktx2Audit={enabled:false,reason:'disabled',twins:0,uses:0,fallbacks:0,gpuBytes:0,rgba8Bytes:0};
const mip=(w:number,h:number)=>Math.round(w*h*4/3);
function fetchTwin(e:Entry){let p=cache.get(e[0]);if(!p){p=getLoader!().loadAsync(dir+e[0]+'.ktx2').then(t=>{const c=t as T.CompressedTexture;if(!c.isCompressedTexture||c.image.width!==e[1]||c.image.height!==e[2]){c.dispose();throw Error('unexpected twin '+e[0]);}
  c.generateMipmaps=false;c.userData.twin=e[0];ktx2Audit.twins++;ktx2Audit.gpuBytes+=c.mipmaps.reduce((n,m)=>n+(m.data as Uint8Array).byteLength,0);ktx2Audit.rgba8Bytes+=mip(e[1],e[2])*4;ready.set(e[0],c);return c;});p.catch(()=>{ktx2Audit.fallbacks++;});cache.set(e[0],p);}return p;}
export async function prepareKtx2Twins(base:string,renderer:T.WebGLRenderer,enabled:boolean){if(!enabled)return;
 const has=['WEBGL_compressed_texture_astc','WEBGL_compressed_texture_etc','EXT_texture_compression_bptc','WEBGL_compressed_texture_s3tc'].some(x=>renderer.extensions.has(x));if(!has){ktx2Audit.reason='no GPU block compression; originals used';return;}
 try{const r=await fetch(base+'textures_ktx2/stage34/manifest.json');if(!r.ok)throw Error('manifest');const j=await r.json();if(j.schema!=='dusti-ktx2-v1')throw Error('schema');files=j.files;dir=base+'textures_ktx2/stage34/';getLoader=()=>sharedKtx2(base,renderer);active=true;ktx2Audit.enabled=true;ktx2Audit.reason='verified source prefix';}catch(e){ktx2Audit.reason='unavailable: '+String(e);}
}
/** Twin of a file below public/. Pass the expected source SHA-256 when the caller verifies its source. */
export async function ktx2Twin(path:string,sha256?:string):Promise<T.CompressedTexture|null>{const e=active?files[path]:undefined;if(!e||sha256&&!sha256.startsWith(e[0].slice(0,12)))return null;try{const t=(await fetchTwin(e)).clone();t.userData.twin=e[0];ktx2Audit.uses++;return t;}catch{return null;}}
/** Starts downloads early; afterwards readyTwin() answers synchronously. */
export async function preloadTwins(paths:string[]){if(active)await Promise.all(paths.map(p=>files[p]?fetchTwin(files[p]).catch(()=>null):null));}
export function readyTwin(path:string){const e=active?files[path]:undefined,c=e&&ready.get(e[0]);if(!c)return null;const t=c.clone();t.userData.twin=e![0];ktx2Audit.uses++;return t;}
const FILTER:Record<number,T.MagnificationTextureFilter|T.MinificationTextureFilter>={9728:T.NearestFilter,9729:T.LinearFilter,9984:T.NearestMipmapNearestFilter,9985:T.LinearMipmapNearestFilter,9986:T.NearestMipmapLinearFilter,9987:T.LinearMipmapLinearFilter},WRAP:Record<number,T.Wrapping>={33071:T.ClampToEdgeWrapping,33648:T.MirroredRepeatWrapping,10497:T.RepeatWrapping};
/** GLB images with a twin are not decoded at all; the GLB file itself stays byte-identical. */
export function withTwins(loader:GLTFLoader,url:string){if(!active)return loader;const file=url.split('/').pop()!;loader.register((parser:any)=>({name:'DUSTI_ktx2_twins',loadTexture(i:number){const j=parser.json,def=j.textures[i],e=files[file+'#'+def.source];if(def.extensions||def.source===undefined||!e)return null;const im=j.images[def.source];if(im.bufferView===undefined||j.bufferViews[im.bufferView].byteLength!==e[3])return null;
 return fetchTwin(e).then(m=>{const t=m.clone(),s=(j.samplers||[])[def.sampler]||{};t.userData.twin=e[0];t.flipY=false;t.name=def.name||im.name||'';t.magFilter=(FILTER[s.magFilter]||T.LinearFilter) as T.MagnificationTextureFilter;t.minFilter=(FILTER[s.minFilter]||T.LinearMipmapLinearFilter) as T.MinificationTextureFilter;t.wrapS=WRAP[s.wrapS]||T.RepeatWrapping;t.wrapT=WRAP[s.wrapT]||T.RepeatWrapping;t.generateMipmaps=false;parser.associations.set(t,{textures:i});ktx2Audit.uses++;return t;}).catch(()=>parser.loadTexture(i));}} as any));return loader;}
