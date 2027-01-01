/**
 * Stage 34 far-distance tiers of the landmark models. The authored tiers keep every disconnected facade part, so a tower
 * 400 m away still cost ~97k triangles. These index-only tiers prune parts smaller than the error bound and are selected by
 * projected error: a tier is used only when its bound is at most MAX_ERROR_PX internal pixels. Source vertices, materials and
 * near models are untouched; a source SHA-256 mismatch or ?remoteLod=0 keeps the former tiers.
 */
import * as T from 'three';
type Tier={offset:number,count:number,componentType:number};
type Model={url:string,sourceSha256:string,sha256:string,bytes:number,primitives:{mesh:number,primitive:number,original:number,tiers:Tier[]}[]};
export type RemoteSet={errors:number[],geometries:Map<T.Mesh,T.BufferGeometry[]>};
export const MAX_ERROR_PX=1.15,HYSTERESIS=.07;
let manifest:Promise<{errorsM:number[],models:Record<string,Model>}|null>|null=null;
export const remoteLodAudit={models:0,active:0,fallbacks:0};
export async function loadRemoteSet(base:string,id:number,sourceSha:string,parser:any,meshes:T.Mesh[]):Promise<RemoteSet|null>{
 manifest??=fetch(base+'models/lod/remote34/manifest.json').then(r=>r.ok?r.json():null).then(j=>j?.schema==='dusti-remote-lod-v1'?j:null).catch(()=>null);
 const m=await manifest,rec=m?.models[id];if(!m||!rec||rec.sourceSha256!==sourceSha)return null;
 try{const r=await fetch(base+rec.url);if(!r.ok)throw Error('status '+r.status);const bin=await r.arrayBuffer();if(bin.byteLength!==rec.bytes)throw Error('byte count');
  if(globalThis.crypto?.subtle){const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bin)),x=>x.toString(16).padStart(2,'0')).join('');if(h!==rec.sha256)throw Error('SHA mismatch');}
  const geometries=new Map<T.Mesh,T.BufferGeometry[]>();for(const mesh of meshes){const a=parser.associations.get(mesh),full=mesh.geometry,p=rec.primitives.find(v=>v.mesh===a?.meshes&&v.primitive===a?.primitives);if(!p||p.original!==full.index?.count)throw Error('primitive mismatch');
   geometries.set(mesh,p.tiers.map(t=>{const g=new T.BufferGeometry();for(const [k,v] of Object.entries(full.attributes))g.setAttribute(k,v);const n=Math.max(3,t.count);g.setIndex(new T.BufferAttribute(t.count?t.componentType===5123?new Uint16Array(bin,t.offset,t.count):new Uint32Array(bin,t.offset,t.count):new Uint16Array(n),1));if(!t.count)g.setDrawRange(0,0);g.boundingBox=full.boundingBox;g.boundingSphere=full.boundingSphere;return g;}));}
  remoteLodAudit.models++;return{errors:m.errorsM,geometries};
 }catch(e){remoteLodAudit.fallbacks++;console.warn('Remote LOD unavailable, former tiers kept',id,e);return null;}
}
/** -1 = use the normal tiers; otherwise index of the coarsest tier whose projected error stays below the limit. */
export function remoteTier(errors:number[],d:number,minDistance:number,last:number,screenHeight:number,fov:number){if(!(d>=minDistance)||!(screenHeight>0))return -1;const focal=screenHeight/(2*Math.tan(fov*Math.PI/360));let pick=-1;for(let i=0;i<errors.length;i++){const limit=MAX_ERROR_PX*(i<=last?1+HYSTERESIS:1);if(errors[i]*focal/d<=limit)pick=i;}return pick;}
