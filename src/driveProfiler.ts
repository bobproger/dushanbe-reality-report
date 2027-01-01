import type {WebGLRenderer} from 'three';
type Info={profile:string;cull:boolean;cache:string;nominalIdle:boolean;raster?:{width:number;height:number;ratio:number}};
export class DriveProfiler{
 private el=document.createElement('div');private visible=false;private lastFrame=0;private frames:number[]=[];private samples=0;private lastRefresh=0;private start=0;private text='';
 private snapshot={fps:0,p95ms:0,calls:0,triangles:0,width:0,height:0,dpr:1,profile:'',cull:false,cache:'',idle:false,samples:0};
 constructor(private renderer:WebGLRenderer,private info:()=>Info){
  this.el.id='driveProfiler';this.el.hidden=true;this.el.style.cssText='position:fixed;z-index:8;pointer-events:none;top:88px;left:12px;background:#0b1824dc;color:#dcfbe9;padding:8px 11px;border-radius:8px;font:11px/1.5 monospace;white-space:pre;max-width:70vw';
  document.body.append(this.el);window.addEventListener('dusti-perf-toggle',()=>this.toggle());document.addEventListener('visibilitychange',()=>{if(document.hidden)this.reset();});
  // Update DOM at 2Hz even when car is stopped and render loop is demand-driven.
  window.setInterval(()=>{if(this.visible&&!document.hidden)this.refresh(performance.now());},500);
 }
 private reset(){this.lastFrame=0;this.frames=[];this.samples=0;this.start=performance.now();}
 toggle(){this.visible=!this.visible;this.el.hidden=!this.visible;if(this.visible){this.reset();this.lastRefresh=0;this.refresh(performance.now());}}
 frame(now:number){if(!this.visible)return;if(this.lastFrame>0){const d=now-this.lastFrame;if(d>0&&d<3000)this.frames.push(d);if(this.frames.length>180)this.frames.shift();}this.lastFrame=now;this.samples++;}
 private refresh(now:number){if(now-this.lastRefresh<490)return;this.lastRefresh=now;const elapsed=Math.max(.001,(now-this.start)/1000),fps=this.samples/elapsed,ordered=this.frames.slice().sort((a,b)=>a-b),p95=ordered.length?ordered[Math.min(ordered.length-1,Math.ceil(ordered.length*.95)-1)]:0,r=this.renderer.info.render,i=this.info(),canvas=this.renderer.domElement;
  this.snapshot={fps:Math.round(fps*10)/10,p95ms:Math.round(p95*10)/10,calls:r.calls,triangles:r.triangles,width:i.raster?.width??canvas.width,height:i.raster?.height??canvas.height,dpr:i.raster?.ratio??this.renderer.getPixelRatio(),profile:i.profile,cull:i.cull,cache:i.cache,idle:i.nominalIdle,samples:this.samples};
  const t='FPS (фактические кадры) '+this.snapshot.fps+(i.nominalIdle?' · покой':'')+'\nP95 '+(ordered.length?this.snapshot.p95ms+' ms':'—')+' · '+r.calls+' calls\n'+r.triangles.toLocaleString('ru-RU')+' tris\n'+this.snapshot.width+'×'+this.snapshot.height+(this.snapshot.height<canvas.height?' → '+canvas.width+'×'+canvas.height:'')+' DPR '+this.snapshot.dpr.toFixed(2)+'\n'+i.profile+' · Cull '+(i.cull?'ON':'OFF')+'\nSun cache '+i.cache;
  if(t!==this.text){this.el.textContent=t;this.text=t;}this.samples=0;this.frames=[];this.start=now;
 }
 get data(){return {...this.snapshot,visible:this.visible};}
}
