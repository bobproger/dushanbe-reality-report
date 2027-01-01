/**
 * Stage10 optional twin-terrace water hypothesis, built ONLY within the verified
 * OSM outer polygons and current Stage9 authored cell boundaries.
 * Geometry represents a plausible stepped set of level water compartments, not a hydraulic survey.
 */
import * as T from 'three';
import {createParkTerraceJets,type ParkBasinRecord} from './parkBasinTerraceJets';
type P=[number,number];
export type TerraceCell={index:number,fromT:number,toT:number,ringXZ:P[],waterTriangles:P[][],midPathSurfaceYEstimate:number,rimYEstimate:number,waterYEstimate:number,floorYEstimate:number,externalRimHeightAbovePathMinMaxM:number[]};
export type TerraceBasinRecord={osmWay:number,outerRingXZ:P[],segments:TerraceCell[]};
type Input={terrace:TerraceBasinRecord,feature:ParkBasinRecord,ring:P[],water:T.MeshPhysicalMaterial,granite:T.MeshStandardMaterial,level:(x:number,z:number)=>number,high:boolean,sprays:boolean};
const W=.40; // author-estimated inward low stone coping, no outward extension.
const WATER_OVERLAP=.015; // water overlaps opaque stone 15mm from inside, not exterior.
const D=.38; // retain Stage9 inferred transverse width.
const eq=(a:P,b:P,tol=.001)=>Math.hypot(a[0]-b[0],a[1]-b[1])<=tol;
const mix=(a:P,b:P,t:number):P=>[T.MathUtils.lerp(a[0],b[0],t),T.MathUtils.lerp(a[1],b[1],t)];
function ringArea(v:P[]){return Math.abs(v.reduce((sum,a,i)=>sum+a[0]*v[(i+1)%v.length][1]-v[(i+1)%v.length][0]*a[1],0))/2;}
function signed(a:P,b:P,c:P){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
function contains(p:P,ring:P[],tol=2e-5){const s=ring.map((a,i)=>signed(a,ring[(i+1)%ring.length],p));return s.every(x=>x>=-tol)||s.every(x=>x<=tol);}
function finiteP(a:P){return a.length===2&&a.every(Number.isFinite);}
function openRing(r:P[]){return r.length===5&&eq(r[0],r[4])?r.slice(0,4):r;}
/** Run for both basins before activating any terrain cut or grade. Static proof guards the atomic fallback. */
export function validateParkTerraceInputs(terrace:TerraceBasinRecord,feature:ParkBasinRecord,ring:P[]):void{
 if(!terrace||!feature||![414135822,414135824].includes(terrace.osmWay)||terrace.osmWay!==feature.id)throw Error('Unexpected terrace basin ID');
 const outer=openRing(terrace.outerRingXZ),r=openRing(ring);
 if(outer.length!==4||r.length!==4||feature.ring.length!==4||!r.every((p,i)=>finiteP(p)&&eq(p,outer[i])&&eq(p,feature.ring[i])))throw Error('Terrace outline mismatch '+terrace.osmWay);
 if(terrace.segments.length!==9||feature.cells.length!==9||feature.dividers.length!==8)throw Error('Terrace cell count mismatch '+terrace.osmWay);
 const [a,b,c,d]=r,L=feature.lengthM;
 if(!Number.isFinite(L)||L<75||L>85||Math.min(Math.hypot(a[0]-b[0],a[1]-b[1]),Math.hypot(c[0]-d[0],c[1]-d[1]))<4)throw Error('Terrace basin extent mismatch');
 let sum=0,last=0;
 for(let i=0;i<terrace.segments.length;i++){
  const t=terrace.segments[i],f=feature.cells[i],sr=openRing(t.ringXZ);
  if(t.index!==i||Math.abs(t.fromT-last)>1e-7||Math.abs(t.fromT-f.fromT)>1e-7||Math.abs(t.toT-f.toT)>1e-7||t.toT<=t.fromT||t.fromT<0||t.toT>1+1e-9||((t.toT-t.fromT)*L)<4)throw Error('Terrace cell interval mismatch '+i);
  last=t.toT;
  const expected=[mix(a,d,t.fromT),mix(b,c,t.fromT),mix(b,c,t.toT),mix(a,d,t.toT)];
  if(sr.length!==4||!sr.every((p,j)=>finiteP(p)&&eq(p,expected[j],.006)&&contains(p,r)))throw Error('Terrace segment ring mismatch '+i);
  if(![t.rimYEstimate,t.waterYEstimate,t.floorYEstimate,t.midPathSurfaceYEstimate].every(Number.isFinite)||Math.abs((t.rimYEstimate-t.waterYEstimate)-.25)>.01||Math.abs((t.waterYEstimate-t.floorYEstimate)-.45)>.01||Math.abs((t.rimYEstimate-t.midPathSurfaceYEstimate)-.46)>.01)throw Error('Terrace level ordering mismatch '+i);
  if(i>0&&Math.abs(t.rimYEstimate-terrace.segments[i-1].rimYEstimate)>.35)throw Error('Terrace step exceeds conservative threshold');
  if(!Array.isArray(t.waterTriangles)||t.waterTriangles.length!==2||!t.waterTriangles.every(tr=>tr.length===3&&tr.every(p=>finiteP(p)&&contains(p,sr,.0005)&&contains(p,r,.0005))))throw Error('Terrace water triangle outside segment');
  const cornerSets=t.waterTriangles.map(tr=>tr.map(p=>sr.findIndex(q=>eq(p,q,.003))));
  if(cornerSets.some(k=>k.includes(-1)||new Set(k).size!==3)||new Set(cornerSets.flat()).size!==4||cornerSets[0].filter(k=>cornerSets[1].includes(k)).length!==2)throw Error('Terrace water triangles fail exact corner tiling');
  const A=t.waterTriangles.reduce((s,tr)=>s+ringArea(tr),0),expectedArea=ringArea(sr);
  if(Math.abs(A-expectedArea)>.004||expectedArea<15)throw Error('Terrace water area mismatch');
  sum+=A;
  if(i<8&&Math.abs(feature.dividers[i].t-t.toT)>1e-7)throw Error('Terrace divider no longer matches Stage9');
 }
 if(Math.abs(last-1)>1e-8||Math.abs(sum-ringArea(r))>.02)throw Error('Terrace coverage mismatch');
}
export function createParkTerraceDetails({terrace,feature,ring,water,granite,level,high,sprays}:Input){
 validateParkTerraceInputs(terrace,feature,ring);
 const r=openRing(ring),[a,b,c,d]=r,L=feature.lengthM;
 const group=new T.Group();group.name='stage10-terraced-park-basin-'+terrace.osmWay;
 const wp:number[]=[],wu:number[]=[],sp:number[]=[],su:number[]=[];
 const stats={id:terrace.osmWay,waterTriangles:0,floorTriangles:0,copingTriangles:0,partitionTriangles:0,stepClosureTriangles:0,segments:terrace.segments.length,sealedDividers:0,sealedEndOverlapsM:.025,copingInsideWidthM:W,waterStoneOverlapM:WATER_OVERLAP,waterLateralInsetM:W-WATER_OVERLAP,outerRimHeightAbovePathMinM:Infinity,outerRimHeightAbovePathMaxM:-Infinity,outerBaseClearanceMinM:Infinity,waterLevels:terrace.segments.map(t=>t.waterYEstimate),rimLevels:terrace.segments.map(t=>t.rimYEstimate)};
 function section(t:number,inset=W){const A=mix(a,d,t),B=mix(b,c,t),w=Math.hypot(B[0]-A[0],B[1]-A[1]);return {A,B,IL:mix(A,B,inset/w),IR:mix(A,B,1-inset/w)};}
 function uvQuad(ps:number[][],width:number,height:number){const u=[0,width,width,0],v=[0,0,height,height];for(const i of [0,1,2,0,2,3]){sp.push(...ps[i]);su.push(u[i]/2.3,v[i]/2.3);}}
 function horizontal(points:P[],y:number,isWater=false){const p=points.slice();if(signed(p[0],p[1],p[2])>0)[p[1],p[2]]=[p[2],p[1]];for(const x of p){(isWater?wp:sp).push(x[0],y,x[1]);(isWater?wu:su).push(x[0]/(isWater?2.6:2.3),x[1]/(isWater?2.6:2.3));}}
 function topQuad(poly:P[],y:number){horizontal([poly[0],poly[1],poly[2]],y);horizontal([poly[0],poly[2],poly[3]],y);}
 function side(p:P,q:P,y0:number,y1:number,top:number){const w=Math.hypot(p[0]-q[0],p[1]-q[1]);uvQuad([[p[0],y0,p[1]],[q[0],y1,q[1]],[q[0],top,q[1]],[p[0],top,p[1]]],w,top-Math.min(y0,y1));}
 function floorYForOuter(p:P,floor:number,rim:number){
  const g=level(p[0],p[1]);if(!Number.isFinite(g))throw Error('Nonfinite terrain at terrace boundary');
  const base=Math.min(floor-.025,g-.06);const exposure=rim-(g+.36);
  stats.outerRimHeightAbovePathMinM=Math.min(stats.outerRimHeightAbovePathMinM,exposure);stats.outerRimHeightAbovePathMaxM=Math.max(stats.outerRimHeightAbovePathMaxM,exposure);stats.outerBaseClearanceMinM=Math.min(stats.outerBaseClearanceMinM,g-base);return base;
 }
 function strip(poly:P[],floor:number,top:number,first:boolean,last:boolean){
  // Ordering: two outer endpoints followed by the two inward ends, no exterior overlap.
  const bases=[floorYForOuter(poly[0],floor,top),floorYForOuter(poly[1],floor,top),floor-.025,floor-.025];
  topQuad(poly,top);side(poly[0],poly[1],bases[0],bases[1],top);side(poly[2],poly[3],bases[2],bases[3],top);
  // Only terminal end faces; shared mid-cell joins get a single exposed riser below.
  if(last)side(poly[1],poly[2],bases[1],bases[2],top);
  if(first)side(poly[3],poly[0],bases[3],bases[0],top);
  stats.copingTriangles+=6+(first?2:0)+(last?2:0);
 }
 function prism(poly:P[],base:number[],top:number,terminal:boolean){
  topQuad(poly,top);for(let i=0;i<4;i++)side(poly[i],poly[(i+1)%4],base[i],base[(i+1)%4],top);
  if(terminal)stats.copingTriangles+=10;else stats.partitionTriangles+=10;
 }
 // Exact floor coverage is unchanged. Water ends 15mm behind the INNER face of
 // each stone coping/divider, avoiding a coplanar exterior water/stone seam.
 for(const [i,s] of terrace.segments.entries()){
  for(const tr of s.waterTriangles){horizontal(tr,s.floorYEstimate,false);stats.floorTriangles++;}
  const startInset=(i===0?W:D/2)-WATER_OVERLAP,endInset=(i===terrace.segments.length-1?W:D/2)-WATER_OVERLAP;
  const wb=section(s.fromT+startInset/L,W-WATER_OVERLAP),we=section(s.toT-endInset/L,W-WATER_OVERLAP);
  const wr=[wb.IL,wb.IR,we.IR,we.IL];
  if(!wr.every(p=>contains(p,r)&&contains(p,openRing(s.ringXZ),.004)))throw Error('Inset water outside cell');
  horizontal([wr[0],wr[1],wr[2]],s.waterYEstimate,true);horizontal([wr[0],wr[2],wr[3]],s.waterYEstimate,true);stats.waterTriangles+=2;
  const n=section(s.fromT),q=section(s.toT);
  strip([n.A,q.A,q.IL,n.IL],s.floorYEstimate,s.rimYEstimate,i===0,i===terrace.segments.length-1);
  strip([n.B,q.B,q.IR,n.IR],s.floorYEstimate,s.rimYEstimate,i===0,i===terrace.segments.length-1);
 }
 // Real terminal coping caps: span the inner opening and join the side strips.
 for(const i of [0,terrace.segments.length-1]){
  const s=terrace.segments[i],north=i===0,t=north?s.fromT:s.toT,inner=t+(north?1:-1)*W/L,e=section(t),f=section(inner);
  const poly=[e.IL,e.IR,f.IR,f.IL],base=[floorYForOuter(poly[0],s.floorYEstimate,s.rimYEstimate),floorYForOuter(poly[1],s.floorYEstimate,s.rimYEstimate),s.floorYEstimate-.025,s.floorYEstimate-.025];prism(poly,base,s.rimYEstimate,true);
 }
 // Continuous per-cell step joins and sealed full-width retaining dividers.
 for(let i=0;i<terrace.segments.length-1;i++){
  const s=terrace.segments[i],n=terrace.segments[i+1],t=s.toT,q=section(t),lo=Math.min(s.rimYEstimate,n.rimYEstimate),hi=Math.max(s.rimYEstimate,n.rimYEstimate);
  // Exactly one exposed vertical riser at each long coping strip, never overlapping coplanar slabs.
  if(hi-lo>.0001){side(q.A,q.IL,lo,lo,hi);side(q.IR,q.B,lo,lo,hi);stats.stepClosureTriangles+=4;}
  // The Stage9 divider is .38m thick. Extend each end 2.5cm *inside* the sidewall
  // footprint, sealing the former 6.5cm end gap without changing the OSM outline.
  const a0=section(t-D/(2*L),W-.025),b0=section(t+D/(2*L),W-.025);
  const poly=[a0.IL,a0.IR,b0.IR,b0.IL],base=Math.min(s.floorYEstimate,n.floorYEstimate)-.03,top=hi-.04;
  if(!poly.every(p=>contains(p,r)))throw Error('Terrace divider outside polygon');
  prism(poly,[base,base,base,base],top,false);stats.sealedDividers++;
 }
 const stoneGeo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(sp,3)).setAttribute('uv',new T.Float32BufferAttribute(su,2));stoneGeo.computeVertexNormals();
 const stoneMat=granite.clone();stoneMat.side=T.DoubleSide;stoneMat.roughness=.68;stoneMat.envMapIntensity=.32;stoneMat.normalScale.multiplyScalar(.65);
 const stone=new T.Mesh(stoneGeo,stoneMat);stone.name='park-terrace-boundary-coping-floor-and-sealed-dividers';stone.receiveShadow=true;stone.castShadow=high;group.add(stone);
 const waterGeo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(wp,3)).setAttribute('uv',new T.Float32BufferAttribute(wu,2));waterGeo.computeVertexNormals();
 const wm=new T.Mesh(waterGeo,water);wm.name='park-nine-level-cell-water-surfaces';wm.receiveShadow=true;wm.castShadow=false;group.add(wm);
 const jets=createParkTerraceJets({feature,ring:r,segments:terrace.segments,high,sprays});group.add(jets.group);
 const geometryTriangles=(sp.length+wp.length)/9,expected=stats.waterTriangles+stats.floorTriangles+stats.copingTriangles+stats.partitionTriangles+stats.stepClosureTriangles;
 if(Math.abs(expected-geometryTriangles)>.001)throw Error('Terrace geometry metric mismatch');
 return {group,update:jets.update,stats:{...stats,geometryTriangles,waterDrawCalls:2,...jets.stats, // retain original jet triangle properties while exposing physical terrace partitions separately
 partitionTriangles:stats.partitionTriangles,physicalPartitionTriangles:stats.partitionTriangles,physicalCopingTriangles:stats.copingTriangles,
 drawCalls:2+jets.stats.drawCalls,triangles:geometryTriangles+jets.stats.streamTriangles+jets.stats.foamTriangles+jets.stats.nozzleTriangles,
 geometryStatus:'photo-informed stepped water hypothesis, not hydraulic/grade survey'}};
}
