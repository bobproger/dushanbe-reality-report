/**
 * Stage 37: street corrections read off dated photographs (PHOTO_SOURCES37.md, data: public/geo/photo_streets_stage37.json).
 * The mapped GIS files stay untouched; this patch is applied in memory. ?photoStreets=0 restores Stage 36.
 */
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
type P=[number,number];type Tri=P[];
type Patch={remove:number[],add:any[]};
export type PhotoStreets={schema:string,patch:Record<'roadTriangles'|'sidewalkTriangles'|'pathTriangles'|'curbLines',Patch>,vergeTriangles:Tri[],ikromiPaintTriangles:Tri[],removePaint:Record<string,number[]>,roadWidth:Record<string,number>,planeTrees:number[][],medianFence:number[][],streetFence:number[][],pergola:number[][],flowers:number[][],flowerBedTriangles:Tri[],terrain?:number[][],library?:{deck:number[],paving:number[]},libraryPark?:{rect:number[],clear:number[][],pillarGap:number[],paving:Tri[],lawns:number[][],raised:number[],borders:number[][],lamps:number[][],whiteLamps:P[],benches:number[][],bins:P[],cabinet:P,trees:number[][]},clockTower?:[number,number],clear?:P[][],square?:{paving:number[],lamps:P[],salvia:{x0:number,x1:number,z0:number,z1:number,back:number,x2:number,z2:number},begonia:{c:P,r0:number,r1:number,a0:number,a1:number}},park?:{clear:number[],trees:number[][],goldLamps:P[],lanterns:P[],benches:number[][],sign:{x:number,z:number,length:number,height:number},basinCuts:Record<string,number[]>,greyBasins:number[]},tehronKerb:{x0:number,x1:number,shift:number,crossings:number[]}};
export async function loadPhotoStreets(base:string):Promise<PhotoStreets|null>{
 try{const r=await fetch(base+'geo/photo_streets_stage37.json');if(!r.ok)return null;const d=await r.json() as PhotoStreets;if(d.schema!=='dusti-photo-streets/1')throw Error('schema');return d;}
 catch(e){console.warn('Photo street corrections unavailable, mapped estimate kept',e);return null;}
}
const key=(t:Tri)=>t.map(p=>p[0].toFixed(3)+','+p[1].toFixed(3)).sort().join(';');
/** Painted kerb of Tehron street moves with the real carriageway edge; the white edge lines keep their place. */
export function shiftTehronKerb(d:PhotoStreets,tehronDetails:any){const k=d.tehronKerb;if(!k||!tehronDetails?.curbSegments)return;const at=(x:number)=>x>=k.x1?0:x<=k.x0?1:.5+.5*Math.cos(Math.PI*(x-k.x0)/(k.x1-k.x0));for(const s of tehronDetails.curbSegments){const o=(s.side==='north'?-1:1)*k.shift;for(const p of [s.a,s.b])p[1]+=o*at(p[0]);}}
/** Order of the untouched triangles is kept: later steps address them by position. `pathLists`: reviewed subsets of the same path triangles. */
export function applySurfaces(d:PhotoStreets,roadSurface:any,streetDetails:any,pathLists:(Tri[]|undefined)[]){
 const gone=new Set(d.patch.pathTriangles.remove.map(i=>key(roadSurface.pathTriangles[i])));
 for(const [name,p] of Object.entries(d.patch)){const drop=new Set(p.remove);roadSurface[name]=(roadSurface[name]||[]).filter((_:any,i:number)=>!drop.has(i)).concat(p.add);}
 for(const list of pathLists)if(list){const keep=list.filter(t=>!gone.has(key(t)));list.length=0;list.push(...keep,...d.patch.pathTriangles.add);break;}
 if(streetDetails)for(const [name,ix] of Object.entries(d.removePaint)){const drop=new Set(ix);if(streetDetails[name])streetDetails[name]=streetDetails[name].filter((_:any,i:number)=>!drop.has(i));}
}
const segment=(x:number,z:number,p:P,q:P)=>{const dx=q[0]-p[0],dz=q[1]-p[1],t=Math.max(0,Math.min(1,((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-p[0]-dx*t,z-p[1]-dz*t);};
/** Parks in front of the new parliament and of the National Library: only what the photos of 2024-2026 show stands there. */
export const inPark=(d:PhotoStreets|null,x:number,z:number)=>!!d&&[...(d.park?[d.park.clear]:[]),...(d.libraryPark?.clear??[])].some(c=>x>c[0]&&z>c[1]&&x<c[2]&&z<c[3]);
/** A long fountain follows the sloping ground in level steps (low granite rim as on the photos) instead of one tall tank. */
export function terraces<F extends{id:number,points:any,holes?:any}>(d:PhotoStreets|null,f:F):F[]{
 const cuts=d?.park?.basinCuts[f.id];if(!cuts||f.holes?.length)return[f];
 let ps=(f.points as P[]).slice();if(Math.hypot(ps[0][0]-ps.at(-1)![0],ps[0][1]-ps.at(-1)![1])<.001)ps.pop();
 const clip=(r:P[],z:number,s:number)=>{const o:P[]=[];r.forEach((a,i)=>{const b=r[(i+1)%r.length],u=(a[1]-z)*s,v=(b[1]-z)*s;if(u>=0)o.push(a);if(u*v<0){const t=u/(u-v);o.push([a[0]+(b[0]-a[0])*t,z]);}});return o.filter((p,i)=>{const q=o[(i+1)%o.length];return Math.hypot(p[0]-q[0],p[1]-q[1])>.02;});};
 const e=[Infinity,...[...cuts].sort((a,b)=>b-a),-Infinity],out:F[]=[];
 for(let i=1;i<e.length;i++){let r=ps;if(Number.isFinite(e[i-1]))r=clip(r,e[i-1],-1);if(Number.isFinite(e[i]))r=clip(r,e[i],1);if(r.length>2)out.push({...f,points:[...r,r[0]]});}
 return out.length?out:[f];
}
const within=(x:number,z:number,p:P[])=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c;};
/** After the reviewed tree plan was checked against the former roots: real road width, then the plane tree rows; former guesses in their way go. */
export function applyPlanting(d:PhotoStreets,roads:any[],trees:{x:number,z:number,h:number,r:number,t:number}[],rows:any[],inRoad:(x:number,z:number)=>boolean,originals:Map<number,any>){
 for(const r of roads){const w=d.roadWidth[r.id];if(w)r.width=w;}
 const near=(t:{x:number,z:number})=>inRoad(t.x,t.z)||inPark(d,t.x,t.z)||(d.clear||[]).some(p=>within(t.x,t.z,p))||d.planeTrees.some(p=>Math.hypot(p[0]-t.x,p[1]-t.z)<4.2);
 let w=0;const moved=new Map<number,any>();for(let i=0;i<trees.length;i++){if(near(trees[i]))continue;if(originals.has(i))moved.set(w,originals.get(i));trees[w++]=trees[i];}
 for(let i=0;i<w;i++){const t=trees[i],k=rows.some(l=>l.points.some((p:P,n:number)=>n&&p[1]>60&&l.points[n-1][1]>60&&segment(t.x,t.z,l.points[n-1],p)<.6));if(k){t.t=6;t.h=15+Math.abs(Math.sin(t.x*3.7+t.z))*5;t.r=t.h*.27;}}
 const removed=trees.length-w;trees.length=w;originals.clear();moved.forEach((v,k)=>originals.set(k,v));
 for(const [x,z,h,r,t] of d.planeTrees)trees.push({x,z,h,r,t:t??6});const more=[...(d.park?.trees??[]),...(d.libraryPark?.trees??[])];for(const [x,z,h,r,t] of more)trees.push({x,z,h,r,t});
 return{removed,added:d.planeTrees.length+more.length};
}
/** The baked contact atlas still holds the former kerb of the widened street: redrawn for its corridor. */
export function patchContact(d:PhotoStreets,texture:T.DataTexture|null,roads:any[]){
 if(!texture)return;const a=texture.image.data as Uint8Array,N=1024,px=500/N;
 const seg=segment;
 for(const r of roads){const w=d.roadWidth[r.id];if(!w)continue;const ps=r.points as P[],R=w/2+4.6;
  for(let i=1;i<ps.length;i++){const p=ps[i-1],q=ps[i],x0=Math.max(0,Math.floor((Math.min(p[0],q[0])-R+250)/px)),x1=Math.min(N-1,Math.ceil((Math.max(p[0],q[0])+R+250)/px)),z0=Math.max(0,Math.floor((Math.min(p[1],q[1])-R+250)/px)),z1=Math.min(N-1,Math.ceil((Math.max(p[1],q[1])+R+250)/px));
   for(let j=z0;j<=z1;j++)for(let k=x0;k<=x1;k++){const x=(k+.5)*px-250,z=(j+.5)*px-250;if(r.id===23350643&&z<72||x>44&&r.id===322290329)continue;const s=seg(x,z,p,q);if(s>R||ps.some((_,m)=>m&&m!==i&&seg(x,z,ps[m-1],ps[m])<s-1e-6))continue;const e=Math.abs(s-w/2),o=2*(j*N+k);a[o]=255-Math.round(52*Math.max(0,1-e/.75)**2);a[o+1]=s<w/2?Math.round(200*Math.max(0,1-e/1.5)**1.5):0;}}}
 for(const [x,z,,,t] of d.planeTrees){if(t)continue;const R=1.5;for(let j=Math.floor((z-R+250)/px);j<=(z+R+250)/px;j++)for(let k=Math.floor((x-R+250)/px);k<=(x+R+250)/px;k++){if(j<0||k<0||j>=N||k>=N)continue;const s=Math.hypot((k+.5)*px-250-x,(j+.5)*px-250-z),o=2*(j*N+k);a[o]=Math.min(a[o],255-Math.round(70*Math.max(0,1-s/R)**1.4));}}
 texture.needsUpdate=true;
}
const M=(x:number,y:number,z:number,rx=0,ry=0,rz=0,s=[1,1,1])=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(...s as [number,number,number]));
const UP=new T.Vector3(0,1,0);
function rod(a:number[],b:number[],r:number,n=4){const A=new T.Vector3(...a as [number,number,number]),B=new T.Vector3(...b as [number,number,number]),d=B.clone().sub(A),g=new T.CylinderGeometry(r,r,d.length(),n,1,true);g.applyMatrix4(new T.Matrix4().compose(A.add(B).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(UP,d.normalize()),new T.Vector3(1,1,1)));return g;}
const join=(a:T.BufferGeometry[]):T.BufferGeometry=>{const g=mergeGeometries(a.map(x=>x.index?x:x),false)!;a.forEach(x=>x.dispose());g.computeBoundingSphere();return g;};
/** Tehron street, June 2019: 2.2 turns of white vertical tubes on spokes around a steel mast, gilded plinth. */
export function spiralLamp(){
 const white:T.BufferGeometry[]=[],steel:T.BufferGeometry[]=[new T.CylinderGeometry(.075,.11,9.7,12).applyMatrix4(M(0,.85+4.85,0)),new T.SphereGeometry(.1,8,6).applyMatrix4(M(0,10.55,0))],n=88;
 for(let i=0;i<n;i++){const t=i/(n-1),a=t*Math.PI*4.4,y=2.75+t*7.05,c=Math.cos(a)*.8,s=Math.sin(a)*.8;white.push(new T.CylinderGeometry(.052,.052,.68,5,1,true).applyMatrix4(M(c,y+.3,s)));steel.push(rod([0,y+.3,0],[c,y+.3,s],.014,3));}
 return{white:join(white),steel:join(steel)};
}
/** Torch pillar in the colours of the flag, June 2019. */
export function flagPillar(){
 const c=(g:T.BufferGeometry,hex:number)=>{const k=new T.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g;};
 const cyl=(r0:number,r1:number,y0:number,y1:number,n=14)=>new T.CylinderGeometry(r1,r0,y1-y0,n).applyMatrix4(M(0,(y0+y1)/2,0)),br=0x6d5138;
 const parts=[c(cyl(.34,.34,0,.12),0x9c8f7c),c(cyl(.25,.22,.12,.72),0x8a7460),c(cyl(.24,.24,.72,.80),br),c(cyl(.2,.2,.80,1.62),0x0a6b46),c(cyl(.2,.2,1.62,2.44),0xf2f1ec),c(cyl(.2,.2,2.44,3.26),0xc41e25),c(cyl(.23,.23,3.26,3.34),br),c(cyl(.16,.2,3.34,3.62),br),c(cyl(.2,.62,3.62,4.12,16),br),c(cyl(.62,.66,4.12,4.2,16),br),c(cyl(.1,.05,4.2,4.62,8),br)];
 for(let k=0;k<8;k++){const a=k*Math.PI/4;parts.push(c(rod([Math.cos(a)*.2,3.5,Math.sin(a)*.2],[Math.cos(a)*.6,4.05,Math.sin(a)*.6],.022,4),0x4b3826));}
 return join(parts);
}
/** White candelabra of the square, June 2019: fluted mast with rings, two rings of globes and a finial. */
export function candelabra(){
 const white:T.BufferGeometry[]=[new T.LatheGeometry([[.42,0],[.42,.22],[.3,.3],[.3,.95],[.36,1.0],[.36,1.1],[.19,1.2],[.15,4.4],[.21,4.5],[.21,4.62],[.14,4.72],[.12,8.3],[.24,8.42],[.24,8.55],[.1,8.66],[.1,9.5],[.3,9.66],[.34,9.8],[.1,9.92],[.07,10.3],[.03,11]].map(p=>new T.Vector2(...p as [number,number])),14)],glass:T.BufferGeometry[]=[];
 for(const[y,r,n]of[[8.5,.62,6],[9.55,1.0,8]] as const)for(let k=0;k<n;k++){const a=(k+.5)/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a);white.push(rod([c*.1,y-.12,s*.1],[c*r*.7,y-.2,s*r*.7],.03,5),rod([c*r*.7,y-.2,s*r*.7],[c*r,y+.02,s*r],.028,5),new T.CylinderGeometry(.12,.06,.08,8).applyMatrix4(M(c*r,y+.05,s*r)));glass.push(new T.SphereGeometry(.155,9,7).applyMatrix4(M(c*r,y+.22,s*r)));}
 return{white:join(white.map(g=>{return g;})),glass:join(glass)};
}
/** Ordinary curved street lamp: pale round mast, arm over the carriageway (+x). Photos of 2019 and 2020. */
export function curvedLamp(){
 const p=[[0,0],[0,6.9],[.16,7.9],[.62,8.6],[1.35,8.98],[2.05,9.05]],mast:T.BufferGeometry[]=[new T.CylinderGeometry(.075,.12,6.9,10,1,true).applyMatrix4(M(0,3.45,0)),new T.CylinderGeometry(.17,.19,.5,10).applyMatrix4(M(0,.25,0))];
 for(let i=2;i<p.length;i++)mast.push(rod([p[i-1][0],p[i-1][1],0],[p[i][0],p[i][1],0],.055-.004*i,7));
 const head=new T.BoxGeometry(.78,.11,.27).applyMatrix4(M(2.35,9.03,0,0,0,.05));return{mast:join(mast),head};
}
/** 2 m panel of the low iron fence of the Rudaki median, along x. */
export function fencePanel(){const a:T.BufferGeometry[]=[new T.BoxGeometry(.05,.92,.05).applyMatrix4(M(-1,.46,0)),new T.BoxGeometry(2,.035,.03).applyMatrix4(M(0,.8,0)),new T.BoxGeometry(2,.035,.03).applyMatrix4(M(0,.16,0))];for(let k=0;k<11;k++)a.push(rod([-.9+k*.18,.1,0],[-.9+k*.18,.88,0],.011,3));return join(a);}
/** Arch of the iron pergola over the median walk with the purlins to the next arch (along x). */
export function pergolaArch(purlins:boolean){const a:T.BufferGeometry[]=[],pt=(k:number)=>{const t=k/10;if(t<.25)return[-1.55,t/.25*1.55];if(t>.75)return[1.55,(1-t)/.25*1.55];const u=(t-.25)/.5*Math.PI;return[-Math.cos(u)*1.55,1.55+Math.sin(u)*1.05];};for(let k=0;k<10;k++){const p=pt(k),q=pt(k+1);a.push(rod([0,p[1],p[0]],[0,q[1],q[0]],.032,4));}if(purlins)for(let k=1;k<10;k++){const p=pt(k);a.push(rod([0,p[1],p[0]],[1.5,p[1],p[0]],.02,3));if(k<9){const q=pt(k+1);a.push(rod([0,p[1],p[0]],[1.5,q[1],q[0]],.012,3));}}return join(a);}
/** Low clump of leaves with flower heads; instanced, far fewer triangles than single petals. */
export function flowerClump(petal:number){const paint=(g:T.BufferGeometry,hex:number,d=0)=>{const a=new Float32Array(g.attributes.position.count*3),k=new T.Color(hex);for(let i=0;i<g.attributes.position.count;i++)a.set([k.r*(1-d),k.g*(1-d),k.b*(1-d)],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g;};
 const parts=[paint(new T.IcosahedronGeometry(.2,0).applyMatrix4(M(0,.1,0,.3,.4,0,[1,.85,1])),0x2f5a24),paint(new T.OctahedronGeometry(.14,0).applyMatrix4(M(.17,.08,.1,1,.2,0,[1,.8,1])),0x3c6d2c),paint(new T.OctahedronGeometry(.14,0).applyMatrix4(M(-.14,.08,-.13,.2,1,0,[1,.8,1])),0x375f28)];
 for(let k=0;k<13;k++){const a=k*2.4,r=.03+.021*k;parts.push(paint(new T.ConeGeometry(.068,.06,4,1,true).applyMatrix4(M(Math.cos(a)*r,.29-.38*r+.03*Math.sin(k*3),Math.sin(a)*r,.2*Math.sin(k),a,0,[1,.55,1])),petal,.1*(k%3)));}
 return join(parts.map(g=>{const q=g.index?g.toNonIndexed():g;return q;}));}
/** Gilded candelabra of the parliament, about 10.8 m: two tiers of arms with tulip lamps (photos of June 2024 and winter 2024/25). */
export function goldLamp(){
 const gold:T.BufferGeometry[]=[new T.LatheGeometry([[.42,0],[.42,.25],[.3,.34],[.26,.9],[.32,.98],[.32,1.08],[.15,1.2],[.12,5.2],[.17,5.28],[.17,5.4],[.11,5.5],[.095,8.6],[.2,8.72],[.24,8.86],[.1,9.0],[.07,9.7],[.12,9.78],[.03,9.9]].map(p=>new T.Vector2(...p as [number,number])),12)],glass:T.BufferGeometry[]=[];
 const tulip=(x:number,y:number,z:number,k=1)=>{gold.push(new T.CylinderGeometry(.1*k,.04,.12,7).applyMatrix4(M(x,y,z)));glass.push(new T.LatheGeometry([[.06,0],[.13,.14],[.14,.3],[.09,.52],[0,.7]].map(p=>new T.Vector2(p[0]*k,p[1]*k)),8).applyMatrix4(M(x,y+.05,z)));};
 for(const[y,r,n]of[[8.9,.95,6],[9.35,.5,4]] as const)for(let k=0;k<n;k++){const a=(k+.5)/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a);gold.push(rod([c*.08,y-.25,s*.08],[c*r*.6,y-.3,s*r*.6],.035,5),rod([c*r*.6,y-.3,s*r*.6],[c*r,y+.05,s*r],.032,5));tulip(c*r,y+.1,s*r);}
 tulip(0,9.95,0,1.15);return{gold:join(gold),glass:join(glass)};
}
/** Black park lantern, 3.6 m, with a tapered glass head under a cap. */
export function parkLantern(){
 const iron:T.BufferGeometry[]=[new T.LatheGeometry([[.16,0],[.16,.1],[.1,.18],[.085,.75],[.11,.8],[.11,.88],[.05,.98],[.042,2.75],[.075,2.82],[.05,2.9],[.13,2.98],[.14,3.03]].map(p=>new T.Vector2(...p as [number,number])),9),new T.LatheGeometry([[.27,3.4],[.25,3.47],[.1,3.56],[.05,3.68],[.06,3.74],[0,3.84]].map(p=>new T.Vector2(...p as [number,number])),9)];
 for(let k=0;k<6;k++){const a=k*Math.PI/3;iron.push(rod([Math.cos(a)*.13,3.02,Math.sin(a)*.13],[Math.cos(a)*.24,3.42,Math.sin(a)*.24],.011,3));}
 return{iron:join(iron),glass:new T.CylinderGeometry(.23,.12,.39,9,1,true).applyMatrix4(M(0,3.22,0))};
}
/** Park bench: dark iron frame, brown slats; the back is at +x. */
export function parkBench(){
 const iron:T.BufferGeometry[]=[],wood:T.BufferGeometry[]=[],b=(l:T.BufferGeometry[],x:number,y:number,z:number,sx:number,sy:number,sz:number,rz=0)=>l.push(new T.BoxGeometry(sx,sy,sz).applyMatrix4(M(x,y,z,0,0,rz)));
 for(const z of[-.8,.8]){b(iron,-.22,.21,z,.05,.42,.05);b(iron,.2,.21,z,.05,.42,.05);b(iron,0,.41,z,.5,.05,.05);b(iron,.27,.66,z,.045,.5,.05,-.16);b(iron,-.02,.62,z,.46,.035,.05);b(iron,-.22,.52,z,.035,.2,.05);}
 for(let k=0;k<5;k++)b(wood,-.2+k*.095,.45,0,.08,.03,1.78);for(let k=0;k<4;k++)b(wood,.24+k*.019,.55+k*.105,0,.03,.085,1.78,-.16);
 return{iron:join(iron),wood:join(wood)};
}
/** Black cast lantern of the library park with one, two or three cream globes (April 2026): 3.7 m and 4.1 m to the globes. */
export function globeLamp(n:number){
 const H=n>1?4.1:3.72,top=n>1?H+.5:H-.26,iron:T.BufferGeometry[]=[new T.LatheGeometry([[.24,0],[.24,.1],[.17,.16],[.15,.62],[.19,.68],[.19,.76],[.1,.86],[.09,1.3],[.12,1.35],[.12,1.42],[.055,1.5],[.045,top-.1],[.09,top-.05],[.09,top]].map(p=>new T.Vector2(...p as [number,number])),9)],glass:T.BufferGeometry[]=[];
 const ball=(x:number,y:number,z:number)=>glass.push(new T.SphereGeometry(.25,12,9).applyMatrix4(M(x,y,z)));
 if(n===1)ball(0,H,0);else for(let k=0;k<n;k++){const a=k/n*Math.PI*2+.4,c=Math.cos(a),s=Math.sin(a),p=[[.04,H-.1],[.3,H+.42],[.5,H+.5],[.62,H+.3],[.62,H+.22]];for(let i=1;i<p.length;i++)iron.push(rod([c*p[i-1][0],p[i-1][1],s*p[i-1][0]],[c*p[i][0],p[i][1],s*p[i][0]],.022,5));ball(c*.62,H,s*.62);}
 if(n>1)iron.push(new T.ConeGeometry(.05,.36,6).applyMatrix4(M(0,top+.18,0)));return{iron:join(iron),glass:join(glass)};
}
/** White lamp post with a flat double head on the strip before the library, 4.3 m. */
export function whiteLamp(){const c=(r0:number,r1:number,y0:number,y1:number)=>new T.CylinderGeometry(r1,r0,y1-y0,9).applyMatrix4(M(0,(y0+y1)/2,0));return{post:join([c(.2,.17,0,.5),c(.11,.1,.5,3.7),c(.1,.19,3.7,3.85),new T.BoxGeometry(1.5,.07,.1).applyMatrix4(M(0,3.88,0)),c(.05,.02,3.9,4.5)]),glass:join([-.62,0,.62].map(x=>new T.SphereGeometry(x?.19:.16,10,7).applyMatrix4(M(x,x?4.1:4.55,0))))};}
/** Litter bin of 2026: dark box with a blue lid opening to both sides. */
export function litterBin(){const t=(g:T.BufferGeometry,hex:number)=>{const k=new T.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g;};
 return join([t(new T.BoxGeometry(.95,.66,.42).applyMatrix4(M(0,.35,0)),0x273532),t(new T.BoxGeometry(.13,.67,.43).applyMatrix4(M(0,.35,0)),0x1763a8),t(new T.CylinderGeometry(.42,.24,.3,4,1).applyMatrix4(M(0,.87,0,0,Math.PI/4,0,[1,1,.55])),0x1763a8)]);}
/** Flat-topped band along the x or z axis (kerb, retaining wall), bottom on the ground; top(x,z) is the height above the ground. */
export function kerbBand(x0:number,z0:number,x1:number,z1:number,level:(x:number,z:number)=>number,base:number,top:(x:number,z:number)=>number,tile:number){
 const along=x1-x0>z1-z0,L=along?x1-x0:z1-z0,n=Math.max(1,Math.ceil(L/2.5)),p:number[]=[],uv:number[]=[],ix:number[]=[],cx=(x0+x1)/2,cz=(z0+z1)/2;
 const face=(f:(t:number)=>[number[],number[]],w:number)=>{for(let i=0;i<=n;i++){const b=p.length/3,[q,r]=f(i/n);p.push(...q,...r);const v=Math.hypot(q[0]-r[0],q[1]-r[1],q[2]-r[2])||w;uv.push(L*i/n/tile,0,L*i/n/tile,v/tile);if(i<n)ix.push(b,b+1,b+2,b+1,b+3,b+2);}};
 const at=(x:number,z:number,h:number)=>[x,level(along?x:cx,along?cz:z)+h,z],u=(t:number)=>along?x0+(x1-x0)*t:z0+(z1-z0)*t;
 const P=(t:number,s:number,up:boolean)=>{const x=along?u(t):s?x1:x0,z=along?(s?z1:z0):u(t);return at(x,z,up?top(along?x:cx,along?cz:z):base);};
 face(t=>[P(t,0,true),P(t,1,true)],.2);face(t=>[P(t,0,false),P(t,0,true)],.2);face(t=>[P(t,1,true),P(t,1,false)],.2);
 for(const t of[0,1]){const b=p.length/3;for(const[s,up]of[[0,false],[1,false],[1,true],[0,true]] as const){p.push(...P(t,s,up));uv.push(s*.3,up?.3:0);}ix.push(b,b+1,b+2,b,b+2,b+3);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const m=g.attributes.normal;
 /* faces wound either way: point every normal outwards, the material is drawn double-sided */
 for(let i=0;i<m.count;i++){const up=i<2*(n+1),out=along?p[3*i+2]-cz:p[3*i]-cx,v=up?m.getY(i):along?m.getZ(i)*out:m.getX(i)*out;if(v<0)m.setXYZ(i,-m.getX(i),-m.getY(i),-m.getZ(i));}
 return g;
}
/** Granite memorial wall beside the south drive: two taller end piers and a framed panel, facing west. The lettering is not legible on the photo and is left out. */
export function parkSign(length:number,height:number){
 const a:T.BufferGeometry[]=[],b=(x:number,y:number,z:number,sx:number,sy:number,sz:number)=>{const g=new T.BoxGeometry(sx,sy,sz).applyMatrix4(M(x,y,z)),u=g.attributes.uv as T.BufferAttribute,p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<u.count;i++)u.setXY(i,(Math.abs(n.getX(i))>.5?p.getZ(i):p.getX(i))/1.2,(Math.abs(n.getY(i))>.5?p.getZ(i):p.getY(i))/1.2);a.push(g);};
 const L=length/2,w=1.55,h=height;b(0,(h-.35)/2-.5,0,.75,h+.65,length-2*w+.02);for(const s of[-1,1])b(0,h/2-.5,s*(L-w/2),1.15,h+1,w);
 const p=length-2*w-.5;b(-.42,.62,0,.14,.16,p);b(-.42,h-.75,0,.14,.16,p);for(const s of[-1,1])b(-.42,(h-.1)/2,s*(p/2-.08),.14,h-1.2,.16);b(-.45,.1,0,.5,.35,length-2*w);
 return join(a);
}
/** Lamp of Dusti square, 20 m: white fluted column with gold rings, octagonal lantern between two petal crowns (walking video 2024/25). */
export function squareLamp(){
 const L=(p:number[][],n:number)=>new T.LatheGeometry(p.map(q=>new T.Vector2(q[0],q[1])),n).toNonIndexed(),flat=(g:T.BufferGeometry)=>{g.computeVertexNormals();return g;};
 const white=[flat(L([[.95,0],[.95,.35],[.72,.5],[.62,.62],[.56,.8],[.56,1.5]],8)),flat(L([[.52,1.82],[.5,2.5]],8)),flat(L([[.48,2.8],[.33,3.3],[.285,8.55]],12)),flat(L([[.37,8.62],[.37,9.0]],12)),flat(L([[.235,9.06],[.19,14.3],[.26,14.55]],12)),flat(L([[.66,16.0],[.66,17.0]],8))];
 const gold=[flat(L([[.56,1.5],[.63,1.56],[.63,1.76],[.52,1.82]],8)),flat(L([[.5,2.5],[.57,2.56],[.57,2.74],[.48,2.8]],8)),flat(L([[.285,8.55],[.42,8.62],[.37,8.68]],12)),flat(L([[.37,8.94],[.42,9.0],[.235,9.08]],12)),flat(L([[.26,14.55],[.62,15.2],[.6,15.32]],8)),flat(L([[.66,15.94],[.74,15.98],[.66,16.06]],8)),flat(L([[.66,16.94],[.76,17.0],[.66,17.06]],8)),flat(L([[.62,17.9],[.3,18.2],[.12,18.45],[.14,18.6],[.05,18.75],[0,20]],8))];
 const petals:T.BufferGeometry[]=[],crown=(y:number,r0:number,r1:number,h:number)=>{for(let k=0;k<8;k++){const a=k*Math.PI/4,c=Math.cos(a),s=Math.sin(a),w=r0*.38,W=r1*.36,P=(r:number,t:number,yy:number)=>[c*r-s*t,yy,s*r+c*t],q=[P(r0,-w,y),P(r0,w,y),P((r0+r1)/2,W,y+h*.55),P((r0+r1)/2,-W,y+h*.55),P(r1,W*.8,y+h),P(r1,-W*.8,y+h)],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,1,2,0,2,3,3,2,4,3,4,5].flatMap(i=>q[i]),3));g.setAttribute('uv',new T.Float32BufferAttribute(new Array(24).fill(0),2));petals.push(flat(g));gold.push(rod(q[5],q[4],.035,4).toNonIndexed(),rod(q[3],q[5],.022,3).toNonIndexed(),rod(q[2],q[4],.022,3).toNonIndexed());}};
 crown(15.25,.6,1.05,.68);crown(17.02,.72,1.62,.9);return{white:join(white),gold:join(gold),glass:join(petals)};
}
/** Street clock at the start of Rudaki avenue, 17.5 m with the spire: flared plinth, pedestal, slender shaft with sunk panels, four dials. Local +z is the side facing the square. */
export function clockTower(){
 const box=(w:number,y0:number,y1:number,d=w,x=0,z=0)=>new T.BoxGeometry(w,y1-y0,d).translate(x,(y0+y1)/2,z).toNonIndexed(),q=Math.SQRT1_2,skirt=(p:number[][])=>{const g=new T.LatheGeometry(p.map(a=>new T.Vector2(a[0]*q*1,a[1])),4,Math.PI/4).toNonIndexed();g.computeVertexNormals();return g;};
 const stone=[skirt([[5.5,-.6],[5.5,.12],[4.25,.52],[3.3,1.02],[2.62,1.5]]),box(2.42,1.3,3.25),box(2.6,3.25,3.42),box(2.3,3.42,3.62),box(1.62,3.6,12.0),box(2.05,11.95,12.1),box(2.3,12.1,12.42),box(1.72,12.4,14.25),box(2.5,14.25,14.45),box(2.15,14.45,14.56),box(.62,14.56,14.9)];
 for(const a of[0,1,2,3]){const r=(g:T.BufferGeometry)=>{stone.push(g.rotateY(a*Math.PI/2));};for(const s of[-1,1])r(box(.27,3.6,12.0,.12,s*.79,.865));r(box(1.32,11.55,12.0,.12,0,.865));r(box(1.32,3.6,3.95,.12,0,.865));}
 const spire=skirt([[.5,14.9],[.3,15.3],[.17,16.1],[.05,17.55],[0,17.6]]);stone.push(spire);
 const dial:T.BufferGeometry[]=[],frame:T.BufferGeometry[]=[],dark:T.BufferGeometry[]=[];
 for(const a of[0,1,2,3]){const t=(l:T.BufferGeometry[],g:T.BufferGeometry)=>l.push(g.rotateY(a*Math.PI/2));t(dial,box(1.3,12.66,13.96,.04,0,.87));for(const s of[-1,1]){t(frame,box(.1,12.56,14.06,.1,s*.7,.88));t(frame,box(1.5,13.31+s*.7-.05,13.31+s*.7+.05,.1,0,.88));}
  for(let k=0;k<12;k++){const c=k*Math.PI/6;t(dark,box(.045,-.06,.06,.02).translate(0,.54,0).rotateZ(-c).translate(0,13.31,.895));}t(dark,box(.06,-.08,.34,.02).rotateZ(-.9).translate(0,13.31,.9));t(dark,box(.04,-.1,.5,.02).rotateZ(.35).translate(0,13.31,.91));}
 const metre=(g:T.BufferGeometry)=>{const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;for(let i=0;i<p.count;i++){const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i));uv.setXY(i,(y>.9||z>=x?p.getX(i):p.getZ(i))/2,(y>.9?p.getZ(i):p.getY(i))/2);}return g;};
 return{stone:metre(join(stone)),dial:join(dial),frame:join(frame),dark:join(dark)};
}
/** Flower bed over a grid of ground points [row][column] with a height for every point; real metre UV, so the flowers keep their size. */
export function bedSurface(rows:{x:number,z:number,h:number}[][],level:(x:number,z:number)=>number,tile:number){
 const p:number[]=[],uv:number[]=[],ix:number[]=[],n=rows[0].length;
 rows.forEach((r,i)=>{let d=0;r.forEach((q,j)=>{const o=j?r[j-1]:q;d+=Math.hypot(q.x-o.x,q.z-o.z,q.h-o.h);p.push(q.x,level(q.x,q.z)+q.h,q.z);const s=i?Math.hypot(rows[i][n>>1].x-rows[0][n>>1].x,rows[i][n>>1].z-rows[0][n>>1].z):0;uv.push(s/tile,d/tile);});});
 for(let i=0;i+1<rows.length;i++)for(let j=0;j+1<n;j++){const a=i*n+j,b=a+n;ix.push(a,b,a+1,b,b+1,a+1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const m=g.attributes.normal;let up=0;for(let i=0;i<m.count;i++)up+=m.getY(i);if(up<0){for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];g.setIndex(ix);g.computeVertexNormals();}return g;
}
