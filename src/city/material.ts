/** The single material of the city. Surface = one layer of two shared texture arrays + a tint and AO stored in the vertex,
 *  therefore any number of houses, pavements and roofs can be one draw call. */
import * as T from 'three';
import {LIGHT,LIGHT_GLSL} from './light';
export const CITY:{uAlb:{value:T.Texture|null},uNrm:{value:T.Texture|null}}={uAlb:{value:null},uNrm:{value:null}};
export const STRIDE=20;
/** packed vertex buffer -> geometry (see scripts/city/pack.mjs) */
export function packedGeometry(vertex:Uint8Array,index:Uint16Array|Uint32Array){const g=new T.BufferGeometry(),i16=new T.InterleavedBuffer(new Int16Array(vertex.buffer,vertex.byteOffset,vertex.byteLength/2),STRIDE/2),i8=new T.InterleavedBuffer(new Int8Array(vertex.buffer,vertex.byteOffset,vertex.byteLength),STRIDE),u8=new T.InterleavedBuffer(new Uint8Array(vertex.buffer,vertex.byteOffset,vertex.byteLength),STRIDE);
 g.setAttribute('position',new T.InterleavedBufferAttribute(i16,3,0,false));g.setAttribute('aLayer',new T.InterleavedBufferAttribute(i16,1,3,false));g.setAttribute('normal',new T.InterleavedBufferAttribute(i8,3,8,true));g.setAttribute('uv',new T.InterleavedBufferAttribute(i16,2,6,false));g.setAttribute('aTint',new T.InterleavedBufferAttribute(u8,4,16,true));g.setIndex(new T.BufferAttribute(index,1));return g;}
export function cityMaterial(o:{mode?:'full'|'albedo'|'mask',name?:string}={}){
 return new T.ShaderMaterial({name:o.name||'city',fog:true,defines:{...(o.mode==='albedo'?{OUT_ALBEDO:''}:{}),...(o.mode==='mask'?{OUT_MASK:''}:{})},uniforms:{...LIGHT,...CITY,...T.UniformsUtils.clone(T.UniformsLib.fog)},
  vertexShader:/* glsl */`
attribute float aLayer;attribute vec4 aTint;varying vec3 vW,vNn;varying vec4 vC;varying vec2 vT;flat varying float vL;
#include <fog_pars_vertex>
void main(){
 vec4 p=vec4(position.xyz,1.);vec3 n=normal;
 #ifdef USE_INSTANCING
 p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
 #endif
 vec4 w=modelMatrix*p;vW=w.xyz;vNn=normalize(mat3(modelMatrix)*n);vT=uv*(1./1024.);vC=aTint;vL=aLayer;
 #ifdef USE_INSTANCING_COLOR
 vC.rgb*=instanceColor;
 #endif
 vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`,
  fragmentShader:/* glsl */`
precision highp sampler2DArray;uniform mediump sampler2DArray uAlb,uNrm;uniform samplerCube uEnv;uniform float uEnvK;
varying vec3 vW,vNn;varying vec4 vC;varying vec2 vT;flat varying float vL;
${LIGHT_GLSL}
#include <fog_pars_fragment>
void main(){
 vec3 q=vec3(vT,vL),a=texture(uAlb,q).rgb,m=texture(uNrm,q).rgb,N0=normalize(vNn),t2=vC.rgb*vC.rgb;
 float rough=m.b,glass=1.-smoothstep(.16,.27,rough);vec3 alb=a*t2;
 #ifdef OUT_ALBEDO
 gl_FragColor=vec4(alb*(.55+.45*vC.a),1.);
 #include <colorspace_fragment>
 return;
 #endif
 #ifdef OUT_MASK
 gl_FragColor=vec4(.5+.5*(m.r*2.-1.)*.6,.5+.5*(m.g*2.-1.)*.6,rough,1.);return;
 #endif
 vec3 Vv=cameraPosition-vW;float dist=length(Vv);vec3 V=Vv/dist;
 vec3 N1=N0;if(dot(N1,V)<0.)N1=-N1;
 vec3 T0=abs(N0.y)>.97?vec3(1.,0.,0.):normalize(vec3(N0.z,0.,-N0.x)),B0=cross(N0,T0);vec2 nx=(m.rg*2.-1.)*(1.-smoothstep(60.,160.,dist)*.7);
 vec3 N=normalize(N1+T0*nx.x+B0*nx.y);
 vec2 ss=sunSky(vW,N0);float ao=vC.a,sky=ss.y*ao,nl=max(0.,dot(N,uSun))*smoothstep(-.02,.12,dot(N0,uSun));
 vec3 col=alb*(ambient(N)*sky*(.35+.65*sky)+uSunCol*(nl*ss.x));
 float nv=max(0.,dot(N,V)),f0=mix(.035,.09,glass),F=f0+(1.-f0)*pow(1.-nv,5.)*(1.-rough*.8);
 if(rough<.62){vec3 R=reflect(-V,N);R.y=abs(R.y)*.96+.02;vec3 e=textureLod(uEnv,R,rough*5.5).rgb*uEnvK;col+=e*(F*mix(sky*sky,mix(.45,1.,ss.y),glass));
  vec3 H=normalize(V+uSun);float ar=max(.045,rough*rough),d=dot(N,H);d=d*d*(ar*ar-1.)+1.;col+=uSunCol*(min(60.,ar*ar/(d*d))*.25*F*nl*ss.x);}
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
}`});}
