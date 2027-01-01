// Offline asset step: scanned/authored tree GLBs -> compact mobile LODs (leaf cards -> quads, crown normals, baked crown AO).
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptSimplifier as S} from 'meshoptimizer';import fs from 'node:fs';import * as T from 'three';
await S.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
globalThis.document={createElementNS:()=>({addEventListener(){},removeEventListener(){},style:{}})};
const rngOf=s=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
async function glb(id,filter=()=>true){const d=await io.read('mr/'+id+'.glb'),out=[];for(const n of d.getRoot().listNodes()){const m=n.getMesh();if(!m||!filter(n,m))continue;const M=new T.Matrix4().fromArray(n.getWorldMatrix()),N=new T.Matrix3().getNormalMatrix(M);
 for(const p of m.listPrimitives()){const a=p.getAttribute('POSITION').getArray(),c=a.length/3,P=new Float32Array(c*3),Nn=new Float32Array(c*3),na=p.getAttribute('NORMAL')?.getArray(),uv=p.getAttribute('TEXCOORD_0')?.getArray(),v=new T.Vector3();for(let i=0;i<c;i++){v.fromArray(a,3*i).applyMatrix4(M).toArray(P,3*i);if(na)v.fromArray(na,3*i).applyMatrix3(N).normalize().toArray(Nn,3*i);}
 out.push({name:m.getName(),mat:p.getMaterial()?.getName(),P,N:Nn,UV:uv?Float32Array.from(uv):new Float32Array(c*2),I:Uint32Array.from(p.getIndices()?.getArray()??Array.from({length:c},(_,i)=>i))});}}return out;}
async function ez(preset,edit){const {Tree}=await import('@dgreenheck/ez-tree');const t=new Tree();t.loadPreset(preset);edit?.(t.options);t.generate();const g=m=>{const b=m.geometry,uv=Float32Array.from(b.attributes.uv.array);for(let i=1;i<uv.length;i+=2)uv[i]=1-uv[i];return{P:Float32Array.from(b.attributes.position.array),N:Float32Array.from(b.attributes.normal.array),UV:uv,I:Uint32Array.from(b.index.array)};};return[{mat:'bark',...g(t.branchesMesh)},{mat:'leaf',...g(t.leavesMesh)}];}
function comps(m){const n=m.P.length/3,key=new Map(),w=new Int32Array(n);for(let i=0;i<n;i++){const k=m.P[3*i].toPrecision(6)+','+m.P[3*i+1].toPrecision(6)+','+m.P[3*i+2].toPrecision(6)+(m.keepSplit?','+(i>>2):'');if(!key.has(k))key.set(k,i);w[i]=key.get(k);}
 const par=Int32Array.from({length:n},(_,i)=>i),f=i=>{while(par[i]!==i){par[i]=par[par[i]];i=par[i];}return i;};for(let i=0;i<m.I.length;i+=3){const a=f(w[m.I[i]]);par[f(w[m.I[i+1]])]=a;par[f(w[m.I[i+2]])]=f(a);}
 const c=new Map();for(let i=0;i<m.I.length;i++){const r=f(w[m.I[i]]);let s=c.get(r);if(!s)c.set(r,s=new Set());s.add(m.I[i]);}return[...c.values()].map(s=>[...s]);}
function solve(A,b,n){for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];if(Math.abs(A[i][i])<1e-10)return null;for(let r=0;r<n;r++)if(r!==i){const k=A[r][i]/A[i][i];for(let c=i;c<n;c++)A[r][c]-=k*A[i][c];for(let c=0;c<3;c++)b[r][c]-=k*b[i][c];}}return b.map((r,i)=>r.map(v=>v/A[i][i]));}
/** card component -> {o,u,v,w, uv box}: P = o+u*s+v*t+w*t^2 over normalised uv box */
function fit(m,ids){let a=[1e9,1e9],b=[-1e9,-1e9];for(const i of ids)for(let k=0;k<2;k++){a[k]=Math.min(a[k],m.UV[2*i+k]);b[k]=Math.max(b[k],m.UV[2*i+k]);}const du=b[0]-a[0],dv=b[1]-a[1];if(du<1e-4||dv<1e-4)return null;
 const quad=ids.length>=8,n=quad?4:3,A=Array.from({length:n},()=>Array(n).fill(0)),B=Array.from({length:n},()=>[0,0,0]);for(const i of ids){const s=(m.UV[2*i]-a[0])/du,t=(m.UV[2*i+1]-a[1])/dv,f=[1,s,t,t*t];for(let r=0;r<n;r++){for(let c=0;c<n;c++)A[r][c]+=f[r]*f[c];for(let c=0;c<3;c++)B[r][c]+=f[r]*m.P[3*i+c];}}
 const x=solve(A,B,n);return x&&{o:x[0],u:x[1],v:x[2],w:quad?x[3]:[0,0,0],a,b};}
const V=(c,s,t)=>[0,1,2].map(k=>c.o[k]+c.u[k]*s+c.v[k]*t+c.w[k]*t*t);
const H=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function simplify(m,target){ // weld by pos+uv
 const key=new Map(),rm=new Uint32Array(m.P.length/3),P=[],N=[],U=[];for(let i=0;i<rm.length;i++){const k=[m.P[3*i],m.P[3*i+1],m.P[3*i+2]].map(v=>v.toFixed(5)).join()+'|'+m.UV[2*i].toFixed(4)+','+m.UV[2*i+1].toFixed(4);if(!key.has(k)){key.set(k,P.length/3);P.push(m.P[3*i],m.P[3*i+1],m.P[3*i+2]);N.push(m.N[3*i],m.N[3*i+1],m.N[3*i+2]);U.push(m.UV[2*i],m.UV[2*i+1]);}rm[i]=key.get(k);}
 let I=m.I.map(i=>rm[i]);const at=new Float32Array(P.length/3*5);for(let i=0;i<P.length/3;i++){at.set([N[3*i],N[3*i+1],N[3*i+2],U[2*i],U[2*i+1]],5*i);}
 if(I.length/3>target){const r0=I,r=S.simplifyWithAttributes(I,new Float32Array(P),3,at,5,[.25,.25,.25,.35,.35],null,target*3,1,['Prune']);I=r[0];if(I.length/3<target*.35)I=S.simplify(r0,new Float32Array(P),3,target*3,1)[0];if(I.length/3>target*1.6){const z=S.simplifySloppy(I,new Float32Array(P),3,null,target*3,1)[0];if(z.length>=target*.4*3)I=z;}}
 const use=new Map(),o={P:[],N:[],UV:[],I:[]};for(const i of I){if(!use.has(i)){use.set(i,o.P.length/3);o.P.push(...P.slice(3*i,3*i+3));o.N.push(...N.slice(3*i,3*i+3));o.UV.push(U[2*i],U[2*i+1]);}o.I.push(use.get(i));}return o;}
const SPECIES={
 plane:{src:()=>glb('ef48485b7c534acc905c0d9964c5fe7c'),leaf:/leafs|treetop/i,remap:true,wide:.92,grow:1.18,lods:[[.62,4200,2],[.25,900,1]]},
 urban:{src:()=>glb('c6c7cebef37544ee8a80780034a03737'),leaf:/treetop/i,lods:[[.42,3000,1],[.15,900,1]]},
 ash:{src:()=>ez('Ash Large',o=>{o.leaves.size*=1.05;o.leaves.count=20;}),leaf:/leaf/,lods:[[.5,2800,1],[.17,700,1]],split:true},
 poplar:{src:()=>glb('ec7c1d301bbc43dca5fe5f0650148d13'),leaf:/Material.001/,lods:[[1,2200,1],[.5,500,1]]},
 cypress:{src:()=>glb('249d8cb553a8469e9d645713f8e96ed1'),leaf:/2_sided/i,lods:[[1,1400,2],[.45,260,1]],grow:1.12},
 spruce:{src:()=>glb('7505b872dd6a447ea698efc1ab2d8f8f',(()=>{const seen=new Set();return(n,m)=>{const k=m.listPrimitives()[0].getMaterial()?.getName();if(k==='Root'||seen.has(k))return false;seen.add(k);return true;};})()),leaf:/^material$/,remap:true,stemDown:true,wide:.95,grow:2.2,lods:[[.55,500,1],[.2,160,1]],},
};
const out={},bin=[];let off=0;const push=ta=>{const b=Buffer.from(ta.buffer,ta.byteOffset,ta.byteLength),r=[off,ta.length];bin.push(b);off+=b.length;const pad=(4-off%4)%4;if(pad){bin.push(Buffer.alloc(pad));off+=pad;}return r;};
for(const [name,sp] of Object.entries(SPECIES)){
 const src=(await sp.src()).filter(m=>m.mat!=='Root'&&!/bark\.[12]$/.test(m.mat||''));const leaf=src.filter(m=>sp.leaf.test(m.mat||'')),bark=src.filter(m=>!sp.leaf.test(m.mat||''));if(!leaf.length||!bark.length)throw Error(name+' split '+src.map(m=>m.mat));
 // root at trunk base centre, height 1
 let y0=1e9,y1=-1e9;for(const m of src)for(let i=1;i<m.P.length;i+=3){y0=Math.min(y0,m.P[i]);y1=Math.max(y1,m.P[i]);}let yb=1e9;for(const m of bark)for(let i=1;i<m.P.length;i+=3)yb=Math.min(yb,m.P[i]);y0=yb;const h=y1-y0;let cx=0,cz=0,cn=0;for(const m of bark)for(let i=0;i<m.P.length;i+=3)if(m.P[i+1]<y0+h*.03){cx+=m.P[i];cz+=m.P[i+2];cn++;}cx/=cn;cz/=cn;
 for(const m of src)for(let i=0;i<m.P.length;i+=3){m.P[i]=(m.P[i]-cx)/h;m.P[i+1]=(m.P[i+1]-y0)/h;m.P[i+2]=(m.P[i+2]-cz)/h;}
 const rnd=rngOf(name.length*7919+name.charCodeAt(0)),cards=[];for(const m of leaf){m.keepSplit=sp.split;for(const ids of comps(m)){const c=fit(m,ids);if(c)cards.push(c);}}
 for(let i=cards.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]];}
 // crown shape: per-height radius (95th pct) for AO
 const mid=cards.map(c=>V(c,.5,.5)),B=24,rad=Array.from({length:B},()=>[]);let ly=1e9,hy=-1e9;for(const p of mid){ly=Math.min(ly,p[1]);hy=Math.max(hy,p[1]);}for(const p of mid)rad[Math.min(B-1,Math.floor((p[1]-ly)/(hy-ly+1e-6)*B))].push(Math.hypot(p[0],p[2]));const R=rad.map(a=>a.length?a.sort((x,y)=>x-y)[Math.floor(a.length*.92)]:0);for(let i=0;i<B;i++)if(!R[i])R[i]=R[i-1]||R[i+1]||.05;const Rm=Math.max(...R),cc=[0,(ly+hy)/2,0],hh=(hy-ly)/2;
 const lods=[];for(const [keep,bt,seg] of sp.lods){const n=Math.ceil(cards.length*keep),grow=(sp.grow||1)*Math.min(1.75,Math.pow(1/keep,.46)),o={P:[],N:[],UV:[],C:[],I:[]};
  for(let q=0;q<n;q++){const c=cards[q];let uv=[c.a[0],c.a[1],c.b[0],c.b[1]],flip=false;const p0=V(c,.5,0),p1=V(c,.5,1);
   if(sp.remap){const d0=Math.hypot(p0[0],p0[2]),d1=Math.hypot(p1[0],p1[2]);uv=[0,0,1,1];flip=(d0>d1)!==!!sp.stemDown;} // stem = end nearest the trunk
   const ce=V(c,.5,.5),ul=Math.hypot(...c.u),vl=Math.hypot(...c.v.map((v,k)=>v+c.w[k])),us=sp.remap?Math.max(1,sp.wide*vl/Math.max(ul,1e-6)):1;
   let nx=c.u[1]*c.v[2]-c.u[2]*c.v[1],ny=c.u[2]*c.v[0]-c.u[0]*c.v[2],nz=c.u[0]*c.v[1]-c.u[1]*c.v[0];const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;const out=[ce[0]/Rm,(ce[1]-cc[1])/hh*.9+.25,ce[2]/Rm],ol=Math.hypot(...out)||1;if(nx*out[0]+ny*out[1]+nz*out[2]<0){nx=-nx;ny=-ny;nz=-nz;}
   const lum=.86+rnd()*.28,warm=(rnd()-.5)*.12,base=o.P.length/3;
   for(let r=0;r<=seg;r++)for(let s=0;s<2;s++){const t=r/seg,p=V(c,.5+(s-.5)*us,t).map((v,k)=>ce[k]+(v-ce[k])*grow);o.P.push(...p);o.UV.push(uv[0]+(uv[2]-uv[0])*s,uv[1]+(uv[3]-uv[1])*(flip?1-t:t));
    const sph=[p[0]/Rm,(p[1]-cc[1])/hh*.9+.25,p[2]/Rm],sl=Math.hypot(...sph)||1,N=[nx*.34+sph[0]/sl*.8,ny*.34+sph[1]/sl*.8,nz*.34+sph[2]/sl*.8],L=Math.hypot(...N)||1;o.N.push(N[0]/L,N[1]/L,N[2]/L);
    const hb=Math.max(0,Math.min(B-1,(p[1]-ly)/(hy-ly+1e-6)*B-.5)),i0=Math.floor(hb),rr=R[i0]+(R[Math.min(B-1,i0+1)]-R[i0])*(hb-i0),d=Math.min(1,Math.hypot(p[0],p[2])/Math.max(rr,.02)),up=Math.max(0,Math.min(1,(p[1]-ly)/(hy-ly)));
    const deep=Math.max(d,(up-.72)/.28),e=Math.max(0,Math.min(1,(deep-.15)/.8)),ao=(.34+.66*e*e*(3-2*e))*(.74+.26*up)*lum;o.C.push(Math.min(255,ao*(1+warm)*225),Math.min(255,ao*228),Math.min(255,ao*(1-warm*1.5)*215));}
   for(let r=0;r<seg;r++){const k=base+2*r;o.I.push(k,k+1,k+2,k+2,k+1,k+3);}
  }
  const bk={P:[],N:[],UV:[],I:[]},tot=bark.reduce((s,m)=>s+m.I.length/3,0);for(const m of bark){const g=simplify(m,Math.max(40,Math.round(bt*(m.I.length/3)/tot))),b=bk.P.length/3;for(const k of['P','N','UV'])for(const v of g[k])bk[k].push(v);for(const i of g.I)bk.I.push(b+i);}
  const pk=(g,c)=>{let mx=0;for(const v of g.P)mx=Math.max(mx,Math.abs(v));const nv=g.P.length/3;const P=Int16Array.from(g.P,v=>Math.round(v/mx*32767)),P4=new Int16Array(nv*4),N4=new Int8Array(nv*4);for(let i=0;i<nv;i++){P4.set(P.subarray(3*i,3*i+3),4*i);for(let k=0;k<3;k++)N4[4*i+k]=Math.round(g.N[3*i+k]*127);}const r={scale:mx,count:nv,tris:g.I.length/3,p:push(P4),n:push(N4),uv:push(Float32Array.from(g.UV)),i:push(nv<65536?Uint16Array.from(g.I):Uint32Array.from(g.I)),wide:nv>=65536};if(c){const C=new Uint8Array(nv*4).fill(255);for(let i=0;i<nv;i++)for(let k=0;k<3;k++)C[4*i+k]=c[3*i+k];r.c=push(C);}return r;};
  lods.push({leaf:pk(o,o.C),bark:pk(bk)});}
 out[name]={radius:+Rm.toFixed(4),crownY:[+ly.toFixed(3),+hy.toFixed(3)],lods};console.log(name,'cards',cards.length,'R',Rm.toFixed(3),lods.map(l=>`leaf ${l.leaf.tris} bark ${l.bark.tris}`).join(' | '));}
fs.mkdirSync('../out/trees',{recursive:true});fs.writeFileSync('../out/trees/trees.bin',Buffer.concat(bin));fs.writeFileSync('../out/trees/trees.json',JSON.stringify({schema:'dusti-trees-v1',species:out}));console.log('bin MB',(off/1e6).toFixed(2));
