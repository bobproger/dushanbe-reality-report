import {withTwins} from './ktx2Textures';
import {CarLod} from './carLod';
import * as T from 'three';
import {GLTFLoader,type GLTF} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {RoadMask,driveAnalogStep,type P} from './driveGeometry';
import {WalkCollision,joystick,cameraRelative,cameraLook,carBlocked,walkStep,cameraDistance,angleToward,clamp,wrap,type Ring,type Circle} from './motion33';
type Orbit={enabled:boolean;target:T.Vector3;update:()=>void};
type Opt={base:string;scene:T.Scene;camera:T.PerspectiveCamera;controls:Orbit;level:(x:number,z:number)=>number;walkSurfaces:{triangles:P[][];offset:number}[];triangles:P[][];obstacles:Ring[];treeRoots:Circle[];onDirty:()=>void;spawnMode?:'drive'|'walk';/** Stage 36: the minibus is optional (?car=1); without it nothing of it is loaded, shown or collided with */car?:boolean;/** inside the Android app */app?:boolean;/** dynamic sun shadows exist in this tier */sunShadows?:boolean};
type AudioAsset={url:string;kind:string};
type PointerRole='joy'|'look'|'gas'|'brake'|'sprint'|'handbrake';
type Ptr={role:PointerRole;x:number;y:number;el:HTMLElement};
const START={x:-180,z:-58.5,heading:0,speed:0,steer:0};
/** start of a walk without a car: on the paving in front of the Somoni monument, looking at it */
const WALK_START={x:66,z:-7,heading:3.05};
const WALK_SPEED=1.38,RUN_SPEED=4, WALK_SOURCE=.98,RUN_SOURCE=5.6;
export class DriveMode{
 active=true;
 private mask:RoadMask;private obstacle:WalkCollision;private walkSurfaces:{mask:RoadMask;offset:number}[];private idleRenderElapsed=0;
 private car=new T.Group();private actor=new T.Group();private mixer?:T.AnimationMixer;private actions=new Map<string,T.AnimationAction>();private action='';
 private steering:T.Object3D[]=[];private rolling:T.Object3D[]=[];
 private state={...START};private foot=new T.Vector3();private actorHeading=0;private walkVX=0;private walkVZ=0;private speed=0;
 private mode:'drive'|'walk'='walk';private keys=new Set<string>();private pointers=new Map<number,Ptr>();private joy={x:0,y:0,mag:0};
 private cameraYaw=0;private cameraPitch=.34;private renderYaw=0;private renderPitch=.34;private camDistance=4.6;private cameraInitialized=false;private cabYaw=0;private cabPitch=0;private cabinView=false;private cabEye=new T.Vector3();
 private camLook=new T.Vector3();private wantedCam=new T.Vector3();private wantedTarget=new T.Vector3();private camScratch=new T.Vector3();private prevWantedCam=new T.Vector3(Infinity,0,0);private prevWantedTarget=new T.Vector3(Infinity,0,0);private rotCache=new T.Quaternion();private posCache=new T.Vector3();
 private wheelsRadius=.33;private halfLength=3.25;private halfWidth=1.13;private wheelbase=4.34;private yaw=0;
 private readonly hasCar:boolean;private runLock=false;private sprintDown=0;private runButton?:HTMLButtonElement;private soundButton?:HTMLButtonElement;
 private ready=false;private actorReady=false;private hud=document.createElement('div');private readout=document.createElement('div');private joyBase=document.createElement('div');private joyKnob=document.createElement('div');private lookZone=document.createElement('div');private enterButton=document.createElement('button');private msg='';private msgUntil=0;private lastHUD='';
 private engine?:HTMLAudioElement;private ambience?:HTMLAudioElement;private roadAudio?:HTMLAudioElement;private rev?:HTMLAudioElement;private lastRev=0;private prevGas=false;private footsteps:HTMLAudioElement[]=[];private footTravel=0;private footIndex=0;private audioEnabled=false;private audioBusy=false;private audioManifest:AudioAsset[]=[];
 private inputStats={pointerStarts:0,pointerMoves:0,pointerEnds:0,cancellations:0,simSeconds:0,lastDt:0,maxDt:0,movementMeters:0,cameraDrags:0,maxConcurrent:0,collisionStops:0};private lastCameraClearance=1;
 constructor(private o:Opt){
  this.hasCar=o.car===true;this.mask=new RoadMask(o.triangles);this.obstacle=new WalkCollision(o.obstacles,o.treeRoots);this.walkSurfaces=o.walkSurfaces.map(s=>({mask:new RoadMask(s.triangles),offset:s.offset}));
  this.car.name='drive-user-minibus';this.actor.name='drive-user-animated-character';this.actor.visible=false;if(this.hasCar)o.scene.add(this.car);o.scene.add(this.actor);o.controls.enabled=false;
  o.camera.near=.12;o.camera.updateProjectionMatrix();this.buildUI();this.bind();
 }
 carLod:CarLod|null=null;
 async load(){
  const loader=(url:string)=>withTwins(new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),url).loadAsync(url);
  const [a]=await Promise.all([loader(this.o.base+'gameplay/Tripo_UnityReady_animated.glb'),this.hasCar?loader(this.o.base+'gameplay/minibus.glb').then(car=>this.addCar(car)):null]);
  const box=new T.Box3().setFromObject(a.scene),size=box.getSize(new T.Vector3()),s=1.78/Math.max(size.y,.1),c=box.getCenter(new T.Vector3());
  a.scene.scale.setScalar(s);a.scene.position.set(-c.x*s,-box.min.y*s,-c.z*s);this.actor.add(a.scene);if(!this.o.sunShadows)this.addContactShadow();
  a.scene.traverse(x=>{if(x instanceof T.Mesh){x.castShadow=true;x.receiveShadow=true;}});
  this.mixer=new T.AnimationMixer(a.scene);for(const clip of a.animations)this.actions.set(clip.name,this.mixer.clipAction(clip));
  this.actorReady=['Idle','Walk','Run','SitDown','IdleSitting','StandUp'].every(n=>this.actions.has(n));if(!this.actorReady)throw Error('Character animation clips missing');
  this.play('Idle');this.mixer.update(.001);
  this.ready=true;this.reset(this.o.spawnMode||'walk');this.follow(0,true);this.o.onDirty();
  try{this.audioManifest=await fetch(this.o.base+'gameplay/audio.json').then(r=>r.ok?r.json():[]);if(!this.hasCar)this.audioManifest=this.audioManifest.filter(a=>a.kind==='ambient'||a.kind==='footstep');}catch{}
  this.updateHUD();if(this.o.app)void this.toggleAudio();
 }
 /** soft contact shadow: the phone tiers have baked sun shadows only, without it the character seems to float */
 private addContactShadow(){
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d')!,r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'rgba(0,0,0,.62)');r.addColorStop(.45,'rgba(0,0,0,.34)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);
  const m=new T.Mesh(new T.PlaneGeometry(1.15,.95).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.name='character-contact-shadow';m.position.y=.012;m.renderOrder=2;this.actor.add(m);
 }
 private async addCar(car:GLTF){
  const carQuery=new URLSearchParams((globalThis as any).DUSTI_QUERY??location.search);
  const bb=new T.Box3().setFromObject(car.scene),sz=bb.getSize(new T.Vector3()),scale=6.5/sz.x;
  this.halfLength=sz.x*scale*.5+.04;this.halfWidth=sz.z*scale*.5+.04;this.wheelbase=.6528*scale;this.wheelsRadius=.0505*scale;
  const center=bb.getCenter(new T.Vector3());car.scene.scale.setScalar(scale);car.scene.position.set(-center.x*scale,-bb.min.y*scale,-center.z*scale);
  this.cabEye.set((.22-center.x)*scale,(.055-bb.min.y)*scale,(-.055-center.z)*scale);this.car.add(car.scene);if(!/^(high|ultra)$/.test(carQuery.get('quality')||'')&&carQuery.get('carLod')!=='0')this.carLod=await CarLod.load(this.o.base,car,this.car,carQuery.get('clusters')!=='0'&&carQuery.get('carClusters')!=='0');
  for(const n of ['Wheel_FL_SteerPivot','Wheel_FR_SteerPivot']){const p=car.scene.getObjectByName(n);if(!p)throw Error('Missing front steering pivot '+n);this.steering.push(p);}
  for(const n of ['Wheel_FL_Roll','Wheel_FR_Roll','Wheel_RL_Roll','Wheel_RR_Roll']){const p=car.scene.getObjectByName(n);if(!p)throw Error('Missing wheel '+n);this.rolling.push(p);}
  car.scene.traverse(x=>{if(x instanceof T.Mesh){x.castShadow=true;x.receiveShadow=true;}});
 }
 private buildUI(){
  const s=document.createElement('style');s.textContent=`
  html.stage33Drive,body.stage33Drive{overscroll-behavior:none;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}
  #driveHUD{position:fixed;inset:0;pointer-events:none;z-index:7;color:#fff;font:14px system-ui,sans-serif;touch-action:none;--pad:max(clamp(12px,2.5vw,25px),env(safe-area-inset-left,0px),env(safe-area-inset-right,0px))}
  #driveHUD .driveRead{pointer-events:none;position:absolute;top:max(10px,env(safe-area-inset-top));left:var(--pad);padding:9px 12px;background:#10212bd9;border-radius:9px;white-space:pre-line;font-size:clamp(11px,2.7vw,14px);max-width:40vw;z-index:6}
  #driveHUD .lookZone{pointer-events:auto;position:absolute;right:0;top:0;bottom:0;width:53%;touch-action:none;cursor:grab;z-index:1}
  #driveHUD .lookZone:active{cursor:grabbing}
  #driveHUD .lookHint{position:absolute;right:var(--pad);top:45%;font-size:12px;opacity:.58;pointer-events:none;text-shadow:0 1px 3px #000}
  #driveHUD .joyBase{position:absolute;left:var(--pad);bottom:max(var(--pad),env(safe-area-inset-bottom));width:clamp(112px,23vw,156px);height:clamp(112px,23vw,156px);border-radius:50%;border:2px solid #e5f2f2a0;background:#1b354877;pointer-events:auto;touch-action:none;z-index:4;display:grid;place-items:center;box-shadow:inset 0 0 24px #0005}
  #driveHUD .joyBase::after{content:'+';font-size:23px;color:#ffffff72;pointer-events:none}
  #driveHUD .joyKnob{position:absolute;left:50%;top:50%;width:43%;height:43%;margin-left:-21.5%;margin-top:-21.5%;border:1px solid #c8e2e6;border-radius:50%;background:#d0e4e9bf;box-shadow:0 3px 8px #0006;pointer-events:none;transform:translate(0,0)}
  #driveHUD .joyLabel{position:absolute;bottom:calc(max(var(--pad),env(safe-area-inset-bottom)) + clamp(112px,23vw,156px) + 6px);left:var(--pad);color:#f3fcff;text-shadow:0 1px 3px #000;font-size:12px;pointer-events:none}
  #driveHUD .driveActions{position:absolute;right:var(--pad);bottom:max(var(--pad),env(safe-area-inset-bottom));display:flex;gap:9px;align-items:flex-end;pointer-events:auto;z-index:5}
  #driveHUD button,#driveHUD select{touch-action:none;border:1px solid #9dbac9;background:#183849e8;color:white;border-radius:12px;font:600 14px system-ui;padding:12px 15px;min-height:42px;user-select:none;-webkit-user-select:none}
  #driveHUD button[data-held=true],#driveHUD button:active{background:#558189}
  #driveHUD .driveActions button{min-width:clamp(59px,12vw,90px);min-height:clamp(60px,12vw,92px);border-radius:18px}
  #driveHUD .driveTools{position:absolute;right:var(--pad);top:max(10px,env(safe-area-inset-top));display:flex;gap:5px;pointer-events:auto;z-index:6;flex-wrap:wrap;justify-content:flex-end;max-width:56vw}
  #driveHUD .driveTools button,#driveHUD .driveTools select{padding:8px 10px;font-size:clamp(10px,2.6vw,13px);min-height:36px}
  #driveHUD [hidden]{display:none!important}
  #driveHUD button.on{background:#2f8f74;border-color:#a9ecd6}
  #driveHUD.walkOnly .driveRead{left:50%;transform:translateX(-50%)}#driveHUD.walkOnly .driveRead:empty,#driveHUD.walkOnly .joyLabel{display:none}#driveHUD.walkOnly .driveActions button{min-width:76px;min-height:76px;border-radius:50%;margin:0 clamp(6px,2vw,20px) clamp(6px,2vw,20px) 0}#driveHUD.walkOnly .lookHint{transition:opacity .6s}#driveHUD.walkOnly.played .lookHint{opacity:0}
  @media (max-height:460px){#driveHUD .driveRead{padding:5px 8px;font-size:10px}#driveHUD .driveTools button,#driveHUD .driveTools select{min-height:29px;padding:5px 7px}#driveHUD .joyBase{width:105px;height:105px}#driveHUD .joyLabel{bottom:calc(var(--pad) + 110px)}#driveHUD .driveActions button{min-height:54px}}
  `;document.head.append(s);document.documentElement.classList.add('stage33Drive');document.body.classList.add('stage33Drive');document.body.classList.remove('showUI');
  this.hud.id='driveHUD';this.readout.className='driveRead';this.hud.append(this.readout);
  this.lookZone.className='lookZone';this.lookZone.setAttribute('aria-label','Поворот камеры');const hint=document.createElement('span');hint.className='lookHint';hint.textContent='Камера: проведите по экрану';this.lookZone.append(hint);this.hud.append(this.lookZone);this.bindPointer(this.lookZone,'look');
  this.joyBase.className='joyBase';this.joyBase.setAttribute('aria-label','Джойстик движения');this.joyKnob.className='joyKnob';this.joyBase.append(this.joyKnob);this.hud.append(this.joyBase);this.bindPointer(this.joyBase,'joy');
  const label=document.createElement('div');label.className='joyLabel';label.id='driveJoyLabel';label.textContent='Движение';this.hud.append(label);
  const actions=document.createElement('div');actions.className='driveActions';
  for(const [text,role] of [['Бег','sprint'],['Тормоз','brake'],['Газ','gas'],['Стоп','handbrake']] as [string,PointerRole][]){if(!this.hasCar&&role!=='sprint')continue;const b=document.createElement('button');b.textContent=text;b.dataset.key=role;b.dataset.mode=role==='sprint'?'walk':'drive';actions.append(b);this.bindPointer(b,role);if(role==='sprint'&&!this.hasCar){this.runButton=b;b.addEventListener('pointerdown',()=>this.sprintDown=performance.now());b.addEventListener('pointerup',()=>{if(performance.now()-this.sprintDown<350){this.runLock=!this.runLock;b.classList.toggle('on',this.runLock);}});}}
  this.hud.append(actions);
  const tools=document.createElement('div');tools.className='driveTools';this.enterButton.textContent='Сесть';this.enterButton.dataset.action='enter';this.enterButton.onclick=()=>this.toggleActor();if(this.hasCar)tools.append(this.enterButton);else this.hud.classList.add('walkOnly');
  for(const [text,fn] of [['Звук',()=>this.toggleAudio()],['Камера',()=>this.toggleCamera()],['Сброс',()=>this.reset('walk')],['FPS',()=>window.dispatchEvent(new Event('dusti-perf-toggle'))]] as [string,()=>void][]) {const b=document.createElement('button');b.textContent=text;b.onclick=fn;if(text==='Звук')this.soundButton=b;tools.append(b);}
  const profile=document.createElement('select');profile.setAttribute('aria-label','Графика');const q=new URLSearchParams((globalThis as any).DUSTI_QUERY??location.search),mobile=matchMedia('(pointer: coarse)').matches&&navigator.maxTouchPoints>0;
  const current=q.get('quality')==='hybrid2k'?'hybrid2k':q.get('quality')==='hybrid'?'hybrid':q.get('quality')==='ultra'?'ultra':q.get('quality')==='high'?'high':q.get('perfCull')==='1'?'fast':q.get('quality')==='low'||mobile?'low':'high';
  for(const [v,l] of [['low','LOW'],['fast','FAST'],['hybrid','HYBRID'],['hybrid2k','HYBRID+'],['high','HIGH'],['ultra','ULTRA']]){const op=document.createElement('option');op.value=v;op.textContent=l;profile.append(op);}profile.value=current;
  profile.onchange=()=>{const u=new URL(location.href);u.searchParams.set('quality',profile.value==='fast'?'low':profile.value);u.searchParams.set('perfCull',profile.value==='fast'||profile.value==='hybrid'||profile.value==='hybrid2k'?'1':'0');location.assign(u.href);};if(!this.o.app)tools.append(profile);else this.addCredits(tools);this.hud.append(tools);document.body.append(this.hud);this.updateHUD();
 }
 /** authors and licences of maps, models and sounds (CC BY and ODbL require them in the app) */
 private addCredits(tools:HTMLElement){
  const b=document.createElement('button'),box=document.createElement('div');b.textContent='Авторы';box.hidden=true;box.style.cssText='position:absolute;inset:0;z-index:20;pointer-events:auto;touch-action:pan-y;overflow:auto;padding:20px var(--pad);background:#0d1a22f5;white-space:pre-wrap;font:12px/1.5 system-ui';
  b.onclick=async()=>{box.hidden=false;box.textContent='Нажмите в любом месте, чтобы вернуться в игру.\n\nКарта: © участники OpenStreetMap, лицензия ODbL.\n\n'+await fetch(this.o.base+'licenses.txt').then(r=>r.ok?r.text():'').catch(()=>'');};box.onclick=()=>{box.hidden=true;};tools.append(b);this.hud.append(box);
 }
 private bindPointer(el:HTMLElement,role:PointerRole){
  el.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;if([...this.pointers.values()].some(p=>p.role===role))return;e.preventDefault();e.stopPropagation();try{el.setPointerCapture(e.pointerId);}catch{}this.pointers.set(e.pointerId,{role,x:e.clientX,y:e.clientY,el});el.dataset.held='true';this.inputStats.pointerStarts++;this.inputStats.maxConcurrent=Math.max(this.inputStats.maxConcurrent,this.pointers.size);if(role==='joy')this.updateJoy(e.clientX,e.clientY);this.o.onDirty();},{passive:false});
  el.addEventListener('pointermove',e=>{const p=this.pointers.get(e.pointerId);if(!p)return;e.preventDefault();const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;this.inputStats.pointerMoves++;if(role==='joy')this.updateJoy(e.clientX,e.clientY);else if(role==='look'){this.inputStats.cameraDrags++;if(this.inside){this.cabYaw=clamp(this.cabYaw+dx*.004,-.9,.9);this.cabPitch=clamp(this.cabPitch+dy*.004,-.55,.55);}else{const v=cameraLook(this.cameraYaw,this.cameraPitch,dx,dy,innerWidth);this.cameraYaw=v.yaw;this.cameraPitch=v.pitch;}this.o.onDirty();}},{passive:false});
  const end=(e:PointerEvent)=>{if(!this.pointers.has(e.pointerId))return;e.preventDefault();this.releasePointer(e.pointerId,e.type==='pointercancel');};
  for(const ev of ['pointerup','pointercancel','lostpointercapture'] as const)el.addEventListener(ev,end,{passive:false});
  el.addEventListener('contextmenu',e=>e.preventDefault());
 }
 private updateJoy(x:number,y:number){const r=this.joyBase.getBoundingClientRect(),radius=Math.max(1,r.width*.36);this.joy=joystick(x-r.left-r.width/2,y-r.top-r.height/2,radius);this.joyKnob.style.transform='translate('+Math.round(this.joy.x*radius)+'px,'+Math.round(-this.joy.y*radius)+'px)';}
 private releasePointer(id:number,cancelled=false){const p=this.pointers.get(id);if(!p)return;this.pointers.delete(id);p.el.dataset.held='false';if(p.role==='joy'){this.joy={x:0,y:0,mag:0};this.joyKnob.style.transform='translate(0,0)';}this.inputStats.pointerEnds++;if(cancelled)this.inputStats.cancellations++;this.o.onDirty();}
 private bind(){
  const map:Record<string,string>={w:'forward',arrowup:'forward',s:'back',arrowdown:'back',a:'left',arrowleft:'left',d:'right',arrowright:'right',' ':'handbrake',shift:'sprint',q:'lookLeft',e:'lookRight'};
  addEventListener('keydown',e=>{if((e.target as HTMLElement)?.tagName==='SELECT')return;const k=e.key.toLowerCase();if(map[k]){this.keys.add(map[k]);e.preventDefault();}if(k==='f'&&!e.repeat){this.toggleActor();e.preventDefault();}if(k==='r'&&!e.repeat)this.reset('walk');if(k==='c'&&!e.repeat)this.toggleCamera();});
  addEventListener('keyup',e=>{const k=map[e.key.toLowerCase()];if(k)this.keys.delete(k);});addEventListener('blur',()=>this.clearInput());document.addEventListener('visibilitychange',()=>{if(document.hidden)this.clearInput();if(this.audioEnabled)for(const m of [this.ambience,this.engine,this.roadAudio])if(document.hidden)m?.pause();else m?.play().catch(()=>{});});
 }
 clearInput(){this.keys.clear();for(const id of [...this.pointers.keys()])this.releasePointer(id,true);this.joy={x:0,y:0,mag:0};this.joyKnob.style.transform='translate(0,0)';this.state.speed=0;this.walkVX=this.walkVZ=this.speed=0;}
 private pressed(k:string){if(this.keys.has(k))return true;for(const p of this.pointers.values())if(p.role===k)return true;return false;}
 private ground(x:number,z:number){return this.o.level(x,z)+(this.walkSurfaces.find(s=>s.mask.has(x,z))?.offset??.11)+.012;}
 private drivingBlocked(x:number,z:number,r=.28){return this.hasCar&&carBlocked(x,z,r,this.state,this.halfLength,this.halfWidth);}
 private blocked(x:number,z:number,r=.28){return this.obstacle.blocked(x,z,r)||this.drivingBlocked(x,z,r);}
 private doorPoint(){const s=this.state,c=Math.cos(s.heading),n=Math.sin(s.heading),forward=1.35,side=-(this.halfWidth+.48);return{x:s.x+c*forward-n*side,z:s.z+n*forward+c*side};}
 private exitCandidate(){const d=this.doorPoint(),s=this.state,c=Math.cos(s.heading),n=Math.sin(s.heading);for(const side of [1,-1])for(const shift of [0,.4,-.4,1,-1]){const x=side===1?d.x+c*shift:s.x+c*(1.35+shift)-n*(this.halfWidth+.48),z=side===1?d.z+n*shift:s.z+n*(1.35+shift)+c*(this.halfWidth+.48);if(!this.blocked(x,z,.27))return{x,z};}return null;}
 private applyPose(){const s=this.state;this.car.position.set(s.x,this.o.level(s.x,s.z)+.255,s.z);this.car.rotation.y=-s.heading;for(const p of this.steering)p.rotation.y=-s.steer;for(const p of this.rolling)p.rotation.z=this.yaw;}
 private play(name:string,timeScale=1){const next=this.actions.get(name);if(!next)return;if(this.action!==name){this.actions.get(this.action)?.fadeOut(.17);next.reset().fadeIn(.17).play();this.action=name;}next.timeScale=timeScale;}
 get inside(){return this.cabinView&&this.mode==='drive';}
 private toggleCamera(){if(!this.ready)return;if(this.mode==='drive'){this.cabinView=!this.cabinView;this.cabYaw=this.cabPitch=0;}else{this.cameraYaw=this.actorHeading;this.cameraPitch=.34;}this.cameraInitialized=false;this.follow(0,true);this.o.onDirty();}
 private notice(text:string){this.msg=text;this.msgUntil=performance.now()+2200;this.updateHUD();}
 private toggleActor(){if(!this.ready||!this.hasCar)return;if(this.mode==='drive'){
  if(Math.abs(this.state.speed)>.55){this.notice('Сначала остановитесь');return;}const p=this.exitCandidate();if(!p){this.notice('Нет места для выхода');return;}
  this.mode='walk';this.cabinView=false;this.foot.set(p.x,this.ground(p.x,p.z),p.z);this.actor.position.copy(this.foot);this.actorHeading=this.state.heading;this.actor.rotation.y=-this.actorHeading;this.actor.visible=true;this.play('Idle');
 }else{const d=this.doorPoint();if(Math.hypot(this.foot.x-d.x,this.foot.z-d.z)>2.15){this.notice('Подойдите к водительской двери');return;}this.mode='drive';this.actor.visible=false;this.cameraYaw=this.state.heading;this.cameraPitch=.31;}
 this.clearInput();this.msg='';this.cameraInitialized=false;this.follow(0,true);this.o.onDirty();this.updateHUD();
 }
 private reset(mode:'walk'|'drive'='walk'){
  if(!this.hasCar){this.resetWalk();return;}
  this.state={...START};if(!this.mask.fits(this.state.x,this.state.z,0,this.halfLength,this.halfWidth))this.state.z=-60.15;
  if(!this.mask.fits(this.state.x,this.state.z,0,this.halfLength,this.halfWidth))throw Error('Spawn road fit failed');
  this.yaw=0;this.clearInput();this.applyPose();this.mode=mode;this.cabinView=false;this.actor.visible=mode==='walk';this.cameraYaw=0;this.cameraPitch=mode==='walk'?.28:.31;this.actorHeading=0;
  if(mode==='walk'){const p=this.exitCandidate();if(!p)throw Error('No safe pedestrian spawn');this.foot.set(p.x,this.ground(p.x,p.z),p.z);this.actor.position.copy(this.foot);this.actor.rotation.y=0;this.play('Idle');}
  this.cameraInitialized=false;this.msg='';this.follow(0,true);this.updateHUD();this.o.onDirty();
 }
 private resetWalk(){
  // the nearest free spot around the start, so a changed map can never trap the character
  let x=WALK_START.x,z=WALK_START.z;for(let r=0;r<12&&this.blocked(x,z,.4);r+=.5)for(let k=0;k<12&&this.blocked(x,z,.4);k++){x=WALK_START.x+r*Math.cos(k*Math.PI/6);z=WALK_START.z+r*Math.sin(k*Math.PI/6);}
  this.clearInput();this.runLock=false;this.runButton?.classList.remove('on');this.mode='walk';this.cabinView=false;this.foot.set(x,this.ground(x,z),z);this.actorHeading=this.cameraYaw=WALK_START.heading;this.cameraPitch=.1;this.actor.position.copy(this.foot);this.actor.rotation.y=-this.actorHeading;this.actor.visible=true;this.play('Idle');
  this.cameraInitialized=false;this.msg='';this.follow(0,true);this.updateHUD();this.o.onDirty();
 }
 private async toggleAudio(){
  if(this.audioBusy)return;if(!this.audioManifest.length){this.notice('Звук не загружен');return;}
  if(this.audioEnabled){this.engine?.pause();this.ambience?.pause();this.roadAudio?.pause();this.rev?.pause();for(const a of this.footsteps)a.pause();this.footsteps=[];this.audioEnabled=false;this.updateHUD();return;}
  this.audioBusy=true;try{for(const a of this.audioManifest){const m=new Audio(URL.createObjectURL(await fetch(this.o.base+a.url).then(r=>r.blob())));m.loop=a.kind!=='rev'&&a.kind!=='footstep';m.volume=a.kind==='engine'?.3:a.kind==='road'?0:a.kind==='rev'?.22:.35;if(a.kind==='engine')this.engine=m;else if(a.kind==='ambient')this.ambience=m;else if(a.kind==='road')this.roadAudio=m;else if(a.kind==='rev'){this.rev=m;continue;}else if(a.kind==='footstep'){m.volume=.4;this.footsteps.push(m);continue;}await m.play();}this.audioEnabled=true;}catch(e){this.engine?.pause();this.ambience?.pause();this.roadAudio?.pause();this.rev?.pause();for(const m of this.footsteps)m.pause();this.footsteps=[];this.audioEnabled=false;this.notice('Нажмите «Звук» ещё раз');console.warn('[drive audio]',e);}finally{this.audioBusy=false;}this.updateHUD();
 }
 private follow(dt:number,snap=false){
  const cam=this.o.camera;
  if(this.inside){this.car.updateMatrixWorld(true);cam.position.copy(this.car.localToWorld(this.cabEye.clone()));const yaw=this.state.heading+this.cabYaw,pitch=this.cabPitch;this.camLook.set(cam.position.x+Math.cos(yaw)*Math.cos(pitch),cam.position.y+Math.sin(pitch),cam.position.z+Math.sin(yaw)*Math.cos(pitch));this.o.controls.target.copy(this.camLook);cam.lookAt(this.camLook);if(cam.near!==.05||cam.fov!==65){cam.near=.05;cam.fov=65;cam.updateProjectionMatrix();}this.cameraInitialized=true;return;}
  if(cam.near!==.12||cam.fov!==58){cam.near=.12;cam.fov=58;cam.updateProjectionMatrix();}
  const driving=this.mode==='drive',p=driving?this.car.position:this.actor.position,distance=driving?8.0:4.4;
  this.wantedTarget.set(p.x,p.y+(driving?1.3:1.15),p.z);
  const initial=snap||!this.cameraInitialized,alpha=initial?1:1-Math.exp(-Math.max(dt,.001)*11);
  this.renderYaw=initial?this.cameraYaw:wrap(this.renderYaw+wrap(this.cameraYaw-this.renderYaw)*alpha);
  this.renderPitch=initial?this.cameraPitch:this.renderPitch+(this.cameraPitch-this.renderPitch)*alpha;
  this.camLook.lerp(this.wantedTarget,alpha);
  // Interpolate angles around the actual smoothed focus instead of lerping camera
  // Cartesian positions across the avatar on a large swipe. Collision is checked
  // on this actual intermediate orbit ray, not on the un-smoothed target direction.
  const c=Math.cos(this.renderYaw),n=Math.sin(this.renderYaw),cp=Math.cos(this.renderPitch),sp=Math.sin(this.renderPitch);
  this.wantedCam.set(this.camLook.x-c*distance*cp,this.camLook.y+distance*sp,this.camLook.z-n*distance*cp);
  let f=this.lastCameraClearance;if(initial||this.wantedCam.distanceToSquared(this.prevWantedCam)>1e-7||this.camLook.distanceToSquared(this.prevWantedTarget)>1e-7){f=cameraDistance(this.camLook,this.wantedCam,(x,z)=>this.obstacle.blocked(x,z,.18,true)||(!driving&&this.drivingBlocked(x,z,.18)));this.prevWantedCam.copy(this.wantedCam);this.prevWantedTarget.copy(this.camLook);}
  this.lastCameraClearance=f;const desiredDistance=f*distance;this.camDistance=initial||desiredDistance<this.camDistance?desiredDistance:this.camDistance+(desiredDistance-this.camDistance)*alpha;
  cam.position.set(this.camLook.x-c*this.camDistance*cp,this.camLook.y+this.camDistance*sp,this.camLook.z-n*this.camDistance*cp);
  cam.position.y=Math.max(cam.position.y,this.ground(cam.position.x,cam.position.z)+.32);
  this.o.controls.target.copy(this.camLook);cam.lookAt(this.camLook);this.cameraInitialized=true;
 }
 private movement(dt:number){
  const x=clamp(this.joy.x+(this.pressed('right')?1:0)-(this.pressed('left')?1:0),-1,1),y=clamp(this.joy.y+(this.pressed('forward')?1:0)-(this.pressed('back')?1:0),-1,1),run=this.pressed('sprint')||this.runLock;
  const relative=cameraRelative(x,y,this.renderYaw),targetSpeed=run?RUN_SPEED:WALK_SPEED,tx=relative.x*targetSpeed,tz=relative.z*targetSpeed;
  let travel=0,rest=dt;if(Math.hypot(tx,tz)<.001&&Math.hypot(this.walkVX,this.walkVZ)<.001){this.walkVX=this.walkVZ=this.speed=0;this.play('Idle');this.mixer?.update(dt);return;}while(rest>1e-8){const h=Math.min(.025,rest),factor=1-Math.exp(-h*(Math.hypot(tx,tz)>.02?11:15));this.walkVX+=(tx-this.walkVX)*factor;this.walkVZ+=(tz-this.walkVZ)*factor;
   if(Math.hypot(this.walkVX,this.walkVZ)<.018&&Math.hypot(tx,tz)<.018)this.walkVX=this.walkVZ=0;
   const prevX=this.foot.x,prevZ=this.foot.z,m=walkStep(prevX,prevZ,this.walkVX*h,this.walkVZ*h,(a,b)=>this.blocked(a,b,.28));const moved=Math.hypot(m.x-prevX,m.z-prevZ);travel+=moved;
   if(moved>1e-6){this.actorHeading=angleToward(this.actorHeading,Math.atan2(m.z-prevZ,m.x-prevX),h*10);const ground=this.ground(m.x,m.z);this.foot.set(m.x,ground,m.z);}else if(Math.hypot(this.walkVX,this.walkVZ)>.2){this.inputStats.collisionStops++;}
   rest-=h;
  }
  this.speed=dt>1e-6?travel/dt:0;this.inputStats.movementMeters+=travel;this.actor.position.copy(this.foot);this.actor.rotation.y=-this.actorHeading;
  const name=this.speed>.08?(run?'Run':'Walk'):'Idle';this.play(name,name==='Run'?clamp(this.speed/RUN_SOURCE,.12,1.35):name==='Walk'?clamp(this.speed/WALK_SOURCE,.08,1.8):1);this.mixer?.update(dt);
  if(this.audioEnabled&&this.footsteps.length&&travel>0){this.footTravel+=travel;if(this.footTravel>=(run?.83:.68)){this.footTravel=0;const a=this.footsteps[this.footIndex++%this.footsteps.length];a.currentTime=0;a.play().catch(()=>{});}}
 }
 tick(realDt:number){
  if(!this.ready)return false;const dt=clamp(realDt,0,.5);this.inputStats.lastDt=dt;this.inputStats.maxDt=Math.max(this.inputStats.maxDt,dt);this.inputStats.simSeconds+=dt;
  this.posCache.copy(this.o.camera.position);this.rotCache.copy(this.o.camera.quaternion);const oldX=this.state.x,oldZ=this.state.z,oldH=this.state.heading,oldSteer=this.state.steer;
  const keyboardLook=(this.pressed('lookRight')?1:0)-(this.pressed('lookLeft')?1:0);if(keyboardLook){if(this.inside)this.cabYaw=clamp(this.cabYaw+keyboardLook*dt*1.5,-.9,.9);else this.cameraYaw=wrap(this.cameraYaw+keyboardLook*dt*1.5);}
  if(this.mode==='drive'){
   const turn=clamp(this.joy.x+(this.pressed('right')?1:0)-(this.pressed('left')?1:0),-1,1),throttle=clamp(Math.max(this.joy.y,this.pressed('gas')||this.pressed('forward')?1:0),0,1),brake=clamp(Math.max(-this.joy.y,this.pressed('brake')||this.pressed('back')?1:0),0,1);
   const inp={turn,throttle,brake,handbrake:this.pressed('handbrake')};let rest=dt;while(rest>1e-8){const h=Math.min(.025,rest),old=this.state;this.state=driveAnalogStep(old,inp,h,this.mask,this.halfLength,this.halfWidth,this.wheelbase);const d=Math.hypot(this.state.x-old.x,this.state.z-old.z);this.yaw-=d*Math.sign(this.state.speed)/this.wheelsRadius;rest-=h;}
   this.applyPose();
  }else this.movement(dt);
  if(this.audioEnabled&&this.engine){this.engine.volume=this.mode==='drive'?.25+.25*Math.min(1,Math.abs(this.state.speed)/13.3):.12;this.engine.playbackRate=.85+.5*Math.min(1,Math.abs(this.state.speed)/13.3);if(this.roadAudio)this.roadAudio.volume=this.mode==='drive'?Math.min(.44,Math.abs(this.state.speed)/13.3*.44):0;if(this.ambience)this.ambience.volume=this.mode==='drive'?.22:.4;const gas=this.mode==='drive'&&(this.pressed('gas')||this.pressed('forward')||this.joy.y>.3);if(gas&&!this.prevGas&&performance.now()-this.lastRev>4200&&this.rev){this.lastRev=performance.now();this.rev.currentTime=0;this.rev.play().catch(()=>{});}this.prevGas=gas;}
  this.follow(dt);this.updateHUD();this.idleRenderElapsed+=dt;const changed=Math.abs(this.state.x-oldX)+Math.abs(this.state.z-oldZ)+Math.abs(this.state.heading-oldH)+Math.abs(this.state.steer-oldSteer)>1e-7;
  this.carLod?.update(this.o.camera);const active=this.mode==='walk'&&this.speed>.025||changed||this.o.camera.position.distanceToSquared(this.posCache)>1e-7||1-Math.abs(this.o.camera.quaternion.dot(this.rotCache))>1e-8;const idlePose=this.mode==='walk'&&this.idleRenderElapsed>=.05;if(active||idlePose)this.idleRenderElapsed=0;return active||idlePose;
 }
 private updateHUD(){
  if(this.msg&&performance.now()>this.msgUntil)this.msg='';this.soundButton?.classList.toggle('on',this.audioEnabled);if(!this.hasCar){if(this.inputStats.movementMeters>3)this.hud.classList.add('played');const line=this.ready?this.msg:'Загрузка героя…';if(line!==this.lastHUD){this.readout.textContent=line;this.lastHUD=line;}return;}const drive=this.mode==='drive',door=this.doorPoint(),near=Math.hypot(this.foot.x-door.x,this.foot.z-door.z)<=2.15;
  const text=!this.ready?'Загрузка автомобиля и героя…':drive?Math.round(Math.abs(this.state.speed)*3.6)+' км/ч  '+(this.state.speed<-.1?'R':'D'):'Пешком · '+(this.speed>2?'Бег':this.speed>.08?'Ходьба':'Стоит');
  const line=text+'\n'+(drive?'Джойстик: руль / газ':'Джойстик: движение')+'\n'+(this.audioEnabled?'Звук включён':'Звук выключен')+(this.msg?'\n'+this.msg:'');if(this.lastHUD!==line){this.readout.textContent=line;this.lastHUD=line;}
  const enterText=drive?'Выйти':near?'Сесть в машину':'Подойдите к двери';if(this.enterButton.textContent!==enterText)this.enterButton.textContent=enterText;
  const disabled=!this.ready||(!drive&&!near);if(this.enterButton.disabled!==disabled)this.enterButton.disabled=disabled;for(const b of this.hud.querySelectorAll<HTMLButtonElement>('[data-mode]')){const h=b.dataset.mode!==this.mode;if(b.hidden!==h)b.hidden=h;}
  const label=this.hud.querySelector('#driveJoyLabel'),labelText=drive?'Руль / газ':'Движение';if(label&&label.textContent!==labelText)label.textContent=labelText;
 }
 get info(){const c=this.doorPoint();return{carLod:this.carLod?.info??null,ready:this.ready,characterReady:this.actorReady,mode:this.mode,camera:this.inside?'driver-study':'orbit',cameraYaw:this.cameraYaw,cameraPitch:this.cameraPitch,actualOrbitYaw:this.renderYaw,actualOrbitPitch:this.renderPitch,orbitDistance:this.camDistance,cabYaw:this.cabYaw,cabPitch:this.cabPitch,cameraClearance:this.lastCameraClearance,position:[this.state.x,this.car.position.y,this.state.z],speed:this.state.speed,heading:this.state.heading,steer:this.state.steer,roll:this.yaw,roadFit:this.mask.fits(this.state.x,this.state.z,this.state.heading,this.halfLength,this.halfWidth),actor:this.actor.position.toArray(),actorHeading:this.actorHeading,actorSpeed:this.speed,doorDistance:Math.hypot(this.foot.x-c.x,this.foot.z-c.z),animation:this.action,animationTimeScale:this.actions.get(this.action)?.timeScale,clips:[...this.actions.keys()],audioEnabled:this.audioEnabled,recordings:this.audioManifest.map(a=>a.kind),wheels:this.rolling.length,steering:this.steering.length,vehicleLengthM:6.5,joystick:{...this.joy},pointerRoles:[...this.pointers.values()].map(p=>p.role),inputStats:{...this.inputStats},collision:'mapped footprints/water/tree-root approximate radii + car rectangle; no rigid-body physics; camera horizontal ray guard',limitation:'kinematic road footprint, no traffic/collision physics, fused exterior doors, modeled cabin not interactive'};}
}
