import * as T from 'three';
export type GroundAOResult={enabled:boolean;texture:T.DataTexture|null;strength:number;bytes:number;materials:number;edgeWear:boolean;reason:string;atlas:string};
/** Static geographically anchored contact estimate. Never changes geometry/source maps. */
export async function installGroundAO(base:string,high:boolean,query:URLSearchParams,materials:T.MeshStandardMaterial[],roads:T.MeshStandardMaterial[],atlasFile="geo/ground_contact_ao.rg8"):Promise<GroundAOResult>{
 const result:GroundAOResult={enabled:false,texture:null,strength:high?.24:1,bytes:0,materials:0,edgeWear:false,reason:'fallback',atlas:atlasFile};
 // LOW default, HIGH opt-in subtle only. Explicit off preserves the original mesh/shaders.
 if(query.get('groundAO')==='0'||high&&query.get('groundAO')!=='1'){result.reason='disabled';return result;}
 try{
  const N=1024,b=await fetch(base+atlasFile).then(r=>{if(!r.ok)throw Error('atlas missing');return r.arrayBuffer();});
  if(b.byteLength!==N*N*2)throw Error('atlas dimensions mismatch');
  const texture=new T.DataTexture(new Uint8Array(b),N,N,T.RGFormat,T.UnsignedByteType);
  texture.name='baked-geographic-contact-rg8';texture.colorSpace=T.NoColorSpace;texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.unpackAlignment=1;texture.needsUpdate=true;
  const roadSet=new Set(roads);
  for(const m of new Set(materials)){
   const previous=m.onBeforeCompile.bind(m),previousCache=m.customProgramCacheKey.bind(m);
   const key=previousCache(),isRoad=roadSet.has(m),wear=isRoad&&query.get('edgeWear')!=='0';
   const strength=result.strength.toFixed(2);
   m.onBeforeCompile=(shader,renderer)=>{
    previous(shader,renderer);shader.uniforms.uGeoContactAtlas={value:texture};
    shader.vertexShader='varying vec2 vGeoContactUV;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vGeoContactUV = (modelMatrix * vec4(transformed, 1.0)).xz * .002 + vec2(.5);');
    shader.fragmentShader='uniform sampler2D uGeoContactAtlas; varying vec2 vGeoContactUV;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n vec2 geoContact=texture2D(uGeoContactAtlas,vGeoContactUV).rg; float geoAO=mix(1.0,geoContact.r,'+strength+'); diffuseColor.rgb *= mix(1.0,geoAO,.48);'+(wear?'\n diffuseColor.rgb *= mix(vec3(1.0),vec3(1.08,1.045,.98),geoContact.g*.55*'+strength+');':''));
    shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>','#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= mix(1.0,geoAO,.85); reflectedLight.indirectSpecular *= mix(1.0,geoAO,.40);');
    if(wear)shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=min(1.0,roughnessFactor+geoContact.g*.055*'+strength+');');
   };
   m.customProgramCacheKey=()=>key+':geo-contact-v1:'+strength+':'+wear;
   m.needsUpdate=true;result.materials++;if(wear)result.edgeWear=true;
  }
  result.enabled=true;result.texture=texture;result.bytes=b.byteLength;result.reason='loaded';
  return result;
 }catch(e){console.warn('Geographic AO atlas fallback to original contact mesh',e);result.reason='load-failed';return result;}
}
