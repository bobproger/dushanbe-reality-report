/** Optional HIGH/ULTRA photographed granite analogue for the two authored
 * mapped base material pairs only. No supplied figure/lion/arch/portico/podium
 * materials or geometry may be modified. The retained bundle is intentionally
 * never disposed after upload (context-loss safety; bounded three maps). */
import * as T from 'three';
import {ktx2Twin} from './ktx2Textures';
type Pair={mesh:T.Mesh,original:T.MeshStandardMaterial,meshName:string,materialName:string};
const specs={mapped_base_granite:{material:'granite',count:2004,indexCount:3120,position:'1d6952c3898b63150aab253b1ec4ba7ed40ed8ecdb032aa24ca7a117904299c6',normal:'17671510d1760b09d6f2f416903576f2c1d05b92867eada3865e3183f7f291b8',uv:'2b5cb33f5d782e9277bd2d0e0e4682313c185d7c324b722c86fccebcfb4d9dc8',index:'ebd5797d7b9c7e2ffe8ac9d4acb672de477d8bc5a9fa08e8b83c1e03439f9041'},mapped_base_graniteLight:{material:'graniteLight',count:1812,indexCount:2808,position:'171459dccd3fe0b2615d9abbcaaba946ee9ef32a0879fab4de9edf9b6db0a970',normal:'2e24af8e91a41e14854b387fc21e4463e6ce1dd8f25edf6c7fdc0c78981c79f5',uv:'7459a19c2fb2b7b40a01b39c4111dac88bebf739001d61fe0561cfa201f001ad',index:'0f0f9122e0ff230b490a2d1bf6e15292bc0356e645d9d09cd5688d860634e984'}} as const;
const mapSpecs={color:{path:'textures/somoni_base_scan/rose_color.jpg',size:2048,bytes:2642369,sha:'9dbcd904d002c8709ca60b3e881810ac7c5911d3796b7b98d7b9bcb56c415b9d'},normal:{path:'textures/library_stair_granite03/high/normal.jpg',size:2048,bytes:1442670,sha:'53b2aa41b8aa171c9110d834b509ba4d9b34b2bfa182598fe2a4b11ff9b99120'},rough:{path:'textures/library_stair_granite03/high/rough.jpg',size:1024,bytes:102512,sha:'2da2669221055fbeba454588e7b7dea0747a9a4b2485c429d96c183da2cd1aaa'}} as const;
type Role=keyof typeof mapSpecs;
const roles=['color','normal','rough'] as const;
const repeat=3.5/1.8;
async function sha(data:ArrayBuffer|ArrayBufferView){const b=data instanceof ArrayBuffer?new Uint8Array(data):new Uint8Array(data.buffer,data.byteOffset,data.byteLength).slice();return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');}
async function matches(p:Pair){
 const s=specs[p.meshName as keyof typeof specs];if(!s||p.materialName!==s.material||p.original.name!==s.material||p.original.transparent||p.original.alphaTest||!p.original.map||!p.original.normalMap||!p.original.roughnessMap||p.mesh.geometry.hasAttribute('tangent')||p.mesh.geometry.hasAttribute('color'))return false;
 const g=p.mesh.geometry;for(const k of ['position','normal','uv'] as const){const a=g.getAttribute(k);if(!(a instanceof T.BufferAttribute)||a.normalized||a.count!==s.count||a.itemSize!==(k==='uv'?2:3)||!(a.array instanceof Float32Array)||await sha(a.array)!==s[k])return false;}
 return !!g.index&&g.index.count===s.indexCount&&await sha(Uint32Array.from(g.index.array))===s.index;
}
async function loadMap(base:string,role:Role,anisotropy:number){
 const s=mapSpecs[role],ac=new AbortController(),timer=setTimeout(()=>ac.abort(),12000),twin=await ktx2Twin(s.path,s.sha);let bytes=new ArrayBuffer(0);
 try{if(!twin){const r=await fetch(base+s.path,{signal:ac.signal});if(!r.ok)throw Error('map status '+r.status);bytes=await r.arrayBuffer();}}finally{clearTimeout(timer);}
 if(!twin&&(bytes.byteLength!==s.bytes||await sha(bytes)!==s.sha))throw Error('map SHA/size mismatch '+role);
 const url=URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}));let tex:T.Texture|null=null;
 try{tex=twin??await new T.TextureLoader().loadAsync(url);const im=tex.image as {width:number,height:number};if(!im||im.width!==s.size||im.height!==s.size)throw Error('map dimensions '+role);tex.name='somoniBaseScan-'+role;tex.flipY=false;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(repeat,repeat);tex.colorSpace=role==='color'?T.SRGBColorSpace:T.NoColorSpace;tex.generateMipmaps=!twin;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.anisotropy=anisotropy;tex.needsUpdate=true;return tex;}catch(e){tex?.dispose();throw e;}finally{URL.revokeObjectURL(url);}
}
export class MonumentBaseScan{
 private targets:Pair[];private materials=new Map<T.Mesh,T.MeshStandardMaterial>();private textures:T.Texture[]=[];private requested=false;private enabled=false;private ready=false;private pending:Promise<boolean>|null=null;private reason:string;
 constructor(pairs:Pair[],private base:string,private aniso:number,private allow:boolean){
  this.targets=pairs.filter(p=>Object.prototype.hasOwnProperty.call(specs,p.meshName));
  this.reason=!allow?'HIGH/ULTRA only':'not prepared';
 }
 materialFor(mesh:T.Mesh){return this.enabled?this.materials.get(mesh):undefined;}
 private async prepare(){
  const out:Partial<Record<Role,T.Texture>>={};
  try{
   if(!globalThis.crypto?.subtle||this.targets.length!==2||new Set(this.targets.map(p=>p.meshName)).size!==2||!(await Promise.all(this.targets.map(matches))).every(Boolean)){this.reason='exact scoped source mismatch; original retained';return false;}
   for(const k of roles)out[k]=await loadMap(this.base,k,this.aniso);
   for(const p of this.targets){
    // Clone original, not Stage8 shader variant: use genuine scan maps directly.
    // Old stage8 procedural extra seam/color grain stays on the other 6 pairs.
    const m=p.original.clone(),light=p.meshName==='mapped_base_graniteLight';
    m.name=p.original.name+'-scan31';m.map=out.color!;m.normalMap=out.normal!;m.roughnessMap=out.rough!;m.metalnessMap=null;m.metalness=0;
    // Analogous polished/satin granite: measured scan roughness ~.9, roughness
    // scalar .48/.62 yields ~.43/.56; photo appearance approximation, not sample measurement.
    m.roughness=light?.62:.48;const strength=light?.42:.35;
    m.normalScale.set(Math.sign(p.original.normalScale.x||1)*strength,Math.sign(p.original.normalScale.y||1)*strength);
    // Linear RGB material modulation, shared real source scan (no duplicate color texture).
    m.color.setRGB(light?.86:.44,light?.85:.40,light?.85:.39);
    // Keep the prior authored panel seam layout, without layering fake mineral grain over the real scan.
    const seams=light?'p/vec2(1.06,.78)':'vec2(p.x/.94,p.y/.82)';
    m.onBeforeCompile=(shader)=>{
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vScanStonePos; varying vec3 vScanStoneNormal;').replace('#include <begin_vertex>','#include <begin_vertex>\nvScanStonePos=(modelMatrix*vec4(position,1.)).xyz; vScanStoneNormal=normalize(mat3(modelMatrix)*normal);');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
        varying vec3 vScanStonePos; varying vec3 vScanStoneNormal;
        vec2 scanStoneProject(vec3 pos,vec3 nn){vec3 n=abs(nn);if(n.y>n.x&&n.y>n.z)return pos.xz;return n.x>n.z?pos.zy:pos.xy;}
        float scanStoneJoint(float cell){float edge=min(fract(cell),1.-fract(cell));float aa=max(fwidth(cell),.0005);return (1.-smoothstep(.002,.003+aa,edge))*clamp(.025/aa,0.,1.);}
      `).replace('#include <map_fragment>',`#include <map_fragment>
        vec2 p=scanStoneProject(vScanStonePos,vScanStoneNormal);
        vec2 jointUV=${seams};
        float seam=max(scanStoneJoint(jointUV.x),scanStoneJoint(jointUV.y));
        float hashPanel=fract(sin(dot(floor(jointUV),vec2(12.9898,78.233)))*43758.5453);
        diffuseColor.rgb*=(.965+.07*hashPanel);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.74,seam*.7);
      `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+seam*.08,.27,.96);
      `);
    };
    m.customProgramCacheKey=()=> 'somoni-scan31-real-grain-seams-'+(light?'light':'granite');
    m.needsUpdate=true;this.materials.set(p.mesh,m);
   }
   this.textures=roles.map(k=>out[k]!);this.ready=true;this.reason='verified two authored base pairs; retained three scan maps';return true;
  }catch(e){
   // Failure occurs before any material assignment/upload: safe disposal.
   for(const t of Object.values(out))t?.dispose();for(const m of this.materials.values())m.dispose();this.materials.clear();this.reason='scan fail-open: '+String(e);return false;
  }
 }
 async set(on:boolean){this.requested=!!on&&this.allow;if(!this.requested){this.enabled=false;return false;}
  if(!this.ready){if(!this.pending)this.pending=this.prepare().finally(()=>{this.pending=null;});await this.pending;}
  this.enabled=this.requested&&this.ready;return this.enabled;
 }
 get info(){return{allowed:this.allow,requested:this.requested,enabled:this.enabled,ready:this.ready,reason:this.reason,affected:this.targets.map(p=>[p.meshName,p.materialName]),activeMaterialCount:this.enabled?this.materials.size:0,retainedMaps:this.textures.length,retainedMapUUIDs:this.textures.map(t=>t.uuid),gpuRGBA8MipsUpperEstimate:this.textures.length?48*1024*1024:0,physicalScanM:1.8,originalPlanarUvM:3.5,repeat,geometryChanged:false,extraDrawCalls:0,source:'Poly Haven Granite Tile03 CC0, rose recolor analogous not exact original stone'};}
}
