/** Files of public/city (written by scripts/city/assets.mjs) and the unpacking worker. */
import {cell,inflate,type Cell} from './worker';
export type CellInfo=[count:number,index:number,ve:number,ie:number,x0:number,y0:number,z0:number,x1:number,y1:number,z1:number,offset?:number];
export type Mark={n:string,t:string,x:number,z:number,ry:number,r:number,spawn:[number,number,number,number]};
export type WorldData={v:number,S:number,OUT:number,cells:[Record<string,CellInfo>,Record<string,CellInfo>,Record<string,CellInfo>],marks:Mark[],roads:{n:string,t:string,w:number,p:[number,number][]}[],cross:{x:number,z:number,ns:string,ew:string,hn:number,he:number}[],lanes:{r:string,p:[number,number][]}[],ped:[number,number][][],water:{p:[number,number][],y:number,rim?:boolean,river?:number}[],flags:[number,number,number,number,number][],props:Record<string,[number,number,number,number][]>,cars:[number,number,number,number][]};
export class Jobs{private w:Worker[]=[];private cb=new Map<number,[(v:any)=>void,(e:any)=>void]>();private id=0;private next=0;
 constructor(n:number){try{for(let i=0;i<n;i++){const w=new Worker(new URL('./worker.ts',import.meta.url),{type:'module'});w.onmessage=e=>{const c=this.cb.get(e.data.id);if(!c)return;this.cb.delete(e.data.id);e.data.error?c[1](Error(e.data.error)):c[0](e.data);};w.onerror=()=>this.fail();this.w.push(w);}}catch{this.w=[];}}
 /** workers can be forbidden or crash: then the same code runs on the main thread */
 private fail(){for(const w of this.w)w.terminate();this.w=[];const all=[...this.cb.values()];this.cb.clear();for(const c of all)c[1](Error('worker'));}
 private send<T>(m:any,tr:Transferable[]=[]){return new Promise<T>((ok,no)=>{const id=++this.id;this.cb.set(id,[ok,no]);this.w[this.next++%this.w.length].postMessage({...m,id},tr);});}
 async cell(url:string,i:CellInfo,stride:number):Promise<Cell>{if(this.w.length)try{return await this.send<Cell>({t:'cell',url:new URL(url,location.href).href,count:i[0],n:i[1],ve:i[2],ie:i[3],stride});}catch(e){if(this.w.length)throw e;}
  const r=await fetch(url);if(!r.ok)throw Error(url);return cell(new Uint8Array(await r.arrayBuffer()),i[0],i[1],i[2],i[3],stride);}
 async inflate(b:Uint8Array,size:number):Promise<Uint8Array>{if(this.w.length)try{const c=b.slice();return(await this.send<{out:Uint8Array}>({t:'z',b:c,size},[c.buffer])).out;}catch(e){if(this.w.length)throw e;}return inflate(b,size);}
 dispose(){for(const w of this.w)w.terminate();this.w=[];}}
export async function bytes(url:string){const r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status);return new Uint8Array(await r.arrayBuffer());}
