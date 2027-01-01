/**
 * Cheap foliage lighting for phones. Overdraw of alpha-tested leaves dominates the frame, so the
 * fragment does one or two texture reads, a wrapped sun term, thin-leaf back light and a three-axis
 * ambient measured once from the real sky panorama instead of per-pixel PMREM/GGX evaluation.
 */
import * as T from 'three';
export type FoliageLight={uSunDir:{value:T.Vector3},uSunCol:{value:T.Color},uUp:{value:T.Color},uSide:{value:T.Color},uDown:{value:T.Color}};
/** Cosine-weighted ambient of the loaded HDR for up / horizon / down normals plus hemisphere and ambient lights. */
export function measureFoliageLight(scene:T.Scene,sun:T.DirectionalLight,direction:T.Vector3,hemi:T.HemisphereLight,ambient:T.AmbientLight):FoliageLight{
 const up=new T.Color(0,0,0),side=new T.Color(0,0,0),down=new T.Color(0,0,0),t=scene.environment as T.DataTexture|null,im=t?.image as any,k=scene.environmentIntensity;
 if(im?.data&&im.width){const w=im.width,h=im.height,d=im.data,half=d instanceof Uint16Array,rd=(i:number)=>half?T.DataUtils.fromHalfFloat(d[i]):d[i],ny=48,nx=96;
  for(let j=0;j<ny;j++){const th=(j+.5)/ny*Math.PI,y=Math.cos(th),s=Math.sin(th),dw=s*(Math.PI/ny)*(2*Math.PI/nx);for(let i=0;i<nx;i++){const o=(Math.floor((j+.5)/ny*h)*w+Math.floor((i+.5)/nx*w))*4,c=[rd(o),rd(o+1),rd(o+2)].map(v=>Math.min(v,60));
   if(y>0){up.r+=c[0]*y*dw;up.g+=c[1]*y*dw;up.b+=c[2]*y*dw;}else{down.r-=c[0]*y*dw;down.g-=c[1]*y*dw;down.b-=c[2]*y*dw;}
   const q=s/Math.PI*dw;side.r+=c[0]*q;side.g+=c[1]*q;side.b+=c[2]*q;}} // azimuth-averaged horizontal normal
  for(const c of [up,side,down])c.multiplyScalar(k/Math.PI);}
 const add=(c:T.Color,f:number)=>{const g=hemi.groundColor.clone().lerp(hemi.color,f).multiplyScalar(hemi.intensity).add(ambient.color.clone().multiplyScalar(ambient.intensity));c.add(g.multiplyScalar(1/Math.PI));};add(up,1);add(side,.5);add(down,0);
 return{uSunDir:{value:direction.clone().normalize()},uSunCol:{value:sun.color.clone().multiplyScalar(sun.intensity/Math.PI)},uUp:{value:up},uSide:{value:side},uDown:{value:down}};
}
export const IGN='fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))';
/** vFade>0 keeps the dither part below it, vFade<0 the complementary part: two LODs never overlap. */
export const FADE_DISCARD=`if(abs(vFade)<.999){float dth=${IGN};if(vFade>=0.?dth>=vFade:dth<-vFade)discard;}\n`;
export const WIND='{float ph=instanceMatrix[3].x*.37+instanceMatrix[3].z*.21,g=.55+.45*sin(uWind*.31+instanceMatrix[3].x*.03);transformed.xz+=g*vec2(sin(uWind*1.1+ph),cos(uWind*.87+ph*1.3))*.0042*position.y*position.y+g*vec2(sin(uWind*2.9+position.x*21.+ph),cos(uWind*2.4+position.z*23.+ph))*.0016;}';
const LIGHT=`uniform vec3 uSunDir,uSunCol,uUp,uSide,uDown;
vec3 foliage(vec3 alb,vec3 N,vec3 V,float k){float nl=dot(N,uSunDir);vec3 amb=N.y>0.?mix(uSide,uUp,N.y):mix(uSide,uDown,-N.y);float back=max(0.,dot(V,-uSunDir));
 return alb*(amb+uSunCol*(max(0.,nl)+vec3(1.05,1.12,.62)*(k*clamp(.35-nl,0.,1.)*(.6+.9*back*back*back))));}`;
const TAIL=`
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>`;
export type FoliageOptions={map:T.Texture|null,color?:number,alphaTest:number,light:FoliageLight,translucency:number,wind?:{value:number}|null,fade?:boolean,bark?:boolean,name:string,coverage?:boolean};
export function foliageMaterial(o:FoliageOptions){
 const m=new T.ShaderMaterial({name:o.name,fog:true,vertexColors:!o.bark,side:o.bark?T.FrontSide:T.DoubleSide,defines:{...(o.bark?{BARK:''}:{}),...(o.map?{}:{FLAT:''}),...(o.fade?{FADE:''}:{}),...(o.wind?{WIND:''}:{}),...(o.coverage?{A2C:''}:{})},
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),map:{value:null},uCut:{value:o.alphaTest},uK:{value:o.translucency},uFlat:{value:new T.Color(o.color??0xffffff)},uWind:o.wind??{value:0}},
  vertexShader:`uniform float uWind;varying vec2 vUv2;varying vec3 vN;varying vec3 vV;varying vec3 vC;
#ifdef FADE
attribute float aFade;varying float vFade;
#endif
#include <fog_pars_vertex>
void main(){vec3 transformed=position;vUv2=uv;
#ifdef FADE
 vFade=aFade;
#endif
#ifdef WIND
 ${WIND}
#endif
 mat3 im=mat3(instanceMatrix);vN=normalize(im*(normal/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]))));vec4 w=instanceMatrix*vec4(transformed,1.);vV=cameraPosition-w.xyz;
#ifdef BARK
#ifdef FLAT
 vC=vec3(1.);
#else
 vC=vec3(mix(1.,.62,smoothstep(.18,.62,position.y))*mix(.72,1.,smoothstep(0.,.03,position.y)));
#endif
#else
 vC=color*instanceColor;
#endif
 vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`,
  fragmentShader:`uniform sampler2D map;uniform float uCut,uK;varying vec2 vUv2;varying vec3 vN;varying vec3 vV;varying vec3 vC;
#ifdef FADE
varying float vFade;
#endif
${LIGHT}
uniform vec3 uFlat;
#include <common>
#include <fog_pars_fragment>
void main(){
#ifdef FADE
 ${FADE_DISCARD}
#endif
#ifdef FLAT
 vec4 t=vec4(uFlat,1.);
#else
 vec4 t=texture2D(map,vUv2);
#endif
 float a=1.;
#ifndef BARK
 #ifdef A2C
 a=clamp((t.a-uCut)/max(fwidth(t.a),.0001)+.5,0.,1.);if(a<.01)discard;
 #else
 if(t.a<uCut)discard;
 #endif
#endif
 gl_FragColor=vec4(foliage(t.rgb*vC,normalize(vN),normalize(vV),uK),a);${TAIL}
}`});
 m.uniforms.map.value=o.map;Object.assign(m.uniforms,o.light);m.alphaToCoverage=!!o.coverage;return m;
}
export function impostorMaterial(o:{color:T.Texture,normal:T.Texture,columns:number,rows:number,alphaTest:number,light:FoliageLight,translucency:number,shade:number,coverage:boolean}){
 const m=new T.ShaderMaterial({name:'tree-impostors',fog:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),uC:{value:null},uN:{value:null}},defines:o.coverage?{A2C:''}:{},
  vertexShader:`attribute vec4 aImpA;attribute vec4 aImpB;varying vec4 vImpUV;varying vec2 vImp;varying vec2 vRot;varying vec3 vV;varying float vFade;
#include <fog_pars_vertex>
void main(){
 vec3 root=instanceMatrix[3].xyz;float H=length(instanceMatrix[1].xyz),S=length(instanceMatrix[0].xyz);vec2 rot=vec2(instanceMatrix[0].x,-instanceMatrix[0].z)/S; // cos, sin of tree yaw
 vec3 eye=cameraPosition-(root+vec3(0.,H*.5,0.));float flatD=max(length(eye.xz),.001),elev=atan(eye.y,flatD);vec2 az=eye.xz/flatD;
 bool low=elev<.42;float e=low?0.:clamp(elev,.698,1.35);
 vec3 R=vec3(az.y,0.,-az.x),U=vec3(-az.x*sin(e),cos(e),-az.y*sin(e));vec2 ext=low?aImpB.xy:aImpB.zw;
 vec3 wp=root+R*position.x*aImpA.y*S+U*mix(ext.x,ext.y,position.y)*H;
 vec4 mvPosition=viewMatrix*vec4(wp,1.);gl_Position=projectionMatrix*mvPosition;
 // pull depth towards the crown front so that slopes, kerbs and lawns do not cut the quad
 vec4 near=projectionMatrix*viewMatrix*vec4(wp+normalize(cameraPosition-wp)*aImpA.y*S*(low?.30:1.),1.);if(near.w>.1)gl_Position.z=near.z/near.w*gl_Position.w;
 float a=atan(az.x*rot.x-az.y*rot.y,az.y*rot.x+az.x*rot.y)/6.2831853;a=fract(a)*${o.columns}.;float a0=floor(a),a1=mod(a0+1.,${o.columns}.);
 float row=aImpA.x+(low?0.:1.);vec2 f=vec2(1./${o.columns}.,1./${o.rows}.),in2=mix(vec2(.006),vec2(.994),vec2(uv.x,1.-uv.y));
 vImpUV=vec4((vec2(a0,row)+in2)*f,(vec2(a1,row)+in2)*f);vImp=vec2(smoothstep(.3,.7,a-a0),aImpA.w);vRot=rot;vFade=aImpA.z;vV=cameraPosition-wp;
 #include <fog_vertex>
}`,
  fragmentShader:`uniform sampler2D uC;uniform sampler2D uN;varying vec4 vImpUV;varying vec2 vImp;varying vec2 vRot;varying vec3 vV;varying float vFade;
${LIGHT}
#include <common>
#include <fog_pars_fragment>
void main(){
 ${FADE_DISCARD}
 vec4 c0=texture2D(uC,vImpUV.xy),c1=texture2D(uC,vImpUV.zw);float w0=c0.a*(1.-vImp.x),w1=c1.a*vImp.x,t=w0+w1,a=1.;
 #ifdef A2C
 a=clamp((t-${o.alphaTest.toFixed(3)})/max(fwidth(t),.0001)+.5,0.,1.);if(a<.01)discard;
 #else
 if(t<${o.alphaTest.toFixed(3)})discard;
 #endif
 vec3 im=texture2D(uN,vImp.x<.5?vImpUV.xy:vImpUV.zw).xyz*2.-1.,N=normalize(vec3(vRot.x*im.x+vRot.y*im.z,im.y,-vRot.y*im.x+vRot.x*im.z));
 gl_FragColor=vec4(foliage((c0.rgb*w0+c1.rgb*w1)/t*vImp.y,N,normalize(vV),${o.translucency.toFixed(3)})*${o.shade.toFixed(3)},a);${TAIL}
}`});
 m.uniforms.uC.value=o.color;m.uniforms.uN.value=o.normal;Object.assign(m.uniforms,o.light);m.alphaToCoverage=o.coverage;return m;
}
