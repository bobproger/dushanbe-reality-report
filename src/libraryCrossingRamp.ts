// Optional photo-informed local curb access, actual mesh retrofit. No source GIS mutation.
import * as T from 'three';
type P=[number,number];type Side={side:'north'|'south',sourceOriginalOffset:number,roadEdgeXZ:P[],replacements:{sourceIndex:number,sourceTriangle:P[],unchangedXZTriangles:P[][],rampXZTriangles:P[][]}[]};
type Record={schema:string,derivedCoreX:number[],scopeX:number[],depthM:number,sides:Side[],sourceHash:{[k:string]:string}};
type Inputs={candidate:Record,asphalt:T.Mesh,northPath:T.Mesh,southSidewalk:T.Mesh,genericCurb:T.Mesh,coloredCurb:T.Mesh};
type Vert={p:number[],u?:number[],c?:number[]};
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t, clamp=(x:number)=>Math.min(1,Math.max(0,x));
const eps=.0002;
function attribute(g:T.BufferGeometry,name:string,i:number){const a=g.getAttribute(name);return a?Array.from({length:a.itemSize},(_,j)=>a.array[i*a.itemSize+j]):undefined;}
function vert(g:T.BufferGeometry,i:number):Vert{return {p:attribute(g,'position',i)!,u:attribute(g,'uv',i),c:attribute(g,'color',i)};}
function mix(a:Vert,b:Vert,t:number):Vert{const v=(x?:number[],y?:number[])=>x&&y?x.map((k,i)=>lerp(k,y[i],t)):undefined;return {p:v(a.p,b.p)!,u:v(a.u,b.u),c:v(a.c,b.c)};}
function bary(x:number,z:number,a:number[],b:number[],c:number[]){const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(d)<1e-10)return null;const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d;return [u,v,1-u-v];}
function interpTri(q:P,t:Vert[]):Vert{const w=bary(...q,t[0].p,t[1].p,t[2].p);if(!w)throw Error('degenerate parent');const attr=(key:'p'|'u'|'c')=>t[0][key]?.map((_,i)=>t.reduce((s,v,j)=>s+w[j]*v[key]![i],0));return {p:[q[0],attr('p')![1],q[1]],u:attr('u'),c:attr('c')};}
function sameTri(t:Vert[],q:P[]){return q.every(p=>t.some(v=>Math.hypot(v.p[0]-p[0],v.p[2]-p[1])<eps));}
function geometry(v:Vert[],g:T.BufferGeometry){const n=new T.BufferGeometry();for(const [name,k] of [['position','p'],['uv','u'],['color','c']] as const){const a=g.getAttribute(name);if(a)n.setAttribute(name,new T.Float32BufferAttribute(v.flatMap(t=>t[k]||[]),a.itemSize));}n.computeVertexNormals();n.computeBoundingBox();n.computeBoundingSphere();return n;}
function meshVerts(m:T.Mesh){if(m.geometry.index||m.geometry.groups.length>1)throw Error('expected unindexed single-material meshes');return Array.from({length:m.geometry.getAttribute('position').count},(_,i)=>vert(m.geometry,i));}
function sampler(v:Vert[],minx:number,maxx:number,minz:number,maxz:number){const list:Vert[][]=[];for(let i=0;i<v.length;i+=3){const t=v.slice(i,i+3);if(t.every(q=>q.p[0]<minx)||t.every(q=>q.p[0]>maxx)||t.every(q=>q.p[2]<minz)||t.every(q=>q.p[2]>maxz))continue;list.push(t);}
 return (x:number,z:number,tol=.018)=>{let best=Infinity,y=NaN;for(const t of list){const w=bary(x,z,t[0].p,t[1].p,t[2].p);if(!w)continue;if(w.every(a=>a>=-1e-7))return w.reduce((s,k,i)=>s+k*t[i].p[1],0);
  for(let i=0;i<3;i++){const a=t[i].p,b=t[(i+1)%3].p,dx=b[0]-a[0],dz=b[2]-a[2],l=dx*dx+dz*dz;if(l<1e-12)continue;const k=clamp(((x-a[0])*dx+(z-a[2])*dz)/l),dist=Math.hypot(x-a[0]-k*dx,z-a[2]-k*dz);if(dist<best){best=dist;y=lerp(a[1],b[1],k);}}}
 if(best<=tol)return y;throw Error('surface projection miss '+x+','+z+' distance '+best);
 };
}
export function installLibraryCrossingRamp(i:Inputs){
 const audit:any={enabled:false,reason:'not committed'};
 const staged:{m:T.Mesh,g:T.BufferGeometry}[]=[];
 try{
 const c=i.candidate;if(c.schema!=='stage14-access-ramp/1 (source exact, photo-informed height hypothesis)'||c.sides.length!==2||c.depthM!==1.5)throw Error('candidate schema');
 const [L,R]=c.scopeX,[CL,CR]=c.derivedCoreX;
 const side=(s:string)=>c.sides.find(q=>q.side===s)!;const edgeZ=(s:Side,x:number)=>{const q=s.roadEdgeXZ;for(let j=0;j<q.length-1;j++){const [a,b]=q[j],[d,e]=q[j+1];if(x>=a-eps&&x<=d+eps)return lerp(b,e,clamp((x-a)/(d-a)));}throw Error('edge extrapolation');};
 const lat=(x:number)=>x<=L||x>=R?0:x<CL?(x-L)/(CL-L):x>CR?(R-x)/(R-CR):1;
 const rv=meshVerts(i.asphalt),roadY=sampler(rv,L-1,R+1,-65,-54),oldNorth=meshVerts(i.northPath),oldSouth=meshVerts(i.southSidewalk);
 const oldSample={north:sampler(oldNorth,L-1,R+1,-66,-62),south:sampler(oldSouth,L-1,R+1,-58,-53)};
 const edgeTarget=(s:Side,x:number)=>{const z=edgeZ(s,x);return roadY(x,z);};
 const offset=(s:Side,x:number,z:number)=>{const l=lat(x);if(l===0)return 0;const ez=edgeZ(s,x),d=clamp(1-Math.abs(z-ez)/c.depthM);if(d===0)return 0;const old=oldSample[s.side](x,ez),target=edgeTarget(s,x),delta=old-target;if(!(delta>.08&&delta<.16))throw Error('unexpected edge rise '+delta);return delta*l*d;};
 const patched:any={},auditSides:any={};
 for(const [s,m,old] of [[side('north'),i.northPath,oldNorth],[side('south'),i.southSidewalk,oldSouth]] as [Side,T.Mesh,Vert[]][]){
  const out:Vert[]=[];let matched=0,maxErr=0,edgeCount=0,maxRise=0;const used=new Set<number>();
  for(let k=0;k<old.length;k+=3){const t=old.slice(k,k+3),j=s.replacements.findIndex(r=>sameTri(t,r.sourceTriangle));if(j<0){out.push(...t);continue;}if(used.has(j))throw Error('duplicate match');used.add(j);matched++;
   const r=s.replacements[j];
   for(const ramp of [false,true])for(const q0 of (ramp?r.rampXZTriangles:r.unchangedXZTriangles)){
    let q=q0.slice();if((q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0])>0)q=[q[0],q[2],q[1]];
    for(const p of q){const v=interpTri(p,t);if(ramp){const o=offset(s,...p);v.p[1]-=o;maxRise=Math.max(maxRise,o);if(p[0]>=CL-eps&&p[0]<=CR+eps&&Math.abs(p[1]-edgeZ(s,p[0]))<.0001){edgeCount++;maxErr=Math.max(maxErr,Math.abs(v.p[1]-edgeTarget(s,p[0])));}}out.push(v);}
   }
  }
  if(matched!==s.replacements.length||edgeCount<3||maxErr>.002)throw Error('ramp source/edge validation '+s.side+' '+matched+' '+edgeCount+' '+maxErr);
  patched[s.side]=sampler(out,L-1,R+1,s.side==='north'?-66:-58,s.side==='north'?-62:-53);
  staged.push({m,g:geometry(out,m.geometry)});auditSides[s.side]={matched,sourceTriangles:old.length/3,newTriangles:out.length/3,edgeVertexCount:edgeCount,edgeMaxErrorM:maxErr,maxLoweringM:maxRise};
 }
 // Existing generic curb uses 6 vertices per source subsegment; colored uses 12.
 // Only near exact road-edge segments, preserve all others byte-for-byte.
 const cut=(a:Vert,b:Vert)=>{const ax=a.p[0],bx=b.p[0],dx=bx-ax;const ts=[0,1];if(Math.abs(dx)>1e-7){for(const x of [L,CL,CR,R]){const t=(x-ax)/dx;if(t>1e-9&&t<1-1e-9)ts.push(t);}const n=Math.ceil(Math.abs(dx)/.25);for(let j=1;j<n;j++){const t=j/n,x=lerp(ax,bx,t);if(x>L&&x<R)ts.push(t);}}return [...new Set(ts)].sort((a,b)=>a-b);};
 const curbNear=(a:Vert,b:Vert,s:Side)=>{const lo=Math.max(L,Math.min(a.p[0],b.p[0])),hi=Math.min(R,Math.max(a.p[0],b.p[0]));if(hi-lo<1e-7)return false;const x=(lo+hi)/2,t=(x-a.p[0])/(b.p[0]-a.p[0]);return Math.abs(lerp(a.p[2],b.p[2],t)-edgeZ(s,x))<.04;};
 let genericTouched=0,coloredTouched=0,removedWall=0,maxTopError=0;
 const g0=meshVerts(i.genericCurb),gout:Vert[]=[];
 if(g0.length%6)throw Error('generic curb shape');
 for(let k=0;k<g0.length;k+=6){const v=g0.slice(k,k+6),s=side('south');if(!curbNear(v[0],v[1],s)){gout.push(...v);continue;}genericTouched++;
  const ts=cut(v[0],v[1]);for(let j=1;j<ts.length;j++){const a=mix(v[0],v[1],ts[j-1]),b=mix(v[0],v[1],ts[j]),d=mix(v[5],v[2],ts[j-1]),e=mix(v[5],v[2],ts[j]);for(const [bot,top] of [[a,d],[b,e]]){const f=lat(bot.p[0]);if(f>0){const y=edgeTarget(s,bot.p[0]);bot.p[1]=lerp(bot.p[1],y,f);top.p[1]=lerp(top.p[1],y,f);}}if(Math.max(d.p[1]-a.p[1],e.p[1]-b.p[1])<.001){removedWall++;continue;}gout.push(a,b,e,a,e,d);}
 }
 if(!genericTouched)throw Error('generic curb not found');staged.push({m:i.genericCurb,g:geometry(gout,i.genericCurb.geometry)});
 const cv=meshVerts(i.coloredCurb),cout:Vert[]=[];if(cv.length%12)throw Error('colored curb shape');const touched={north:0,south:0};
 for(let k=0;k<cv.length;k+=12){const v=cv.slice(k,k+12),s=c.sides.find(s=>curbNear(v[0],v[1],s));if(!s){cout.push(...v);continue;}coloredTouched++;touched[s.side]++;
  const ts=cut(v[0],v[1]);for(let j=1;j<ts.length;j++){
   const t0=ts[j-1],t1=ts[j],a=mix(v[0],v[1],t0),b=mix(v[0],v[1],t1),d=mix(v[5],v[2],t0),e=mix(v[5],v[2],t1),f=mix(v[11],v[8],t0),h=mix(v[11],v[8],t1);
   const mid=(a.p[0]+b.p[0])/2,neutral=mid>=CL&&mid<=CR,newc=new T.Color('#aaa79e');
   for(const [bot,top,inner] of [[a,d,f],[b,e,h]]){
    const x=bot.p[0],l=lat(x);if(l>0){const y=edgeTarget(s,x)+.003;bot.p[1]=lerp(bot.p[1],y,l);top.p[1]=lerp(top.p[1],y,l);
     // Actual ramp mesh height underneath the 10cm top strip, with old top-edge offset faded in wings.
     const py=patched[s.side](inner.p[0],inner.p[2]),oldBias=inner.p[1]-oldSample[s.side](inner.p[0],inner.p[2]);inner.p[1]=py+lerp(oldBias,.002,l);
     if(l>.9999)maxTopError=Math.max(maxTopError,Math.abs(top.p[1]-bot.p[1]));
    }
    if(neutral){bot.c=top.c=inner.c=[newc.r,newc.g,newc.b];}
   }
   if(Math.max(d.p[1]-a.p[1],e.p[1]-b.p[1])>=.001)cout.push(a,b,e,a,e,d);else removedWall++;
   cout.push(d,e,h,d,h,f);
  }
 }
 if(touched.north!==7||touched.south!==7||maxTopError>.002)throw Error('colored curb count/edge validation '+JSON.stringify(touched)+' '+maxTopError);
 staged.push({m:i.coloredCurb,g:geometry(cout,i.coloredCurb.geometry)});
 // Atomic commit after every surface and curb validation; retain originals for rollback.
 const originals=staged.map(s=>({m:s.m,g:s.m.geometry}));for(const s of staged)s.m.geometry=s.g;
 Object.assign(audit,{enabled:true,reason:'all localized geometry validated',sides:auditSides,genericTouched,coloredTouched,removedWall,maxTopError,sourcePaintUnchanged:true});
 return {audit,rollback:()=>{for(const s of originals)s.m.geometry=s.g;for(const s of staged)s.g.dispose();audit.enabled=false;audit.reason='rolled back';}};
 }catch(e){for(const s of staged)s.g.dispose();audit.reason=String(e);return {audit,rollback:()=>{}};}
}

export async function loadLibraryCrossingRamp(base:string):Promise<Record>{
 const r=await fetch(base+'geo/library_crossing_ramp.json');if(!r.ok)throw Error('ramp candidate missing');const c=await r.json() as Record;
 if(!globalThis.crypto?.subtle)throw Error('secure SHA256 validation unavailable');
 const required=['local.json','road-surfaces.json','street_details.json','tehron_details_stage4.json','twin_basin_promenade.json','terrain.json','plaza_details_stage8.json'];
 for(const n of required){const expected=c.sourceHash?.[n];if(!expected)throw Error('missing source hash '+n);const f=await fetch(base+'geo/'+n);if(!f.ok)throw Error('source unavailable '+n);const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer()))).map(x=>x.toString(16).padStart(2,'0')).join('');if(actual!==expected)throw Error('source digest changed '+n);}
 return c;
}
