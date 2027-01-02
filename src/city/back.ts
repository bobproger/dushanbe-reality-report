/** Water, the mountains around the city and the big flag. */
import * as T from 'three';
import {LIGHT,LIGHT_GLSL} from './light';
import {CITY} from './material';
import type {WorldData} from './data';
export function water(d:WorldData){const P:number[]=[],K:number[]=[],I:number[]=[];for(const w of d.water){const p=w.p.map(q=>new T.Vector2(q[0],q[1])),b=P.length/3;const t=T.ShapeUtils.triangulateShape(T.ShapeUtils.area(p)<0?p.reverse():p,[]);for(const q of p){P.push(q.x,w.y,q.y);K.push(w.river?1:0);}for(const f of t){const[a,c,e]=f,s=(p[c].x-p[a].x)*(p[e].y-p[a].y)-(p[e].x-p[a].x)*(p[c].y-p[a].y);s<0?I.push(b+a,b+c,b+e):I.push(b+a,b+e,b+c);}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aRiver',new T.Float32BufferAttribute(K,1));g.setIndex(I);
 const m=new T.Mesh(g,new T.ShaderMaterial({name:'water',uniforms:{...LIGHT},vertexShader:`attribute float aRiver;varying vec3 vW;varying float vR;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=aRiver;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform samplerCube uEnv;uniform float uEnvK,uTime;varying vec3 vW;varying float vR;${LIGHT_GLSL}
  vec2 wv(vec2 p,float t){vec2 n=vec2(0.);float a=1.;for(int i=0;i<4;i++){float f=float(i);vec2 d=vec2(cos(f*2.4+.6),sin(f*2.4+.6));float q=dot(p,d)*(.9+f*.95)+t*(1.1+f*.45)+sin(dot(p,d.yx)*.7+f)*1.3;n+=d*cos(q)*a;a*=.78;}return n;}
  void main(){vec3 V=cameraPosition-vW;float dist=length(V);V/=dist;vec2 p=vW.xz;float t=uTime;if(vR>.5)p.y-=t*1.3;vec2 n=wv(p*1.35,t)*.030+wv(p*4.3+7.,t*1.7)*.018*(1.-smoothstep(15.,60.,dist));n*=mix(.55,1.35,vR)*(1.-.6*smoothstep(80.,400.,dist));
  vec3 N=normalize(vec3(n.x,1.,n.y));vec2 s=sunSky(vW+vec3(0.,1.,0.),vec3(0.,1.,0.));vec3 R=reflect(-V,N);R.y=abs(R.y);float F=.02+.98*pow(1.-max(0.,dot(N,V)),5.);
  vec3 deep=mix(vec3(.030,.085,.090),vec3(.17,.20,.175),vR);vec3 body=deep*(uUp*s.y*.9+uSunCol*s.x*.42);if(vR>.5){float f=smoothstep(.62,.95,sin(p.x*.9+sin(p.y*.35)*2.)*sin(p.y*.5+sin(p.x*.6)));body+=f*.16*(uUp*s.y+uSunCol*s.x*.5)*(1.-smoothstep(60.,200.,dist));}
  vec3 c=mix(body,textureLod(uEnv,R,.6).rgb*uEnvK*mix(.45,1.,s.y),F);vec3 H=normalize(V+uSun);c+=uSunCol*pow(max(0.,dot(N,H)),420.)*5.*s.x;gl_FragColor=vec4(haze(c,-V,dist),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`}));m.name='water';m.frustumCulled=false;m.matrixAutoUpdate=false;m.renderOrder=40;return m;}
const hash=(x:number,y:number)=>{let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;};
const noise=(x:number,y:number)=>{const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);return(hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v;};
const ridge=(x:number,y:number)=>{let s=0,a=1,w=1;for(let i=0;i<6;i++){let n=1-Math.abs(noise(x,y)*2-1);n*=n;s+=n*a*w;w=Math.min(1,n*1.6);a*=.52;const t=x*1.97+y*.35+13.7;y=y*1.97-x*.35+4.1;x=t;}return s/1.9;};
/** height of the land outside the city; the Gissar range with snow stands to the north, low hills to the south */
export function land(x:number,z:number){const e=Math.max(Math.abs(x),Math.abs(z))-756;if(e<0)return-.06;const r=Math.hypot(x,z),north=T.MathUtils.smoothstep(-z/r,-.35,.75),up=T.MathUtils.smoothstep(e,0,900),far=T.MathUtils.smoothstep(r,1400,5200);const river=T.MathUtils.smoothstep(Math.abs(x+343)*(1+0*z),30,420);
 const hills=(noise(x/420,z/420)*55+noise(x/130,z/130)*14)*up*river,mt=Math.pow(ridge(x/2600+3.1,z/2600+7.7),1.25)*far*(260+1150*north);return-.06+hills+mt*Math.max(.25,river);}
export function mountains(){const A=220,rings:number[]=[756];let q=10;while(rings.at(-1)!<7600){rings.push(rings.at(-1)!+q);q*=1.13;}const R=rings.length,P=new Float32Array(A*R*3),C=new Float32Array(A*R*3),I:number[]=[];
 const pt=(a:number,i:number)=>{const t=a/A*Math.PI*2,c=Math.cos(t),s=Math.sin(t),k=1/Math.max(Math.abs(c),Math.abs(s)),f=Math.min(1,(rings[i]-756)/1500),m=rings[i]*(k*(1-f)+1.12*f);return[c*m,s*m];};
 for(let i=0;i<R;i++)for(let a=0;a<A;a++){const[x,z]=pt(a,i),o=(i*A+a)*3;P[o]=x;P[o+1]=i===0?-.4:land(x,z);P[o+2]=z;}
 for(let i=0;i+1<R;i++)for(let a=0;a<A;a++){const b=(a+1)%A,p=i*A+a,r=i*A+b,s=p+A,t=r+A;I.push(p,r,s,r,t,s);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const Nn=g.attributes.normal;
 for(let i=0;i<A*R;i++){const y=P[i*3+1],s=Nn.getY(i),x=P[i*3],z=P[i*3+2],n=noise(x/90,z/90),n2=noise(x/330+9,z/330);let c=[.105+.05*n,.135+.045*n,.045];/* dry grass and orchards */const dry=T.MathUtils.smoothstep(y,30,240)*.8+n2*.25;c=c.map((v,q)=>v+([.235,.20,.125][q]-v)*Math.min(1,dry));const rock=T.MathUtils.smoothstep(1-s,.14,.42);c=c.map((v,q)=>v+([.19,.175,.165][q]-v)*rock);const snow=T.MathUtils.smoothstep(y+n*130-(1-s)*220,560,760);c=c.map((v,q)=>v+([.80,.84,.90][q]-v)*snow);C.set(c,i*3);}
 g.setAttribute('color',new T.BufferAttribute(C,3));
 const m=new T.Mesh(g,new T.ShaderMaterial({name:'mountains',uniforms:{...LIGHT,uAlb:CITY.uAlb},vertexShader:`attribute vec3 color;varying vec3 vC,vW,vNn;void main(){vC=color;vW=position;vNn=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:`precision highp sampler2DArray;uniform mediump sampler2DArray uAlb;varying vec3 vC,vW,vNn;${LIGHT_GLSL}
  void main(){vec3 V=vW-cameraPosition;float d=length(V);V/=d;vec3 N=normalize(vNn);float g=texture(uAlb,vec3(vW.xz/5.2,12.)).g/.16,r=texture(uAlb,vec3(vW.xz/61.+vW.y/90.,33.)).g/.42,r2=texture(uAlb,vec3(vW.zx/340.+vW.y/400.,33.)).g/.42;vec3 alb=vC*mix(mix(1.,g,.75*(1.-smoothstep(60.,500.,d))),1.,.15)*(.55+.45*r)*(.45+.55*r2);
  vec3 c=alb*(ambient(N)+uSunCol*max(0.,dot(N,uSun)));gl_FragColor=vec4(haze(c,V,d),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`}));m.name='mountains';m.frustumCulled=false;m.matrixAutoUpdate=false;m.renderOrder=800;return m;}
export function bigFlag(f:[number,number,number,number,number]){const[x,y,z,w,h]=f,c=document.createElement('canvas');c.width=512;c.height=256;const k=c.getContext('2d')!;k.fillStyle='#cc1f2b';k.fillRect(0,0,512,256*2/7);k.fillStyle='#f5f5f2';k.fillRect(0,256*2/7,512,256*3/7);k.fillStyle='#0b7a35';k.fillRect(0,256*5/7,512,256*2/7);
 k.fillStyle='#e0b04c';k.translate(256,128);/* crown with seven stars */k.beginPath();k.moveTo(-20,22);k.lineTo(20,22);k.lineTo(22,13);k.quadraticCurveTo(26,0,15,0);k.quadraticCurveTo(10,-4,8,5);k.quadraticCurveTo(5,-10,0,-13);k.quadraticCurveTo(-5,-10,-8,5);k.quadraticCurveTo(-10,-4,-15,0);k.quadraticCurveTo(-26,0,-22,13);k.fill();
 for(let i=0;i<7;i++){const a=Math.PI*(1+i/6),X=Math.cos(a)*34,Y=6+Math.sin(a)*36;k.beginPath();for(let j=0;j<10;j++){const r=j%2?2.1:5.2,b=j/10*Math.PI*2-Math.PI/2;k.lineTo(X+Math.cos(b)*r,Y+Math.sin(b)*r);}k.fill();}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;const g=new T.PlaneGeometry(1,1,28,8).translate(.5,-.5,0);const m=new T.Mesh(g,new T.ShaderMaterial({name:'flag',side:T.DoubleSide,uniforms:{...LIGHT,map:{value:t},uS:{value:new T.Vector2(w,h)}},
  vertexShader:`uniform float uTime;uniform vec2 uS;varying vec2 vT;varying vec3 vW,vNn;void main(){vT=uv;float u=position.x,v=-position.y,a=u*u*.55+u*.6,ph=u*9.-uTime*2.1+v*1.6;vec3 p=vec3(u*uS.x*(.95-.07*a),-v*uS.y-u*u*uS.y*.10,0.);p.z+=sin(ph)*a*3.1+sin(ph*2.3+v*3.)*a*.8;float dz=(cos(ph)*9.*3.1+cos(ph*2.3+v*3.)*20.*.8)*a/uS.x;vec3 n=normalize(vec3(-dz,.15,1.));vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vNn=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform sampler2D map;varying vec2 vT;varying vec3 vW,vNn;${LIGHT_GLSL}void main(){vec3 V=vW-cameraPosition;float d=length(V);V/=d;vec3 N=normalize(vNn);if(dot(N,V)>0.)N=-N;vec3 a=texture2D(map,vT).rgb;float nl=dot(N,uSun);vec3 c=a*(ambient(N)+uSunCol*(max(0.,nl)+.45*max(0.,-nl)));gl_FragColor=vec4(haze(c,V,d),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`}));m.position.set(x,y,z);m.rotation.y=-.5;m.name='big-flag';m.frustumCulled=false;return m;}
