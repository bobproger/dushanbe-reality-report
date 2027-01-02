/** Sky dome from the CC0 panorama already used by the project, far mountains (see mountains.ts) and the small
 *  reflection cube of glass and polished stone. */
import * as T from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {LIGHT,measureSky} from './light';
export const SUN_DIR=new T.Vector3(.46,.63,.60).normalize();
export async function loadSky(base:string,renderer:T.WebGLRenderer,scene:T.Scene,extra?:T.Object3D[]){
 const tex=await new HDRLoader().loadAsync(base+'textures/sky/pure_sky_1k.hdr') as T.DataTexture;tex.mapping=T.EquirectangularReflectionMapping;tex.wrapS=T.RepeatWrapping;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
 LIGHT.uSun.value.copy(SUN_DIR);LIGHT.uSunCol.value.setRGB(3.05,2.80,2.38);measureSky(tex,1.0);
 const mat=new T.ShaderMaterial({name:'sky',side:T.BackSide,depthWrite:false,depthTest:true,fog:false,uniforms:{map:{value:tex},uSun:LIGHT.uSun,uHaze:{value:new T.Color(.60,.70,.80)},uRot:{value:0}},
  vertexShader:`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
  fragmentShader:`uniform sampler2D map;uniform vec3 uSun,uHaze;uniform float uRot;varying vec3 vD;void main(){vec3 d=normalize(vD);float y=max(d.y,.012);vec2 uv=vec2(atan(d.z,d.x)*.15915494+.5+uRot,asin(clamp(y,-1.,1.))*.31830989+.5);vec3 c=textureLod(map,uv,0.).rgb;c=min(c,vec3(6.));
  float s=max(0.,dot(d,uSun));vec3 haze=uHaze+vec3(1.,.82,.55)*(.28*pow(s,6.));c=mix(haze,c,smoothstep(-.02,.26,d.y));c+=vec3(1.,.93,.8)*(pow(s,900.)*18.+pow(s,60.)*.5);gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`});
 const dome=new T.Mesh(new T.SphereGeometry(1,48,24),mat);dome.name='sky';dome.frustumCulled=false;dome.renderOrder=900;dome.onBeforeRender=()=>{};scene.add(dome);
 // reflections: sky + a dark band of trees and houses at the horizon, 128 px per face, mip chain = roughness
 const rt=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),cam=new T.CubeCamera(.1,50,rt),es=new T.Scene(),ed=dome.clone();es.add(ed);
 const sil=new T.Mesh(new T.CylinderGeometry(20,20,9,96,1,true),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 p;float h(float x){return fract(sin(x*127.1)*43758.5);}void main(){float a=atan(p.z,p.x)*9.,i=floor(a),t=1.2+2.6*h(i)*h(i+7.);float tr=1.1+.5*sin(a*5.)+.35*sin(a*13.);if(p.y>max(t,tr))discard;vec3 c=p.y<tr?vec3(.10,.14,.06):mix(vec3(.52,.47,.40),vec3(.34,.33,.32),h(i+3.));c*=.8+.4*step(.5,fract(p.y*3.))*step(.4,fract(a*6.));if(p.y<-.5)c=vec3(.30,.29,.28);gl_FragColor=vec4(c,1.);}`}));es.add(sil);
 const tm=renderer.toneMapping;renderer.toneMapping=T.NoToneMapping;cam.update(renderer,es);renderer.toneMapping=tm;LIGHT.uEnv.value=rt.texture;
 return{dome,tex};}
