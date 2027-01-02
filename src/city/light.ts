/** One sun and one sky for everything in the city. The shader chunk below is shared by walls, roads, cars, people and water:
 *  - far shadows and sky visibility come from ONE baked map: for every point of the ground the height up to which it lies in shade;
 *  - near shadows come from a cached sun map that is redrawn only when the player has moved some metres, never every frame. */
import * as T from 'three';
export const LIGHT={uSun:{value:new T.Vector3(.48,.66,.58).normalize()},uSunCol:{value:new T.Color(1,1,1)},uUp:{value:new T.Color()},uSide:{value:new T.Color()},uDown:{value:new T.Color()},
 uShade:{value:null as T.Texture|null},uShadeBox:{value:new T.Vector4(0,0,1/2048,0)},uNear:{value:null as T.Texture|null},uNearM:{value:new T.Matrix4()},uNearOn:{value:0},uEnv:{value:null as T.Texture|null},uEnvK:{value:1}};
export const LIGHT_GLSL=/* glsl */`
uniform vec3 uSun,uSunCol,uUp,uSide,uDown;uniform sampler2D uShade;uniform vec4 uShadeBox;uniform highp sampler2DShadow uNear;uniform mat4 uNearM;uniform float uNearOn;
/* x: sun 0..1, y: how much of the sky is open */
vec2 sunSky(vec3 P,vec3 N){
 vec4 s=texture2D(uShade,(P.xz+N.xz*1.1-uShadeBox.xy)*uShadeBox.z+.5);
 float sun=smoothstep(-.9,.7,P.y+.35-s.r*127.5),sky=mix(s.g,s.b,clamp(P.y*.1,0.,1.));sky=mix(sky,1.,clamp(P.y*.025-.25,0.,1.));
 if(uNearOn>.5){vec3 q=(uNearM*vec4(P+N*.05,1.)).xyz;vec2 e=abs(q.xy-.5);float m=max(e.x,e.y);if(m<.5&&q.z<1.){vec2 d=vec2(.00034,.00021);float n=(texture(uNear,vec3(q.xy+d,q.z))+texture(uNear,vec3(q.xy-d,q.z)))*.5;sun=mix(n,sun,smoothstep(.44,.5,m));}}
 return vec2(sun,sky);}
vec3 ambient(vec3 N){return N.y>0.?mix(uSide,uUp,N.y):mix(uSide,uDown,-N.y);}
`;
/** fixed-size sky colours measured from the panorama, so that walls, trees and people agree */
export function measureSky(tex:T.DataTexture,k:number){const up=new T.Color(0,0,0),side=new T.Color(0,0,0),down=new T.Color(0,0,0),im=tex.image as any,w=im.width,h=im.height,d=im.data,half=d instanceof Uint16Array,rd=(i:number)=>half?T.DataUtils.fromHalfFloat(d[i]):d[i],ny=48,nx=96;
 for(let j=0;j<ny;j++){const th=(j+.5)/ny*Math.PI,y=Math.cos(th),s=Math.sin(th),dw=s*(Math.PI/ny)*(2*Math.PI/nx);for(let i=0;i<nx;i++){const row=Math.floor((j+.5)/ny*h),o=(row*w+Math.floor((i+.5)/nx*w))*4,c=[0,1,2].map(q=>Math.min(rd(o+q),24));
  if(y>0){up.r+=c[0]*y*dw;up.g+=c[1]*y*dw;up.b+=c[2]*y*dw;const q=s/Math.PI*dw;side.r+=c[0]*q;side.g+=c[1]*q;side.b+=c[2]*q;}}}
 up.multiplyScalar(k/Math.PI);side.multiplyScalar(k/Math.PI);
 // the lower half of a facade sees sunlit streets: warm bounce instead of the black lower half of the panorama
 const sun=LIGHT.uSunCol.value,b=LIGHT.uSun.value.y*.24;down.setRGB(sun.r*b*1.02,sun.g*b*.96,sun.b*b*.86);side.r+=down.r*.42;side.g+=down.g*.42;side.b+=down.b*.42;down.r+=side.r*.12;down.g+=side.g*.12;down.b+=side.b*.12;
 LIGHT.uUp.value.copy(up);LIGHT.uSide.value.copy(side);LIGHT.uDown.value.copy(down);}
