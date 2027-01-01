/**
 * Stage 35 software occlusion culling (the approach of UE "software occlusion" / Frostbite on phones).
 * Simplified solids that lie INSIDE real opaque buildings (public/geo/occluders_stage35.json) are rasterised on the CPU into a small
 * inverse-depth buffer, then every object, cluster or plant is tested against a min-pyramid of it. Several buildings together can hide
 * something (occluder fusion), no GPU read-back and no latency. All steps round to the visible side: silhouettes shrink by half a
 * pixel, depth uses the farthest value inside a pixel, targets use their bounding volume.
 */
import * as T from 'three';
const NEAR=.85,MIN_PX=2.5;
type Level={w:number,h:number,d:Float32Array};
export class RasterOcclusion{
 readonly count:number;ready=false;keep:Record<string,number[][]>={};enabled=true;
 metrics={occluders:0,drawn:0,tests:0,hidden:0,ms:0};
 private c:Float32Array;private levels:Level[]=[];private w=0;private h=0;
 private px=0;private py=0;private pz=0;private r=new T.Vector3();private u=new T.Vector3();private f=new T.Vector3();private tx=1;private ty=1;
 private pts=new Float64Array(64);private hull=new Int32Array(64);private order:number[]=[];private cam=new Float64Array(24);
 /** boxes: centre xyz, half extents (local x, y, local z), cos and sin of the yaw; eight numbers each */
 constructor(boxes:ArrayLike<number>,private owner:ArrayLike<number>=[],private width=192){this.c=Float32Array.from(boxes);this.count=this.c.length>>3;this.metrics.occluders=this.count;}
 private resize(aspect:number){const w=this.width,h=Math.max(24,Math.round(w/aspect));if(this.w===w&&this.h===h)return;this.w=w;this.h=h;this.levels=[];for(let a=w,b=h;;a=(a+1)>>1,b=(b+1)>>1){this.levels.push({w:a,h:b,d:new Float32Array(a*b)});if(a<=4&&b<=4)break;}}
 begin(camera:T.PerspectiveCamera){
  this.ready=false;if(!this.enabled||!this.count)return;const t0=performance.now(),e=camera.matrixWorld.elements,m=this.metrics;m.drawn=m.tests=m.hidden=0;this.resize(camera.aspect);
  this.px=e[12];this.py=e[13];this.pz=e[14];this.r.set(e[0],e[1],e[2]).normalize();this.u.set(e[4],e[5],e[6]).normalize();this.f.set(-e[8],-e[9],-e[10]).normalize();this.ty=Math.tan(camera.fov*Math.PI/360)/camera.zoom;this.tx=this.ty*camera.aspect;
  const buf=this.levels[0].d;buf.fill(0);const inside=this.inside(),rooms=this.rooms();for(let i=0;i<this.count;i++){const o=this.owner[i];if(o!==inside&&!rooms?.has(o)||o===undefined)this.draw(i,buf);}
  for(let l=1;l<this.levels.length;l++){const a=this.levels[l-1],b=this.levels[l];for(let y=0;y<b.h;y++){const y0=2*y,y1=Math.min(a.h-1,y0+1);for(let x=0;x<b.w;x++){const x0=2*x,x1=Math.min(a.w-1,x0+1);b.d[y*b.w+x]=Math.min(a.d[y0*a.w+x0],a.d[y0*a.w+x1],a.d[y1*a.w+x0],a.d[y1*a.w+x1]);}}}
  this.ready=true;m.ms=performance.now()-t0;
 }
 /** Building around the camera (fly-through, photo mode) or -1. Its shell is hollow, so none of its solids may hide anything then. Solids start
  * at least half a metre behind the facade: a one metre margin does not reach a camera that merely stands next to the wall. */
 /** Footprints of the modelled buildings: a camera under the roof of a hollow model sees its walls from behind, so that building hides nothing. */
 setFootprints(polys:ArrayLike<number>[][]){this.prints=[];for(const p of polys){const owners=new Set<number>();let top=-Infinity;for(let i=0;i<this.count;i++){const c=this.c,o=i*8;if(within(p,c[o],c[o+2])){owners.add(this.owner[i]);top=Math.max(top,c[o+1]+c[o+4]);}}if(owners.size)this.prints.push({p,owners,top:top+1});}}
 private prints:{p:ArrayLike<number>[],owners:Set<number>,top:number}[]=[];
 private rooms():Set<number>|null{let r:Set<number>|null=null;for(const f of this.prints)if(this.py<f.top&&within(f.p,this.px,this.pz))r=r?new Set([...r,...f.owners]):f.owners;return r;}
 inside(x=this.px,y=this.py,z=this.pz,m=1){const c=this.c;for(let i=0;i<this.count;i++){const o=i*8,a=x-c[o],b=z-c[o+2];if(Math.abs(y-c[o+1])<c[o+4]+2&&Math.abs(a*c[o+6]+b*c[o+7])<c[o+3]+m&&Math.abs(b*c[o+6]-a*c[o+7])<c[o+5]+m)return this.owner[i]??-1;}return -1;}
 private draw(i:number,buf:Float32Array){
  const o=i*8,c=this.c,cx=c[o]-this.px,cy=c[o+1]-this.py,cz=c[o+2]-this.pz,hx=c[o+3],hy=c[o+4],hz=c[o+5],cs=c[o+6],sn=c[o+7],{r,u,f,tx,ty,cam,w,h}=this;
  const R=Math.hypot(hx,hy,hz),zc=cx*f.x+cy*f.y+cz*f.z;if(zc+R<NEAR)return;const d=Math.max(NEAR,zc-R);if(R/d/this.ty*h<MIN_PX)return;
  const xc=cx*r.x+cy*r.y+cz*r.z,yc=cx*u.x+cy*u.y+cz*u.z;if(Math.abs(xc)-R>Math.max(0,zc+R)*tx||Math.abs(yc)-R>Math.max(0,zc+R)*ty)return;
  // camera inside the solid: never an occluder
  const lx=-(cx*cs+cz*sn),lz=-(-cx*sn+cz*cs);if(Math.abs(lx)<hx+.1&&Math.abs(cy)<hy+.1&&Math.abs(lz)<hz+.1)return;
  // corners in view space; local axes: X=(cs,0,sn) Z=(-sn,0,cs)
  const ax=hx*(cs*r.x+sn*r.z),ay=hx*(cs*u.x+sn*u.z),az=hx*(cs*f.x+sn*f.z),bx=hy*r.y,by=hy*u.y,bz=hy*f.y,ex=hz*(-sn*r.x+cs*r.z),ey=hz*(-sn*u.x+cs*u.z),ez=hz*(-sn*f.x+cs*f.z);
  for(let k=0;k<8;k++){const p=k&1?1:-1,q=k&2?1:-1,s=k&4?1:-1;cam[k*3]=xc+p*ax+q*bx+s*ex;cam[k*3+1]=yc+p*ay+q*by+s*ey;cam[k*3+2]=zc+p*az+q*bz+s*ez;}
  const pts=this.pts;let n=0;const add=(x:number,y:number,z:number)=>{pts[n++]=(x/(z*tx)*.5+.5)*w;pts[n++]=(y/(z*ty)*.5+.5)*h;};
  for(let k=0;k<8;k++)if(cam[k*3+2]>=NEAR)add(cam[k*3],cam[k*3+1],cam[k*3+2]);
  for(let k=0;k<8;k++)for(let b=1;b<8;b<<=1)if(!(k&b)){const q=k|b,z0=cam[k*3+2],z1=cam[q*3+2];if((z0<NEAR)!==(z1<NEAR)){const t=(NEAR-z0)/(z1-z0);add(cam[k*3]+(cam[q*3]-cam[k*3])*t,cam[k*3+1]+(cam[q*3+1]-cam[k*3+1])*t,NEAR);}}
  n>>=1;if(n<3)return;
  // convex hull (monotone chain)
  const ord=this.order;ord.length=n;for(let k=0;k<n;k++)ord[k]=k;ord.sort((a,b)=>pts[2*a]-pts[2*b]||pts[2*a+1]-pts[2*b+1]);const H=this.hull;let m=0;const cr=(a:number,b:number,q:number)=>(pts[2*b]-pts[2*a])*(pts[2*q+1]-pts[2*a+1])-(pts[2*b+1]-pts[2*a+1])*(pts[2*q]-pts[2*a]);
  for(let k=0;k<n;k++){while(m>=2&&cr(H[m-2],H[m-1],ord[k])<=1e-9)m--;H[m++]=ord[k];}for(let k=n-2,t=m+1;k>=0;k--){while(m>=t&&cr(H[m-2],H[m-1],ord[k])<=1e-9)m--;H[m++]=ord[k];}m--;if(m<3)return;
  // inverse depth of the (up to three) faces towards the camera: iz = A*x + B*y + C in pixels
  const A=[0,0,0],B=[0,0,0],C=[0,0,0];let planes=0;const face=(nx:number,ny:number,nz:number,D:number)=>{if(D>=-1e-4)return;const nf=nx*f.x+ny*f.y+nz*f.z,nr=(nx*r.x+ny*r.y+nz*r.z)*tx,nu=(nx*u.x+ny*u.y+nz*u.z)*ty;const a=nr*2/w/D,b=nu*2/h/D;A[planes]=a;B[planes]=b;C[planes]=(nf-nr-nu)/D-(Math.abs(a)+Math.abs(b))*.5;planes++;};
  const px=cx*cs+cz*sn,pz=-cx*sn+cz*cs;face(cs,0,sn,px+hx);face(-cs,0,-sn,hx-px);face(0,1,0,cy+hy);face(0,-1,0,hy-cy);face(-sn,0,cs,pz+hz);face(sn,0,-cs,hz-pz);if(!planes)return;
  let y0=1e9,y1=-1e9;for(let k=0;k<m;k++){const y=pts[2*H[k]+1];if(y<y0)y0=y;if(y>y1)y1=y;}const ya=Math.max(0,Math.ceil(y0)),yb=Math.min(h-1,Math.floor(y1)-1);if(yb<ya)return;this.metrics.drawn++;
  for(let y=ya;y<=yb;y++){let a=0,b=w-1;const yy=y+.5;for(let k=0;k<m;k++){const p=H[k],q=H[(k+1)%m],dx=pts[2*q]-pts[2*p],dy=pts[2*q+1]-pts[2*p+1],shrink=(Math.abs(dx)+Math.abs(dy))*.5;
    // inside: dx*(yy-py) - dy*(x-px) >= shrink
    const rhs=dx*(yy-pts[2*p+1])-shrink;if(Math.abs(dy)<1e-9){if(rhs<0){b=-1;break;}continue;}const x=pts[2*p]+rhs/dy-.5;if(dy>0){if(x<b)b=Math.floor(x);}else if(x>a)a=Math.ceil(x);if(b<a)break;}
   if(b<a)continue;let j=y*w+a;for(let x=a;x<=b;x++,j++){let v=A[0]*(x+.5)+B[0]*yy+C[0];if(planes>1){const q=A[1]*(x+.5)+B[1]*yy+C[1];if(q<v)v=q;if(planes>2){const s=A[2]*(x+.5)+B[2]*yy+C[2];if(s<v)v=s;}}if(v>buf[j])buf[j]=v;}}
 }
 private rect(xc:number,yc:number,zc:number,ex:number,ey:number,ez:number){
  const near=zc-ez-.3;if(near<=NEAR)return false;const far=zc+ez,{tx,ty,w,h}=this;this.metrics.tests++;
  const x0=xc-ex,x1=xc+ex,y0=yc-ey,y1=yc+ey;let a=Math.floor((x0/((x0<0?near:far)*tx)*.5+.5)*w),b=Math.floor((x1/((x1>0?near:far)*tx)*.5+.5)*w),c=Math.floor((y0/((y0<0?near:far)*ty)*.5+.5)*h),d=Math.floor((y1/((y1>0?near:far)*ty)*.5+.5)*h);
  if(b<0||d<0||a>=w||c>=h)return false;if(a<0)a=0;if(c<0)c=0;if(b>=w)b=w-1;if(d>=h)d=h-1;const iz=1/near;let l=0;for(let s=Math.max(b-a,d-c);s>3;s>>=1)l++;if(l>=this.levels.length)l=this.levels.length-1;
  for(let tries=0;;tries++){const L=this.levels[l];let ok=true;for(let y=c>>l;ok&&y<=d>>l;y++)for(let x=a>>l,j=y*L.w+x;x<=b>>l;x++,j++)if(L.d[j]<=iz){ok=false;break;}if(ok){this.metrics.hidden++;return true;}if(!l||tries>1)return false;l--;}
 }
 sphere(x:number,y:number,z:number,R:number){if(!this.ready)return false;x-=this.px;y-=this.py;z-=this.pz;const{r,u,f}=this;return this.rect(x*r.x+y*r.y+z*r.z,x*u.x+y*u.y+z*u.z,x*f.x+y*f.y+z*f.z,R,R,R);}
 /** axis-aligned world box */
 box(x0:number,y0:number,z0:number,x1:number,y1:number,z1:number){if(!this.ready)return false;const x=(x0+x1)*.5-this.px,y=(y0+y1)*.5-this.py,z=(z0+z1)*.5-this.pz,a=(x1-x0)*.5,b=(y1-y0)*.5,c=(z1-z0)*.5,{r,u,f}=this;
  return this.rect(x*r.x+y*r.y+z*r.z,x*u.x+y*u.y+z*u.z,x*f.x+y*f.y+z*f.z,a*Math.abs(r.x)+b*Math.abs(r.y)+c*Math.abs(r.z),a*Math.abs(u.x)+b*Math.abs(u.y)+c*Math.abs(u.z),a*Math.abs(f.x)+b*Math.abs(f.y)+c*Math.abs(f.z));}
 /** debug copy of the finest level */
 snapshot(){return{w:this.w,h:this.h,d:Array.from(this.levels[0]?.d??[])};}
}
const within=(p:ArrayLike<number>[],x:number,z:number)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c;};
export async function loadOccluders(base:string){const r=await fetch(base+'geo/occluders_stage35.json');if(!r.ok)throw Error('occluders '+r.status);const j=await r.json();if(j.schema!=='dusti-occluders-v1'||!Array.isArray(j.boxes)||j.boxes.length%8||j.boxes.some((v:any)=>!Number.isFinite(v)))throw Error('occluder data');if(!Array.isArray(j.owner)||j.owner.length*8!==j.boxes.length)throw Error('occluder owners');const r0=new RasterOcclusion(j.boxes,j.owner);r0.keep=j.keep??{};return r0;}
