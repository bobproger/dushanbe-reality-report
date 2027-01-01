/**
 * On-device measurement (?bench=1). Nothing here runs in the normal map. Times are taken with a one pixel read-back after every frame, so they
 * hold CPU and GPU work and are not limited by the display refresh; the two flights use requestAnimationFrame and show what a user gets.
 */
import * as T from 'three';
import type {RasterPipeline} from './rasterPipeline';
import {AdaptiveResolution} from './adaptiveResolution';
import {multiDrawAudit,setMultiDraw} from './drawRanges';
export type BenchApi={renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,raster:RasterPipeline,level:(x:number,z:number)=>number,stage35:(on:boolean)=>void,view:(pos:number[],target:number[])=>void,audit:()=>any,minRatio:number};
/** short = only the current renderer (second pass without MSAA); `note` also gets the finished part, so a crash on the phone still leaves numbers.
 * quick = self check on slow machines (software rendering), never for results */
type Row={view:string,variant:string,ms:number,cpu:number,triangles:number,calls:number,width:number,height:number};
const VIEWS:[string,number,number,number][]=[['площадь, худший вид',160,-40,135],['парк',-200,-80,45],['клумбы',160,0,180],['библиотека',-60,10,160],['памятник',-10,60,250],['Исмоили Сомони',90,-60,120]];
const wait=(ms:number)=>new Promise(r=>setTimeout(r,ms)),med=(a:number[])=>a.slice().sort((x,y)=>x-y)[a.length>>1],q=(a:number[],f:number)=>a.slice().sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*f))];
/** bare triangle throughput of the GPU: small lit indexed triangles, no textures */
async function triangleLimit(note:(t:string)=>void,quick:boolean){
 const c=document.createElement('canvas');c.width=1280;c.height=576;const gl=c.getContext('webgl2',{antialias:false,powerPreference:'high-performance'});if(!gl)return null;
 const sh=(t:number,s:string)=>{const o=gl.createShader(t)!;gl.shaderSource(o,s);gl.compileShader(o);return o;},p=gl.createProgram()!;
 gl.attachShader(p,sh(gl.VERTEX_SHADER,'#version 300 es\nin vec3 p;in vec3 n;uniform vec4 o;out vec3 v;void main(){v=n*(.5+.5*dot(n,vec3(.3,.8,.5)));gl_Position=vec4(p.xy*o.zw+o.xy,p.z,1.);}'));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,'#version 300 es\nprecision mediump float;in vec3 v;out vec4 c;void main(){c=vec4(v*.5+.5,1.);}'));gl.linkProgram(p);gl.useProgram(p);
 const N=256,pos=new Float32Array(N*N*3),nor=new Float32Array(N*N*3),ix=new Uint16Array((N-1)*(N-1)*6);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*3;pos[i]=x/(N-1);pos[i+1]=y/(N-1);pos[i+2]=.2*Math.sin(x*.3)*Math.cos(y*.2);nor[i]=Math.sin(x*.3);nor[i+1]=.8;nor[i+2]=Math.cos(y*.2);}let k=0;for(let y=0;y<N-1;y++)for(let x=0;x<N-1;x++){const a=y*N+x;ix[k++]=a;ix[k++]=a+1;ix[k++]=a+N;ix[k++]=a+1;ix[k++]=a+N+1;ix[k++]=a+N;}
 for(const[name,d]of[['p',pos],['n',nor]] as const){gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);const l=gl.getAttribLocation(p,name);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,0,0);}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);gl.enable(gl.DEPTH_TEST);
 const o=gl.getUniformLocation(p,'o'),px=new Uint8Array(4),T1=ix.length/3,rows:{triangles:number,ms:number}[]=[];
 for(const copies of quick?[1,2]:[1,2,4,8,16,32,64]){note('Предел видеочипа: '+(copies*T1/1e6).toFixed(2)+' млн треугольников');const side=Math.ceil(Math.sqrt(copies)),t:number[]=[];for(let f=0;f<7;f++){const a=performance.now();gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);for(let i=0;i<copies;i++){gl.uniform4f(o,-1+2*(i%side)/side+f*1e-4,-1+2*Math.floor(i/side)/side,2/side,2/side);gl.drawElements(gl.TRIANGLES,ix.length,gl.UNSIGNED_SHORT,0);}gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);if(f>1)t.push(performance.now()-a);}rows.push({triangles:copies*T1,ms:+med(t).toFixed(2)});await wait(30);if(med(t)>140)break;}
 gl.getExtension('WEBGL_lose_context')?.loseContext();
 // straight line through the two largest sizes gives the cost of one more triangle
 const a=rows[rows.length-2]??rows[0],b=rows[rows.length-1],per=Math.max(1e-9,(b.ms-a.ms)/Math.max(1,b.triangles-a.triangles)),base=Math.max(0,b.ms-per*b.triangles);
 return{rows,perMillionMs:+(per*1e6).toFixed(2),at60:Math.round((16.7-base)/per),at30:Math.round((33.3-base)/per)};
}
export async function runBench(api:BenchApi,note:(t:string,part?:any)=>void,quick=false,short=false){
 const{renderer,scene,camera,raster}=api,gl=renderer.getContext() as WebGL2RenderingContext,px=new Uint8Array(4),start=performance.now(),dbg=gl.getExtension('WEBGL_debug_renderer_info');
 const info={userAgent:navigator.userAgent,gpu:String(dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)),dpr:devicePixelRatio,css:[innerWidth,innerHeight],screen:[screen.width,screen.height],cores:navigator.hardwareConcurrency,memoryGB:(navigator as any).deviceMemory??null,canvas:[renderer.domElement.width,renderer.domElement.height],antialias:gl.getContextAttributes()?.antialias,samples:gl.getParameter(gl.SAMPLES),multiDraw:multiDrawAudit.mode,astc:!!gl.getExtension('WEBGL_compressed_texture_astc'),timer:!!gl.getExtension('EXT_disjoint_timer_query_webgl2')};
 const limit=await triangleLimit(note,quick).catch(e=>({error:String(e)}));
 note('Предел видеочипа измерен',{info,limit});
 const at=(x:number,z:number,deg:number)=>{const y=api.level(x,z)+1.7,t=deg*Math.PI/180;api.view([x,y,z],[x+Math.cos(t)*30,y+1,z+Math.sin(t)*30]);},frame=()=>{const a=performance.now();renderer.render(scene,camera);const c=performance.now();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return[performance.now()-a,c-a];};
 const keep=raster.ratio,mode=multiDrawAudit.mode,variants:[string,()=>void][]=[
  ['до: старый способ',()=>{api.stage35(false);raster.ratio=Math.min(raster.out,1.25);}],['сейчас',()=>{raster.ratio=Math.min(raster.out,1.25);}],['сейчас, 0.9',()=>{raster.ratio=.9;}],['сейчас, 1.6',()=>{raster.ratio=Math.min(raster.out,1.6);}],['сейчас, полное',()=>{raster.ratio=raster.out;}],['сейчас, без multi-draw',()=>{raster.ratio=Math.min(raster.out,1.25);setMultiDraw('loop');}]];if(short)variants.splice(0,variants.length,variants[1],variants[4]);
 const rows:Row[]=[],views=quick?VIEWS.slice(0,2):VIEWS,samples=quick?2:6,seconds=quick?4:15;
 note('Прогрев');for(const v of views){for(const on of[false,true]){api.stage35(on);at(v[1],v[2],v[3]);frame();}await wait(0);}
 for(const[name,x,z,deg]of views)for(const[variant,set]of variants){note(name+': '+variant);api.stage35(true);setMultiDraw(mode);set();at(x,z,deg);frame();frame();const a:number[]=[],c:number[]=[];for(let i=0;i<samples;i++){camera.rotateY(i%2?.002:-.002);camera.updateMatrixWorld(true);const f=frame();a.push(f[0]);c.push(f[1]);}const r=renderer.info.render;rows.push({view:name,variant,ms:+med(a).toFixed(1),cpu:+med(c).toFixed(1),triangles:r.triangles,calls:r.calls,width:raster.width,height:raster.height});if(variant===variants[variants.length-1][0])note(name+' измерен',{rows});await wait(0);}
 setMultiDraw(mode);
 // drive along the avenue with the head turning left and right
 const flight=async(label:string,on:boolean)=>{note(label+': проезд '+seconds+' секунд');api.stage35(on);raster.ratio=Math.min(raster.out,1.25);const adapt=on?new AdaptiveResolution({min:api.minRatio,max:raster.out,targetFps:30,initial:1.25}):null,dt:number[]=[],tri:number[]=[],ratio:number[]=[];let t0=0,last=0;
  await new Promise<void>(done=>{const tick=(now:number)=>{if(!t0)t0=last=now;const t=(now-t0)/(seconds*1000);if(now>last){dt.push(now-last);last=now;}if(t>=1){done();return;}const x=-190+230*t,z=-60,y=api.level(x,z)+1.7,a=Math.sin(t*Math.PI*4)*1.2;camera.position.set(x,y,z);camera.lookAt(x+Math.cos(a)*30,y+1,z+Math.sin(a)*30);camera.updateMatrixWorld(true);const r=adapt?.sample(now,true,true);if(r!=null)raster.ratio=r;renderer.render(scene,camera);tri.push(renderer.info.render.triangles);ratio.push(raster.ratio);requestAnimationFrame(tick);};requestAnimationFrame(tick);});
  const sum=dt.reduce((a,b)=>a+b,0);return{label,fps:+(dt.length/sum*1000).toFixed(1),p50ms:+q(dt,.5).toFixed(1),p95ms:+q(dt,.95).toFixed(1),p99ms:+q(dt,.99).toFixed(1),frames:dt.length,maxTriangles:Math.max(...tri),avgTriangles:Math.round(tri.reduce((a,b)=>a+b,0)/tri.length),ratioEnd:ratio[ratio.length-1],ratioAvg:+(ratio.reduce((a,b)=>a+b,0)/ratio.length).toFixed(2)};};
 const flights=[await flight('сейчас',true)];note('Первый проезд измерен',{flights});if(!short)flights.push(await flight('до: старый способ',false));
 api.stage35(true);raster.ratio=keep;note('Готово');
 return{schema:'dusti-bench-v1',at:new Date().toISOString(),seconds:Math.round((performance.now()-start)/1000),info,limit,rows,flights,audit:api.audit()};
}
