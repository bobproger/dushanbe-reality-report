import * as T from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

/** 4K direct HDR panorama, no 6×2048² half-float cube conversion.
 * Keep original 1K background as a visual fallback and preserve original 1K IBL.
 * The direct sky follows the exact Three equirectUv convention and camera rotation.
 * Only an explicit ULTRA mode attempts to load this resource. */
export type UltraSkyAudit={requested:boolean,enabled:boolean,reason:string,dimensions:number[]|null,extraDrawCalls:number,estimatedGpuBytes:number};
export async function installUltraSky(scene:T.Scene,renderer:T.WebGLRenderer,base:string,requested:boolean):Promise<UltraSkyAudit>{
 const audit:UltraSkyAudit={requested,enabled:false,reason:'not-requested',dimensions:null,extraDrawCalls:0,estimatedGpuBytes:0};
 if(!requested)return audit;
 if(renderer.capabilities.maxTextureSize<4096){audit.reason='texture-size-below-4096';return audit;}
 try{
  const tex=await new HDRLoader().loadAsync(base+'textures/sky/pure_sky_4k.hdr');
  if(tex.image.width!==4096||tex.image.height!==2048){tex.dispose();audit.reason='unexpected-HDR-size';return audit;}
  // The panorama is sampled directly, not converted into a large cubemap. HDRLoader
  // already produces linear half float RGB(A). No tone mapping baked into the asset.
  tex.mapping=T.UVMapping;tex.wrapS=T.RepeatWrapping;tex.wrapT=T.ClampToEdgeWrapping;
  tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=false;tex.needsUpdate=true;
  const geometry=new T.BoxGeometry(1,1,1);geometry.deleteAttribute('normal');geometry.deleteAttribute('uv');
  const material=new T.ShaderMaterial({name:'DustiUltraDirectHDRSky',uniforms:{panorama:{value:tex},intensity:{value:scene.backgroundIntensity},skyRotation:{value:new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromEuler(scene.backgroundRotation)).transpose()}},vertexShader:`
   varying vec3 vWorldDirection;
   #include <common>
   void main() {
    vWorldDirection=transformDirection(position, modelMatrix);
    #include <begin_vertex>
    #include <project_vertex>
    gl_Position.z=gl_Position.w;
   }`,fragmentShader:`
   uniform sampler2D panorama;
   uniform float intensity;
   uniform mat3 skyRotation;
   varying vec3 vWorldDirection;
   #include <common>
   void main() {
    vec2 sampleUV=equirectUv(normalize(skyRotation*vWorldDirection));
    vec4 c=texture2D(panorama,sampleUV);
    gl_FragColor=vec4(c.rgb*intensity,1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,side:T.BackSide,depthTest:false,depthWrite:false,fog:false,blending:T.NoBlending,toneMapped:true});
  const mesh=new T.Mesh(geometry,material);mesh.name='ultra-direct-sky';mesh.frustumCulled=false;mesh.renderOrder=-1e8;mesh.castShadow=false;mesh.receiveShadow=false;
  const rotationMatrix=new T.Matrix4();mesh.onBeforeRender=(_renderer,_scene,camera)=>{mesh.matrixWorld.copyPosition(camera.matrixWorld);material.uniforms.intensity.value=scene.backgroundIntensity;material.uniforms.skyRotation.value.setFromMatrix4(rotationMatrix.makeRotationFromEuler(scene.backgroundRotation)).transpose();};
  scene.add(mesh);
  audit.dimensions=[tex.image.width,tex.image.height];audit.estimatedGpuBytes=tex.image.width*tex.image.height*8;audit.extraDrawCalls=1;audit.enabled=true;audit.reason='direct-4k-hdr';
  return audit;
 }catch{audit.reason='HDR-unavailable-original-1k-fallback';return audit;}
}
