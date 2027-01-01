// Bounded Stage10 twin-basin visual grade, based on shared longitudinal DEM estimate.
// This is NOT surveyed terrain. Fail-open prior to any terrain excavation unless
// BOTH replacement water/coping groups have already been built successfully.
export type P=[number,number];
type Tri=[P,P,P];
export type TerraceSegment={index:number,fromT:number,toT:number,rangeZ:[number,number],ringXZ:P[],waterTriangles:Tri[],midPathSurfaceYEstimate:number,rimYEstimate:number,waterYEstimate:number,floorYEstimate:number,externalRimHeightAbovePathMinMaxM:[number,number]};
export type TerraceBasin={osmWay:number,outerRingXZ:P[],segments:TerraceSegment[]};
export type TerraceGrade={flatInnerRectXZ:[number,number,number,number],featherDistanceM:number,northGroundYEstimate:number,southGroundYEstimate:number,pathOffsetExistingM:number};
type Source={grade:TerraceGrade,pairedBasins:TerraceBasin[],terrainCutout:{replacementByCell:Record<string,Tri[]>,proof:{holeAreaM2:number,removedAreaM2:number,cells:number,replacementTriangles:number}}};
const ids=[414135822,414135824];
const validP=(p:any):p is P=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const dist=(p:P,q:P)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
const triArea=(t:P[])=>Math.abs((t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[1][1]-t[0][1])*(t[2][0]-t[0][0]))*.5;
const area=(r:P[])=>Math.abs(r.reduce((s,p,i)=>{const q=r[(i+1)%r.length];return s+p[0]*q[1]-q[0]*p[1];},0))*.5;
const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x));
function canonical(r:P[]){return r.length>2&&dist(r[0],r[r.length-1])<1e-5?r.slice(0,-1):r;}
function sameRing(a:P[],b:P[]){a=canonical(a);b=canonical(b);return a.length===b.length&&a.every((p,i)=>dist(p,b[i])<1e-4);}
function inConvex(p:P,r:P[]){
 let sign=0;
 for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];const c=(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);if(Math.abs(c)<1e-5)continue;const s=Math.sign(c);if(sign&&s!==sign)return false;sign=s;}
 return true;
}

// Convex exact-footprint subtraction on already-tessellated park triangles.
// Return untouched triangle when intersection is empty, avoiding broad retriangulation.
function removeConvex(poly:P[],ring:P[]):P[][]{
 const clip=canonical(ring),sign=Math.sign(clip.reduce((v,a,i)=>{const b=clip[(i+1)%clip.length];return v+a[0]*b[1]-b[0]*a[1];},0));
 let inside=poly;const outside:P[][]=[];
 const clean=(r:P[])=>r.filter((p,i)=>dist(p,r[(i+r.length-1)%r.length])>1e-9);
 for(let k=0;k<clip.length&&inside.length>=3;k++){
  const a=clip[k],b=clip[(k+1)%clip.length],score=(p:P)=>sign*((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]));
  const inn:P[]=[],out:P[]=[];
  for(let i=0;i<inside.length;i++){
   const p=inside[i],q=inside[(i+1)%inside.length],dp=score(p),dq=score(q),ip=dp>=0,iq=dq>=0;
   (ip?inn:out).push(p);
   if(ip!==iq){const t=dp/(dp-dq),m:P=[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];inn.push(m);out.push(m);}
  }
  const clear=clean(out);if(clear.length>=3&&area(clear)>1e-10)outside.push(clear);
  inside=clean(inn);
 }
 // No positive interior: original triangle stays exactly as supplied.
 if(inside.length<3||area(inside)<1e-9)return [poly];
 return outside;
}
export class TwinTerrace {
 private source:Source|null=null;
 private armed=false;
 private _reason='not loaded';
 private validatedIds=new Set<number>();
 constructor(raw:any,waterFeatures:{id:number,points:P[]|P}[],prior:Record<string,P[][]>|undefined,enabled=true){
  if(!enabled){this._reason='disabled';return;}
  try{
   const s=raw as Source,g=s.grade,c=s.terrainCutout,bs=s.pairedBasins;
   if(!g?.flatInnerRectXZ?.every(Number.isFinite)||g.flatInnerRectXZ.length!==4||!Number.isFinite(g.featherDistanceM)||!Number.isFinite(g.northGroundYEstimate)||!Number.isFinite(g.southGroundYEstimate))throw Error('grade missing or nonfinite');
   const [x0,z0,x1,z1]=g.flatInnerRectXZ;
   if(x0< -175||x1> -130||x0>=x1||z0< -235||z1> -140||z0>=z1||g.featherDistanceM<1||g.featherDistanceM>20||Math.abs(g.pathOffsetExistingM-.36)>1e-6||Math.abs(g.southGroundYEstimate-g.northGroundYEstimate)>3||Math.max(Math.abs(g.northGroundYEstimate),Math.abs(g.southGroundYEstimate))>10)throw Error('grade outside bounded corridor');
   if(!Array.isArray(bs)||bs.length!==2||!ids.every(id=>bs.some(b=>b.osmWay===id)))throw Error('two mapped basin records required');
   let mappedArea=0;
   for(const b of bs){
    const sourceFeature=waterFeatures.find(f=>f.id===b.osmWay),ring=canonical(b.outerRingXZ);
    if(!sourceFeature||ring.length!==4||!ring.every(validP)||!sameRing(b.outerRingXZ,sourceFeature.points as P[]))throw Error('source outline mismatch '+b.osmWay);
    if(!b.segments?.length||b.segments.length!==9)throw Error('candidate segment count mismatch');
    let prev=0,segmentArea=0;
    for(const [i,seg] of b.segments.entries()){
     const r=canonical(seg.ringXZ);
     if(seg.index!==i||Math.abs(seg.fromT-prev)>1e-6||!Number.isFinite(seg.toT)||seg.toT<=seg.fromT||seg.toT>1+1e-6||r.length!==4||!r.every(p=>validP(p)&&inConvex(p,ring)))throw Error('segment geometry mismatch');
     if(![seg.rimYEstimate,seg.waterYEstimate,seg.floorYEstimate,seg.midPathSurfaceYEstimate].every(Number.isFinite)||Math.abs(seg.rimYEstimate-seg.waterYEstimate-.25)>1e-6||Math.abs(seg.waterYEstimate-seg.floorYEstimate-.45)>1e-6||Math.abs(seg.rimYEstimate-seg.midPathSurfaceYEstimate-.46)>1e-6)throw Error('nonphysical segment levels');
     if(!seg.waterTriangles?.every(t=>t.length===3&&t.every(p=>validP(p)&&inConvex(p,r))))throw Error('invalid segment water triangles');
     const a=area(r),ta=seg.waterTriangles.reduce((v,t)=>v+triArea(t),0);
     if(Math.abs(a-ta)>.00005)throw Error('segment water triangle area mismatch');
     segmentArea+=a; prev=seg.toT;
    }
    if(Math.abs(prev-1)>1e-6||Math.abs(segmentArea-area(ring))>.001)throw Error('segment coverage mismatch');
    mappedArea+=area(ring);
   }
   let removed=0,n=0;
   const cells=Object.entries(c.replacementByCell);
   if(cells.length!==c.proof.cells||cells.length>1000||Math.abs(mappedArea-c.proof.holeAreaM2)>1e-4)throw Error('cutout proof mismatch');
   for(const [key,ts] of cells){
    const idx=Number(key);if(!Number.isInteger(idx)||idx<0||idx>=40000||prior?.[key]!==undefined)throw Error('overlapping or invalid cutout cell '+key);
    const x=-250+(idx%200)*2.5,z=-250+Math.floor(idx/200)*2.5;
    if(x< -167.5||x> -135||z< -230||z> -140||!Array.isArray(ts)||ts.some(t=>t.length!==3||!t.every(p=>validP(p)&&p[0]>=x-1e-6&&p[0]<=x+2.5+1e-6&&p[1]>=z-1e-6&&p[1]<=z+2.5+1e-6)))throw Error('cutout triangle outside authorized cell '+key);
    const kept=ts.reduce((sum,t)=>sum+triArea(t),0);if(kept>6.250001)throw Error('invalid cutout area');
    removed+=6.25-kept;n+=ts.length;
   }
   if(n!==c.proof.replacementTriangles||Math.abs(removed-mappedArea)>.0001||Math.abs(removed-c.proof.removedAreaM2)>.0001)throw Error('cutout coverage mismatch');
   this.source=s;this._reason='geometry validated; awaiting both replacement basin groups';
  }catch(e){this._reason='rejected: '+(e as Error).message;}
 }
 get candidate(){return this.source;}
 get active(){return this.armed;}
 get reason(){return this._reason;}
 // Call only after successfully creating complete replacement basins without scene attachment.
 confirmBasinBuilt(id:number){if(this.source&&ids.includes(id))this.validatedIds.add(id);}
 activate(){this.armed=!!this.source&&ids.every(id=>this.validatedIds.has(id));this._reason=this.armed?'active: bounded estimated shared grade and two exact mapped cutouts':this._reason+'; kept prior terrain';return this.armed;}
 // Existing terrain value passed in. At the feather boundary returns the input exactly.
 level(x:number,z:number,existing:number,preview=false){if((!this.armed&&!preview)||!this.source)return existing;const g=this.source.grade,[x0,z0,x1,z1]=g.flatInnerRectXZ,dist=Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1));if(dist>=g.featherDistanceM)return existing;const t=clamp(dist/g.featherDistanceM,0,1),w=1-t*t*(3-2*t),u=clamp((z-z0)/(z1-z0),0,1),target=g.northGroundYEstimate+(g.southGroundYEstimate-g.northGroundYEstimate)*u;return existing+(target-existing)*w;}
 near(x0:number,z0:number,x1:number,z1:number){if(!this.armed||!this.source)return false;const g=this.source.grade,[a,b,c,d]=g.flatInnerRectXZ,f=g.featherDistanceM;return x1>=a-f&&x0<=c+f&&z1>=b-f&&z0<=d+f;}

 parkTriangle(t:Tri):Tri[]{
  if(!this.armed||!this.source)return [t];
  let parts:P[][]=[t];for(const b of this.source.pairedBasins){const r=b.outerRingXZ;if(Math.max(...t.map(p=>p[0]))<Math.min(...r.map(p=>p[0]))||Math.min(...t.map(p=>p[0]))>Math.max(...r.map(p=>p[0]))||Math.max(...t.map(p=>p[1]))<Math.min(...r.map(p=>p[1]))||Math.min(...t.map(p=>p[1]))>Math.max(...r.map(p=>p[1])))continue;parts=parts.flatMap(p=>removeConvex(p,r));}
  return parts.flatMap(p=>p.slice(1,-1).map((v,i)=>[p[0],v,p[i+2]] as Tri));
 }
 cutout(idx:number){return this.armed?this.source?.terrainCutout.replacementByCell[idx]:undefined;}
 get audit(){const g=this.source?.grade,c=this.source?.terrainCutout.proof;return {active:this.active,reason:this.reason,pairedBasins:this.validatedIds.size,grade:g?.flatInnerRectXZ??null,feather:g?.featherDistanceM??null,cells:this.active?c?.cells:0,cutoutAreaM2:this.active?c?.holeAreaM2:0,confidence:'OSM water outlines exact to source; local ground grade, levels and divisions illustrative, not surveyed'};}
}
