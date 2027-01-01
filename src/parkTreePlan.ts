/**
 * Deterministic appearance-only replacement of previously rendered, inferred park scatter.
 * Source plan compiled from current mapped hard-surface exclusion and positive NDVI masks.
 * No new mapped data or tree survey claim; fail closed to original placement on any mismatch.
 */
export type ParkTree={x:number,z:number,h:number,r:number,t:number};
export type ParkTreeResult={active:boolean;reason:string;originals:Map<number,ParkTree>;proof:any;families:Record<string,number>;moved:number};
export function applyParkTreePlan(trees:ParkTree[],plan:any,avoid:(x:number,z:number)=>boolean):ParkTreeResult {
 const r:ParkTreeResult={active:false,reason:'disabled',originals:new Map(),proof:null,families:{},moved:0};
 if(!plan)return r;
 try{
  if(plan.proof?.oldTotal!==trees.length||!Array.isArray(plan.mapping)||!Array.isArray(plan.protectedOldXZ)||plan.removedOldXZ?.length||plan.mapping.length+plan.protectedOldXZ.length!==trees.length)throw Error('plan count mismatch');
  const seen=new Set<number>(),next=new Map<number,ParkTree>();
  const index=(p:number[])=>{const hits=trees.map((t,i)=>Math.abs(t.x-p[0])<.001&&Math.abs(t.z-p[1])<.001?i:-1).filter(i=>i>=0);if(hits.length!==1||seen.has(hits[0]))throw Error('prior realized root mismatch');seen.add(hits[0]);return hits[0];};
  for(const p of plan.protectedOldXZ)index(p);
  for(const row of plan.mapping){
   const i=index(row.oldXZ),v=row.new;if(!v||![v.x,v.z,v.h,v.r,v.t].every(Number.isFinite)||!Number.isInteger(v.t)||v.t<0||v.t>5||v.h<8||v.h>18||v.r<1||v.r>5||v.x<=-249||v.x>=249||v.z<=-249||v.z>=-87||avoid(v.x,v.z))throw Error('replacement outside safe bounds or infrastructure');
   if(trees[i].z>=-87||trees[i].t>=4)throw Error('cannot modify protected Tehron/evergreen type');
   next.set(i,{x:v.x,z:v.z,h:v.h,r:v.r,t:v.t});
   r.originals.set(i,{...trees[i]});
   r.families[v.family]=(r.families[v.family]||0)+1;
  }
  if(seen.size!==trees.length)throw Error('incomplete old root match');
  const final=trees.map((t,i)=>next.get(i)||t);
  for(const [i,t] of next)for(let j=0;j<final.length;j++)if(i!==j&&Math.hypot(t.x-final[j].x,t.z-final[j].z)<4.4)throw Error('replacement center clearance mismatch');
  for(const [i,t] of next)Object.assign(trees[i],t);
  r.active=true;r.reason='verified-prior-root-match';r.proof=plan.proof;r.moved=next.size;return r;
 }catch(e){r.originals.clear();r.families={};r.reason=String(e);return r;}
}
/** Keep global original random stream identical for all untouched foliage geometry. */
export function originalFoliageRandomDraws(t:number){if(t!==4)return 7*(3+9*8);let count=0;for(let k=0;k<13;k++)count+=Math.max(5,Math.floor(13*(1-(k/12)*.5)))*5;return count;}
export function parkShapeRandom(i:number,t:ParkTree){let n=(Math.imul(i+1,2654435761)^Math.round(t.x*1000)^Math.imul(Math.round(t.z*1000),2654435761))>>>0;return()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296;};}
