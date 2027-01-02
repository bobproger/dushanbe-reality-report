/** Streaming city: 64 m cells with two street-level models and one merged far model (HLOD).
 *  near  -> lod 0, real window openings        (a handful of cells)
 *  middle-> lod 1, flat windows                (one draw per cell)
 *  far   -> lod 2, one quad per wall           (whole 512 m regions in one draw)
 *  A cell is drawn only if it is inside the view AND in the baked list of cells that can be seen from this place. */
import * as T from 'three';
import {cityMaterial,packedGeometry,STRIDE} from './material';
import {Jobs,type CellInfo,type WorldData} from './data';
import {cell as unpack} from './worker';
const N=24,CS=64,HALF=768,FADE=.45;
type Lod={info:CellInfo|null,state:0|1|2|3,mesh:T.Mesh|null,fade:number,want:boolean};
type Cell={i:number,j:number,k:number,box:T.Box3,l:[Lod,Lod],far:number,dist:number};
export type Ranges={near:number,mid:number};
export class CityWorld{readonly group=new T.Group();cells:Cell[]=[];readonly material=cityMaterial();private fadePool:T.ShaderMaterial[]=[];private pvs:Uint8Array;private vis=new Uint8Array(N*N);private viewKey=-9;
 private blocks:{box:T.Box3,i0:number,i1:number,on:boolean,cells:Cell[],hold:number}[]=[];private regions:{mesh:T.Mesh,box:T.Box3,blocks:number[],key:string,src:Uint32Array}[]=[];private loading=0;readonly metrics={near:0,mid:0,far:0,loading:0,loaded:0,tris:0,visible:0,bytes:0};onChange=()=>{};
 constructor(private base:string,private data:WorldData,pvs:Uint8Array,private jobs:Jobs,public ranges:Ranges){this.pvs=pvs;this.group.name='city';this.group.matrixAutoUpdate=false;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const key=i+'_'+j,a=data.cells[0][key]||null,b=data.cells[1][key]||null,f=a||b;const mk=(info:CellInfo|null):Lod=>({info,state:0,mesh:null,fade:0,want:false});this.cells.push({i,j,k:j*N+i,box:f?new T.Box3(new T.Vector3(f[4],f[5],f[6]),new T.Vector3(f[7],f[8],f[9])):new T.Box3(),l:[mk(a),mk(b)],far:(j>>1)*12+(i>>1),dist:1e9});}}
 /** the far city: 144 blocks of 128 m with one shared vertex buffer per 512 m region */
 async loadFar(buf:Uint8Array){const B=128,info=this.data.cells[2];const un:{v:Uint8Array,i:Uint32Array|Uint16Array,n:number,ox:number,oz:number}[]=[];
  for(let j=0;j<12;j++)for(let i=0;i<12;i++){const f=info[i+'_'+j];this.blocks.push({box:f?new T.Box3(new T.Vector3(f[4],f[5],f[6]),new T.Vector3(f[7],f[8],f[9])):new T.Box3(),i0:0,i1:0,on:true,cells:this.cells.filter(c=>c.far===j*12+i),hold:0});if(f){const c=await unpack(buf.subarray(f[10]!),f[0],f[1],f[2],f[3],STRIDE);un[j*12+i]={v:c.vertex,i:c.index,n:f[0],ox:-HALF+(i+.5)*B,oz:-HALF+(j+.5)*B};}}
  for(let rj=0;rj<3;rj++)for(let ri=0;ri<3;ri++){const ids:number[]=[];for(let j=0;j<4;j++)for(let i=0;i<4;i++)ids.push((rj*4+j)*12+ri*4+i);const ox=-HALF+(ri+.5)*512,oz=-HALF+(rj+.5)*512,K=1/100;let nv=0,ni=0;for(const b of ids)if(un[b]){nv+=un[b].n;ni+=un[b].i.length;}
   const v=new Uint8Array(nv*STRIDE),ix=new Uint32Array(ni),dv=new DataView(v.buffer);let a=0,q=0;const box=new T.Box3();for(const b of ids){const u=un[b];if(!u)continue;v.set(u.v,a*STRIDE);for(let t=0;t<u.n;t++){const o=(a+t)*STRIDE;dv.setInt16(o,Math.round((dv.getInt16(o,true)/192+u.ox-ox)/K),true);dv.setInt16(o+2,Math.round(dv.getInt16(o+2,true)/192/K),true);dv.setInt16(o+4,Math.round((dv.getInt16(o+4,true)/192+u.oz-oz)/K),true);}this.blocks[b].i0=q;for(let t=0;t<u.i.length;t++)ix[q++]=u.i[t]+a;this.blocks[b].i1=q;a+=u.n;box.union(this.blocks[b].box);}
   const g=packedGeometry(v,ix.slice());(g.index as T.BufferAttribute).setUsage(T.DynamicDrawUsage);const m=new T.Mesh(g,this.material);m.position.set(ox,0,oz);m.scale.setScalar(K);this.fix(m);m.name='city-far-'+ri+rj;this.group.add(m);this.regions.push({mesh:m,box,blocks:ids,key:'',src:ix});}}
 private fix(m:T.Mesh){m.updateMatrix();m.matrixAutoUpdate=false;m.frustumCulled=false;m.updateMatrixWorld(true);m.raycast=()=>{};}
 private fadeMaterial(v:number){let m=this.fadePool.pop();if(!m)m=cityMaterial({fade:true,name:'city-fade'});m.uniforms.uFade.value=v;return m;}
 private setFade(l:Lod,v:number){if(!l.mesh)return;const cur=l.mesh.material as T.ShaderMaterial;if(Math.abs(v)>=1){if(cur!==this.material){this.fadePool.push(cur);l.mesh.material=this.material;}}else if(cur===this.material)l.mesh.material=this.fadeMaterial(v);else cur.uniforms.uFade.value=v;}
 private load(c:Cell,n:0|1){const l=c.l[n];if(l.state||!l.info)return;l.state=1;this.loading++;this.jobs.cell(`${this.base}city/c/${n}_${c.i}_${c.j}.bin`,l.info,STRIDE).then(r=>{this.loading--;if(l.state!==1)return;const g=packedGeometry(r.vertex,r.index);const m=new T.Mesh(g,this.material);m.position.set(-HALF+(c.i+.5)*CS,0,-HALF+(c.j+.5)*CS);m.scale.setScalar(1/192);this.fix(m);m.name=`city-${n}-${c.i}-${c.j}`;m.visible=false;l.mesh=m;l.state=2;this.metrics.bytes+=r.vertex.byteLength+r.index.byteLength;this.group.add(m);this.onChange();
   // the arrays are not needed after the upload
   const ib=(g.attributes.position as T.InterleavedBufferAttribute).data;void ib;}).catch(()=>{this.loading--;if(l.state===1){l.state=3;setTimeout(()=>{if(l.state===3)l.state=0;},3000);}});}
 private drop(l:Lod){if(l.mesh){this.setFade(l,1);this.metrics.bytes-=l.info![0]*STRIDE+l.info![1]*(l.info![0]<65536?2:4);this.group.remove(l.mesh);const g=l.mesh.geometry;g.dispose();l.mesh=null;}l.state=0;l.fade=0;}
 private viewBits(x:number,z:number){const a=Math.floor((x+640)/32),b=Math.floor((z+640)/32);return a<0||b<0||a>39||b>39?-1:b*40+a;}
 /** which cells can be seen at all from the squares of the player and of the camera */
 private updateVis(cam:T.Vector3,px:number,pz:number,usePvs:boolean){const a=usePvs&&cam.y<8.5?this.viewBits(cam.x,cam.z):-1,b=usePvs?this.viewBits(px,pz):-1,key=a<0?-1:a*1600+b;if(key===this.viewKey)return false;this.viewKey=key;if(a<0)this.vis.fill(1);else for(let k=0;k<N*N;k++)this.vis[k]=((this.pvs[a*72+(k>>3)]|(b<0?0:this.pvs[b*72+(k>>3)]))>>(k&7))&1;return true;}
 seen(k:number){return this.vis[k]===1;}
 /** wait until everything around a place is in memory (start and fast travel) */
 async prepare(x:number,z:number,progress?:(f:number)=>void){const need:[Cell,0|1][]=[];for(const B of this.blocks){/* a block changes to street models only as a whole */let bd=1e9;for(const c of B.cells)if(!c.box.isEmpty())bd=Math.min(bd,this.cellDist(c,x,z));if(bd>this.ranges.mid)continue;for(const c of B.cells){if(c.l[1].info)need.push([c,1]);if(c.l[0].info&&this.cellDist(c,x,z)<this.ranges.near)need.push([c,0]);}}need.sort((a,b)=>this.cellDist(a[0],x,z)-this.cellDist(b[0],x,z));for(const[c,n]of need)this.load(c,n);const t0=performance.now();for(;;){const done=need.filter(([c,n])=>c.l[n].state>1).length;progress?.(done/need.length);if(done===need.length||performance.now()-t0>20000)break;await new Promise(r=>setTimeout(r,30));}}
 private cellDist(c:Cell,x:number,z:number){return Math.hypot(Math.max(0,c.box.min.x-x,x-c.box.max.x),Math.max(0,c.box.min.z-z,z-c.box.max.z));}
 update(camera:T.PerspectiveCamera,frustum:T.Frustum,px:number,pz:number,dt:number,usePvs=true){const p=camera.position,R=this.ranges,M=this.metrics;const changed=this.updateVis(p,px,pz,usePvs);void changed;M.near=M.mid=M.far=M.tris=M.visible=0;const high=Math.max(0,p.y-12)*.9;
  let budget=3-this.loading;const wish:[number,Cell,0|1][]=[];let fading=false;
  for(let b=0;b<this.blocks.length;b++){const B=this.blocks[b];if(!B.cells.length)continue;let bd=1e9;for(const c of B.cells){if(c.box.isEmpty()){c.dist=1e9;continue;}c.dist=Math.hypot(this.cellDist(c,p.x,p.z),high);bd=Math.min(bd,c.dist);}
   const wasNear=!B.on,mid=bd<R.mid*(wasNear?1.12:1);// block shows street models instead of the far one
   let ready=mid;for(const c of B.cells){const[l0,l1]=c.l;if(mid){const w0=c.dist<R.near*(l0.want?1.2:1);l0.want=w0;if(l1.info&&l1.state===0)wish.push([bd+c.dist*.1+(B.cells.some(q=>this.vis[q.k])?0:80),c,1]);if(w0&&l0.info&&l0.state===0)wish.push([c.dist+(this.vis[c.k]?0:60),c,0]);if(l1.info&&l1.state!==2&&!(l0.state===2))ready=false;}else{l0.want=false;if(l0.state===2&&c.dist>R.near*1.2+70)this.drop(l0);if(l1.state===2&&c.dist>R.mid*1.12+110)this.drop(l1);}if(mid&&l0.state===2&&!l0.want&&c.dist>R.near*1.2+60&&l0.fade<=0)this.drop(l0);}
   if(ready){B.hold=Math.min(1,B.hold+dt/FADE);if(B.hold<1)fading=true;}else B.hold=mid?B.hold:0;const show=ready||(mid&&B.hold>0&&B.cells.every(c=>!c.l[1].info||c.l[1].state===2||c.l[0].state===2));B.on=!(show&&B.hold>=1);
   for(const c of B.cells){const[l0,l1]=c.l;const inView=show&&!c.box.isEmpty()&&this.vis[c.k]===1&&frustum.intersectsBox(c.box);const t=l0.want&&l0.state===2?1:0;if(l0.fade!==t){if(!inView||l1.state!==2)l0.fade=t;else{l0.fade=t>l0.fade?Math.min(1,l0.fade+dt/FADE):Math.max(0,l0.fade-dt/FADE);if(l0.fade!==t)fading=true;}}
    const f=l0.fade,entry=B.hold;if(l0.mesh){l0.mesh.visible=inView&&f>0;if(l0.mesh.visible){this.setFade(l0,Math.min(f,entry)>=1?1:Math.min(f,entry));M.near++;M.tris+=l0.info![1]/3;}}if(l1.mesh){l1.mesh.visible=inView&&f<1;if(l1.mesh.visible){this.setFade(l1,f>0?-f:entry);M.mid++;M.tris+=l1.info![1]/3;}}if(inView)M.visible++;}}
  for(const r of this.regions){let key='';const list:number[]=[];for(const b of r.blocks){const B=this.blocks[b];if(B.i1>B.i0&&B.on&&B.cells.some(c=>this.vis[c.k]===1)){list.push(b);key+=b+',';}}if(key!==r.key){r.key=key;const ix=r.mesh.geometry.index!,a=ix.array as Uint32Array;let n=0;for(const b of list){const B=this.blocks[b];a.set(r.src.subarray(B.i0,B.i1),n);n+=B.i1-B.i0;}ix.clearUpdateRanges();if(n)ix.addUpdateRange(0,n);ix.needsUpdate=n>0;r.mesh.geometry.setDrawRange(0,n);r.mesh.userData.n=n;}
   r.mesh.visible=r.mesh.userData.n>0&&frustum.intersectsBox(r.box);if(r.mesh.visible){M.far++;M.tris+=r.mesh.userData.n/3;}}
  if(budget>0&&wish.length){wish.sort((a,b)=>a[0]-b[0]);for(const[,c,n]of wish){if(budget--<=0)break;this.load(c,n);}}
  M.loading=this.loading;return fading;}
 /** street models that can throw a shadow into a box of the sun camera */
 casters(test:(b:T.Box3)=>boolean){const o:T.Mesh[]=[];for(const c of this.cells){if(c.box.isEmpty()||!test(c.box))continue;const m=c.l[1].mesh||c.l[0].mesh;if(m)o.push(m);}return o;}}
