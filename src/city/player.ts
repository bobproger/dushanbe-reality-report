/** Third-person movement: the character turns towards the stick, speeds up and slows down with inertia, leans into bends;
 *  the camera trails behind on a spring, looks over the shoulder, widens when sprinting and never enters a wall. */
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {LIGHT,LIGHT_GLSL} from './light';
import type {WalkGrid} from './walk';
export type Input={x:number,y:number,lookX:number,lookY:number,sprint:boolean,jump:boolean,use:boolean,zoom:number};
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=T.MathUtils.clamp,WALK=1.55,JOG=3.5,SPRINT=6.3,R=.30;
export class Player{readonly pos=new T.Vector3();heading=0;speed=0;vy=0;air=false;yaw=0;pitch=.13;zoom=3.7;readonly actor=new T.Group();private lean=new T.Group();private mixer!:T.AnimationMixer;private act:Record<string,T.AnimationAction>={};private w={Idle:1,Walk:0,Run:0} as Record<string,number>;private arm=3.7;private pivot=new T.Vector3();private sinceLook=9;private fov=60;private bob=0;private turn=0;private stepPhase=0;onStep:((run:boolean)=>void)|null=null;readonly shadow:T.SkinnedMesh[]=[];travelled=0;touching=false;idle=0;
 constructor(private grid:WalkGrid){this.actor.add(this.lean);this.actor.name='player';}
 async load(url:string){const g=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);const box=new T.Box3().setFromObject(g.scene),s=1.78/(box.max.y-box.min.y),c=box.getCenter(new T.Vector3());const q=new T.Group();q.rotation.y=-Math.PI/2;g.scene.scale.setScalar(s);g.scene.position.set(-c.x*s,-box.min.y*s,-c.z*s);q.add(g.scene);this.lean.add(q);
  g.scene.traverse(o=>{const m=o as T.SkinnedMesh;if(!m.isSkinnedMesh)return;const map=(m.material as T.MeshStandardMaterial).map;if(map){map.anisotropy=4;}m.material=new T.ShaderMaterial({name:'player',uniforms:{...LIGHT,map:{value:map}},vertexShader:`#include <common>
#include <skinning_pars_vertex>
varying vec3 vW,vNn;varying vec2 vU;void main(){vU=uv;vec3 objectNormal=normal;vec3 transformed=position;
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.);vW=w.xyz;vNn=normalize(mat3(modelMatrix)*objectNormal);gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:`uniform sampler2D map;varying vec3 vW,vNn;varying vec2 vU;${LIGHT_GLSL}void main(){vec3 V=cameraPosition-vW;float d=length(V);V/=d;vec3 N=normalize(vNn),a=texture2D(map,vU).rgb;vec2 s=sunSky(vW,N);float nl=max(0.,dot(N,uSun)),rim=pow(1.-max(0.,dot(N,V)),4.);vec3 c=a*(ambient(N)*skyOpen(s.y)+uSunCol*(nl*s.x))+(uSide*.10*s.y)*rim;gl_FragColor=vec4(haze(c,-V,d),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});m.frustumCulled=false;this.shadow.push(m);});
  this.mixer=new T.AnimationMixer(g.scene);for(const n of['Idle','Walk','Run']){const clip=g.animations.find(a=>a.name===n);if(!clip)throw Error('clip '+n);const a=this.mixer.clipAction(clip);a.play();a.setEffectiveWeight(n==='Idle'?1:0);this.act[n]=a;}this.mixer.update(.01);}
 /** put the player somewhere and look along yaw */
 place(x:number,z:number,yaw:number,pitch=.06){const p=this.grid.free(x,z);this.pos.set(p.x,this.grid.floor(p.x,p.z,.3),p.z);this.heading=this.yaw=yaw;this.speed=this.vy=0;this.air=false;this.pitch=pitch;this.pivot.copy(this.pos);this.arm=this.zoom;this.sinceLook=9;this.sync();}
 private sync(){this.actor.position.copy(this.pos);this.actor.rotation.y=this.heading;}
 step(dt:number,i:Input,obstacles:(p:{x:number,z:number},r:number)=>void){dt=Math.min(dt,.1);if(i.lookX||i.lookY){this.yaw=wrap(this.yaw-i.lookX);this.pitch=clamp(this.pitch+i.lookY,-.42,1.15);this.sinceLook=0;}else this.sinceLook+=dt;this.zoom=clamp(this.zoom+i.zoom,1.9,9);
  const m=Math.min(1,Math.hypot(i.x,i.y)),f={x:Math.sin(this.yaw),z:Math.cos(this.yaw)};let want=0;this.turn*=Math.exp(-dt*8);
  if(m>.06){const dx=f.x*i.y-f.z*i.x,dz=f.z*i.y+f.x*i.x,a=Math.atan2(dx,dz),e=wrap(a-this.heading),rate=this.speed<1?13:this.speed<4?9:6.2,q=clamp(e,-rate*dt,rate*dt);this.heading=wrap(this.heading+q);this.turn+=(q/dt-this.turn)*Math.min(1,dt*9);want=i.sprint?SPRINT:m<.55?WALK*Math.max(.55,m/.55):WALK+(JOG-WALK)*(m-.55)/.45;if(Math.abs(e)>1.9)want*=.25;this.idle=0;}else this.idle+=dt;
  const acc=want>this.speed?(this.speed<1.5?9:5.5):11;this.speed+=clamp(want-this.speed,-acc*dt,acc*dt);
  // movement in short pieces: a slow frame can never carry the player through a wall
  const L=this.speed*dt,n=Math.max(1,Math.ceil(L/.14)),hx=Math.sin(this.heading),hz=Math.cos(this.heading);this.touching=false;const sx=this.pos.x,sz=this.pos.z;for(let k=0;k<n;k++){const ox=this.pos.x,oz=this.pos.z;this.pos.x+=hx*L/n;this.pos.z+=hz*L/n;this.pos.x=clamp(this.pos.x,-637,637);this.pos.z=clamp(this.pos.z,-637,637);if(this.grid.push(this.pos,R))this.touching=true;obstacles(this.pos,R);if(this.grid.dist(this.pos.x,this.pos.z)<.02){this.pos.x=ox;this.pos.z=oz;}}
  const moved=Math.hypot(this.pos.x-sx,this.pos.z-sz);this.travelled+=moved;if(L>1e-4&&moved<L*.5&&this.touching)this.speed=Math.max(moved/dt,this.speed*Math.exp(-dt*6));
  const h=this.grid.floor(this.pos.x,this.pos.z,this.pos.y);if(i.jump&&!this.air){this.vy=4.1;this.air=true;}if(this.air){this.vy-=10.5*dt;this.pos.y+=this.vy*dt;if(this.pos.y<=h&&this.vy<0){this.pos.y=h;this.air=false;this.vy=0;this.onStep?.(true);}}else if(this.pos.y-h>.75){this.air=true;this.vy=0;}else this.pos.y+=(h-this.pos.y)*(1-Math.exp(-dt*16));
  // animation: clips are blended by speed and their tempo follows the ground
  const v=this.speed,run=clamp((v-1.9)/1.5,0,1),walk=clamp(v/.9,0,1)*(1-run),tgt:Record<string,number>={Idle:1-Math.max(walk,run),Walk:walk,Run:run};for(const k in tgt){this.w[k]+=(tgt[k]-this.w[k])*(1-Math.exp(-dt*11));this.act[k].setEffectiveWeight(this.w[k]);}
  this.act.Walk.setEffectiveTimeScale(clamp(v/1.45,.5,1.7));this.act.Run.setEffectiveTimeScale(this.air?.35:clamp(v/4.3,.72,1.45));this.mixer.update(dt);this.lean.rotation.z=clamp(-this.turn*v*.011,-.2,.2);this.lean.rotation.x=clamp(run*.045+(want-v)*.006,-.03,.1);
  this.stepPhase+=moved/(v>2.4?1.25:.72);if(this.stepPhase>=1){this.stepPhase%=1;if(!this.air)this.onStep?.(v>2.4);}this.sync();}
 camera(c:T.PerspectiveCamera,dt:number,aspect:number){const v=this.speed;if(this.sinceLook>1.1&&v>.6){const e=wrap(this.heading-this.yaw),back=Math.abs(e)>2.5?0:1;this.yaw=wrap(this.yaw+e*back*(1-Math.exp(-dt*(.55+v*.16))));this.pitch+=(.13-this.pitch)*(1-Math.exp(-dt*.5));}
  const k=dt>.2?1:1-Math.exp(-dt*14),ky=dt>.2?1:1-Math.exp(-dt*7);this.pivot.x+=(this.pos.x-this.pivot.x)*k;this.pivot.z+=(this.pos.z-this.pivot.z)*k;this.pivot.y+=(this.pos.y-this.pivot.y)*ky;
  const f=new T.Vector3(Math.sin(this.yaw),0,Math.cos(this.yaw)),cp=Math.cos(this.pitch),sp=Math.sin(this.pitch),near=clamp((this.arm-.6)/2.4,0,1),side=.34*near,P=new T.Vector3(this.pivot.x-f.z*side,this.pivot.y+1.52+.10*near,this.pivot.z+f.x*side);if(this.grid.dist(P.x,P.z)<.12){P.x=this.pivot.x;P.z=this.pivot.z;}
  const want=this.zoom*(1+.10*clamp((v-3.5)/3,0,1)),B=new T.Vector3(P.x-f.x*cp*want,P.y+sp*want,P.z-f.z*cp*want),free=this.grid.arm(P.x,P.y,P.z,B.x,B.y,B.z)*want,t=Math.max(.45,Math.min(want,free-.05));this.arm+=(t-this.arm)*(t<this.arm?1-Math.exp(-dt*26):1-Math.exp(-dt*3.2));if(this.arm>free)this.arm=Math.max(.45,free);
  c.position.set(P.x-f.x*cp*this.arm,P.y+sp*this.arm,P.z-f.z*cp*this.arm);const fl=this.grid.floor(c.position.x,c.position.z,this.pos.y)+.22;if(c.position.y<fl)c.position.y=fl;this.bob+=dt*v*2.1;c.position.y+=Math.sin(this.bob)*.012*clamp(v/5,0,1);
  const look=new T.Vector3(P.x+f.x*cp*12,P.y-sp*12,P.z+f.z*cp*12);c.lookAt(look);const hf=60+8*clamp((v-3.6)/2.6,0,1);this.fov+=(hf-this.fov)*(1-Math.exp(-dt*3));/* narrow upright screens get a taller view */const vf=aspect>=1?this.fov*.92:clamp(2*Math.atan(Math.tan(23*Math.PI/180)/aspect)*180/Math.PI,this.fov,82);if(Math.abs(c.fov-vf)>.02||c.aspect!==aspect){c.fov=vf;c.aspect=aspect;c.updateProjectionMatrix();}c.updateMatrixWorld();this.actor.visible=this.arm>.75;}
}
