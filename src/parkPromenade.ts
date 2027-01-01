/** Actual twin-basin promenade geometry retained. Rose granite grid style visible in
 * geotagged 2015 photos and independent July 2024 view. Phase/stripe dimensions
 * are a visual estimate; no photo pixels or new ground shape. */
import * as T from 'three';
export function installRoseSlabGrid(material:T.MeshStandardMaterial,roseMap:T.Texture|undefined){
 if(!roseMap)return;
 const previous=material.onBeforeCompile.bind(material),priorKey=material.customProgramCacheKey();
 material.onBeforeCompile=(shader,renderer)=>{
  previous(shader,renderer);shader.uniforms.parkRoseMap={value:roseMap};
  shader.vertexShader='varying vec2 vParkSlabWorld;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vParkSlabWorld = (modelMatrix * vec4(transformed, 1.0)).xz;');
  shader.fragmentShader='uniform sampler2D parkRoseMap; varying vec2 vParkSlabWorld;\n'+shader.fragmentShader;
  // Align band axes with the existing surveyed-map basin edges (~north-south).
  // .18-.20m stripe width and 2.2m / 3.4m repeat are visual estimates.
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n vec2 pw=vParkSlabWorld-vec2(-152.0,-224.734);\n float px=pw.x+.00178*pw.y; float py=pw.y-.00178*pw.x;\n float dxs=abs(fract(px/2.18+.5)-.5)*2.18; float dzs=abs(fract(py/3.40+.5)-.5)*3.40;\n float antix=max(fwidth(dxs),.002); float antiz=max(fwidth(dzs),.002);\n float band=max(1.-smoothstep(.083,.102+antix,dxs),1.-smoothstep(.083,.102+antiz,dzs));\n vec3 rose=texture2D(parkRoseMap,vParkSlabWorld/2.3).rgb;\n vec3 mutedRose=mix(rose,vec3(.29,.225,.213),.30);\n diffuseColor.rgb=mix(diffuseColor.rgb,mutedRose,band*.91);');
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,max(.62,roughnessFactor*.91),band*.5);');
 };
 material.customProgramCacheKey=()=>priorKey+':park-rose-grid-v1';material.needsUpdate=true;
}
