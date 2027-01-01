/**
 * Stage9 — independently reconstructed transverse dividers and narrow park jets.
 * These are visual interpretations constrained to the two mapped basins and six
 * 2019 fountain anchors, not surveyed nozzle locations or a claim of current operation.
 * Existing waterY/rimY, terrain, perimeter and all geographic points are unmodified.
 */
import * as T from 'three';
type P=[number,number];
export type ParkBasinRecord={id:number,ring:P[],lengthM:number,widthNorthM:number,widthSouthM:number,anchors:{id:number,xz:P,t:number}[],cells:{fromT:number,toT:number,lengthM:number,centerT:number}[],dividers:{t:number,endpointsXZ:[P,P],widthM:number,topBelowRimM:number}[]};
type Input={feature:ParkBasinRecord,ring:P[],waterY:number,rimY:number,granite:T.MeshStandardMaterial,high:boolean,sprays:boolean};
const lerp=(a:P,b:P,t:number):P=>[T.MathUtils.lerp(a[0],b[0],t),T.MathUtils.lerp(a[1],b[1],t)];
function inside(p:P,r:P[]){let ok=false;for(let i=0,j=r.length-1;i<r.length;j=i++){if((r[i][1]>p[1])!==(r[j][1]>p[1])&&p[0]<(r[j][0]-r[i][0])*(p[1]-r[i][1])/(r[j][1]-r[i][1])+r[i][0])ok=!ok;}return ok;}
function segDist(p:P,a:P,b:P){const dx=b[0]-a[0],dz=b[1]-a[1],t=T.MathUtils.clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz);}
export function createParkBasinDetails({feature,ring,waterY,rimY,granite,high,sprays}:Input){
 const group=new T.Group();group.name='park-twin-basin-detail-'+feature.id;
 // Accept only the known four-point outlines. No automatic retrofit to arbitrary water shapes.
 if(![414135822,414135824].includes(feature.id)||ring.length!==4||feature.ring.length!==4||!ring.every((v,i)=>Math.hypot(v[0]-feature.ring[i][0],v[1]-feature.ring[i][1])<.015))throw Error('Park basin GIS outline mismatch '+feature.id);
 const [a,b,c,d]=ring,L=feature.lengthM;
 const pos:number[]=[],uv:number[]=[];
 function face(v:number[][],du:number,dv:number){const U=[0,du,du,0],V=[0,0,dv,dv];for(const i of [0,1,2,0,2,3]){pos.push(...v[i]);uv.push(U[i]/2.3,V[i]/2.3);}}
 function divider(A:P,B:P,w:number,top:number){
  const dx=B[0]-A[0],dz=B[1]-A[1],len=Math.hypot(dx,dz),nx=-dz/len*w*.5,nz=dx/len*w*.5,ps:P[]=[[A[0]+nx,A[1]+nz],[B[0]+nx,B[1]+nz],[B[0]-nx,B[1]-nz],[A[0]-nx,A[1]-nz]];
  if(!ps.every(p=>inside(p,ring)))throw Error('Divider extends outside basin '+feature.id);
  const y0=waterY-.17;for(let j=0;j<4;j++){const p=ps[j],q=ps[(j+1)%4];face([[p[0],y0,p[1]],[q[0],y0,q[1]],[q[0],top,q[1]],[p[0],top,p[1]]],Math.hypot(q[0]-p[0],q[1]-p[1]),top-y0);}
  face(ps.map(p=>[p[0],top,p[1]]),len,w);
 }
 for(const w of feature.dividers)divider(w.endpointsXZ[0],w.endpointsXZ[1],w.widthM,rimY-w.topBelowRimM);
 const wallGeometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pos,3)).setAttribute('uv',new T.Float32BufferAttribute(uv,2));wallGeometry.computeVertexNormals();
 const wallMaterial=granite.clone();wallMaterial.side=T.DoubleSide;wallMaterial.roughness=.68;wallMaterial.envMapIntensity=.32;wallMaterial.normalScale.multiplyScalar(.65);
 const walls=new T.Mesh(wallGeometry,wallMaterial);walls.name='inferred-low-transverse-granite-dividers';walls.receiveShadow=true;walls.castShadow=false;group.add(walls);
 let seed=feature.id>>>0;function rng(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
 const jets:{x:number,z:number,h:number,r:number,seed:number}[]=[];
 for(const cell of feature.cells){
  const margin=.67/L,lo=cell.fromT+margin,hi=cell.toT-margin;if(hi<=lo)continue;
  const rows=Math.max(1,Math.floor((hi-lo)*L/(high?1.06:1.30))+1);
  const lanes=high?[.14,.32,.5,.68,.86]:[.17,.39,.61,.83];
  for(let j=0;j<rows;j++){const t=rows===1?(lo+hi)*.5:T.MathUtils.lerp(lo,hi,j/(rows-1));for(const u0 of lanes){
   const tt=t+(rng()-.5)*.08/L,u=u0+(rng()-.5)*.022,p=lerp(lerp(a,d,tt),lerp(b,c,tt),u);
   if(!inside(p,ring)||ring.some((v,k)=>segDist(p,v,ring[(k+1)%ring.length])<.62)||feature.dividers.some(w=>segDist(p,w.endpointsXZ[0],w.endpointsXZ[1])<w.widthM*.5+.38))continue;
   // Photo-informed narrow vertical arrays; anchor positions only increase density character mildly.
   const dc=Math.min(...feature.anchors.map(x=>Math.hypot(p[0]-x.xz[0],p[1]-x.xz[1])));
   const h=.91+rng()*.46+Math.max(0,1-dc/4.0)*.17;const r=.82+rng()*.35;jets.push({x:p[0],z:p[1],h,r,seed:rng()*Math.PI*2});
  }}
 }
 const stats={id:feature.id,waterY,rimY,anchors:feature.anchors.length,dividers:feature.dividers.length,cells:feature.cells.length,jets:sprays?jets.length:0,jetCandidates:jets.length,streamTriangles:0,foamTriangles:0,nozzleTriangles:0,partitionTriangles:pos.length/9,points:0,drawCalls:1,minJetHeightM:Math.min(...jets.map(x=>x.h)),maxJetHeightM:Math.max(...jets.map(x=>x.h)),operatingState:'illustrative active water; no live operation claim'};
 const timeUniform={value:0};let sprayMat:T.ShaderMaterial|undefined;
 if(sprays&&jets.length){
  // Low 4-sided / high 6-sided narrow coalescing water columns; no large thick cartoon tubes.
  const streamGeo=new T.LatheGeometry([new T.Vector2(.021,0),new T.Vector2(.027,.12),new T.Vector2(.023,.53),new T.Vector2(.014,.84),new T.Vector2(.004,1)],high?6:4);
  const streamMat=new T.MeshStandardMaterial({color:0xe0eff0,roughness:.33,metalness:.035,emissive:0x657777,emissiveIntensity:.13,transparent:true,opacity:.68,depthWrite:false});
  streamMat.onBeforeCompile=shader=>{shader.uniforms.parkJetTime=timeUniform;shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float parkJetTime;').replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat k=instanceMatrix[3].x*2.3+instanceMatrix[3].z*.77;transformed.y*=1.0+.035*sin(parkJetTime*3.6+k);transformed.x+=.015*position.y*position.y*sin(parkJetTime*2.8+k);\n#endif');};
  streamMat.customProgramCacheKey=()=> 'park-twin-narrow-stream-v1';
  const stream=new T.InstancedMesh(streamGeo,streamMat,jets.length);stream.name='park-narrow-vertical-water-jets';const quat=new T.Quaternion();
  jets.forEach((j,i)=>stream.setMatrixAt(i,new T.Matrix4().compose(new T.Vector3(j.x,waterY+.004,j.z),quat,new T.Vector3(j.r,j.h,j.r))));stream.computeBoundingSphere();stream.boundingSphere!.radius+=.15;stream.frustumCulled=true;group.add(stream);
  stats.streamTriangles=(streamGeo.index!.count/3)*jets.length;stats.drawCalls++;
  // Soft, procedural impact ripples / broken froth at nozzle feet, no photograph assets.
  const N=48,bytes=new Uint8Array(N*N*4);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=(x+.5)/N*2-1,v=(y+.5)/N*2-1,r=Math.hypot(u,v),noise=.37+.63*Math.abs(Math.sin(x*3.71+y*2.87)*Math.cos(x*1.79-y*3.9)),foam=Math.exp(-r*r*8)*noise,rr=Math.exp(-Math.pow((r-.64)*8,2))*.16;const i=(y*N+x)*4;bytes[i]=bytes[i+1]=235;bytes[i+2]=239;bytes[i+3]=Math.round(205*Math.min(1,(foam+rr)*Math.max(0,1-r*.7)));}
  const tex=new T.DataTexture(bytes,N,N,T.RGBAFormat);tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;const foamMat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,opacity:.62,side:T.DoubleSide});
  const foams=new T.InstancedMesh(new T.PlaneGeometry(1,1),foamMat,jets.length),qf=new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,0,0));
  jets.forEach((j,i)=>{const sz=.28+j.h*.12;foams.setMatrixAt(i,new T.Matrix4().compose(new T.Vector3(j.x,waterY+.017,j.z),qf,new T.Vector3(sz,sz,1)));});foams.name='park-nozzle-small-impact-froth';foams.computeBoundingSphere();group.add(foams);stats.foamTriangles=2*jets.length;stats.drawCalls++;
  if(high){const g=new T.CylinderGeometry(.025,.032,.055,5,1,true),m=new T.MeshStandardMaterial({color:0x575b56,roughness:.56,metalness:.38}),no=new T.InstancedMesh(g,m,jets.length);jets.forEach((j,i)=>no.setMatrixAt(i,new T.Matrix4().makeTranslation(j.x,waterY+.018,j.z)));no.name='tiny-nozzle-caps';no.computeBoundingSphere();group.add(no);stats.nozzleTriangles=(g.index!.count/3)*jets.length;stats.drawCalls++;}
  const pts:number[]=[],phase:number[]=[],height:number[]=[],size:number[]=[],trajectory:number[]=[];
  for(const j of jets){const n=high?22:12;for(let k=0;k<n;k++){const crown=k%3!==0,t=crown?.25+rng()*.5:rng(),a=rng()*Math.PI*2,r=(crown?.035:.012)+rng()*(crown?.085:.025);pts.push(j.x+Math.cos(a)*r,waterY+j.h*4*t*(1-t),j.z+Math.sin(a)*r);phase.push(rng()*Math.PI*2);height.push(j.h);size.push(.022+rng()*(crown?.045:.024));trajectory.push(t);}}
  const pg=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts,3)).setAttribute('phase',new T.Float32BufferAttribute(phase,1)).setAttribute('height',new T.Float32BufferAttribute(height,1)).setAttribute('size',new T.Float32BufferAttribute(size,1)).setAttribute('trajectory',new T.Float32BufferAttribute(trajectory,1));pg.computeBoundingSphere();pg.boundingSphere!.radius+=.2;
  sprayMat=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,uniforms:{time:timeUniform,viewportScale:{value:720},waterY:{value:waterY}},vertexShader:`
    attribute float phase,height,size,trajectory;uniform float time,viewportScale,waterY;varying float alphaV;
    void main(){vec3 p=position;float t=fract(trajectory+time/max(.55,2.0*sqrt(2.0*height/9.81)));float h=4.0*t*(1.0-t);p.y=waterY+h*height;p.x+=.021*sin(time*4.9+phase)*h;p.z+=.021*cos(time*4.2+phase)*h;vec4 mv=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(size*viewportScale/max(1.0,-mv.z),1.0,9.0);alphaV=(.39+.27*h)*(.78+.22*sin(phase+time*2.5));}
  `,fragmentShader:`
    varying float alphaV;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;float a=exp(-10.0*r*r)*(1.0-smoothstep(.34,.5,r))*alphaV;gl_FragColor=vec4(.94,.985,1.0,a);}
  `});
  const points=new T.Points(pg,sprayMat);points.name='park-fine-falling-water-particles';group.add(points);stats.points=pts.length/3;stats.drawCalls++;
 }
 return {group,stats,update:(time:number,viewportHeight:number)=>{timeUniform.value=time;if(sprayMat)sprayMat.uniforms.viewportScale.value=viewportHeight;}};
}
