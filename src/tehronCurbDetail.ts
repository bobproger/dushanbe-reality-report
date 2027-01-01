import * as T from 'three';
/** Paint is still the accepted vertex colors; no new survey features or geometry.
 * Two taps of existing CC0 concrete maps, a seamless mirrored interior patch
 * avoids painting the original paving-joint pattern onto the curb.
 * Projection adapts to vertical and horizontal facets; uses derivative TBN. */
const SOURCE='https://polyhaven.com/a/concrete_pavement_02';
const PREAMBLE=`
varying vec3 vDustiCurbWorld;
uniform sampler2D uDustiCurbNormal;
uniform sampler2D uDustiCurbRough;
vec2 dustiCurbUV(){
  vec3 n=abs(normalize(vNormal)*mat3(viewMatrix));
  // World metres, not a baked screen-space or mesh-UV overlay.
  return n.y > max(n.x,n.z) ? vec2(vDustiCurbWorld.x,-vDustiCurbWorld.z)
    : (n.x > n.z ? vDustiCurbWorld.zy : vDustiCurbWorld.xy);
}
vec2 dustiCurbMirror(vec2 metricUV,out vec2 direction){
  // The existing 1.8m scan is divided into 6 by 6 paving tiles.
  // Sample ONLY a 0.216m interior area of tile 3, leaving margins around joints.
  vec2 p=mod(metricUV/0.216,2.0);
  direction=1.0-2.0*step(vec2(1.0),p);
  return vec2(0.356)+0.12*(1.0-abs(p-1.0));
}
mat3 dustiCurbFrame(vec3 n,vec2 uv){
  vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);
  vec2 s0=dFdx(uv),s1=dFdy(uv);
  vec3 p1=cross(q1,n),p0=cross(n,q0);
  vec3 t=p1*s0.x+p0*s1.x;
  vec3 b=p1*s0.y+p0*s1.y;
  float d=max(dot(t,t),dot(b,b));
  float k=d>1e-18?inversesqrt(d):0.0;
  return mat3(t*k,b*k,n);
}
`;
const ROUGH=`
vec2 dustiCurbMetric=dustiCurbUV();
vec2 dustiCurbDirection;
vec2 dustiCurbSample=dustiCurbMirror(dustiCurbMetric,dustiCurbDirection);
vec2 dustiCurbDx=dFdx(dustiCurbMetric)*dustiCurbDirection/1.8;
vec2 dustiCurbDy=dFdy(dustiCurbMetric)*dustiCurbDirection/1.8;
float dustiCurbRoughSample=textureGrad(uDustiCurbRough,dustiCurbSample,dustiCurbDx,dustiCurbDy).g;
roughnessFactor *= mix(0.92,1.04,dustiCurbRoughSample);
`;
const NORMAL=`
vec3 dustiCurbNormal=textureGrad(uDustiCurbNormal,dustiCurbSample,dustiCurbDx,dustiCurbDy).xyz*2.0-1.0;
vec2 dustiCurbInterior=(dustiCurbSample-0.356)/0.12;
// Reflected heights are continuous but the reflected slope reverses at tile boundaries.
// Taper only the mirrored-axis slope over the last ~8mm to avoid a false seam.
vec2 dustiCurbEdge=smoothstep(vec2(0.0),vec2(0.04),min(dustiCurbInterior,1.0-dustiCurbInterior));
dustiCurbNormal.xy*=0.24*dustiCurbDirection*dustiCurbEdge;
mat3 dustiCurbTBN=dustiCurbFrame(normal,dustiCurbMetric);
#ifdef DOUBLE_SIDED
dustiCurbTBN[0]*=faceDirection;
dustiCurbTBN[1]*=faceDirection;
#endif
normal=normalize(dustiCurbTBN*dustiCurbNormal);
`;
export class TehronCurbDetail{
 private readonly mat:T.MeshStandardMaterial|null;
 private readonly normal:T.Texture|null;
 private readonly rough:T.Texture|null;
 private readonly before:T.MeshStandardMaterial['onBeforeCompile']|undefined;
 private readonly cache:T.MeshStandardMaterial['customProgramCacheKey']|undefined;
 private readonly oldKey:string;
 private enabled=false;
 private reason='prepared';
 private compileCount=0;
 private lastCompileOK=false;
 constructor(mesh:T.Mesh|null,source:T.MeshStandardMaterial,eligible:boolean){
  const m=mesh?.material;this.mat=m instanceof T.MeshStandardMaterial?m:null;
  this.normal=source.normalMap;this.rough=source.roughnessMap;this.before=this.mat?.onBeforeCompile;this.cache=this.mat?.customProgramCacheKey;this.oldKey=this.mat?.customProgramCacheKey()??'';
  if(!eligible){this.reason='HIGH/ULTRA preview only';return;}
  if(!this.mat||!this.mat.vertexColors||this.mat.map||this.mat.normalMap||this.mat.roughnessMap||this.mat.transparent||this.mat.side!==T.DoubleSide||!mesh?.geometry.getAttribute('color')||mesh.geometry.getAttribute('uv')||!mesh.geometry.getAttribute('normal')){this.reason='unexpected colored curb material/geometry';return;}
  if(!this.normal||!this.rough||this.normal instanceof T.CompressedTexture||this.rough instanceof T.CompressedTexture||this.normal.colorSpace!==T.NoColorSpace||this.rough.colorSpace!==T.NoColorSpace){this.reason='original shared concrete scan maps unavailable or compressed; kept original';return;}
 }
 set(on:boolean){
  if(this.reason!=='prepared'||!this.mat||this.enabled===!!on)return this.enabled;
  this.enabled=!!on;
  const self=this,mat=this.mat;
  if(on){
   mat.onBeforeCompile=function(shader,renderer){
    self.before?.call(this,shader,renderer);
    const vs='#include <project_vertex>',rs='#include <roughnessmap_fragment>',ns='#include <normal_fragment_maps>';
    self.compileCount++;
    self.lastCompileOK=shader.vertexShader.includes(vs)&&shader.fragmentShader.includes(rs)&&shader.fragmentShader.includes(ns)&&shader.fragmentShader.includes('void main() {');
    if(!self.lastCompileOK)return;
    shader.uniforms.uDustiCurbNormal={value:self.normal!};
    shader.uniforms.uDustiCurbRough={value:self.rough!};
    shader.vertexShader='varying vec3 vDustiCurbWorld;\n'+shader.vertexShader.replace(vs,vs+'\nvDustiCurbWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
    shader.fragmentShader=shader.fragmentShader.replace('void main() {',PREAMBLE+'\nvoid main() {').replace(rs,rs+ROUGH).replace(ns,ns+NORMAL);
   };
   mat.customProgramCacheKey=()=>this.oldKey+':tehron-concrete-micro-v1';
  }else{mat.onBeforeCompile=this.before!;mat.customProgramCacheKey=this.cache!;}
  mat.needsUpdate=true;return this.enabled;
 }
 get info(){return{enabled:this.enabled,reason:this.reason,compileCount:this.compileCount,lastCompileOK:this.lastCompileOK,source:SOURCE,license:'CC0',author:'Charlotte Baglioni',physicalSourceMeters:1.8,interiorSampleMeters:.216,normalScale:.24,roughnessMultiplier:[.92,1.04],projection:'world metric facet planes; derivative TBN; explicit gradients; mirrored seam-free tile interior',extraTextures:0,extraDrawCalls:0,geometryChanged:false,vertexColorChanged:false,originalGeometryUVUnchanged:true,originalHooksRestored:!this.enabled&&this.mat?.onBeforeCompile===this.before&&this.mat?.customProgramCacheKey===this.cache,sharedTextureUUIDs:{normal:this.normal?.uuid,roughness:this.rough?.uuid}};}
}
