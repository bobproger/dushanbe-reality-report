/** Photo-observed polished black dielectric stone on Poytakht-80 (Rudaki 55/1)
 * commercial podium only. All site photos remain references; maps from Poly Haven
 * Granite Tile 03 CC0 adapted for the dark polished finish, not a scan of this building.
 * Exact existing GLB geometry, placement, UVs, indices and material object unchanged. */
import * as T from 'three';
import {ktx2Twin} from './ktx2Textures';
const ROOT='textures/poytakht_polished/',NODE='rudaki_55_1_poytakht_blackstone',MAT='blackstone';
const EXPECTED_ATTRS={position:{count:40998,sha:'15e05febc9a02c21783beced3acdf3d3162d16961714d9dd534d883e0d0b3f43'},normal:{count:40998,sha:'2e4d65d0df0b1f143697f8c4fad60bd5d213c69023530d65b4170ae4c9ae890c'},uv:{count:40998,sha:'431c084a8c1b353f4efaa02ed5327e1c6af68e083c942cb1c8ac9239a4346277'}};
const INDEX='fd16a01e78883da4912b95dbf56548ae97686217f9cffeeeb96c49e936d3fbd1';
type Kind='base'|'normal'|'arm';type Variant='low'|'high';
type MapMeta={file:string,bytes:number,sha256:string,width:number,height:number,colorSpace:string};
const MAPS:Record<Variant,Record<Kind,string>>={
 low:{base:'0fad9fe3171125e1917f196454de68e5bce65e76411274ceb16118d17cdc2ca5',normal:'48005410f87cd20cf810be9d87ab8e93e32e10b10d67006fdbc765c66ae9475f',arm:'83a92e70bd742cbb89c295d16b84b3b4120d7893142235edee6831ca6346b93a'},
 high:{base:'20c7940ff27c6ef9433e178bee746f8973157dc130e7d58d384d7dedd1cfea2b',normal:'081d0dae41f0b397eba536e23bf68045b5afde6c58ad4d90ffd35cfeb8949cf7',arm:'733e59df08c42b07cad4b2ff34c35a25be82b92958f919ab92fac8a53107c474'}
};
const REPEAT=1.65/1.802,ROTATION=Math.PI/2;
async function sha(data:ArrayBuffer|ArrayBufferView){const a=data instanceof ArrayBuffer?data:new Uint8Array(data.buffer,data.byteOffset,data.byteLength).slice().buffer;return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),x=>x.toString(16).padStart(2,'0')).join('');}
async function loadMap(meta:MapMeta,kind:Kind,variant:Variant,base:string,aniso:number){
 const res=variant==='low'?1024:2048;
 if(meta.file!==kind+'_'+variant+'.jpg'||meta.sha256!==MAPS[variant][kind]||meta.width!==res||meta.height!==res||meta.colorSpace!==(kind==='base'?'sRGB':'linear data')||!Number.isInteger(meta.bytes)||meta.bytes<1024)throw Error('map metadata mismatch '+kind);
 const twin=await ktx2Twin(ROOT+meta.file,meta.sha256);
 const bytes=twin?new ArrayBuffer(0):await fetch(base+ROOT+meta.file).then(r=>{if(!r.ok)throw Error('map unavailable '+kind);return r.arrayBuffer();});
 if(!twin&&(bytes.byteLength!==meta.bytes||await sha(bytes)!==meta.sha256))throw Error('map SHA mismatch '+kind);
 const url=URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}));let t:T.Texture|undefined;
 try{
  t=twin??await new T.TextureLoader().loadAsync(url);
  if((t.image as HTMLImageElement).width!==res||(t.image as HTMLImageElement).height!==res)throw Error('map decoded dimensions mismatch '+kind);
  t.name='Poytakht-Granite03-'+kind+'-'+variant;t.colorSpace=kind==='base'?T.SRGBColorSpace:T.NoColorSpace;t.flipY=false;t.wrapS=T.RepeatWrapping;t.wrapT=T.RepeatWrapping;t.repeat.setScalar(REPEAT);t.center.set(.5,.5);t.rotation=ROTATION;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=!twin;t.anisotropy=aniso;t.needsUpdate=true;
  return t;
 }catch(e){t?.dispose();throw e;}finally{URL.revokeObjectURL(url);}
}
type Before={map:T.Texture|null,normalMap:T.Texture|null,roughnessMap:T.Texture|null,metalnessMap:T.Texture|null,aoMap:T.Texture|null,color:T.Color,roughness:number,metalness:number,normalScale:T.Vector2,aoMapIntensity:number,envMapIntensity:number};
export class PoytakhtPBR {
 private before:Before;private enabled=false;private reason='prepared';private readonly originalGeometry:T.BufferGeometry;private readonly originalMaterial:T.MeshStandardMaterial;
 private constructor(private mesh:T.Mesh,private maps:Record<Kind,T.Texture>,private variant:Variant,private bytes:number){
  const m=mesh.material as T.MeshStandardMaterial;this.originalMaterial=m;this.originalGeometry=mesh.geometry;
  this.before={map:m.map,normalMap:m.normalMap,roughnessMap:m.roughnessMap,metalnessMap:m.metalnessMap,aoMap:m.aoMap,color:m.color.clone(),roughness:m.roughness,metalness:m.metalness,normalScale:m.normalScale.clone(),aoMapIntensity:m.aoMapIntensity,envMapIntensity:m.envMapIntensity};
 }
 static async prepare(group:T.Group|undefined,base:string,variant:Variant,enabled:boolean,anisotropy:number):Promise<PoytakhtPBR|null>{
  if(!enabled||!group||!globalThis.crypto?.subtle)return null;
  const loaded:T.Texture[]=[];
  try{
   const mesh=group.getObjectByName(NODE);
   if(!(mesh instanceof T.Mesh)||!(mesh.material instanceof T.MeshStandardMaterial)||mesh.material.name!==MAT||mesh.material.transparent||mesh.material.alphaTest||!mesh.material.map||!mesh.material.normalMap||!mesh.material.roughnessMap||mesh.geometry.index?.count!==61500||mesh.geometry.groups.length>1)throw Error('accepted podium material geometry mismatch');
   const m=mesh.material;
   // Exact attributes of accepted authored model: only this node/material may change.
   for(const [key,val] of Object.entries(EXPECTED_ATTRS)){const a=mesh.geometry.getAttribute(key);if(!a||a instanceof T.InterleavedBufferAttribute||a.count!==val.count||await sha(a.array)!==val.sha)throw Error('podium attribute mismatch '+key);}
   if(await sha(Uint32Array.from(mesh.geometry.index!.array))!==INDEX)throw Error('podium index mismatch');
   let occurrences=0;group.traverse(o=>{if(o instanceof T.Mesh&&o.material===m)occurrences++;});if(occurrences!==1)throw Error('material unexpectedly shared across multiple meshes');
   const manifest=await fetch(base+ROOT+'manifest.json').then(r=>{if(!r.ok)throw Error('manifest unavailable');return r.json();});
   if(manifest.schema!==1||manifest.asset!=='granite_tile_03'||manifest.license!=='CC0 1.0'||manifest.physicalTileRepeatM!==1.802||Math.abs(manifest.repeatFactor-REPEAT)>1e-10)throw Error('manifest mismatch');
   const meta=manifest.variants[variant] as Record<Kind,MapMeta>;if(!meta)throw Error('missing map variant');
   const maps={} as Record<Kind,T.Texture>;for(const key of ['base','normal','arm'] as Kind[]){const t=await loadMap(meta[key],key,variant,base,anisotropy);maps[key]=t;loaded.push(t);}
   const bytes=Object.values(meta).reduce((n,x)=>n+x.bytes,0);
   return new PoytakhtPBR(mesh,maps,variant,bytes);
  }catch(e){for(const t of loaded)t.dispose();console.warn('Poytakht PBR fail-open',e);return null;}
 }
 set(on:boolean){
  const m=this.originalMaterial;
  // Inspection may temporarily substitute its own visualization material. Never override that.
  // Existing runtime LOW LOD may legally substitute an index-only geometry later.
  if(on===this.enabled)return;
  if(on){
   m.map=this.maps.base;m.normalMap=this.maps.normal;m.roughnessMap=this.maps.arm;m.aoMap=this.maps.arm;m.metalnessMap=null;
   m.color.setRGB(1,1,1);m.roughness=1;m.metalness=0;// GLTFLoader r188 deliberately reverses normalScale.y on geometry without
   // tangent attributes. Keep that derivative-tangent sign convention; all new
   // maps share the same flipY=false and identical UV transform.
   const strength=this.variant==='low'?.30:.42;
   m.normalScale.set(Math.sign(this.before.normalScale.x)*strength,Math.sign(this.before.normalScale.y)*strength);m.aoMapIntensity=.25;m.envMapIntensity=1.12;
  }else{
   const b=this.before;m.map=b.map;m.normalMap=b.normalMap;m.roughnessMap=b.roughnessMap;m.metalnessMap=b.metalnessMap;m.aoMap=b.aoMap;m.color.copy(b.color);m.roughness=b.roughness;m.metalness=b.metalness;m.normalScale.copy(b.normalScale);m.aoMapIntensity=b.aoMapIntensity;m.envMapIntensity=b.envMapIntensity;
  }
  m.needsUpdate=true;this.enabled=!!on;this.reason=on?'photo-informed dark polished granite PBR':'original material restored';
 }
 get info(){const m=this.originalMaterial;return{enabled:this.enabled,reason:this.reason,variant:this.variant,affectedNode:NODE,material:MAT,textureResolution:this.variant==='low'?1024:2048,sourceRepeatM:1.802,repeat:REPEAT,rotationRadians:ROTATION,baseSRGB:true,normalLinear:true,armLinear:true,roughnessFactor:m.roughness,metalness:m.metalness,normalScale:m.normalScale.toArray(),aoIntensity:m.aoMapIntensity,assetBytes:this.bytes,estimatedAddedRGBA8MippedBytes:Math.round(3*(this.variant==='low'?1024:2048)**2*4*4/3),originalMapsRestored:!this.enabled&&m.map===this.before.map&&m.normalMap===this.before.normalMap&&m.roughnessMap===this.before.roughnessMap&&m.metalnessMap===this.before.metalnessMap&&m.aoMap===this.before.aoMap,materialObjectUnchanged:this.mesh.material===m,initialGeometryIdentity:this.mesh.geometry===this.originalGeometry,geometryChangedByThisModule:false,extraDrawCalls:0,extraTriangles:0,extraTextures:3};}
}
