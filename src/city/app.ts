/** Dushanbe, an invented compact city with 28 recognisable places. Start, frame loop and quality control. */
import * as T from 'three';
import {sharedKtx2,releaseKtx2} from '../sharedKtx2';
import {LIGHT} from './light';
import {CITY,cityMaterial} from './material';
import {loadSky} from './sky';
import {bytes,Jobs,type Mark,type WorldData} from './data';
import {CityWorld} from './world';
import {CityTrees} from './trees';
import {Streets,Traffic,People} from './life';
import {SunMaps} from './shadow';
import {WalkGrid} from './walk';
import {Player} from './player';
import {Drive,outOfCar} from './drive';
import {UI} from './ui';
import {Sound} from './sound';
import {bigFlag,mountains,water} from './back';
const Q=new URLSearchParams((globalThis as any).DUSTI_QUERY??location.search),base=import.meta.env.BASE_URL,test=Q.has('test'),still=Q.has('still');
const loadEl=document.querySelector<HTMLElement>('#load')!,loadText=document.querySelector<HTMLElement>('#loadText'),bar=document.querySelector<HTMLElement>('#loadBar i');
const fail=(e:any)=>{console.error(e);loadEl.style.display='grid';if(loadText)loadText.textContent='Не получилось загрузить город. Закрой игру и открой ещё раз. ('+(e?.message||e)+')';};
const progress=(f:number,t?:string)=>{if(bar)bar.style.width=Math.round(f*100)+'%';if(t&&loadText)loadText.textContent=t;};
/** the film curve of the city: soft toe, so that shade under trees keeps its detail, and a long shoulder for white walls in the sun */
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }','vec3 CustomToneMapping( vec3 color ) { color*=toneMappingExposure;color=max(vec3(0.),mix(vec3(dot(color,vec3(.2126,.7152,.0722))),color,1.10));color=color/(color+.155)*1.019;return pow(min(color,vec3(1.)),vec3(2.2)); }');
const photoTone=(r:T.WebGLRenderer)=>{r.toneMapping=T.CustomToneMapping;r.toneMappingExposure=.55;};
async function start(){
 const mem=(navigator as any).deviceMemory||4,phone=/Android|iPhone|iPad/i.test(navigator.userAgent)||matchMedia('(pointer:coarse)').matches,pick=Q.get('q')||(()=>{try{return localStorage.getItem('dusti-city-q')||'auto';}catch{return'auto';}})(),lite=pick==='low'||(pick==='auto'&&mem<=3),rich=pick==='high'||(!phone&&!test&&pick==='auto');
 const renderer=new T.WebGLRenderer({antialias:Q.get('aa')!=='0',powerPreference:'high-performance',stencil:false,alpha:false,preserveDrawingBuffer:test});photoTone(renderer);renderer.info.autoReset=false;
 const gl=renderer.getContext();const scene=new T.Scene();scene.matrixWorldAutoUpdate=true;const camera=new T.PerspectiveCamera(60,1,.22,9000);document.body.prepend(renderer.domElement);
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();location.reload();});
 const maxDpr=Number(Q.get('dpr'))||Math.min(devicePixelRatio||1,phone?1.9:2),minDpr=Math.min(maxDpr,.7);let dpr=Number(Q.get('dpr'))||Math.min(maxDpr,phone?(lite?1.1:1.4):maxDpr),W=0,H=0;
 const size=()=>{W=Math.max(1,innerWidth);H=Math.max(1,innerHeight);/* never more than about two million pixels */const cap=Math.sqrt((rich?5e6:1.9e6)/(W*H));renderer.setPixelRatio(Math.min(dpr,cap));renderer.setSize(W,H);};size();addEventListener('resize',size);
 progress(.03,'Загрузка города…');const jobs=new Jobs(phone?2:3),c=base+'city/';
 const world:WorldData=await(await fetch(c+'world.json')).json();progress(.08);
 const k=sharedKtx2(base,renderer);let n=0;const tick=<A>(p:Promise<A>)=>p.then(v=>{progress(.08+.52*(++n/11));return v;});
 const [alb,nrm,far,pvsZ,shadeZ,walkF,propsB,propsJ,treesB,hillB,hillT]=await Promise.all([tick(k.loadAsync(c+'albedo.ktx2')),tick(k.loadAsync(c+'normal.ktx2')),tick(bytes(c+'far.bin')),tick(bytes(c+'pvs.bin')),tick(bytes(c+'shade.bin')),tick(bytes(c+'walk.bin')),tick(bytes(c+'props.bin')),tick(fetch(c+'props.json').then(r=>r.json())),tick(bytes(c+'trees.bin')),tick(bytes(c+'hills.bin')),tick(k.loadAsync(c+'hills.ktx2'))]);
 for(const t of[alb,nrm] as T.Texture[]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),rich?8:2);t.needsUpdate=true;}CITY.uAlb.value=alb as any;CITY.uNrm.value=nrm as any;
 const[pvs,shade]=await Promise.all([jobs.inflate(pvsZ,115200),jobs.inflate(shadeZ,1536*1536*4)]);
 const sh=new T.DataTexture(shade as any,1536,1536,T.RGBAFormat,T.UnsignedByteType);sh.minFilter=T.LinearMipmapLinearFilter;sh.magFilter=T.LinearFilter;sh.generateMipmaps=true;sh.wrapS=sh.wrapT=T.ClampToEdgeWrapping;sh.needsUpdate=true;sh.onUpdate=()=>{(sh.image as any).data=null;};LIGHT.uShade.value=sh;LIGHT.uShadeBox.value.set(0,0,1/1536,0);
 {const d=new T.DepthTexture(4,4);d.compareFunction=T.LessEqualCompare;LIGHT.uNear.value=LIGHT.uDyn.value=d;}
 await loadSky(base,renderer,scene);progress(.64);
 const ranges=lite?{near:62,mid:200}:rich?{near:130,mid:380}:{near:86,mid:270};const city=new CityWorld(base,world,pvs,jobs,ranges);await city.loadFar(far);scene.add(city.group);
 const grid=new WalkGrid(walkF,jobs);const buf=propsB.buffer.slice(propsB.byteOffset,propsB.byteOffset+propsB.byteLength) as ArrayBuffer;const streets=new Streets(world,buf,propsJ);scene.add(streets.group);
 const player=new Player(grid);const[trees]=await Promise.all([CityTrees.load(base,renderer,new Float32Array(treesB.buffer.slice(treesB.byteOffset,treesB.byteOffset+treesB.byteLength) as ArrayBuffer),(Q.get('trees') as any)||(lite?'low':rich?'hybrid2k':'hybrid')),player.load(base+'gameplay/Tripo_UnityReady_animated.glb')]);scene.add(trees.trees.group,player.actor);progress(.74);
 const wat=water(world),hill=mountains(hillB.buffer.slice(hillB.byteOffset,hillB.byteOffset+hillB.byteLength) as ArrayBuffer,hillT as T.Texture);scene.add(wat,hill);const flags=world.flags.map(f=>{const m=bigFlag(f);scene.add(m);return m;});
 const maps=new SunMaps(renderer,lite?1024:2048,hit=>city.casters(hit),(x,z,r)=>trees.shadow(x,z,r));
 // the player is drawn into the small sun map with his own skinned mesh
 const sunPlayer=new T.Group();maps.dynScene.add(streets.dyn);maps.dynScene.add(sunPlayer);const depth=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide});for(const m of player.shadow){const s=new T.SkinnedMesh(m.geometry,depth);s.bind(m.skeleton,m.bindMatrix);s.frustumCulled=false;s.matrixAutoUpdate=false;s.matrixWorldAutoUpdate=false;s.onBeforeRender=()=>{};sunPlayer.add(s);(s as any).src=m;}
 const traffic=new Traffic(world,Number(Q.get('cars')??(lite?70:120))),people=new People(world,grid,Number(Q.get('people')??(lite?34:64)));
 const ui=new UI(world,base),sound=new Sound(base);ui.firstTouch=()=>void sound.start();ui.sound=()=>sound.toggle();player.onStep=r=>sound.step(r);traffic.horn=(x,z)=>sound.horn(Math.hypot(x-player.pos.x,z-player.pos.z));document.addEventListener('visibilitychange',()=>sound.pause(document.hidden));
 traffic.unseen=(x,z)=>{const d=Math.hypot(x-player.pos.x,z-player.pos.z);if(d>170)return true;if(d<30)return false;const s=new T.Sphere(new T.Vector3(x,1,z),5);return!frustum.intersectsSphere(s);};
 const frustum=new T.Frustum(),pm=new T.Matrix4();let time=0,free=false,busy=false,pvsOn=Q.get('pvs')!=='0';
 const look=()=>{camera.updateMatrixWorld();pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(pm);};
 const drive=new Drive(grid,streets,traffic);drive.onBump=v=>sound.bump(v);
 const obstacles=(p:{x:number,z:number},r:number)=>{for(const o of traffic.cars)outOfCar(p,r,o);for(const o of drive.left)outOfCar(p,r,o);streets.parkedNear(p.x,p.z,o=>{outOfCar(p,r,o);});
  for(const o of people.list){const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz),m=r+.24;if(d<m&&d>1e-4){p.x+=dx/d*(m-d)*.7;p.z+=dz/d*(m-d)*.7;}}};
 const arrive=async(x:number,z:number,yaw:number,pitch=.06,pr?:(f:number)=>void)=>{await Promise.all([grid.stream(x,z),city.prepare(x,z,pr)]);player.place(x,z,yaw,pitch);player.camera(camera,1,W/H);look();for(const q of people.list)q.x=1e6;people.step(.01,x,z,()=>true,true);for(const o of traffic.cars)if(Math.hypot(o.x-x,o.z-z)<7)o.v=0;city.update(camera,frustum,x,z,1,pvsOn);maps.update(x,player.pos.y,z,true);};
 const q0=(Q.get('at')||'').split(',').map(Number),m0=world.marks.find(m=>m.n===(Q.get('place')||'somoni'))!;let saved:number[]|null=null;try{saved=test?null:JSON.parse(localStorage.getItem('dusti-city-pos')||'null');}catch{}
 const s0=q0.length===3&&q0.every(Number.isFinite)?q0:!Q.has('place')&&saved?.length===3&&saved.every(v=>Number.isFinite(v)&&Math.abs(v)<640)?saved:m0.spawn;await arrive(s0[0],s0[1],s0[2],s0[3],f=>progress(.74+.2*f));
 ui.travel=async(m:Mark)=>{if(busy)return;busy=true;await ui.veil(true);if(drive.car){drive.exit();sound.engine(0,false);}await arrive(...m.spawn);for(let i=0;i<2;i++)frame(.016);await ui.veil(false);busy=false;};
 const st={fps:60,ms:16,calls:0,tris:0,cpu:0};
 const frame=(dt:number)=>{time+=dt;LIGHT.uTime.value=time;const p=player.pos;if(!free){const i=ui.poll();if(!ui.paused&&!busy){if(i.use){if(drive.car){if(Math.abs(drive.car.v)<5){const e=drive.exit();player.place(e.x,e.z,e.yaw);player.heading=e.a;sound.door();sound.engine(0,false);}}else{const c=drive.closest(p.x,p.z);if(c){drive.enter(c);sound.door();}}}
   if(drive.car){if(i.jump)sound.horn(0);drive.step(dt,i);const c=drive.car;p.set(c.x,c.y,c.z);player.actor.visible=false;sound.engine(Math.abs(c.v),true);}else player.step(dt,i,obstacles);}ui.after();if(drive.car){drive.camera(camera,dt,W/H);player.actor.visible=false;}else player.camera(camera,dt,W/H);}
  look();const walkers=[...(drive.car?drive.circles():[{x:p.x,z:p.z,r:.35}]),...people.list.filter(q=>Math.abs(q.x-p.x)<70&&Math.abs(q.z-p.z)<70).map(q=>({x:q.x,z:q.z,r:.25}))];for(let d=dt;d>0;d-=.05)traffic.step(Math.min(.05,d),time,walkers);const sph=new T.Sphere();people.step(dt,p.x,p.z,(x,z)=>{sph.center.set(x,1,z);sph.radius=1.5;return!frustum.intersectsSphere(sph);},false,drive.car);
  void grid.stream(p.x,p.z);const pv=pvsOn&&!free;city.update(camera,frustum,free?camera.position.x:p.x,free?camera.position.z:p.z,dt,pv);const seen=(c:number)=>city.seen(c);trees.update(camera,frustum,seen,time,free);const movers=drive.cars.length?[...drive.cars,...traffic.cars]:traffic.cars;streets.update(camera,frustum,seen,movers,people.list,free);
  maps.update(p.x,p.y,p.z,free);sunPlayer.visible=player.actor.visible;player.actor.updateMatrixWorld(true);for(const s of sunPlayer.children as any[])s.matrixWorld.copy(s.src.matrixWorld);maps.dynamic(p.x,p.y,p.z,!lite&&!(free&&camera.position.distanceTo(p)>60));
  for(const f of flags)f.visible=camera.position.distanceTo(f.position)<1500;renderer.info.reset();renderer.render(scene,camera);st.calls=renderer.info.render.calls;st.tris=renderer.info.render.triangles;ui.update(p.x,p.z,drive.car?drive.heading:player.heading,drive.car?drive.look:player.yaw,time,traffic.cars);ui.mode(!!drive.car,drive.car?Math.abs(drive.car.v)*3.6:0,!drive.car&&!free&&!!drive.closest(p.x,p.z));};
 // first frames build the shaders behind the loading picture
 progress(.96,'Почти готово…');camera.updateMatrixWorld();await renderer.compileAsync(scene,camera).catch(()=>{});frame(.016);frame(.016);releaseKtx2();progress(1);ui.show();loadEl.style.display='none';document.body.classList.add('ready');if(Q.has('clean'))ui.root.hidden=true;if(Q.has('app'))void sound.start();
 const api={drive,sound,T,renderer,scene,camera,city,trees,streets,traffic,people,player,grid,maps,ui,world,st,frame,arrive,ranges,get dpr(){return dpr;},time:()=>time,LIGHT,
  /** camera anywhere, for pictures and tests */
  async view(x:number,y:number,z:number,tx:number,ty:number,tz:number,fov=55,pvs=false){free=true;player.pos.set(x,player.pos.y,z);await Promise.all([grid.stream(x,z),city.prepare(x,z)]);camera.position.set(x,y,z);camera.fov=fov;camera.aspect=W/H;camera.lookAt(tx,ty,tz);camera.updateProjectionMatrix();maps.invalidate();pvsOn=pvs;for(let i=0;i<3;i++){look();city.update(camera,frustum,x,z,1,pvs);frame(.016);}return{...st,...city.metrics,...streets.metrics,trees:trees.trees.metrics};},release(){free=false;pvsOn=true;}};(window as any).city=api;if(still)return;
 let last=performance.now(),acc=0,cnt=0,slow=0,fast=0,save=0;const loop=(t:number)=>{requestAnimationFrame(loop);const ms=Math.min(250,t-last);if(ms<2)return;last=t;if(document.hidden)return;const a=performance.now();if(!busy)frame(ms/1000);st.cpu+=(performance.now()-a-st.cpu)*.05;acc+=ms;cnt++;
  if(acc>=500){st.ms=acc/cnt;st.fps=1000/st.ms;acc=cnt=0;/* picture sharpness follows the speed of the phone */if(!Q.get('dpr')&&!busy&&!ui.paused){if(st.ms>18.6){slow++;fast=0;}else if(st.ms<17.3){fast++;slow=0;}else slow=fast=0;if(slow>=2&&dpr>minDpr){dpr=Math.max(minDpr,dpr*.88);size();slow=0;}else if(fast>=8&&dpr<maxDpr){dpr=Math.min(maxDpr,dpr*1.07);size();fast=0;}
    if(slow>=6&&ranges.near>48){ranges.near*=.88;ranges.mid*=.92;slow=0;}}
   if(Q.has('debug')||ui.showFps)ui.debug(`${st.fps.toFixed(0)} к/с  ${st.ms.toFixed(1)} мс  js ${st.cpu.toFixed(1)}\nвызовов ${st.calls}  тр. ${(st.tris/1e3).toFixed(0)}k\nрезкость ${dpr.toFixed(2)}  клеток ${city.metrics.near}/${city.metrics.mid}/${city.metrics.far}\n${player.pos.x.toFixed(0)}, ${player.pos.z.toFixed(0)}`);
   if(++save%6===0&&!test)try{localStorage.setItem('dusti-city-pos',JSON.stringify([player.pos.x,player.pos.z,player.yaw].map(v=>+v.toFixed(2))));}catch{}}};requestAnimationFrame(loop);void gl;void cityMaterial;
}
start().catch(fail);
