/** Stage33 deterministic movement math, no Three dependency. Actual world X/Z: +X east, +Z south. */
export type Point=[number,number];
export type Ring={points:Point[];holes?:Point[][];kind:string};
export type Circle={x:number;z:number;r:number;kind:string};
export const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
export const approach=(n:number,target:number,step:number)=>n<target?Math.min(target,n+step):Math.max(target,n-step);
export const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
export const angleToward=(a:number,b:number,step:number)=>wrap(a+clamp(wrap(b-a),-step,step));
export function joystick(dx:number,dy:number,radius:number,dead=.12){
 const m=Math.hypot(dx,dy)/Math.max(1,radius);if(m<=dead)return{x:0,y:0,mag:0};
 const strength=clamp((m-dead)/(1-dead),0,1),d=Math.hypot(dx,dy);
 return{x:dx/d*strength,y:-dy/d*strength,mag:strength};
}
export function cameraRelative(x:number,y:number,yaw:number){
 const k=Math.max(1,Math.hypot(x,y)),c=Math.cos(yaw),s=Math.sin(yaw);
 return{x:(c*y-s*x)/k,z:(s*y+c*x)/k};
}
export function cameraLook(yaw:number,pitch:number,dx:number,dy:number,width:number){const f=clamp(900/Math.max(360,width),.65,1.6);return{yaw:wrap(yaw+dx*.0041*f),pitch:clamp(pitch+dy*.0037*f,-.18,1.04)};}
function segmentDistance(x:number,z:number,a:Point,b:Point){const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/Math.max(1e-12,dx*dx+dz*dz),0,1);return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);}
function inRing(x:number,z:number,p:Point[]){let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;}
function nearRing(x:number,z:number,r:number,p:Point[]){for(let i=0;i<p.length;i++)if(segmentDistance(x,z,p[i],p[(i+1)%p.length])<r)return true;return false;}
type Obstacle=Ring|Circle;
const isRing=(x:Obstacle):x is Ring=>'points' in x;
/** Collision study uses existing footprint polygons and tree root/trunk estimates.
 * Radius-only body collision, no exact solid mesh/physics/suspension. */
export class WalkCollision{
 readonly cells=new Map<string,Obstacle[]>();readonly size=8;
 constructor(rings:Ring[],circles:Circle[]){
  for(const o of [...rings,...circles]){
   if(isRing(o)&&o.points.length<3)continue;
   let a:number,b:number,c:number,d:number;if(isRing(o)){a=Math.min(...o.points.map(p=>p[0]));b=Math.min(...o.points.map(p=>p[1]));c=Math.max(...o.points.map(p=>p[0]));d=Math.max(...o.points.map(p=>p[1]));}else{a=o.x-o.r;b=o.z-o.r;c=o.x+o.r;d=o.z+o.r;}
   for(let i=Math.floor((a-1)/this.size);i<=Math.floor((c+1)/this.size);i++)for(let j=Math.floor((b-1)/this.size);j<=Math.floor((d+1)/this.size);j++){const k=i+','+j,v=this.cells.get(k)||[];v.push(o);this.cells.set(k,v);}
  }
 }
 blocked(x:number,z:number,r=.30,allowWater=false){if(!Number.isFinite(x+z)||Math.abs(x)>249.7||Math.abs(z)>249.7)return true;for(const o of this.cells.get(Math.floor(x/this.size)+','+Math.floor(z/this.size))||[]){if(allowWater&&o.kind==='water')continue;if(isRing(o)){const hole=(o.holes||[]).some(h=>inRing(x,z,h)&&!nearRing(x,z,r,h));if((inRing(x,z,o.points)&&!hole)||nearRing(x,z,r,o.points))return true;}else if(Math.hypot(x-o.x,z-o.z)<o.r+r)return true;}return false;}
}
export function carBlocked(x:number,z:number,r:number,car:{x:number,z:number,heading:number},halfLength:number,halfWidth:number){const c=Math.cos(car.heading),s=Math.sin(car.heading),a=(x-car.x)*c+(z-car.z)*s,b=-(x-car.x)*s+(z-car.z)*c;return Math.abs(a)<halfLength+r&&Math.abs(b)<halfWidth+r;}
export function walkStep(x:number,z:number,dx:number,dz:number,blocked:(x:number,z:number)=>boolean){
 if(!blocked(x+dx,z+dz))return{x:x+dx,z:z+dz};let a=x,b=z;if(!blocked(x+dx,z))a+=dx;if(!blocked(a,z+dz))b+=dz;return{x:a,z:b};
}
export function cameraDistance(origin:{x:number;z:number},end:{x:number;z:number},blocked:(x:number,z:number)=>boolean){
 const len=Math.hypot(end.x-origin.x,end.z-origin.z);if(len<.01)return 1;
 let f=1;const count=Math.ceil(len/.24);
 for(let i=1;i<=count;i++){const t=i/count;if(blocked(origin.x+(end.x-origin.x)*t,origin.z+(end.z-origin.z)*t)){f=Math.max(.12,(i-1)/count-.12/len);break;}}
 return f;
}
