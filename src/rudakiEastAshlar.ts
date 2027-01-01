// One photo-informed material-only sidewalk patch, OSM 592240471.
// No reference-photo pixels, road or terrain edits; fail closed with original mesh.
import * as T from 'three';
import {ktx2Twin} from './ktx2Textures';
type P=[number,number]; type Tri=P[];
type Replacement={sourceTriangleIndex:number,originalXZ:Tri,paversTriangles:Tri[],unchangedTriangles:Tri[],areaM2:number};
type TexKind='color'|'normal'|'rough'|'ao';
type TextureFile={file:string,size:number,sha256:string};
type Candidate={schema:string;roadID:number;sourceHashes:Record<string,string>;patchAreaM2:number;affectedSourceTriangles:Replacement[];uv:{originXZ:P,axisU:P,axisV:P,atlasMeters:number};material:{textures:Record<string,{nativeWidth:number,nativeHeight:number,files:Record<TexKind,TextureFile>}>}};
const ATTR=['position','normal','uv'] as const;type AttributeName=typeof ATTR[number];
const SIZES={position:3,normal:3,uv:2};
type Arrays=Record<AttributeName,number[]>;
const arrays=():Arrays=>({position:[],normal:[],uv:[]});
const signedArea=(a:P,b:P,c:P)=>(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
const area=(t:Tri)=>Math.abs(signedArea(t[0],t[1],t[2]))*.5;
const finite=(n:number)=>Number.isFinite(n);
const EPS=.00012;
function sameTri(a:Tri,b:Tri){return a.every(p=>b.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<EPS))&&b.every(p=>a.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<EPS));}
function shaBytes(a:ArrayBuffer){if(!globalThis.crypto?.subtle)throw Error('secure SHA256 unavailable');return globalThis.crypto.subtle.digest('SHA-256',a).then(v=>Array.from(new Uint8Array(v),x=>x.toString(16).padStart(2,'0')).join(''));}
async function checkedBytes(url:string,size:number|undefined,hash:string){const r=await fetch(url);if(!r.ok)throw Error('required asset missing '+url);const b=await r.arrayBuffer();if(size!==undefined&&b.byteLength!==size||!hash||await shaBytes(b)!==hash)throw Error('asset digest mismatch '+url);return b;}
function weights(p:P,t:Tri){const d=signedArea(t[0],t[1],t[2]);if(Math.abs(d)<1e-8)throw Error('degenerate original triangle');const w=[signedArea(p,t[1],t[2])/d,signedArea(t[0],p,t[2])/d,signedArea(t[0],t[1],p)/d];if(w.some(x=>!finite(x)||x<-.0001||x>1.0001))throw Error('point outside rendered parent '+w.join(','));return w;}
function geometry(values:Arrays){const g=new T.BufferGeometry();for(const k of ATTR)g.setAttribute(k,new T.Float32BufferAttribute(values[k],SIZES[k]));g.computeBoundingBox();g.computeBoundingSphere();return g;}
function append(a:Arrays,b:Arrays){for(const k of ATTR)a[k].push(...b[k]);}
function valuesOf(g:T.BufferGeometry,k:number):Arrays {const a=arrays();for(const key of ATTR){const at=g.getAttribute(key) as T.BufferAttribute;for(let v=k;v<k+3;v++)for(let c=0;c<SIZES[key];c++)a[key].push(Number(at.array[v*SIZES[key]+c]));}return a;}
function xz(v:Arrays):Tri{return [0,1,2].map(i=>[v.position[3*i],v.position[3*i+2]]);}
function interpolate(src:Arrays,w:number[],key:AttributeName,c:number){return w.reduce((s,x,i)=>s+x*src[key][i*SIZES[key]+c],0);}
function pointValues(src:Arrays,point:P,w:number[],uv:Candidate['uv'],inside:boolean){
 const p=Array.from({length:3},(_,i)=>interpolate(src,w,'position',i));
 // Preserve the actual rendered parent plane, x/z also reconstructed barycentrically.
 const snapIndex=w.findIndex(x=>Math.abs(x-1)<1e-8);if(snapIndex>=0)for(let c=0;c<3;c++)p[c]=src.position[snapIndex*3+c];
 // Reconstruct original/interpolated UV outside, new orthonormal chart inside only.
 const u=inside?[( (p[0]-uv.originXZ[0])*uv.axisU[0]+(p[2]-uv.originXZ[1])*uv.axisU[1])/uv.atlasMeters,((p[0]-uv.originXZ[0])*uv.axisV[0]+(p[2]-uv.originXZ[1])*uv.axisV[1])/uv.atlasMeters]:Array.from({length:2},(_,i)=>interpolate(src,w,'uv',i));
 const n=Array.from({length:3},(_,i)=>interpolate(src,w,'normal',i));
 return {position:p,normal:n,uv:u};
}
const maxAbs=(a:number[],b:number[])=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
/** Pure geometry transform; Node/offline testable. Only 9 matched parent triangles split. */
export function splitRudakiSidewalk(source:T.BufferGeometry,c:Candidate){
 if(source.index||source.groups.length||source.drawRange.start!==0||Object.keys(source.attributes).sort().join(',')!==[...ATTR].sort().join(','))throw Error('unexpected rendered sidewalk attribute/indices');
 const n=source.getAttribute('position').count;
 if(n%3||source.drawRange.count<n||ATTR.some(k=>{const a=source.getAttribute(k);return !(a instanceof T.BufferAttribute)||!(a.array instanceof Float32Array)||a.itemSize!==SIZES[k]||a.count!==n||a.normalized;}))throw Error('unexpected sidewalk layout');
 if(c.schema!=='Stage16 scoped author-prepared material-only pavement candidate'||c.roadID!==592240471||c.affectedSourceTriangles.length!==9||Math.abs(c.patchAreaM2-114.19402867086077)>1e-7)throw Error('unexpected patch identity');
 const uv=c.uv;if(uv.atlasMeters!==2.16||Math.abs(Math.hypot(...uv.axisU)-1)>1e-8||Math.abs(Math.hypot(...uv.axisV)-1)>1e-8||Math.abs(uv.axisU[0]*uv.axisV[0]+uv.axisU[1]*uv.axisV[1])>1e-8)throw Error('invalid metric UV axes');
 const out=arrays(),patch=arrays(),used=new Set<number>(),expectedSource=new Set(c.affectedSourceTriangles.map(r=>r.sourceTriangleIndex)), untouched:{from:number,to:number}[]=[];
 let maxPlaneError=0,maxOutsideUVError=0,maxXZError=0,maxLocalAreaError=0,patchArea=0,sourceArea=0,unchangedArea=0,normalMaxError=0,collapsedSliverAreaM2=0,collapsedSlivers=0;
 const dims={sourceTriangles:n/3,unchangedSourceTriangles:0,matchedSourceTriangles:0,patchTriangles:0,complementTriangles:0,addedTriangles:0};
 for(let k=0;k<n;k+=3){
  const src=valuesOf(source,k),t=xz(src),matches=c.affectedSourceTriangles.filter(r=>sameTri(t,r.originalXZ)); const originalArea=area(t);sourceArea+=originalArea;
  if(matches.length===0){untouched.push({from:k,to:out.position.length/3});append(out,src);dims.unchangedSourceTriangles++;unchangedArea+=originalArea;continue;}
  if(matches.length!==1||used.has(matches[0].sourceTriangleIndex)||signedArea(...t as [P,P,P])>=0)throw Error('ambiguous or non-upward source triangle');
  const r=matches[0];used.add(r.sourceTriangleIndex);let childArea=0;
  for(const inside of [false,true])for(const raw of inside?r.paversTriangles:r.unchangedTriangles){
   if(raw.length!==3||raw.some(p=>p.length!==2||p.some(x=>!finite(x))))throw Error('bad patch coordinates');
   const tr= signedArea(raw[0],raw[1],raw[2])<0?raw:[raw[0],raw[2],raw[1]];
   const child=arrays();
   for(const point of tr){
    const w=weights(point,t),val=pointValues(src,point,w,uv,inside);
    append(child,val);
   }
   // Match actual GPU Float32 storage, independent parent-plane and old UV checks.
   const fp=Array.from(new Float32Array(child.position)),fu=Array.from(new Float32Array(child.uv)),fn=Array.from(new Float32Array(child.normal));
   const ft=xz({position:fp,normal:fn,uv:fu}),a=area(ft);
   if(a<=1e-9||signedArea(ft[0],ft[1],ft[2])>=0){if(a<1e-8&&area(raw)<1e-5&&ft.some((p,i)=>ft.some((q,j)=>j!==i&&p[0]===q[0]&&p[1]===q[1]))){collapsedSliverAreaM2+=area(raw);collapsedSlivers++;continue;}throw Error('degenerate split triangle '+JSON.stringify({i:r.sourceTriangleIndex,inside,raw,ft,a,areaRaw:area(raw)}));}
   childArea+=a;
   for(let j=0;j<3;j++){
    const w=weights(ft[j],t),v=pointValues(src,ft[j],w,uv,inside);
    maxPlaneError=Math.max(maxPlaneError,Math.abs(fp[j*3+1]-v.position[1]));
    maxXZError=Math.max(maxXZError,Math.hypot(ft[j][0]-tr[j][0],ft[j][1]-tr[j][1]));
    if(!inside)maxOutsideUVError=Math.max(maxOutsideUVError,maxAbs(fu.slice(j*2,j*2+2),v.uv));
    normalMaxError=Math.max(normalMaxError,maxAbs(fn.slice(j*3,j*3+3),v.normal));
   }
   if(inside){append(patch,child);dims.patchTriangles++;patchArea+=a;}else{append(out,child);dims.complementTriangles++;unchangedArea+=a;}
  }
  maxLocalAreaError=Math.max(maxLocalAreaError,Math.abs(childArea-originalArea));
 }
 dims.matchedSourceTriangles=used.size;dims.addedTriangles=dims.unchangedSourceTriangles+dims.complementTriangles+dims.patchTriangles-dims.sourceTriangles;
 if(used.size!==9||[...expectedSource].some(i=>!used.has(i)))throw Error('all 9 original rendered triangles not matched');
 const areaError=Math.abs(sourceArea-patchArea-unchangedArea);
 if(areaError>.004||maxLocalAreaError>.001||Math.abs(patchArea-c.patchAreaM2)>.003||maxPlaneError>5e-5||maxOutsideUVError>3e-5||maxXZError>5e-5||normalMaxError>3e-5)throw Error('split precision/coverage invariant '+JSON.stringify({areaError,maxLocalAreaError,patchArea,maxPlaneError,maxOutsideUVError,maxXZError,normalMaxError}));
 const remaining=geometry(out),newGeometry=geometry(patch);
 // Every wholly unaffected triangle compared byte-for-byte (including normals & UV).
 let unchangedValues=0;
 for(const rec of untouched)for(const key of ATTR){const a=source.getAttribute(key).array,b=remaining.getAttribute(key).array,sz=SIZES[key];for(let j=0;j<3*sz;j++){if(!Object.is(a[rec.from*sz+j],b[rec.to*sz+j])){remaining.dispose();newGeometry.dispose();throw Error('unaffected primitive modified');}unchangedValues++;}}
 return {remaining,newGeometry,audit:{...dims,sourceArea,patchArea,unchangedArea,areaError,maxLocalAreaError,maxPlaneError,maxOutsideUVError,maxXZError,normalMaxError,collapsedSlivers,collapsedSliverAreaM2,unchangedValues,exactUnchangedArrays:true,metricUV:true}};
}
async function loadCandidate(base:string):Promise<Candidate>{
 const r=await fetch(base+'geo/rudaki_east_ashlar.json');if(!r.ok)throw Error('ashlar manifest missing');const c=await r.json() as Candidate;
 for(const n of ['local.json','road-surfaces.json'])await checkedBytes(base+'geo/'+n,undefined,c.sourceHashes?.[n]);
 return c;
}
async function maps(base:string,c:Candidate,dim:1024|2048,aniso:number){
 const row=c.material.textures[String(dim)];if(row?.nativeWidth!==dim||row?.nativeHeight!==dim)throw Error('texture manifest dimensions');
 const result={} as Record<TexKind,T.Texture>,dir=dim===1024?'rudaki_east_ashlar_1k':'rudaki_east_ashlar_2k';let bytes=0;
 try{for(const key of ['color','normal','rough','ao'] as TexKind[]){
  const file=row.files[key];if(file?.file!==key+'.jpg')throw Error('unexpected map name');
  const twin=await ktx2Twin('textures/'+dir+'/'+file.file,file.sha256),b=twin?new ArrayBuffer(0):await checkedBytes(base+'textures/'+dir+'/'+file.file,file.size,file.sha256);bytes+=b.byteLength;
  const url=URL.createObjectURL(new Blob([b],{type:'image/jpeg'}));
  try{const tex:T.Texture=twin??await new T.TextureLoader().loadAsync(url);result[key]=tex;
   if((tex.image as any).width!==dim||(tex.image as any).height!==dim)throw Error('decoded image size mismatch');
   tex.colorSpace=key==='color'?T.SRGBColorSpace:T.NoColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=!twin;
   tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.anisotropy=aniso;
  }finally{URL.revokeObjectURL(url);}
 }
 return {maps:result,bytes};
 }catch(e){for(const v of Object.values(result))v.dispose();throw e;}
}
export type AshlarControl={material:T.MeshStandardMaterial|null;set:(on:boolean)=>boolean;audit:()=>Record<string,unknown>};
export async function installRudakiEastAshlar(base:string,query:URLSearchParams,source:T.Mesh,high:boolean,aniso:number):Promise<AshlarControl>{
 const audit:Record<string,unknown>={enabled:false,reason:'opt-in disabled',requested:query.get('sidewalkPBR')==='1'};
 const empty:AshlarControl={material:null,set:()=>false,audit:()=>({...audit})};
 if(!audit.requested)return empty;
 let split:ReturnType<typeof splitRudakiSidewalk>|undefined,loaded:Awaited<ReturnType<typeof maps>>|undefined,material:T.MeshStandardMaterial|undefined;
 try{
  if(!(source.material instanceof T.MeshStandardMaterial)||source.castShadow||source.position.lengthSq()!==0||source.scale.distanceToSquared(new T.Vector3(1,1,1))!==0||source.quaternion.angleTo(new T.Quaternion())>0||!source.parent)throw Error('source mesh transform/material mismatch');
  const c=await loadCandidate(base);const original=source.geometry;
  split=splitRudakiSidewalk(original,c);
  // 2K explicitly opt-in on HIGH/ULTRA only: default 1K protects mobile memory.
  const dim=high&&(query.get('sidewalkPBR2k')==='1'||query.get('quality')==='ultra')?2048:1024;
  loaded=await maps(base,c,dim,aniso);
  material=source.material.clone();material.name='rudaki-east-ashlar-pbr-'+dim;material.userData={...source.material.userData,tile:c.uv.atlasMeters};
  material.color.set(0xffffff);material.map=loaded.maps.color;material.normalMap=loaded.maps.normal;material.roughnessMap=loaded.maps.rough;material.aoMap=loaded.maps.ao;material.aoMap.channel=0;
  material.roughness=1;material.metalness=0;material.normalScale.set(.75,.75);material.aoMapIntensity=.65;
  const mesh=new T.Mesh(split.newGeometry,material);mesh.name='rudaki-east-ashlar-pbr-patch';mesh.receiveShadow=source.receiveShadow;mesh.castShadow=false;mesh.visible=false;source.parent.add(mesh);
  const set=(on:boolean)=>{
   if(source.geometry!==original&&source.geometry!==split!.remaining){audit.reason='foreign source geometry; no modification';return false;}
   source.geometry=on?split!.remaining:original;mesh.visible=!!on;
   audit.enabled=!!on;audit.reason=on?'verified source plane split':'original restored';
   audit.originalGeometryRestored=source.geometry===original;
   return audit.enabled as boolean;
  };
  Object.assign(audit,split.audit,{resolution:dim,mapBytes:loaded.bytes,mapCount:4,mapMipRGBABytesEstimate:Math.round(4*dim*dim*4*4/3),tileM:c.uv.atlasMeters,sourceGeometryUUID:original.uuid,remainingGeometryUUID:split.remaining.uuid,patchGeometryUUID:split.newGeometry.uuid,textureDimensions:Object.fromEntries(Object.entries(loaded.maps).map(([k,t])=>[k,[(t.image as HTMLImageElement).width,(t.image as HTMLImageElement).height]])),oneExtraMesh:true,sourceGeometryUntouched:true});
  set(true);return {material,set,audit:()=>({...audit})};
 }catch(e){split?.remaining.dispose();split?.newGeometry.dispose();material?.dispose();if(loaded)for(const m of Object.values(loaded.maps))m.dispose();audit.reason=String(e);console.warn('Rudaki east ashlar fallback:',e);return empty;}
}
