// Stage30 bounded structural contact fix for a top-only detached sidewalk mesh.
// No new plan area / measured wall assertion; reuse existing CC0 concrete scan.
import * as T from 'three';
type P=[number,number];
type C={schema:string;sourceTriangleIndex:number;sourceTriangleXZ:P[];edgeXZ:P[];boundedEdgeXZ:P[];sourceHashes:Record<string,string>;expectedGroundGapM:number[];scopeX:number[]};
type V=[number,number,number];type Tri=[V,V,V];
type Support={tri:Tri;lo:number;hi:number;y0:number;y1:number,group:string};
const EPS=1e-5;
const xz=(v:V):P=>[v[0],v[2]];
const area2=(a:P,b:P,c:P)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const same=(a:P,b:P)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.00015;
function bary(t:Tri,p:P){const a=xz(t[0]),b=xz(t[1]),c=xz(t[2]),d=area2(a,b,c);if(Math.abs(d)<1e-10)return null;return [area2(p,b,c)/d,area2(a,p,c)/d,area2(a,b,p)/d];}
function triHeight(t:Tri,w:number[]){return w.reduce((s,k,i)=>s+k*t[i][1],0);}
function* triangles(g:T.BufferGeometry):Generator<Tri>{
 const p=g.getAttribute('position'),ix=g.index;if(!p||p.itemSize!==3)throw Error('mesh position unavailable');
 const n=ix?.count??p.count;if(n%3)throw Error('mesh not triangle-aligned');
 for(let k=0;k<n;k+=3)yield [0,1,2].map(i=>{const j=ix?ix.getX(k+i):k+i;return [p.getX(j),p.getY(j),p.getZ(j)];}) as Tri;
}
function identityMesh(m:T.Mesh){m.updateWorldMatrix(true,false);return m.matrixWorld.equals(new T.Matrix4());}
/** Pure metric mesh builder against actual rendered geometry (not re-sampling DEM). */
export function buildTehronContact(c:C,sidewalk:T.BufferGeometry,supports:{name:string;geometry:T.BufferGeometry}[],tile:number){
 if(c.schema!=='Stage30 bounded open-sidewalk contact closure / authored surface repair'||c.sourceTriangleIndex!==28||c.scopeX[0]!==-174||c.scopeX[1]!==-160||c.sourceTriangleXZ.length!==3||tile<=0||!Number.isFinite(tile))throw Error('unexpected approved scope');
 const matches=Array.from(triangles(sidewalk)).filter(t=>c.sourceTriangleXZ.every(p=>t.some(v=>same(p,xz(v))))&&t.every(v=>c.sourceTriangleXZ.some(p=>same(p,xz(v)))));
 if(matches.length!==1)throw Error('exact rendered top triangle not unique: '+matches.length);
 const parent=matches[0],srcA=parent.find(v=>same(xz(v),c.edgeXZ[0])),srcB=parent.find(v=>same(xz(v),c.edgeXZ[1]));
 if(!srcA||!srcB||srcB[0]<=srcA[0])throw Error('source edge endpoint mismatch');
 const actual=(x:number):V=>{const t=(x-srcA[0])/(srcB[0]-srcA[0]);return [x,lerp(srcA[1],srcB[1],t),lerp(srcA[2],srcB[2],t)];};
 const A=actual(c.scopeX[0]),B=actual(c.scopeX[1]);if(!same(xz(A),c.boundedEdgeXZ[0])||!same(xz(B),c.boundedEdgeXZ[1]))throw Error('scope changed in rendered coordinates');
 const len=Math.hypot(B[0]-A[0],B[2]-A[2]);const supportsAlong:Support[]=[],breaks=[0,1];let candidateTris=0;
 for(const src of supports){
  for(const tri of triangles(src.geometry)){
   const xs=tri.map(v=>v[0]),zs=tri.map(v=>v[2]);if(Math.max(...xs)<A[0]-EPS||Math.min(...xs)>B[0]+EPS||Math.max(...zs)<Math.min(A[2],B[2])-EPS||Math.min(...zs)>Math.max(A[2],B[2])+EPS)continue;
   candidateTris++;const wa=bary(tri,xz(A)),wb=bary(tri,xz(B));if(!wa||!wb)continue;let lo=0,hi=1,valid=true;
   for(let i=0;i<3;i++){const delta=wb[i]-wa[i];if(Math.abs(delta)<1e-14){if(wa[i]<-1e-9){valid=false;break;}}else{const k=-wa[i]/delta;if(delta>0)lo=Math.max(lo,k);else hi=Math.min(hi,k);}}
   if(!valid||hi-lo<1e-9||hi<0||lo>1)continue;
   lo=Math.max(0,lo);hi=Math.min(1,hi);if(hi-lo<1e-9)continue;
   supportsAlong.push({tri,lo,hi,y0:triHeight(tri,wa),y1:triHeight(tri,wb),group:src.name});breaks.push(lo,hi);
  }
 }
 if(!supportsAlong.length)throw Error('no actual terrain support');
 // Include crossings where distinct overlapping support planes exchange order.
 for(let i=0;i<supportsAlong.length;i++)for(let j=i+1;j<supportsAlong.length;j++){
  const a=supportsAlong[i],b=supportsAlong[j],l=Math.max(a.lo,b.lo),h=Math.min(a.hi,b.hi);if(h-l<=1e-9)continue;
  const d0=a.y0-b.y0,d1=a.y1-b.y1;if(Math.abs(d1-d0)<1e-12)continue;const p=-d0/(d1-d0);if(p>l+1e-8&&p<h-1e-8)breaks.push(p);
 }
 breaks.sort((a,b)=>a-b);const cuts=breaks.filter((x,i)=>i===0||x-breaks[i-1]>1e-8);
 const pos:number[]=[],uv:number[]=[],intervals:any[]=[],storage=[];let gapMin=Infinity,gapMax=-Infinity,continuity=0,maxProj=0,prevGround:number|null=null;
 const sample=(s:Support,t:number)=>lerp(s.y0,s.y1,t),top=(t:number):V=>[lerp(A[0],B[0],t),lerp(A[1],B[1],t),lerp(A[2],B[2],t)];
 function vert(p:V,t:number){pos.push(...p);uv.push((Math.hypot(A[0]-srcA![0],A[2]-srcA![2])+len*t)/tile,p[1]/tile);}
 for(let i=1;i<cuts.length;i++){
  const l=cuts[i-1],h=cuts[i],m=(l+h)/2;if(h-l<1e-8)continue;
  const eligible=supportsAlong.filter(s=>s.lo<=m+1e-8&&s.hi>=m-1e-8).sort((a,b)=>sample(b,m)-sample(a,m));
  if(!eligible.length)throw Error('terrain support coverage gap');const s=eligible[0],t0=top(l),t1=top(h),y0=sample(s,l),y1=sample(s,h);
  if(prevGround!==null)continuity=Math.max(continuity,Math.abs(prevGround-y0));prevGround=y1;
  const delta0=t0[1]-y0,delta1=t1[1]-y1;gapMin=Math.min(gapMin,delta0,delta1);gapMax=Math.max(gapMax,delta0,delta1);
  const b0:V=[t0[0],y0-.002,t0[2]],b1:V=[t1[0],y1-.002,t1[2]]; // 2mm hidden overlap into existing support, no exposed gap.
  for(const [p,t] of [[b0,l],[b1,h],[t1,h],[b0,l],[t1,h],[t0,l]] as [V,number][])vert(p,t);
  intervals.push({t:[l,h],top:[t0,t1],groundY:[y0,y1],gap:[delta0,delta1],support:s.group});storage.push({t0,t1,b0,b1});
 }
 if(continuity>.002||gapMin<c.expectedGroundGapM[0]||gapMax>c.expectedGroundGapM[1]||!intervals.length)throw Error('unexpected current contact geometry '+JSON.stringify({gapMin,gapMax,continuity}));
 const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pos,3)).setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 const fp=g.getAttribute('position');for(let i=0;i<fp.count;i+=3){const a:P=[fp.getX(i),fp.getZ(i)],b:P=[fp.getX(i+1),fp.getZ(i+1)],c:P=[fp.getX(i+2),fp.getZ(i+2)];maxProj=Math.max(maxProj,Math.abs(area2(a,b,c))*.5);}
 if(maxProj!==0||g.getAttribute('normal').getZ(0)<.99){g.dispose();throw Error('closure is not vertical outward face');}
 return {geometry:g,audit:{triangles:fp.count/3,spanLengthM:len,xzProjectedAreaM2:0,maxProjectedTriangleM2:maxProj,gapMinM:gapMin,gapMaxM:gapMax,groundContinuityM:continuity,edgeTopFromActualRendered:true,bottomFromActualSupports:true,overlapIntoGroundM:.002,sourceTriangleMatch:1,candidateSupportTriangles:candidateTris,supportTriangleIntervals:supportsAlong.length,intervals,touchGround:true,noSourceTopOrRoadEdit:true}};
}
async function check(base:string,c:C){
 if(!crypto.subtle)throw Error('secure asset hash unavailable');
 for(const n of ['local.json','road-surfaces.json','terrain.json','landscape_zones.json']){
  const r=await fetch(base+'geo/'+n);if(!r.ok)throw Error('source missing '+n);
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer())),x=>x.toString(16).padStart(2,'0')).join('');
  if(hash!==c.sourceHashes?.[n])throw Error('source changed '+n);
 }
}
export type WalkwayContact={set:(on:boolean)=>boolean;audit:()=>Record<string,unknown>};
export async function installTehronWalkwayContact(base:string,q:URLSearchParams,high:boolean,sidewalk:T.Mesh,terrain:T.Group,land:T.Group,material:T.MeshStandardMaterial):Promise<WalkwayContact>{
 const enabled=high&&q.get('walkwayContact')==='1',audit:Record<string,unknown>={requested:enabled,enabled:false,reason:high?'opt-in disabled':'LOW unchanged; no requests or geometry'};
 const empty={set:()=>false,audit:()=>({...audit})};if(!enabled)return empty;
 let g:T.BufferGeometry|undefined,m:T.MeshStandardMaterial|undefined;
 try{
  if(!sidewalk.parent||!identityMesh(sidewalk))throw Error('sidewalk transform mismatch');
  const j=await fetch(base+'geo/tehron_walkway_contact_stage30.json');if(!j.ok)throw Error('contact manifest missing');const c=await j.json() as C;await check(base,c);
  const supports:{name:string;geometry:T.BufferGeometry}[]=[];
  for(const group of [terrain,land])group.traverse(o=>{if(o instanceof T.Mesh&&o.visible){if(!identityMesh(o))throw Error('unsupported ground transform');supports.push({name:group.name,geometry:o.geometry});}});
  const original=sidewalk.geometry,built=buildTehronContact(c,original,supports,material.userData.tile||1.8);g=built.geometry;
  m=material.clone();m.name='tehron-local-ground-contact';m.color.setHex(0xe1ddd5);m.normalScale.set(.40,.40);m.roughness=1;m.metalness=0;m.polygonOffset=false;
  const mesh=new T.Mesh(g,m);mesh.name='tehron-walkway-contact-stage30';mesh.castShadow=false;mesh.receiveShadow=true;sidewalk.parent.add(mesh);
  const set=(on:boolean)=>{mesh.visible=!!on;audit.enabled=!!on;audit.reason=on?'actual existing open boundary closed':'original visible geometry restored';return !!on;};
  Object.assign(audit,built.audit,{extraDrawCalls:1,addedTextures:0,sourceGeometryPreserved:sidewalk.geometry===original,materialSource:'existing CC0 concrete_pavement_02 scan',mapUUIDs:{color:m.map?.uuid,normal:m.normalMap?.uuid,rough:m.roughnessMap?.uuid},tileM:material.userData.tile||1.8});set(true);
  return {set,audit:()=>({...audit})};
 }catch(e){g?.dispose();m?.dispose();audit.reason=String(e);console.warn('Tehron sidewalk contact fallback:',e);return empty;}
}
