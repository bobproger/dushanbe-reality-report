/** Public park fixture styles inferred from actual photos. No geographic survey. 
 * Historical double globe and modern S-post fixture are separate model families.
 * Modern models are standalone sources only, not automatically placed on the map. */
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const material=(color:number,metalness=0,roughness=.75)=>new T.MeshStandardMaterial({color,metalness,roughness});
type Set={m:T.Material,geos:T.BufferGeometry[]};
class Builder {
 sets=new Map<string,Set>();
 constructor(public name:string){}
 add(id:string,m:T.Material,g:T.BufferGeometry){if(g.index){const u=g.toNonIndexed();g.dispose();g=u;}const set=this.sets.get(id)??{m,geos:[]};set.geos.push(g);this.sets.set(id,set);}
 box(id:string,m:T.Material,w:number,h:number,d:number,x:number,y:number,z:number,rz=0){this.add(id,m,new T.BoxGeometry(w,h,d).rotateZ(rz).translate(x,y,z));}
 cyl(id:string,m:T.Material,r1:number,r2:number,h:number,x:number,y:number,z:number,n=10){this.add(id,m,new T.CylinderGeometry(r1,r2,h,n).translate(x,y,z));}
 curve(id:string,m:T.Material,points:number[][],r:number,n=20,sides=8){const c=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p as [number,number,number])));this.add(id,m,new T.TubeGeometry(c,n,r,sides,false));}
 bar(id:string,m:T.Material,a:number[],b:number[],w:number,d:number){const av=new T.Vector3(...a as [number,number,number]),bv=new T.Vector3(...b as [number,number,number]),dir=bv.clone().sub(av),center=av.clone().add(bv).multiplyScalar(.5);const g=new T.BoxGeometry(w,dir.length(),d);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));g.translate(center.x,center.y,center.z);this.add(id,m,g);}
 build(){const root=new T.Group();root.name=this.name;for(const [id,s] of this.sets){const geometry=mergeGeometries(s.geos,false);if(!geometry)throw Error('fixture merge '+id);s.geos.forEach(g=>g.dispose());const mesh=new T.Mesh(geometry,s.m);mesh.name=id;mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);}return root;}
}

export function historicGlobeLamp(){
 const b=new Builder('historic-double-cream-globe-park-lamp-estimated-2015'),iron=material(0x45413b,.72,.53),bronze=material(0x676152,.63,.57),glass=material(0xffe9ae,.02,.42);
 // Actual 2015 paired globes on outside basin verges; thin metal poles and
 // curved decorative supports inferred, not surveyed dimensions.
 b.cyl('metal',iron,.15,.20,.10,0,.05,0,12);b.cyl('metal',iron,.095,.12,.34,0,.21,0,12);b.cyl('metal',iron,.044,.058,2.88,0,1.805,0,12);
 b.cyl('trim',bronze,.07,.09,.105,0,3.15,0,12);
 for(const s of [-1,1]){
  b.curve('metal',iron,[[0,2.76,0],[s*.19,2.96,0],[s*.44,3.06,0],[s*.45,3.22,0],[s*.42,3.31,0]],.025,22,8);
  b.curve('metal',iron,[[0,2.92,0],[s*.24,3.12,0],[s*.28,3.02,0],[s*.22,2.975,0]],.012,14,6);
  b.cyl('metal',iron,.09,.065,.065,s*.42,3.30,0,12);
  b.add('globes',glass,new T.SphereGeometry(.193,16,12).scale(1,1.04,1).translate(s*.42,3.51,0));
 }
 return b.build();
}

function curvedFlatSpine(points:number[][],w:number,d:number){
 const curve=new T.CatmullRomCurve3(points.map(x=>new T.Vector3(...x as [number,number,number])));
 const pos=[],norm=[];const corners:T.Vector3[][]=[];
 for(let i=0;i<=40;i++){const t=i/40,p=curve.getPoint(t),tan=curve.getTangent(t).normalize(),n=new T.Vector3(-tan.y,tan.x,0).normalize().multiplyScalar(w/2);corners.push([p.clone().add(n).add(new T.Vector3(0,0,d/2)),p.clone().sub(n).add(new T.Vector3(0,0,d/2)),p.clone().sub(n).add(new T.Vector3(0,0,-d/2)),p.clone().add(n).add(new T.Vector3(0,0,-d/2))]);}
 function tri(a:T.Vector3,b:T.Vector3,c:T.Vector3){pos.push(...a,...b,...c);}
 for(let i=0;i<40;i++)for(let j=0;j<4;j++){const a=corners[i][j],b=corners[i+1][j],c=corners[i+1][(j+1)%4],d=corners[i][(j+1)%4];tri(a,b,c);tri(a,c,d);}
 // close both ends
 const c0=corners[0],c1=corners[40];tri(c0[0],c0[1],c0[2]);tri(c0[0],c0[2],c0[3]);tri(c1[2],c1[1],c1[0]);tri(c1[3],c1[2],c1[0]);
 const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));return g;
}

export function modernRadialLamp(){
 const b=new Builder('modern-2025-2026-s-curve-radial-led-lamp-photo-study'),silver=material(0xaab0b1,.72,.47),cream=material(0xf0e3a4,.12,.55),dark=material(0x383b3e,.55,.46),led=material(0xdedfe0,.05,.38);
 // Profile traced by eye using different visitor images, approximately 4.4m tall.
 b.box('silver',silver,.31,.12,.24,0,.06,0);
 b.add('silver',silver,curvedFlatSpine([[0,.10,0],[.025,1.18,0],[.15,2.26,0],[.02,2.72,0],[-.30,3.02,0],[-.08,3.26,0],[.15,3.55,0],[.13,3.79,0],[-.12,3.99,0],[-.61,4.24,0]],.115,.09));
 const hub=[-.04,3.00,0];b.cyl('silver',silver,.083,.083,.12,hub[0],hub[1],hub[2],12);
 // Cream radiating spokes are real decorative elements, not a glowing disk.
 // Make short opposing fans leaving clear space around the curved pole.
 for(const side of [-1,1]){
  const base=side===1?-.07:Math.PI-.03;
  for(let i=0;i<11;i++){
   const a=base+(i-5)*.17,ri=.15,ro=.64+.06*Math.cos(i*.55);
   b.bar('cream',cream,[hub[0]+Math.cos(a)*ri,hub[1]+Math.sin(a)*ri,.013],[hub[0]+Math.cos(a)*ro,hub[1]+Math.sin(a)*ro,.013],.035,.022);
  }
 }
 const angle=-.42;b.box('housing',dark,.91,.085,.245,-.92,4.36,0,angle);b.box('led',led,.76,.016,.19,-.92,4.309,0,angle);
 return b.build();
}

export function modernSlattedBench(){
 const b=new Builder('modern-dark-cast-support-timber-slatted-bench-photo-study'),iron=material(0x353130,.6,.58),wood1=material(0x594034,0,.72),wood2=material(0x614638,0,.76);
 for(const s of [-1,1]){
  const x=s*.73;
  b.curve('iron',iron,[[x,.05,.26],[x,.19,.22],[x,.43,.12],[x,.44,-.2],[x,.64,-.23],[x,.90,-.31]],.037,16,8);
  b.curve('iron',iron,[[x,.05,-.30],[x,.27,-.24],[x,.43,-.19]],.036,10,8);
  b.curve('iron',iron,[[x,.72,.07],[x,.67,.24],[x,.48,.24]],.027,12,8);
  b.bar('iron',iron,[x-.08,.04,.26],[x+.08,.04,.26],.035,.09);
  b.bar('iron',iron,[x-.08,.04,-.30],[x+.08,.04,-.30],.035,.09);
 }
 b.box('iron',iron,1.52,.04,.045,0,.39,-.13);b.box('iron',iron,1.52,.04,.045,0,.39,.18);
 for(let i=0;i<6;i++)b.box(i%2===0?'wood1':'wood2',i%2===0?wood1:wood2,1.78,.034,.071,0,.45,-.21+i*.083);
 for(let i=0;i<5;i++){const y=.55+i*.075,z=-.26-i*.014;const g=new T.BoxGeometry(1.78,.061,.030).rotateX(-.19).translate(0,y,z);b.add(i%2?'wood1':'wood2',i%2?wood1:wood2,g);}
 return b.build();
}
export function modernParkBin(){
 const b=new Builder('modern-dark-rectangular-bin-photo-study'),wood=material(0x4a352d,.12,.8),iron=material(0x343435,.5,.6),inside=material(0x1b1c1b,.03,.95);
 b.box('base',iron,.42,.055,.42,0,.027,0);
 for(const s of [-1,1]){b.box('outer',wood,.42,.66,.024,0,.38,s*.207);b.box('outer',wood,.024,.66,.396,s*.207,.38,0);}
 for(const s of [-1,1]){b.box('rim',iron,.46,.035,.045,0,.725,s*.207);b.box('rim',iron,.045,.035,.37,s*.207,.725,0);}
 b.box('inside',inside,.36,.024,.36,0,.095,0);return b.build();
}

type Sample={xz:[number,number],side:string,reservedBaseRadiusM:number,optional:boolean,adjacentPathWay:number};
export function installHistoricGlobes(corridor:{sampleLamps:Sample[]}|null,treeSpots:{x:number,z:number,h:number,r:number,t:number}[],level:(x:number,z:number)=>number,cast:boolean){
 const audit:{placed:any[],skipped:any[],confidence:string}={placed:[],skipped:[],confidence:'2015 two views confirm fixture style and outer-verge placement family, not count/coordinates or current retention; optional only'};
 const group=new T.Group();group.name='stage9-optional-historic-globe-examples';
 if(!corridor?.sampleLamps?.length)return {group,audit};
 const unit=historicGlobeLamp(),locs:T.Matrix4[]=[];
 for(const s of corridor.sampleLamps){
  const [x,z]=s.xz;const hit=treeSpots.find(t=>Math.hypot(t.x-x,t.z-z)<Math.max(1.2,t.r+1)&&t.h>2.0);
  if(hit){audit.skipped.push({xz:s.xz,reason:'preserve tree and crown',tree:[hit.x,hit.z]});continue;}
  const y=level(x,z)+.104,yaw=s.side==='west'?0:Math.PI;
  locs.push(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw),new T.Vector3(1,1,1)));audit.placed.push({xz:s.xz,y,side:s.side,adjacentPathWay:s.adjacentPathWay});
 }
 for(const child of unit.children){const m=child as T.Mesh;if(!locs.length){m.geometry.dispose();continue;}const inst=new T.InstancedMesh(m.geometry,m.material,locs.length);locs.forEach((x,i)=>inst.setMatrixAt(i,x));inst.castShadow=cast;inst.receiveShadow=true;inst.computeBoundingSphere();inst.name='historic-globes-'+m.name;group.add(inst);}
 return {group,audit};
}
