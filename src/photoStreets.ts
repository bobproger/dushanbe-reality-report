/**
 * Stage 37: street corrections read off dated photographs (PHOTO_SOURCES37.md, data: public/geo/photo_streets_stage37.json).
 * The mapped GIS files stay untouched; this patch is applied in memory. ?photoStreets=0 restores Stage 36.
 */
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
type P=[number,number];type Tri=P[];
type Patch={remove:number[],add:any[]};
export type PhotoStreets={schema:string,patch:Record<'roadTriangles'|'sidewalkTriangles'|'pathTriangles'|'curbLines',Patch>,vergeTriangles:Tri[],ikromiPaintTriangles:Tri[],removePaint:Record<string,number[]>,roadWidth:Record<string,number>,planeTrees:number[][],medianFence:number[][],streetFence:number[][],pergola:number[][],flowers:number[][],flowerBedTriangles:Tri[],tehronKerb:{x0:number,x1:number,shift:number,crossings:number[]}};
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
/** After the reviewed tree plan was checked against the former roots: real road width, then the plane tree rows; former guesses in their way go. */
export function applyPlanting(d:PhotoStreets,roads:any[],trees:{x:number,z:number,h:number,r:number,t:number}[],rows:any[],inRoad:(x:number,z:number)=>boolean,originals:Map<number,any>){
 for(const r of roads){const w=d.roadWidth[r.id];if(w)r.width=w;}
 const near=(t:{x:number,z:number})=>inRoad(t.x,t.z)||d.planeTrees.some(p=>Math.hypot(p[0]-t.x,p[1]-t.z)<4.2);
 let w=0;const moved=new Map<number,any>();for(let i=0;i<trees.length;i++){if(near(trees[i]))continue;if(originals.has(i))moved.set(w,originals.get(i));trees[w++]=trees[i];}
 for(let i=0;i<w;i++){const t=trees[i],k=rows.some(l=>l.points.some((p:P,n:number)=>n&&p[1]>60&&l.points[n-1][1]>60&&segment(t.x,t.z,l.points[n-1],p)<.6));if(k){t.t=6;t.h=15+Math.abs(Math.sin(t.x*3.7+t.z))*5;t.r=t.h*.27;}}
 const removed=trees.length-w;trees.length=w;originals.clear();moved.forEach((v,k)=>originals.set(k,v));
 for(const [x,z,h,r,t] of d.planeTrees)trees.push({x,z,h,r,t:t??6});
 return{removed,added:d.planeTrees.length};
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
const join=(a:T.BufferGeometry[])=>{const g=mergeGeometries(a.map(x=>x.index?x:x),false)!;a.forEach(x=>x.dispose());g.computeBoundingSphere();return g;};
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
