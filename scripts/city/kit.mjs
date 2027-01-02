/** Building kit of the city: one growable mesh in ONE vertex format (position, normal, uv, tint+AO, texture layer) and
 *  the architectural parts every house and landmark is made of. Everything is authored here in metres, y up, x east,
 *  z south; a building stands on y = 0 of its own frame and always reaches below the ground (see FOUND).
 *  lod 0 = street view, 1 = seen from ~100 m, 2 = far silhouette: the same code skips detail and lowers segment counts. */
import fs from 'node:fs';
import {ShapeUtils,Vector2} from 'three';
export const FOUND=-.6;
export const LAYERS=JSON.parse(fs.readFileSync(new URL('./layers.json',import.meta.url)));
const GLYPH=JSON.parse(fs.readFileSync(new URL('./glyphs.json',import.meta.url)));
const toLin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,toS=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055;
export const hex=h=>{const n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255].map(v=>toLin(v/255));};
const cache=new Map();
/** material = texture layer + wanted final colour. The neutral layers are divided by their own mean. */
export function M(name,color,o={}){const k=name+color+JSON.stringify(o);if(cache.has(k))return cache.get(k);const l=LAYERS.layers[name];if(!l)throw Error('layer '+name);let t=[1,1,1];if(color){const c=hex(color);t=c.map((v,i)=>v/l.mean[i]);const m=Math.max(...t);if(m>1)t=t.map(v=>v/m);}
 const m={i:l.i,su:(o.size||l.size[0])*1,sv:(o.size||l.size[1])*1,t:t.map(v=>Math.round(255*Math.sqrt(Math.min(1,v)))),atlas:l.size[0]===1,name};cache.set(k,m);return m;}
export const v3={sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len:a=>Math.hypot(...a),norm:a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l];}};
/** closed polygon in (x,z) ordered so that the outside is on the right-hand side of the facade frame */
export const area2=p=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a[0]*b[1]-b[0]*a[1];}return s/2;};
export const ccw=p=>area2(p)>0?[...p].reverse():p;
export const rect=(x0,z0,x1,z1)=>[[x0,z1],[x1,z1],[x1,z0],[x0,z0]];
export const circle=(cx,cz,r,n,a0=0)=>Array.from({length:n},(_,i)=>{const a=a0-i/n*Math.PI*2;return[cx+r*Math.cos(a),cz+r*Math.sin(a)];});
export function offset(poly,d){const p=ccw(poly),n=p.length,o=[];for(let i=0;i<n;i++){const a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n],e=[b[0]-a[0],b[1]-a[1]],f=[c[0]-b[0],c[1]-b[1]],le=Math.hypot(...e)||1,lf=Math.hypot(...f)||1,n1=[-e[1]/le,e[0]/le],n2=[-f[1]/lf,f[0]/lf],q=1+n1[0]*n2[0]+n1[1]*n2[1],k=d/Math.max(.25,q);o.push([b[0]+(n1[0]+n2[0])*k,b[1]+(n1[1]+n2[1])*k]);}return o;}
/** outline of an opening in facade coordinates (u right, v up), counter-clockwise */
export function arch(type,cx,y0,w,h,seg=8,rise){const r=w/2;if(type==='rect')return[[cx-r,y0],[cx+r,y0],[cx+r,y0+h],[cx-r,y0+h]];const R=rise??(type==='round'?r:type==='flat'?r*.3:r*1.05),s=y0+h-R,p=[[cx-r,y0],[cx+r,y0]];
 const f=type==='round'||type==='flat'?t=>Math.sqrt(Math.max(0,1-t*t)):type==='keel'?t=>Math.max(0,1-.62*t**.72-.38*t**4)**.72:t=>Math.max(0,1-.34*t-.66*t**2.7)**.6;
 for(let i=0;i<=seg*2;i++){const a=i/(2*seg)*Math.PI,t=Math.cos(a);if(type==='round'||type==='flat')p.push([cx+r*t,s+R*Math.sin(a)]);else p.push([cx+r*t,s+R*f(Math.abs(t))]);}p.push();
 const o=[];for(const q of p)if(!o.length||Math.hypot(q[0]-o.at(-1)[0],q[1]-o.at(-1)[1])>1e-4)o.push(q);if(Math.hypot(o[0][0]-o.at(-1)[0],o[0][1]-o.at(-1)[1])<1e-4)o.pop();return o;}
export class Kit{
 constructor(lod=0){this.lod=lod;this.P=[];this.N=[];this.U=[];this.C=[];this.L=[];this.I=[];this.T=[[1,0,0,0,1,0,0,0,1,0,0,0]];this.solids=[];this.plats=[];this.ramps=[];this.trees=[];this.props=[];this.ao=1;this.extra=[];}
 get tris(){return this.I.length/3;}
 // ---- transform stack (3x3 row major + translation)
 push(x=0,y=0,z=0,ry=0,s=1,mx=1){const c=Math.cos(ry),n=Math.sin(ry),sy=Array.isArray(s)?s:[s,s,s],m=[c*sy[0]*mx,0,n*sy[2],0,sy[1],0,-n*sy[0]*mx,0,c*sy[2]],a=this.T.at(-1),r=new Array(12);for(let i=0;i<3;i++){for(let j=0;j<3;j++)r[i*3+j]=a[i*3]*m[j]+a[i*3+1]*m[3+j]+a[i*3+2]*m[6+j];r[9+i]=a[i*3]*x+a[i*3+1]*y+a[i*3+2]*z+a[9+i];}this.T.push(r);return this;}
 pop(){this.T.pop();return this;}
 at(x,y,z,ry,fn,s=1,mx=1){this.push(x,y,z,ry,s,mx);fn(this);this.pop();return this;}
 tp(p){const m=this.T.at(-1);return[m[0]*p[0]+m[1]*p[1]+m[2]*p[2]+m[9],m[3]*p[0]+m[4]*p[1]+m[5]*p[2]+m[10],m[6]*p[0]+m[7]*p[1]+m[8]*p[2]+m[11]];}
 tn(n){const m=this.T.at(-1);const c=[[m[4]*m[8]-m[5]*m[7],m[5]*m[6]-m[3]*m[8],m[3]*m[7]-m[4]*m[6]],[m[2]*m[7]-m[1]*m[8],m[0]*m[8]-m[2]*m[6],m[1]*m[6]-m[0]*m[7]],[m[1]*m[5]-m[2]*m[4],m[2]*m[3]-m[0]*m[5],m[0]*m[4]-m[1]*m[3]]],d=Math.sign(this.det());return v3.norm([0,1,2].map(i=>d*(c[i][0]*n[0]+c[i][1]*n[1]+c[i][2]*n[2])));}
 det(){const m=this.T.at(-1);return m[0]*(m[4]*m[8]-m[5]*m[7])-m[1]*(m[3]*m[8]-m[5]*m[6])+m[2]*(m[3]*m[7]-m[4]*m[6]);}
 // ---- raw geometry. pts: local points, idx: triangles, nrm: one normal or per point, uv: null = planar in metres
 mesh(pts,idx,nrm,mat,{uv=null,ao=1,tint=null}={}){const b=this.P.length/3,w=pts.map(p=>this.tp(p)),one=typeof nrm[0]==='number',n1=one?this.tn(nrm):null,flip=this.det()<0;let us=[];
  for(let i=0;i<w.length;i++){const n=one?n1:this.tn(nrm[i]),p=w[i];let u,v;if(uv){u=uv[i][0];v=uv[i][1];}else if(Math.abs(n[1])<.72){const h=Math.hypot(n[0],n[2])||1;u=(p[0]*n[2]-p[2]*n[0])/h/mat.su;v=p[1]/mat.sv;}else{u=p[0]/mat.su;v=-p[2]/mat.sv;}us.push([u,v]);this.P.push(p[0],p[1],p[2]);this.N.push(n[0],n[1],n[2]);const a=Array.isArray(ao)?ao[i]:ao,t=tint||mat.t;this.C.push(t[0],t[1],t[2],Math.round(255*Math.min(1,a*this.ao)));this.L.push(mat.i);}
  if(!uv||!mat.atlas){const mu=Math.floor((Math.min(...us.map(u=>u[0]))+Math.max(...us.map(u=>u[0])))/2),mv=Math.floor((Math.min(...us.map(u=>u[1]))+Math.max(...us.map(u=>u[1])))/2);us=us.map(u=>[u[0]-mu,u[1]-mv]);}
  for(const u of us)this.U.push(u[0],u[1]);if(flip)for(let i=0;i<idx.length;i+=3)this.I.push(b+idx[i],b+idx[i+2],b+idx[i+1]);else for(const i of idx)this.I.push(b+i);return this;}
 quad(a,b,c,d,mat,o={}){const n=o.n||v3.norm(v3.cross(v3.sub(c,a),v3.sub(d,b)));return this.mesh([a,b,c,d],[0,1,2,0,2,3],n,mat,o);}
 tri(a,b,c,mat,o={}){return this.mesh([a,b,c],[0,1,2],v3.norm(v3.cross(v3.sub(b,a),v3.sub(c,a))),mat,o);}
 box(x0,y0,z0,x1,y1,z1,mat,o={}){const f=o.faces||'fblrt',q=o.q||{};if(f.includes('f'))this.quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],mat,{...q,n:[0,0,1]});if(f.includes('b'))this.quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],mat,{...q,n:[0,0,-1]});if(f.includes('l'))this.quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],mat,{...q,n:[-1,0,0]});if(f.includes('r'))this.quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],mat,{...q,n:[1,0,0]});if(f.includes('t'))this.quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],o.top||mat,{...q,n:[0,1,0]});if(f.includes('d'))this.quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],mat,{...q,n:[0,-1,0],ao:.6});if(o.solid)this.solid(rect(x0,z0,x1,z1),y0,y1);return this;}
 /** horizontal polygon (x,z) with holes; up or down facing */
 flat(poly,y,mat,{holes=[],down=false,ao=1,uv}={}){const c=poly.map(p=>new Vector2(p[0],p[1]));const src=area2(poly)<0?c.reverse():c,h=holes.map(q=>{const v=q.map(p=>new Vector2(p[0],p[1]));return area2(q)>0?v.reverse():v;}),t=ShapeUtils.triangulateShape(src,h),all=[...src,...h.flat()],pts=all.map(p=>[p.x,y,p.y]),idx=[];for(const f of t){const[a,b,d]=f,A=all[a],B=all[b],D=all[d],s=(B.x-A.x)*(D.y-A.y)-(D.x-A.x)*(B.y-A.y);(s<0)!==down?idx.push(a,b,d):idx.push(a,d,b);}return this.mesh(pts,idx,[0,down?-1:1,0],mat,{ao:down?ao*.55:ao,uv:uv?pts.map(uv):null});}
 prism(poly,y0,y1,side,top,o={}){const p=ccw(poly);for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];this.quad([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],side,{ao:o.ao??1});}if(top)this.flat(p,y1,top,{holes:o.holes||[]});if(o.solid)this.solid(p,y0,y1);return this;}
 // ---- facade = vertical plane with openings. frame: origin o, direction u (to the right seen from outside)
 frame(a,b,y=0){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/L,0,(b[1]-a[1])/L];return{o:[a[0],y,a[1]],u,n:[-u[2],0,u[0]],L};}
 fp(f,u,v,d=0){return[f.o[0]+f.u[0]*u+f.n[0]*d,f.o[1]+v,f.o[2]+f.u[2]*u+f.n[2]*d];}
 /** wall polygon (u,v) with holes, triangulated */
 face(f,outer,holes,mat,d=0,o={}){const V=p=>p.map(q=>new Vector2(q[0],q[1])),c=V(outer),h=holes.map(V);const src=ShapeUtils.area(c)<0?c.reverse():c,hh=h.map(q=>ShapeUtils.area(q)>0?q.reverse():q),t=ShapeUtils.triangulateShape(src,hh),all=[...src,...hh.flat()],idx=[];for(const[a,b,e]of t){const s=(all[b].x-all[a].x)*(all[e].y-all[a].y)-(all[e].x-all[a].x)*(all[b].y-all[a].y);s>0?idx.push(a,b,e):idx.push(a,e,b);}return this.mesh(all.map(p=>this.fp(f,p.x,p.y,d)),idx,f.n,mat,{...o,uv:o.uv?all.map(p=>o.uv(p.x,p.y)):null});}
 /** opening: reveals going inwards by depth and a filling (glass, door, lattice, dark) */
 open(f,pts,depth,reveal,fill,o={}){const p=ShapeUtils.area(pts.map(q=>new Vector2(...q)))<0?[...pts].reverse():pts,D=o.d||0;if(depth>0&&!(this.lod>1))for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];if(o.noSill&&i===0)continue;const A=this.fp(f,a[0],a[1],D),B=this.fp(f,b[0],b[1],D),A2=this.fp(f,a[0],a[1],D-depth),B2=this.fp(f,b[0],b[1],D-depth);this.quad(A,B,B2,A2,reveal,{ao:[1,1,.62,.62]});}
  if(fill){const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);let uv=null;if(fill.atlas&&!o.uv){const[c,r,k]=o.cell||[0,0,4],kk=o.rows||k,e=.004;uv=(u,v)=>[(c+e+(u-x0)/(x1-x0)*(1-2*e))/k,1-(r+1-e-(v-y0)/(y1-y0)*(1-2*e))/kk];}else if(o.uv)uv=o.uv;this.face(f,p,[],fill,D-(this.lod>1?0:depth),{uv,ao:o.ao??.92});}return this;}
 /** row of identical openings cut into one wall strip [u0,u1]x[v0,v1]; list of {t,cx,y,w,h,...} */
 wall(f,u0,u1,v0,v1,mat,ops=[],o={}){const H=ops.map(q=>q.pts||arch(q.t||'rect',q.cx,q.y,q.w,q.h,this.lod?4:q.seg||7,q.rise));if(this.lod>1){this.face(f,[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],H.map(h=>h),mat,o.d||0);ops.forEach((q,i)=>this.open(f,H[i],0,mat,q.fill,{cell:q.cell,rows:q.rows,d:o.d,uv:q.uv}));return this;}
  this.face(f,[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],H,mat,o.d||0);ops.forEach((q,i)=>this.open(f,H[i],q.depth??.22,q.reveal||mat,q.fill,{cell:q.cell,rows:q.rows,d:o.d||0,uv:q.uv}));return this;}
 /** moulding: profile [[out,up],...] swept along a polygon / polyline of (x,z) points with mitred corners */
 sweep(path,y,prof,mat,{closed=true,ao=1}={}){const p=closed?ccw(path):path,n=p.length,dir=[];for(let i=0;i<n;i++){const e=(a,b)=>{const d=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...d)||1;return[-d[1]/l,d[0]/l];};const has1=closed||i>0,has2=closed||i<n-1,n1=has1?e(p[(i+n-1)%n],p[i]):e(p[i],p[i+1]),n2=has2?e(p[i],p[(i+1)%n]):n1,k=1/Math.max(.3,1+n1[0]*n2[0]+n1[1]*n2[1]);dir.push([(n1[0]+n2[0])*k,(n1[1]+n2[1])*k]);}
  const P=(i,q)=>[p[i][0]+dir[i][0]*q[0],y+q[1],p[i][1]+dir[i][1]*q[0]];const pr=this.lod>1?[prof[0],prof.reduce((a,b)=>b[0]>a[0]?b:a),prof.at(-1)]:prof;for(let i=0;i<(closed?n:n-1);i++){const j=(i+1)%n;for(let k=0;k+1<pr.length;k++){const a=pr[k],b=pr[k+1];if(a[0]===b[0]&&a[1]===b[1])continue;this.quad(P(i,a),P(j,a),P(j,b),P(i,b),mat,{ao:b[0]>a[0]?ao*.8:ao});}}return this;}
 cornice(path,y,out,h,mat,o={}){return this.sweep(path,y,[[0,0],[out*.18,0],[out*.22,h*.22],[out*.5,h*.45],[out*.86,h*.55],[out*.92,h*.72],[out,h*.78],[out,h],[0,h+.02]],mat,o);}
 band(path,y,out,h,mat,o={}){return this.sweep(path,y,[[0,0],[out,0],[out,h],[0,h]],mat,o);}
 // ---- bodies of revolution
 lathe(cx,cz,y0,prof,mat,{seg=24,a0=0,a1=Math.PI*2,rib=null,smooth=true,uvr=null,ao=1}={}){const s=Math.max(5,Math.round(seg*[1,.55,.34][this.lod])),full=Math.abs(a1-a0)>6.28;let pr=prof;if(this.lod>1&&pr.length>6)pr=pr.filter((_,i)=>i%2===0||i===prof.length-1);const nr=pr.length,pts=[],nr_=[],uv=[],idx=[],ln=[0];for(let i=1;i<nr;i++)ln.push(ln[i-1]+Math.hypot(pr[i][0]-pr[i-1][0],pr[i][1]-pr[i-1][1]));const rm=uvr||Math.max(...pr.map(p=>p[0]));
  const nA=s+(full?1:1);const tang=pr.map((p,i)=>{const a=pr[Math.max(0,i-1)],b=pr[Math.min(nr-1,i+1)];const d=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...d)||1;return[d[1]/l,-d[0]/l];});
  const sharp=!smooth;if(sharp){for(let i=0;i+1<nr;i++){const a=pr[i],b=pr[i+1],d=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...d)||1;if(l<1e-6)continue;const nn=[d[1]/l,-d[0]/l],base=pts.length;for(let j=0;j<nA;j++){const t=a0-(j/s)*(a1-a0),c=Math.cos(t),q=Math.sin(t);for(const[k,e]of[[a,ln[i]],[b,ln[i+1]]]){pts.push([cx+k[0]*c,y0+k[1],cz+k[0]*q]);nr_.push([nn[0]*c,nn[1],nn[0]*q]);uv.push([-t*rm/mat.su,e/mat.sv]);}}for(let j=0;j<s;j++){const o=base+j*2;idx.push(o,o+2,o+3,o,o+3,o+1);}}}
  else{for(let j=0;j<nA;j++){const t=a0-(j/s)*(a1-a0),c=Math.cos(t),q=Math.sin(t),m=rib?1+rib.amp*(Math.abs(Math.cos(t*rib.n/2))**(rib.pow||1)-.5):1;for(let i=0;i<nr;i++){const k=pr[i],fade=rib?Math.min(1,(1-i/(nr-1))*3)*Math.min(1,i/(nr-1)*6+.25):0,R=k[0]*(rib?1+(m-1)*fade:1);pts.push([cx+R*c,y0+k[1],cz+R*q]);let nx=tang[i][0]*c,nz=tang[i][0]*q;if(rib){const e=.02,g=x=>1+rib.amp*fade*(Math.abs(Math.cos(x*rib.n/2))**(rib.pow||1)-.5),dr=(g(t+e)-g(t-e))/(2*e);nx+=q*dr*tang[i][0];nz-=c*dr*tang[i][0];}nr_.push(v3.norm([nx,tang[i][1],nz]));uv.push([-t*rm/mat.su,ln[i]/mat.sv]);}}
   for(let j=0;j<s;j++)for(let i=0;i+1<nr;i++){const o=j*nr+i,p=o+nr;if(pr[i][0]>1e-5)idx.push(o,p,o+1);if(pr[i+1][0]>1e-5)idx.push(p,p+1,o+1);}}
  return this.mesh(pts,idx,nr_,mat,{uv,ao});}
 cyl(cx,cz,y0,y1,r,mat,o={}){this.lathe(cx,cz,y0,[[o.r0??r,0],[r,y1-y0]],mat,{seg:o.seg||12,smooth:true,...o});if(o.top!==false)this.lathe(cx,cz,y1,[[r,0],[0,.001]],mat,{seg:o.seg||12,smooth:false});return this;}
 ball(cx,cy,cz,r,mat,seg=12,sy=1){const k=this.lod?4:6,p=[];for(let i=0;i<=k;i++){const a=-Math.PI/2+i/k*Math.PI;p.push([Math.max(0,r*Math.cos(a)),r*sy*Math.sin(a)]);}return this.lathe(cx,cz,cy,p,mat,{seg});}
 /** tube along 3D points */
 tube(pts,r,mat,seg=6){const s=this.lod?4:seg,P=[],Nn=[],idx=[];for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],d=v3.norm(v3.sub(b,a)),h=Math.abs(d[1])>.95?[1,0,0]:[0,1,0],x=v3.norm(v3.cross(h,d)),y=v3.cross(d,x);for(let j=0;j<=s;j++){const t=j/s*Math.PI*2,n=v3.add(v3.mul(x,Math.cos(t)),v3.mul(y,Math.sin(t)));P.push(v3.add(pts[i],v3.mul(n,Array.isArray(r)?r[i]:r)));Nn.push(n);}}for(let i=0;i+1<pts.length;i++)for(let j=0;j<s;j++){const o=i*(s+1)+j,q=o+s+1;idx.push(o,o+1,q,q,o+1,q+1);}return this.mesh(P,idx,Nn,mat);}
 static DOME={hemi:[[1,0],[.985,.17],[.94,.34],[.866,.5],[.766,.643],[.643,.766],[.5,.866],[.342,.94],[.174,.985],[0,1]],
  persian:[[.97,0],[1,.10],[1.01,.2],[.995,.32],[.95,.44],[.87,.56],[.76,.67],[.62,.77],[.46,.86],[.29,.93],[.13,.975],[0,1]],
  onion:[[.86,0],[.97,.08],[1.03,.18],[1.05,.28],[1.02,.39],[.94,.50],[.81,.60],[.64,.70],[.45,.79],[.27,.87],[.12,.94],[0,1]],
  cap:[[1,0],[.95,.22],[.86,.42],[.73,.6],[.57,.76],[.38,.89],[.19,.97],[0,1]]};
 dome(cx,cz,y,r,h,mat,{type='hemi',seg=32,rib=null,ao=1}={}){return this.lathe(cx,cz,y,Kit.DOME[type].map(p=>[p[0]*r,p[1]*h]),mat,{seg,rib,ao});}
 finial(cx,cz,y,h,mat){if(this.lod>1)return this.lathe(cx,cz,y,[[h*.05,0],[0,h]],mat,{seg:8});return this.lathe(cx,cz,y,[[h*.10,0],[h*.05,h*.06],[h*.11,h*.14],[h*.05,h*.22],[h*.035,h*.32],[h*.075,h*.39],[h*.03,h*.46],[h*.022,h*.6],[h*.045,h*.66],[h*.015,h*.72],[0,h]],mat,{seg:10});}
 column(cx,cz,y0,y1,r,mat,{cap='doric',seg=16,base=true,sq=1,flute=0,capMat,e=.86}={}){const H=y1-y0,c=capMat||mat,bh=base?Math.min(r*.9,H*.08):0,ch=cap==='none'?0:cap==='corinth'?r*2.1:cap==='tajik'?r*2.6:r*.9;
  if(this.lod>1){this.box(cx-r*.8,y0,cz-r*.8,cx+r*.8,y1,cz+r*.8,mat,{faces:'fblr'});return this;}
  if(base){this.box(cx-r*1.35,y0,cz-r*1.35,cx+r*1.35,y0+bh*.45,cz+r*1.35,c);this.lathe(cx,cz,y0+bh*.45,[[r*1.3,0],[r*1.34,bh*.2],[r*1.2,bh*.38],[r,bh*.55]],c,{seg});}
  this.lathe(cx,cz,y0+bh,[[r,0],[r*.995,(H-bh-ch)*.35],[r*e,H-bh-ch]],mat,{seg,rib:flute&&!this.lod?{n:flute,amp:.07,pow:.6}:null});
  const y=y1-ch,re=r*e;if(cap==='doric'){this.lathe(cx,cz,y,[[re,0],[re*1.08,ch*.1],[re*1.02,ch*.2],[re*1.35,ch*.6]],c,{seg});this.box(cx-re*1.45,y+ch*.6,cz-re*1.45,cx+re*1.45,y1,cz+re*1.45,c,{faces:'fblrtd'});}
  else if(cap==='corinth'){if(this.lod){this.lathe(cx,cz,y,[[re,0],[re*1.1,ch*.4],[re*1.55,ch*.84]],c,{seg:8});}else{this.lathe(cx,cz,y,[[re,0],[re*1.02,ch*.5],[re*1.25,ch*.86]],c,{seg});for(const[n,h0,h1,o,a0]of[[8,0,.42,1.42,0],[8,.2,.68,1.5,Math.PI/8],[4,.5,.88,1.95,Math.PI/4]])for(let i=0;i<n;i++){const a=a0+i/n*Math.PI*2,w=Math.PI/n*.82,P=(t,R,h)=>[cx+Math.cos(t)*re*R,y+ch*h,cz+Math.sin(t)*re*R];const A=P(a+w,1.04,h0),B=P(a-w,1.04,h0),C=P(a-w*.8,1.16,(h0+h1)/2),D=P(a+w*.8,1.16,(h0+h1)/2),E=P(a-w*.35,o,h1),F=P(a+w*.35,o,h1),G=P(a,o*1.03,h1-.1);this.quad(A,B,C,D,c);this.quad(D,C,E,F,c);this.tri(F,E,G,c);}}this.box(cx-re*1.5,y+ch*.86,cz-re*1.5,cx+re*1.5,y1,cz+re*1.5,c,{faces:'fblrtd'});}
  else if(cap==='tajik'){this.lathe(cx,cz,y,[[re,0],[re*.72,ch*.06],[re*.7,ch*.12],[re*1.25,ch*.3],[re*1.05,ch*.45],[re*1.5,ch*.62],[re*1.35,ch*.72],[re*1.75,ch*.9]],c,{seg:8,smooth:false});this.box(cx-re*1.8,y+ch*.9,cz-re*1.8,cx+re*1.8,y1,cz+re*1.8,c,{faces:'fblrtd'});}return this;}
 /** straight flight, climbs towards -z: front edge at z0, top at z0-n*run */
 stairs(x0,x1,z0,y0,y1,mat,{run=.34,n,sides=true,side}={}){const k=n||Math.max(1,Math.round((y1-y0)/.15)),h=(y1-y0)/k,sm=side||mat;if(this.lod>1){this.quad([x0,y0,z0],[x1,y0,z0],[x1,y1,z0-k*run],[x0,y1,z0-k*run],mat);}else for(let i=0;i<k;i++){const z=z0-i*run,y=y0+i*h;this.quad([x0,y,z],[x1,y,z],[x1,y+h,z],[x0,y+h,z],mat,{ao:[.7,.7,1,1]});this.quad([x0,y+h,z],[x1,y+h,z],[x1,y+h,z-run],[x0,y+h,z-run],mat,{ao:[1,1,.8,.8]});}
  const z1=z0-k*run;if(sides){const pr=[[z0,y0-.5],[z0,y0],[z1,y1],[z1,y0-.5]];for(const[x,s]of[[x0,-1],[x1,1]])this.mesh(pr.map(p=>[x,p[1],p[0]]),s>0?[0,2,1,0,3,2]:[0,1,2,0,2,3],[s,0,0],sm);}
  this.ramp([[x0,z0],[x1,z0],[x1,z1],[x0,z1]],y0,y1);return z1;}
 balustrade(path,y,h,mat,{closed=false,step=.34,r=.075}={}){const p=closed?[...path,path[0]]:path;for(let i=0;i+1<p.length;i++){const a=p[i],b=p[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.05)continue;const ry=-Math.atan2(b[1]-a[1],b[0]-a[0]);this.at(a[0],y,a[1],ry,()=>{this.box(0,0,-.11,L,h*.16,.11,mat);this.box(0,h*.84,-.13,L,h,.13,mat,{faces:'fblrtd'});if(this.lod===0){const n=Math.max(1,Math.round(L/step));for(let k=0;k<n;k++){const x=(k+.5)*L/n;const A=[h*.16,h*.38,h*.84],R=[r*.7,r*1.25,r*.5];for(let j=0;j<2;j++){const c0=R[j],c1=R[j+1];for(const[sx,sz]of[[0,1],[1,0],[0,-1],[-1,0]]){const tx=-sz,tz=sx,q=(s,c,yy)=>[x+sx*c-tx*s*c,yy,sz*c-tz*s*c];this.quad(q(-1,c0,A[j]),q(1,c0,A[j]),q(1,c1,A[j+1]),q(-1,c1,A[j+1]),mat);}}}}else this.box(0,h*.16,-.05,L,h*.84,.05,mat,{faces:'fb',q:{ao:.75}});
   });}const posts=closed?p.slice(0,-1):p;if(this.lod<2)for(const q of posts)this.box(q[0]-.19,y,q[1]-.19,q[0]+.19,y+h*1.08,q[1]+.19,mat);return this;}
 /** metal railing */
 rail(path,y,h,mat,{step=.14,closed=false}={}){const p=closed?[...path,path[0]]:path;for(let i=0;i+1<p.length;i++){const a=p[i],b=p[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.05)continue;this.at(a[0],y,a[1],-Math.atan2(b[1]-a[1],b[0]-a[0]),()=>{this.box(0,h-.05,-.03,L,h,.03,mat,{faces:'fblrt'});this.box(0,.08,-.02,L,.12,.02,mat,{faces:'fbt'});if(!this.lod){const n=Math.ceil(L/step);for(let k=0;k<=n;k++){const x=k*L/n;this.box(x-.012,.1,-.012,x+.012,h-.05,.012,mat,{faces:'fblr'});}}});}return this;}
 /** extruded letters; text stands on y, centred on x, facing +z */
 text(str,x,y,z,h,mat,{font='sans',depth=.12,align=.5,gap=0,side}={}){const F=GLYPH[font],s=h/F.cap;let w=0;const G=[...str].map(c=>{const g=F.g[c]||F.g[' '];const o=w;w+=(g.a+gap)*s;return[g,o];});for(const[g,o]of G)for(const c of g.c||[]){const X=x-w*align+o,mp=p=>p.map(q=>[X+q[0]*s,y+q[1]*s]),out=mp(c[0]),hol=c.slice(1).map(mp),f={o:[0,0,z],u:[1,0,0],n:[0,0,1]};this.face(f,out,hol,mat,0);if(this.lod===0&&depth)for(const q of[out,...hol]){const ring=q===out?(ShapeUtils.area(q.map(p=>new Vector2(...p)))<0?[...q].reverse():q):(ShapeUtils.area(q.map(p=>new Vector2(...p)))>0?[...q].reverse():q);for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];this.quad([b[0],b[1],z],[a[0],a[1],z],[a[0],a[1],z-depth],[b[0],b[1],z-depth],side||mat,{ao:.75});}}}return w;}
 // ---- gameplay shapes, all in the frame of the building
 _w2(p){return p.map(q=>{const t=this.tp([q[0],0,q[1]]);return[+t[0].toFixed(3),+t[2].toFixed(3)];});}
 solid(poly,y0=0,y1=30){const a=this.tp([0,y0,0])[1],b=this.tp([0,y1,0])[1];this.solids.push({p:ccw(this._w2(poly)),y0:+Math.min(a,b).toFixed(2),y1:+Math.max(a,b).toFixed(2)});return this;}
 plat(poly,y){this.plats.push({p:ccw(this._w2(poly)),y:+this.tp([0,y,0])[1].toFixed(3)});return this;}
 ramp(q,y0,y1){const a=this.tp([0,y0,0])[1],b=this.tp([0,y1,0])[1];this.ramps.push({p:this._w2(q),y0:+a.toFixed(3),y1:+b.toFixed(3)});return this;}
 podium(poly,y0,y1,side,top,o={}){this.prism(poly,y0,y1,side,top,o);this.plat(poly,y1);return this;}
 tree(x,z,t='plane',h=9,r=3.4){const p=this.tp([x,0,z]);this.trees.push([+p[0].toFixed(2),+p[2].toFixed(2),t,+h.toFixed(2),+r.toFixed(2)]);return this;}
 prop(name,x,y,z,ry=0){const p=this.tp([x,y,z]),d=this.tn([Math.sin(ry),0,Math.cos(ry)]);this.props.push([name,+p[0].toFixed(3),+p[1].toFixed(3),+p[2].toFixed(3),+Math.atan2(d[0],d[2]).toFixed(4)]);return this;}
}
