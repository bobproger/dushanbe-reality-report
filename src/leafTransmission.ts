import * as T from 'three';
/** Small energy-limited approximation of the directional light transmitted by
 * thin real-leaf photographs. Only existing alpha-tested foliage materials,
 * only after the existing directional shadow term. No new textures/geometry,
 * no unrelated materials or alpha/depth changes. Explicit HIGH/ULTRA test. */
type Hook={mat:T.MeshStandardMaterial,before:T.MeshStandardMaterial['onBeforeCompile'],cache:T.MeshStandardMaterial['customProgramCacheKey'],oldKey:string,scale:number};
const directionalAnchor='getDirectionalLightInfo( directionalLight, directLight );';
const directAnchor='RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
export class LeafTransmission {
 private hooks:Hook[]=[];private enabled=false;private reason='prepared';
 constructor(broadleaf:T.MeshStandardMaterial[],conifers:T.MeshStandardMaterial[]){
  const source=T.ShaderChunk.lights_fragment_begin;const start=source.indexOf(directionalAnchor),end=source.indexOf(directAnchor,start);
  if(start<0||end<0||!source.slice(start,end).includes('directionalShadowMap')){this.reason='three lighting-chunk mismatch';return;}
  for(const [materials,scale] of [[broadleaf,.15],[conifers,.085]] as const){
   for(const mat of materials){
    if(!(mat instanceof T.MeshStandardMaterial)||!mat.map||mat.alphaTest<=0||mat.side!==T.DoubleSide||mat.transparent||!mat.depthWrite){this.reason='unexpected foliage material';this.hooks=[];return;}
    this.hooks.push({mat,before:mat.onBeforeCompile,cache:mat.customProgramCacheKey,oldKey:mat.customProgramCacheKey(),scale});
   }
  }
 }
 set(on:boolean){
  if(this.reason!=='prepared'||this.enabled===!!on)return;
  this.enabled=!!on;
  for(const h of this.hooks){
   if(on){
    h.mat.onBeforeCompile=function(shader,renderer){
     h.before.call(this,shader,renderer);
     const src=T.ShaderChunk.lights_fragment_begin,start=src.indexOf(directionalAnchor),e=src.indexOf(directAnchor,start);
     if(start<0||e<0||!shader.fragmentShader.includes('#include <lights_fragment_begin>'))return;
     // Directional light has already been attenuated by existing opaque shadow.
     // Backface-only energy capped with a plausible thin-leaf transmittance.
     const insertion='\n  reflectedLight.directDiffuse += directLight.color * material.diffuseColor * RECIPROCAL_PI * '+h.scale.toFixed(3)+' * max(0.0, -dot(geometryNormal,directLight.direction)) * (0.65 + 0.35 * max(0.0, dot(geometryViewDir,-directLight.direction)));\n';
     const at=e+directAnchor.length;
     shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',src.slice(0,at)+insertion+src.slice(at));
    };
    h.mat.customProgramCacheKey=()=>h.oldKey+':dusti-leaf-transmission-v1-'+h.scale;
   }else{h.mat.onBeforeCompile=h.before;h.mat.customProgramCacheKey=h.cache;}
   h.mat.needsUpdate=true;
  }
 }
 get info(){return{enabled:this.enabled,reason:this.reason,materialCount:this.hooks.length,model:'shadowed back-light diffuse approximation, not measured botanical optical value',extraDrawCalls:0,extraTextures:0};}
}
