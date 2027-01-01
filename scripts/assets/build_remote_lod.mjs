// Offline: aggressive far-distance index tiers for the landmark GLBs (source files are only read).
// Index-only: every tier reuses the original vertex buffers, so materials, UVs and normals stay those of the source model.
// Usage: node scripts/assets/build_remote_lod.mjs   -> public/models/lod/remote34/{<osm id>.bin,manifest.json}
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {fileURLToPath} from 'node:url';
import {MeshoptSimplifier as S} from 'meshoptimizer';
await S.ready;
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),pub=path.join(root,'public'),out=path.join(pub,'models/lod/remote34');fs.mkdirSync(out,{recursive:true});
const ERR=(process.env.ERR||'.15,.35,.8').split(',').map(Number),only=process.argv[2]?.split(',');// metres
const SIZE={5121:1,5123:2,5125:4,5126:4},N={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
function glb(file){const b=fs.readFileSync(file),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n).toString()),o=28+n;
 return{b,j,acc(i){const a=j.accessors[i],v=j.bufferViews[a.bufferView],c=N[a.type],s=SIZE[a.componentType],stride=v.byteStride||c*s,at=o+(v.byteOffset||0)+(a.byteOffset||0),A=a.componentType===5126?Float32Array:Uint32Array,r=new A(a.count*c);for(let k=0;k<a.count;k++)for(let q=0;q<c;q++){const p=at+k*stride+q*s;r[k*c+q]=a.componentType===5126?b.readFloatLE(p):s===4?b.readUInt32LE(p):s===2?b.readUInt16LE(p):b[p];}return r;}};}
function scales(j){const s=new Array(j.meshes.length).fill(0),walk=(i,k)=>{const n=j.nodes[i];let m=k;if(n.scale)m*=Math.max(...n.scale.map(Math.abs));if(n.matrix){const a=n.matrix;m*=Math.max(Math.hypot(a[0],a[1],a[2]),Math.hypot(a[4],a[5],a[6]),Math.hypot(a[8],a[9],a[10]));}if(n.mesh!==undefined)s[n.mesh]=Math.max(s[n.mesh],m);(n.children||[]).forEach(c=>walk(c,m));};j.scenes[j.scene||0].nodes.forEach(i=>walk(i,1));return s;}
/** Connected parts of a primitive (welded by position), with sorted bounding extents in metres. */
function components(ix,P,scale){const nv=P.length/3,map=new Map(),id=new Int32Array(nv),par=Int32Array.from({length:nv},(_,i)=>i),find=x=>{while(par[x]!==x)x=par[x]=par[par[x]];return x;};
 for(let i=0;i<nv;i++){const k=P[3*i].toFixed(4)+','+P[3*i+1].toFixed(4)+','+P[3*i+2].toFixed(4),v=map.get(k);if(v===undefined){map.set(k,i);id[i]=i;}else id[i]=v;}
 for(let i=0;i<ix.length;i+=3){const a=find(id[ix[i]]);par[find(id[ix[i+1]])]=a;par[find(id[ix[i+2]])]=find(a);}
 const C=new Map();for(let i=0;i<ix.length;i+=3){const r=find(id[ix[i]]);let c=C.get(r);if(!c)C.set(r,c={t:[],a:[1e9,1e9,1e9],b:[-1e9,-1e9,-1e9]});c.t.push(ix[i],ix[i+1],ix[i+2]);for(let k=0;k<3;k++)for(let q=0;q<3;q++){const v=P[3*ix[i+k]+q];c.a[q]=Math.min(c.a[q],v);c.b[q]=Math.max(c.b[q],v);}}
 return[...C.values()].map(c=>({t:c.t,e:c.a.map((v,i)=>(c.b[i]-v)*scale).sort((x,y)=>y-x)}));}
const altitude=(P,a,b,c,scale)=>{const d=(i,j)=>Math.hypot(P[3*i]-P[3*j],P[3*i+1]-P[3*j+1],P[3*i+2]-P[3*j+2]),x=d(a,b),y=d(b,c),z=d(c,a),p=(x+y+z)/2;return 2*Math.sqrt(Math.max(0,p*(p-x)*(p-y)*(p-z)))/Math.max(x,y,z,1e-9)*scale;};
// Facades are layered (glass a few centimetres before the wall), so surfaces may move by at most LAYER metres; savings come from
// removing parts and box sides that are narrower than THIN x error bound, i.e. below ~0.7 pixel at the distance where the tier is used.
const GROW=+(process.env.GROW||.15),NW=+(process.env.NW||.1),LAYER=+(process.env.LAYER||.03),THIN=.6,FREE=/dome$|bust|bronze|patina|tripo/i,KEEP=/dome/i;
const manifestFile=path.join(out,'manifest.json'),manifest={schema:'dusti-remote-lod-v1',method:'per connected part: parts and box sides narrower than 0.6 x error bound are dropped, remaining surfaces move at most max(0.03 m, 0.15 x bound) (domes and statuary: half the bound); index-only tiers over untouched source vertices; visual far LOD, not a survey',errorsM:ERR,models:only&&fs.existsSync(manifestFile)?JSON.parse(fs.readFileSync(manifestFile)).models:{}};
for(const r of JSON.parse(fs.readFileSync(path.join(pub,'models/overrides.json')))){if(only&&!only.includes(String(r.id)))continue;const file=path.join(pub,r.url),g=glb(file),j=g.j,sc=scales(j),parts=[],prims=[];let bytes=0,orig=0;const tris=ERR.map(()=>0);
 j.meshes.forEach((m,mi)=>m.primitives.forEach((p,pi)=>{if(p.indices===undefined||(p.mode??4)!==4)return;const ix=g.acc(p.indices),pos=g.acc(p.attributes.POSITION),nor=p.attributes.NORMAL!==undefined?g.acc(p.attributes.NORMAL):null,scale=sc[mi]*(r.scale||1),tiers=[];orig+=ix.length/3;if(!scale)return;
  const comps=components(ix,pos,scale),name=j.materials?.[p.material]?.name||'',free=FREE.test(name),keepThin=free||KEEP.test(name);
  ERR.forEach((e,t)=>{const thin=THIN*e,keep=[];for(const c of comps){if(c.e[1]<thin&&!keepThin)continue;if(c.t.length<=72){for(let i=0;i<c.t.length;i+=3)if(altitude(pos,c.t[i],c.t[i+1],c.t[i+2],scale)>=thin)keep.push(c.t[i],c.t[i+1],c.t[i+2]);}else for(const v of c.t)keep.push(v);}
   let idx=Uint32Array.from(keep);if(idx.length){const lim=(free?e*.5:Math.max(LAYER,keepThin?0:e*GROW))/scale,flags=['ErrorAbsolute','Permissive'];const[r]=nor?S.simplifyWithAttributes(idx,pos,3,nor,3,[NW,NW,NW].map(w=>w*lim),null,0,lim,flags):S.simplify(idx,pos,3,0,lim,flags);if(r.length<idx.length)idx=r;}
   tris[t]+=idx.length/3;const wide=idx.length&&idx.reduce((a,b)=>a>b?a:b,0)>65535,A=wide?Uint32Array:Uint16Array,d=Buffer.from(new A(idx).buffer);while(bytes%4){parts.push(Buffer.alloc(1));bytes++;}tiers.push({offset:bytes,count:idx.length,componentType:wide?5125:5123});parts.push(d);bytes+=d.length;});
  prims.push({mesh:mi,primitive:pi,original:ix.length,tiers});}));
 const bin=Buffer.concat(parts);fs.writeFileSync(path.join(out,r.id+'.bin'),bin);manifest.models[r.id]={url:'models/lod/remote34/'+r.id+'.bin',sourceSha256:crypto.createHash('sha256').update(g.b).digest('hex'),sha256:crypto.createHash('sha256').update(bin).digest('hex'),bytes:bin.length,originalTriangles:orig,tierTriangles:tris,primitives:prims};if(process.env.DETAIL)prims.forEach(p=>console.log('   ',(j.materials[j.meshes[p.mesh].primitives[p.primitive].material]?.name||'').padEnd(20),p.original/3,p.tiers.map(t=>t.count/3).join(' / ')));console.log(r.id,r.url.split('/').pop(),Math.round(orig),'->',tris.map(Math.round).join(' / '),(bin.length/1e6).toFixed(2)+' MB');}
fs.writeFileSync(manifestFile,JSON.stringify(manifest)+'\n');
