// Static road paint conforming to exact rendered asphalt triangles.
// Input is nonindexed Float32 xyz road vertices in WORLD metre coordinates.
// No terrain resampling, no GIS editing, no model or runtime frame changes.
export type XZ=[number,number];
export type TriangleXZ=[XZ,XZ,XZ];
type XYZ=[number,number,number];
type RoadTriangle={v:[XYZ,XYZ,XYZ],xz:TriangleXZ,sign:number,det:number,bounds:[number,number,number,number]};
export type PaintMetrics={sourceTriangles:number,outputTriangles:number,fallbackTriangles:number,sourceArea:number,projectedSourceArea:number,outputArea:number,areaResidual:number,maxTriangleResidual:number,candidateTests:number};
export type PaintProjection={positions:Float32Array,uv:Float32Array,roadIndices:Uint32Array,fallback:TriangleXZ[],metrics:PaintMetrics};
const cross=(a:XZ,b:XZ,c:XZ)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const area=(a:XZ,b:XZ,c:XZ)=>Math.abs(cross(a,b,c))*.5;
const bbox=(p:XZ[]):[number,number,number,number]=>[Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))];
function compact(poly:XZ[]){const a:XZ[]=[];for(const p of poly){const last=a.at(-1);if(!last||Math.hypot(last[0]-p[0],last[1]-p[1])>1e-9)a.push(p);}if(a.length>2&&Math.hypot(a[0][0]-a.at(-1)![0],a[0][1]-a.at(-1)![1])<1e-9)a.pop();return a;}
function intersectTriangle(paint:TriangleXZ,road:{xz:TriangleXZ,sign:number}):XZ[]{
 let poly:XZ[]=paint.slice();
 for(let edge=0;edge<3;edge++){
  if(poly.length<3)return [];
  const a=road.xz[edge],b=road.xz[(edge+1)%3],next:XZ[]=[];
  const dist=(p:XZ)=>cross(a,b,p)*road.sign;
  for(let i=0;i<poly.length;i++){
   const p=poly[i],q=poly[(i+1)%poly.length],dp=dist(p),dq=dist(q);
   const pin=dp>=-1e-10,qin=dq>=-1e-10;
   if(pin)next.push(p);
   if(pin!==qin){const t=Math.max(0,Math.min(1,dp/(dp-dq)));next.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}
  }
  poly=compact(next);
 }
 return poly;
}
export class RoadPaintProjector{
 private triangles:RoadTriangle[]=[];
 private bins=new Map<string,number[]>();
 private cell:number;
 constructor(positions:ArrayLike<number>,cell=8){
  this.cell=cell;
  if(positions.length%9!==0||cell<=0||!Number.isFinite(cell))throw new Error('RoadPaintProjector requires nonindexed world xyz triangles');
  for(let i=0;i<positions.length;i+=9){
   const v=[0,3,6].map(j=>[positions[i+j],positions[i+j+1],positions[i+j+2]] as XYZ) as [XYZ,XYZ,XYZ];
   if(!v.flat().every(Number.isFinite))throw Error('non-finite road triangle');
   const xz=v.map(p=>[p[0],p[2]] as XZ) as TriangleXZ,det=cross(...xz);
   if(Math.abs(det)<1e-10)continue;
   const idx=this.triangles.length,bounds=bbox(xz);
   this.triangles.push({v,xz,sign:Math.sign(det),det,bounds});
   for(let x=Math.floor(bounds[0]/cell);x<=Math.floor(bounds[2]/cell);x++)for(let z=Math.floor(bounds[1]/cell);z<=Math.floor(bounds[3]/cell);z++){const k=x+':'+z,bin=this.bins.get(k);if(bin)bin.push(idx);else this.bins.set(k,[idx]);}
  }
 }
 get triangleCount(){return this.triangles.length;}
 private candidates(bounds:[number,number,number,number]){const out=new Set<number>();for(let x=Math.floor(bounds[0]/this.cell);x<=Math.floor(bounds[2]/this.cell);x++)for(let z=Math.floor(bounds[1]/this.cell);z<=Math.floor(bounds[3]/this.cell);z++)for(const i of this.bins.get(x+':'+z)||[])out.add(i);return out;}
 heightOnTriangle(i:number,p:XZ){const r=this.triangles[i];const a=r.xz[0],b=r.xz[1],c=r.xz[2];const wb=cross(a,p,c)/r.det,wc=cross(a,b,p)/r.det;return r.v[0][1]+wb*(r.v[1][1]-r.v[0][1])+wc*(r.v[2][1]-r.v[0][1]);}
 // Diagnostic height at overlapping road surface; maximum at seams (same planar surface).
 heightAt(p:XZ){let y=-Infinity;for(const i of this.candidates([p[0],p[1],p[0],p[1]])){const r=this.triangles[i];if(r.xz.every((v,j)=>cross(v,r.xz[(j+1)%3],p)*r.sign>=-1e-7))y=Math.max(y,this.heightOnTriangle(i,p));}return y===-Infinity?undefined:y;}
 project(tris:TriangleXZ[],tile=2,gap=.003):PaintProjection{
  if(!(tile>0&&Number.isFinite(tile)&&gap>=.002&&gap<=.004))throw new Error('Invalid road paint dimensions');
  const positions:number[]=[],uv:number[]=[],indices:number[]=[],fallback:TriangleXZ[]=[];
  const metrics:PaintMetrics={sourceTriangles:tris.length,outputTriangles:0,fallbackTriangles:0,sourceArea:0,projectedSourceArea:0,outputArea:0,areaResidual:0,maxTriangleResidual:0,candidateTests:0};
  for(const original of tris){
   const tri=original.map(p=>[Math.fround(p[0]),Math.fround(p[1])] as XZ) as TriangleXZ;
   const oldArea=area(...tri);metrics.sourceArea+=oldArea;
   if(!tri.flat().every(Number.isFinite)||!Number.isFinite(oldArea)||oldArea<1e-10){fallback.push(original);continue;}
   const bounds=bbox(tri),pieces:{points:TriangleXZ,id:number}[]=[];let covered=0;
   for(const id of this.candidates(bounds)){
    const r=this.triangles[id];metrics.candidateTests++;
    if(bounds[2]<r.bounds[0]||bounds[0]>r.bounds[2]||bounds[3]<r.bounds[1]||bounds[1]>r.bounds[3])continue;
    const poly=intersectTriangle(tri,r);
    for(let i=1;i+1<poly.length;i++){
     let t=[poly[0],poly[i],poly[i+1]].map(p=>[Math.fround(p[0]),Math.fround(p[1])] as XZ) as TriangleXZ,a=area(...t);
     if(a<1e-12)continue;
     if(cross(...t)>0)t=[t[0],t[2],t[1]];
     covered+=a;pieces.push({points:t,id});
    }
   }
   // Each coordinate is Float32 (<=15.3 micrometres ULP-half at |x|<=250m).
   // Bound rounding-area residual by perimeter*25 micrometres and 0.08% area.
   // Substantial gap or duplicate overlap fails open without changing source paint.
   const perimeter=tri.reduce((s,p,i)=>s+Math.hypot(p[0]-tri[(i+1)%3][0],p[1]-tri[(i+1)%3][1]),0);
   const residual=Math.abs(covered-oldArea),tol=Math.min(oldArea*.0008,perimeter*2.5e-5);
   metrics.maxTriangleResidual=Math.max(metrics.maxTriangleResidual,residual);
   if(!pieces.length||residual>tol){fallback.push(original);continue;}
   let overlap=0; for(let i=0;i<pieces.length&&overlap<=tol;i++)for(let j=i+1;j<pieces.length&&overlap<=tol;j++){if(pieces[i].id===pieces[j].id)continue;const poly=intersectTriangle(pieces[i].points,{xz:pieces[j].points,sign:Math.sign(cross(...pieces[j].points))});for(let k=1;k+1<poly.length;k++)overlap+=area(poly[0],poly[k],poly[k+1]);}
   if(residual+overlap>tol){fallback.push(original);continue;}
   metrics.projectedSourceArea+=oldArea;metrics.outputArea+=covered;metrics.areaResidual+=residual;
   for(const piece of pieces){for(const p of piece.points){positions.push(p[0],this.heightOnTriangle(piece.id,p)+gap,p[1]);uv.push(p[0]/tile,p[1]/tile);}indices.push(piece.id);}
  }
  metrics.outputTriangles=indices.length;metrics.fallbackTriangles=fallback.length;
  return {positions:Float32Array.from(positions),uv:Float32Array.from(uv),roadIndices:Uint32Array.from(indices),fallback,metrics};
 }
}
