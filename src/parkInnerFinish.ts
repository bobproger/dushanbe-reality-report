/**
 * Stage11 finish-only patch. The source ring/road/rose geometry is locked to the
 * reviewed Stage10 revision. No new OSM claims. Source hashes are checked as the
 * existing bytes are loaded, with no duplicate network requests.
 */
type P=[number,number];type Triangle=[P,P,P];
const INPUT_HASHES:Record<string,string>={
 'local.json':'286fc078668be4a1fe12794b1d5a72d1b46f3bc5b834393cb1ffaeb5c516a047',
 'road-surfaces.json':'13557a7b74e5a9a5b36f1f4bc50c895c78cc0575abbea009af2621b91277cd69',
 'twin_basin_promenade.json':'9632307b15a69ad970144837d9a892cb2b0cd3c0f23d5fa62a9de93a79b62899',
 'plaza_details_stage8.json':'c59201d8c36023822e8aad59492c59d0233fd50b3a18229249f838939551cdc9',
 'park_evidence.json':'3e25aceeee2794f7bee8f78fbd8312be86a2a37991a705fd1c3d7655931d133f',
 'twin_terrace_candidate.json':'e8a1e10c65e1f0aee4f6d121c2a65210f9a43afc70b1886993f891eeb4ab69ab',
 'inner_stone_finish_candidate.json':'0db72f1cb13df97b80bd10d19817e5acffab3ce62a077281de5adc678c275462'
};
const K=new Uint32Array([
0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
const rot=(v:number,n:number)=>(v>>>n)|(v<<(32-n));
// Portable one-shot SHA-256 only for non-secure LAN contexts without WebCrypto.
// These fixed local JSON files are <200 KiB; no per-frame cost.
export function sha256Portable(bytes:Uint8Array):string{
 const padded=new Uint8Array(Math.ceil((bytes.length+9)/64)*64);padded.set(bytes);padded[bytes.length]=0x80;const view=new DataView(padded.buffer),bits=bytes.length*8;
 view.setUint32(padded.length-8,Math.floor(bits/4294967296),false);view.setUint32(padded.length-4,bits>>>0,false);
 const h=new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]),w=new Uint32Array(64);
 for(let off=0;off<padded.length;off+=64){
  for(let i=0;i<16;i++)w[i]=view.getUint32(off+i*4,false);
  for(let i=16;i<64;i++){const a=w[i-15],b=w[i-2];w[i]=(w[i-16]+(rot(a,7)^rot(a,18)^(a>>>3))+w[i-7]+(rot(b,17)^rot(b,19)^(b>>>10)))>>>0;}
  let [a,b,c,d,e,f,g,j]=h;for(let i=0;i<64;i++){const s1=rot(e,6)^rot(e,11)^rot(e,25),ch=(e&f)^(~e&g),t1=(j+s1+ch+K[i]+w[i])>>>0,s0=rot(a,2)^rot(a,13)^rot(a,22),maj=(a&b)^(a&c)^(b&c),t2=(s0+maj)>>>0;j=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;}
  h[0]+=a;h[1]+=b;h[2]+=c;h[3]+=d;h[4]+=e;h[5]+=f;h[6]+=g;h[7]+=j;
 }
 return Array.from(h,v=>v.toString(16).padStart(8,'0')).join('');
}
async function digest(bytes:ArrayBuffer){if(globalThis.crypto?.subtle){try{return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');}catch{/* use portable fallback */}}return sha256Portable(new Uint8Array(bytes));}
const area=(t:P[])=>Math.abs((t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[1][1]-t[0][1])*(t[2][0]-t[0][0]))*.5;
const validTri=(t:any):t is Triangle=>Array.isArray(t)&&t.length===3&&t.every((p:any)=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite));
export class ParkInnerFinish {
 private observed=new Map<string,string>();
 private _audit={enabled:false,reason:'accepted terrace and rose promenade required; not evaluated',verifiedInputs:0,addedAreaM2:0,addedSourceTriangles:0,extraDrawCalls:0,confidence:'photo-confirmed stone abutting coping; exact derived XZ finish area, not a surveyed pavement'};
 private requested:boolean;
 constructor(requested:boolean){this.requested=requested;if(!requested)this._audit.reason='disabled';}
 async read(response:Response,file:string){if(!this.requested||!INPUT_HASHES[file])return response.json();const bytes=await response.arrayBuffer();this.observed.set(file,await digest(bytes));return JSON.parse(new TextDecoder().decode(bytes));}
 get audit(){return {...this._audit};}
 /**
  * Returns only a new triangle array; no geometry/material changes on failure.
  * Call once INSIDE the already-active rose-paving branch after terrace activation.
  */
 merge(original:P[][],candidate:any,terraceActive:boolean,promenadeActive:boolean):P[][]{
  this._audit.enabled=false;this._audit.addedAreaM2=0;this._audit.addedSourceTriangles=0;
  this._audit.verifiedInputs=Object.entries(INPUT_HASHES).filter(([k,v])=>this.observed.get(k)===v).length;
  if(!this.requested){this._audit.reason='disabled';return original;}
  if(!terraceActive||!promenadeActive){this._audit.reason='accepted terrace and rose promenade both required';return original;}
  const mismatch=Object.entries(INPUT_HASHES).find(([k,v])=>this.observed.get(k)!==v);
  if(mismatch){this._audit.reason='source hash missing or mismatched: '+mismatch[0];return original;}
  try{
   if(!candidate?.finishOnly||candidate.sourcePathWay!==486265557||candidate.osmWaterIds?.join(',')!=='414135822,414135824'||candidate.candidateStrips?.length!==2)throw Error('unexpected sidecar semantics');
   for(const [k,v] of Object.entries(candidate.sources.currentInputFiles))if(INPUT_HASHES[k]!==v)throw Error('sidecar source hash disagree: '+k);
   if(candidate.candidateStrips.map((p:any)=>p.side).join(',')!=='west,east')throw Error('unexpected strip sides');
   if(!original.every(validTri))throw Error('original rose triangulation invalid');
   const originalArea=original.reduce((v,t)=>v+area(t),0),triangles=candidate.candidateStrips.flatMap((s:any)=>s.triangles) as Triangle[];
   if(triangles.length!==10||!triangles.every(t=>validTri(t)&&t.every(p=>p[0]>=-156.28&&p[0]<=-147.45&&p[1]>=-224.735&&p[1]<=-145.729)))throw Error('unexpected local triangle set');
   const added=triangles.reduce((v,t)=>v+area(t),0),proof=candidate.proof;
   if(Math.abs(originalArea-568.8469700373363)>1e-6||Math.abs(added-116.37062747717147)>1e-6||Math.abs(added-proof.addedFinishAreaM2)>1e-6||Math.abs(originalArea+added-proof.targetAreaM2)>1e-6)throw Error('finish area proof mismatch');
   if([proof.waterOverlapM2,proof.acceptedRoseOverlapM2,proof.otherExistingHardSurfaceOverlapM2,proof.optionalDrainOverlapM2,proof.outsideParkM2,proof.uncoveredTargetM2,proof.outsideTargetM2].some(v=>!Number.isFinite(v)||v>1e-6))throw Error('candidate overlap proof invalid');
   this._audit.enabled=true;this._audit.addedAreaM2=added;this._audit.addedSourceTriangles=triangles.length;this._audit.reason='verified seven exact inputs; merged same material and offset';
   return [...original,...triangles];
  }catch(e){this._audit.reason='rejected: '+(e as Error).message;return original;}
 }
}
