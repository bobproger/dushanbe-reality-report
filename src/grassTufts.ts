/**
 * Stage 34 near-camera lawn. Real blade triangles (no alpha test, no overdraw-heavy cards) grown only on visible lawn
 * triangles in a small disc around the camera: one draw call, cells outside the view frustum are not submitted,
 * blades shrink into the ground scan with distance, so there is no pop-in. Blade colour samples the same scan as the
 * lawn underneath. Density is decorative. Stage 35: every patch is tested on its own (view, range), and `lod` straightens the bent blades
 * between 3.6 and 5.2 m until one triangle replaces three, so the change of geometry is invisible. Not built for LOW; ?grass3d=0 removes it.
 */
import * as T from 'three';
import {WalkCollision} from './motion33';
type Tri=Float32Array; // x0 y0 z0 x1 y1 z1 x2 y2 z2
const CELL=3,PER=5,STEP=CELL/PER,HASH=6;
const key=(i:number,j:number)=>(i+4096)*8192+j+4096;
const rand=(s:number)=>()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
/** Clumped blades: every third is bent (3 triangles), the rest are single tapered triangles. */
function bladePatch(blades:number,lod:boolean){const r=rand(77),F:number[]=[],M:number[]=[],P:number[]=[],C:number[]=[],N:number[]=[],I:number[]=[],cols=Math.ceil(Math.sqrt(blades/3)),rows=Math.ceil(blades/3/cols);
 for(let k=0;k<blades;k++){const q=Math.floor(k/3),bent=k%3===0,jx=(q%cols+.5+(Math.sin(q*12.9)*.5))/cols-.5,jz=(Math.floor(q/cols)+.5+(Math.sin(q*78.2)*.5))/rows-.5,gx=(jx+(r()-.5)*.26)*STEP*1.06,gz=(jz+(r()-.5)*.26)*STEP*1.06,a=r()*Math.PI*2,c=Math.cos(a),s=Math.sin(a),h=(bent?.075:.05)+.055*r(),w=.0065+.005*r(),lean=(.35+1.1*r())*h,t=.80+.45*r(),dry=r()<.1?1:0,b=P.length/3;
  const put=(side:number,y:number,l:number,lum:number,mw=0,ml=0)=>{M.push(lod?c*side*w*mw-s*ml:0,lod?s*side*w*mw+c*ml:0);P.push(gx+c*side*w-s*l,y,gz+s*side*w+c*l);C.push(t*lum*(1+.35*dry),t*lum*(1+.06*dry),t*lum*(1-.15*dry));N.push(-s*.16+c*side*.14,1,c*.16+s*side*.14);};
  const g=bent?.3:0;put(-1,-.012,0,.5,g);put(1,-.012,0,.5,g);if(bent){/* far shape: straight, 1.3 times wider foot */const t=(h*.6+.012)/(h+.012),q=1.3*(1-t)/.85-1,l=lean*(t-.32);put(-.85,h*.6,lean*.32,1.12,q,l);put(.85,h*.6,lean*.32,1.12,q,l);}put(0,h,lean,1.62);if(bent)I.push(b,b+1,b+2,b+2,b+1,b+3,b+2,b+3,b+4);else I.push(b,b+1,b+2);F.push(b,b+1,bent?b+4:b+2);}
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('uv',new T.Float32BufferAttribute(M,2));g.setIndex(I);const far=new T.InstancedBufferGeometry();for(const[k,v]of Object.entries(g.attributes))far.setAttribute(k,v);far.setIndex(F);return{g,far};}
/** Keeps only near-horizontal surface triangles, hashed on a coarse grid. */
class Surface{private cells=new Map<number,Tri[]>();count=0;
 add(mesh:T.Mesh,materialIndexOk:(m:T.Material)=>boolean){const g=mesh.geometry,p=g.getAttribute('position');if(!p||Array.isArray(mesh.material)||!materialIndexOk(mesh.material))return;mesh.updateWorldMatrix(true,false);const ix=g.index,n=ix?ix.count:p.count,v=new T.Vector3(),identity=mesh.matrixWorld.equals(new T.Matrix4());
  for(let i=0;i+2<n;i+=3){const t=new Float32Array(9);for(let k=0;k<3;k++){v.fromBufferAttribute(p,ix?ix.getX(i+k):i+k);if(!identity)v.applyMatrix4(mesh.matrixWorld);t[k*3]=v.x;t[k*3+1]=v.y;t[k*3+2]=v.z;}
   const ax=t[3]-t[0],az=t[5]-t[2],bx=t[6]-t[0],bz=t[8]-t[2],area=Math.abs(ax*bz-az*bx),ay=t[4]-t[1],by=t[7]-t[1],len=Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx);if(area<1e-6||area<.45*len)continue;this.count++;
   const i0=Math.floor(Math.min(t[0],t[3],t[6])/HASH),i1=Math.floor(Math.max(t[0],t[3],t[6])/HASH),j0=Math.floor(Math.min(t[2],t[5],t[8])/HASH),j1=Math.floor(Math.max(t[2],t[5],t[8])/HASH);for(let a=i0;a<=i1;a++)for(let b=j0;b<=j1;b++){const k=key(a,b),l=this.cells.get(k);if(l)l.push(t);else this.cells.set(k,[t]);}}}
 /** Highest surface point at x,z: writes height and slope to out. */
 top(x:number,z:number,out:number[]){let best=-Infinity;for(const t of this.cells.get(key(Math.floor(x/HASH),Math.floor(z/HASH)))||[]){const ax=t[3]-t[0],az=t[5]-t[2],bx=t[6]-t[0],bz=t[8]-t[2],d=ax*bz-az*bx,px=x-t[0],pz=z-t[2],u=(px*bz-pz*bx)/d,v=(ax*pz-az*px)/d;if(u<-1e-4||v<-1e-4||u+v>1.0001)continue;const ay=t[4]-t[1],by=t[7]-t[1],y=t[1]+u*ay+v*by;if(y>best){best=y;out[0]=y;out[1]=(ay*bz-by*az)/d;out[2]=(by*ax-ay*bx)/d;}}return best;}
}
export type GrassOptions={groups:T.Object3D[],grass:T.MeshStandardMaterial,radius:number,blades:number,obstacles:ConstructorParameters<typeof WalkCollision>[0],trees:ConstructorParameters<typeof WalkCollision>[1],shadows:boolean,wind:boolean,lod:boolean,decorate:(m:T.MeshStandardMaterial)=>void};
export class GrassTufts{
 readonly mesh=new T.Group();readonly material:T.MeshStandardMaterial;readonly metrics={lawnTriangles:0,blockerTriangles:0,cachedCells:0,patches:0,triangles:0,buildMs:0};
 private lawn=new Surface();private block=new Surface();private walk:WalkCollision;private cache=new Map<number,Float32Array>();private sets:{mesh:T.Mesh,geo:T.InstancedBufferGeometry,tuft:T.InstancedBufferAttribute,slope:T.InstancedBufferAttribute,n:number}[]=[];private seen=new T.Vector3(1e9,0,0);private look=new T.Quaternion();private lens=0;private uRange={value:new T.Vector4()};private uTime={value:0};private cap:number;
 constructor(private o:GrassOptions){const t0=performance.now();
  for(const g of o.groups)g.traverse(x=>{if(!(x instanceof T.Mesh)||x instanceof T.InstancedMesh)return;this.lawn.add(x,m=>m===o.grass);this.block.add(x,m=>m!==o.grass&&!m.transparent);});
  this.walk=new WalkCollision(o.obstacles,o.trees);const{g,far}=bladePatch(o.blades,o.lod);this.cap=Math.ceil(Math.PI*((o.radius+STEP*2)/STEP)**2);
  const m=this.material=new T.MeshStandardMaterial({color:o.grass.color,map:o.grass.map,roughness:1,metalness:0,side:T.DoubleSide,vertexColors:true,envMapIntensity:o.grass.envMapIntensity});m.name='stage34-grass-blades';const tile=(o.grass.userData.tile||2).toFixed(4);
  o.decorate(m);const previous=m.onBeforeCompile.bind(m),priorKey=m.customProgramCacheKey();
  m.onBeforeCompile=(sh,r)=>{previous(sh,r);sh.uniforms.uGrassRange=this.uRange;sh.uniforms.uGrassTime=this.uTime;
   sh.vertexShader='attribute vec4 aTuft;attribute vec2 aSlope;uniform vec4 uGrassRange;uniform float uGrassTime;\n'+sh.vertexShader.replace('#include <begin_vertex>',`float gs=sin(aTuft.w),gc=cos(aTuft.w);float gd=distance(aTuft.xyz,uGrassRange.xyz);vec2 gq=position.xz+uv*smoothstep(3.6,5.2,gd);vec3 gp=vec3(gc*gq.x-gs*gq.y,position.y,gs*gq.x+gc*gq.y);
 gp.y*=1.-smoothstep(uGrassRange.w*.45,uGrassRange.w,gd);
 ${o.wind?'gp.x+=sin(uGrassTime*1.9+aTuft.x*1.3+aTuft.z*.7)*max(0.,gp.y)*.16;':''}
 vec3 transformed=aTuft.xyz+gp;transformed.y+=dot(aSlope,gp.xz);
 vMapUv=transformed.xz/${tile};`).replace('#include <beginnormal_vertex>',`float ns=sin(aTuft.w),nc=cos(aTuft.w);vec3 objectNormal=normalize(vec3(nc*normal.x-ns*normal.z-aSlope.x,normal.y,ns*normal.x+nc*normal.z-aSlope.y));`);
   sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0')).replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n reflectedLight.indirectSpecular*=.15;reflectedLight.directSpecular*=.3;');};
  m.customProgramCacheKey=()=>priorKey+':stage35-grass:'+o.wind+tile;
  this.mesh.name='near-lawn-blades';for(const geo of o.lod?[g,far]:[g]){const tuft=new T.InstancedBufferAttribute(new Float32Array(this.cap*4),4).setUsage(T.DynamicDrawUsage),slope=new T.InstancedBufferAttribute(new Float32Array(this.cap*2),2).setUsage(T.DynamicDrawUsage);geo.setAttribute('aTuft',tuft);geo.setAttribute('aSlope',slope);geo.instanceCount=0;const mesh=new T.Mesh(geo,m);mesh.name='near-lawn-blades-'+(geo===g?'near':'far');mesh.frustumCulled=false;mesh.receiveShadow=o.shadows;mesh.raycast=()=>{};mesh.visible=false;this.mesh.add(mesh);this.sets.push({mesh,geo,tuft,slope,n:0});}
  Object.assign(this.metrics,{lawnTriangles:this.lawn.count,blockerTriangles:this.block.count,buildMs:performance.now()-t0});}
 private cell(i:number,j:number){const k=key(i,j);let c=this.cache.get(k);if(c)return c;const out:number[]=[],r=rand(k),s=[0,0,0],q=[0,0,0],H=STEP*.5;
  for(let a=0;a<PER;a++)for(let b=0;b<PER;b++){const x=(i+(a+.5+(r()-.5)*.35)/PER)*CELL,z=(j+(b+.5+(r()-.5)*.35)/PER)*CELL,rot=Math.floor(r()*4)*Math.PI/2+(r()-.5)*.5;if(!Number.isFinite(this.lawn.top(x,z,s)))continue;const y=s[0],sx=s[1],sz=s[2];let ok=this.block.top(x,z,q)<y+.004;
   // Raised paving hides blades that lean under its edge; next to flush paving or open terrain the patch is dropped.
   for(const [dx,dz] of [[-H,-H],[H,-H],[-H,H],[H,H]]){if(!ok)break;const l=this.lawn.top(x+dx,z+dz,q),b=this.block.top(x+dx,z+dz,q);ok=b>y+.10||l>=b-.004&&Math.abs(l-y)<.35;}
   if(ok&&!this.walk.blocked(x,z,.12))out.push(x,y,z,rot,sx,sz);}
  c=new Float32Array(out);if(this.cache.size>900)this.cache.clear();this.cache.set(k,c);this.metrics.cachedCells=this.cache.size;return c;}
 private sphere=new T.Sphere(new T.Vector3(),CELL*.75+.3);
 update(camera:T.PerspectiveCamera,frustum:T.Frustum,time:number){const p=camera.position,R=this.o.radius;this.uRange.value.set(p.x,p.y,p.z,R);this.uTime.value=time;
  // the margins below cover 12 cm of movement and one degree of rotation, so a calm camera uploads nothing
  if(p.distanceToSquared(this.seen)<.0144&&Math.abs(this.look.dot(camera.quaternion))>.99996&&this.lens===camera.projectionMatrix.elements[0])return;this.seen.copy(p);this.look.copy(camera.quaternion);this.lens=camera.projectionMatrix.elements[0];
  const ci=Math.floor(p.x/CELL),cj=Math.floor(p.z/CELL),n=Math.ceil(R/CELL),reach=(R+.12)**2,near=this.o.lod?5.32**2:Infinity,F=frustum.planes,[full,far]=this.sets;for(const s of this.sets)s.n=0;
  for(let i=ci-n;i<=ci+n;i++)for(let j=cj-n;j<=cj+n;j++){const x=(i+.5)*CELL,z=(j+.5)*CELL;if(Math.hypot(x-p.x,z-p.z)>R+CELL*.72)continue;const c=this.cell(i,j);if(!c.length||p.y-c[1]>R+1)continue;this.sphere.center.set(x,c[1],z);if(!frustum.intersectsSphere(this.sphere))continue;
   for(let k=0;k<c.length;k+=6){const a=c[k],b=c[k+1],d=c[k+2],q=(a-p.x)**2+(b-p.y)**2+(d-p.z)**2;if(q>reach)continue;let out=false;for(let f=0;f<5;f++){const e=F[f],v=e.normal;if(v.x*a+v.y*(b+.05)+v.z*d+e.constant<-.95){out=true;break;}}if(out)continue;
    const s=q<near?full:far,o=s.n;if(o>=this.cap)continue;s.n++;const A=s.tuft.array as Float32Array,S=s.slope.array as Float32Array;A[o*4]=a;A[o*4+1]=b;A[o*4+2]=d;A[o*4+3]=c[k+3];S[o*2]=c[k+4];S[o*2+1]=c[k+5];}}
  let patches=0,triangles=0;for(const s of this.sets){s.geo.instanceCount=s.n;s.mesh.visible=s.n>0;patches+=s.n;triangles+=s.n*s.geo.index!.count/3;if(s.n)for(const [a,w] of [[s.tuft,4],[s.slope,2]] as const){a.clearUpdateRanges();a.addUpdateRange(0,s.n*w);a.needsUpdate=true;}}this.metrics.patches=patches;this.metrics.triangles=triangles;}
}
