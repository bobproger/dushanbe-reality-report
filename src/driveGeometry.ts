export type P=[number,number];
export class RoadMask{
 private cells=new Map<string,P[][]>();
 constructor(readonly triangles:P[][],readonly size=8){for(const t of triangles){if(t.length!==3)continue;const xs=t.map(p=>p[0]),zs=t.map(p=>p[1]);for(let x=Math.floor(Math.min(...xs)/size);x<=Math.floor(Math.max(...xs)/size);x++)for(let z=Math.floor(Math.min(...zs)/size);z<=Math.floor(Math.max(...zs)/size);z++){const k=x+','+z,v=this.cells.get(k)||[];v.push(t);this.cells.set(k,v);}}}
 has(x:number,z:number){if(!Number.isFinite(x+z)||Math.abs(x)>250||Math.abs(z)>250)return false;for(const t of this.cells.get(Math.floor(x/this.size)+','+Math.floor(z/this.size))||[]){const c=(a:P,b:P)=>(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]);const s=[c(t[0],t[1]),c(t[1],t[2]),c(t[2],t[0])];if(s.every(v=>v>=-1e-6)||s.every(v=>v<=1e-6))return true;}return false;}
 fits(x:number,z:number,heading:number,halfLength:number,halfWidth:number){const c=Math.cos(heading),s=Math.sin(heading);for(const u of [-halfLength,0,halfLength])for(const v of [-halfWidth,0,halfWidth])if(!this.has(x+u*c-v*s,z+u*s+v*c))return false;return true;}
}
export function clamp(x:number,a:number,b:number){return Math.max(a,Math.min(b,x));}
export function approach(x:number,target:number,delta:number){return x<target?Math.min(target,x+delta):Math.max(target,x-delta);}
export function driveStep(state:{x:number,z:number,heading:number,speed:number,steer:number},input:{gas:boolean,brake:boolean,left:boolean,right:boolean,handbrake:boolean},dt:number,mask:RoadMask,halfLength:number,halfWidth:number,wheelbase:number){
 return driveAnalogStep(state,{throttle:input.gas?1:0,brake:input.brake?1:0,turn:(input.right?1:0)-(input.left?1:0),handbrake:input.handbrake},dt,mask,halfLength,halfWidth,wheelbase);
}
export function driveAnalogStep(state:{x:number,z:number,heading:number,speed:number,steer:number},input:{throttle:number,brake:number,turn:number,handbrake:boolean},dt:number,mask:RoadMask,halfLength:number,halfWidth:number,wheelbase:number){
 let {x,z,heading,speed,steer}=state;const turn=clamp(input.turn,-1,1),gas=clamp(input.throttle,0,1),brake=clamp(input.brake,0,1);steer=approach(steer,turn*.50,dt*1.75);
 if(input.handbrake)speed=approach(speed,0,dt*10);
 else if(brake>.02)speed=approach(speed,-3.2*brake,dt*(speed>0?6:1.8)*brake);
 else if(gas>.02)speed=approach(speed,13.3*gas,dt*(speed<0?6:2.7)*gas);
 else speed=approach(speed,0,dt*1.1);
 const h=heading+speed*Math.tan(steer)*dt/Math.max(1,wheelbase);
 const nx=x+speed*Math.cos((h+heading)*.5)*dt,nz=z+speed*Math.sin((h+heading)*.5)*dt;
 if(mask.fits(nx,nz,h,halfLength,halfWidth)){x=nx;z=nz;heading=h;}else speed=0;
 return {x,z,heading,speed,steer};
}
