// Photo-informed historical public promenade drainage grate. Not a new survey.
// The candidate footprint is from the audited geographic sidecar. Project onto
// the actual rendered path triangles rather than trusting interpolated DEM.
import * as T from 'three';
import {RoadPaintProjector,type TriangleXZ,type XZ} from './roadPaintProjection';
type DrainCandidate={centerlineXZ:XZ[],triangles:TriangleXZ[],widthEstimateM:number,lengthEstimateM:number};
function hash(x:number,y:number){let h=Math.imul(x+19,374761393)^Math.imul(y+13,668265263);h=Math.imul(h^(h>>>13),1274126177);return (h^(h>>>16))>>>0;}
function grateMaps(){
 // 0.30m repeat along the duct = ten 30 mm transverse slat pitches.
 // Authored metal/slots/section joint material; no reference-photo pixels.
 const w=128,h=256,color=new Uint8Array(w*h*4),height=new Float32Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=(x+.5)/w,v=(y+.5)/h,t=(v*10)%1;
  const rail=u<.098||u>.902,join=v<.016||v>.984;
  const edge=Math.min(t,1-t),bar=t<.43,metal=rail||bar;
  const grain=(hash(x,y)%1000/1000-.5)*9;
  const edgeGlow=bar&&Math.min(t,.43-t)<.055?10:0;
  const c=join?25:metal?119+grain+edgeGlow:22+grain*.3;
  const i=(y*w+x)*4;color[i]=Math.round(c*.95);color[i+1]=Math.round(c);color[i+2]=Math.round(c*1.025);color[i+3]=255;
  const idx=y*w+x;height[idx]=join?0:rail?1:bar?(.78+edgeGlow*.009):.05;
 }
 const normal=new Uint8Array(w*h*4),rough=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const pix=(xx:number,yy:number)=>height[((yy+h)%h)*w+((xx+w)%w)];
  const dx=(pix(x+1,y)-pix(x-1,y))*.65,dz=(pix(x,y+1)-pix(x,y-1))*.65;
  const n=new T.Vector3(-dx,-dz,1).normalize(),idx=(y*w+x)*4;
  normal[idx]=Math.round((n.x*.5+.5)*255);normal[idx+1]=Math.round((n.y*.5+.5)*255);normal[idx+2]=Math.round((n.z*.5+.5)*255);normal[idx+3]=255;
  rough[idx]=rough[idx+1]=rough[idx+2]=height[y*w+x]>.5?125:216;rough[idx+3]=255;
 }
 function tex(bytes:Uint8Array,srgb:boolean){const t=new T.DataTexture(bytes,w,h,T.RGBAFormat);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;t.name='stage9-authored-drain-grate';return t;}
 return [tex(color,true),tex(normal,false),tex(rough,false)];
}
export function installParkDrain(candidate:DrainCandidate|null, actualPathMeshes:T.Mesh[], anisotropy=4){
 if(!candidate?.triangles?.length||candidate.centerlineXZ.length!==2||!actualPathMeshes.length)return {mesh:null,audit:null};
 const world:number[]=[];
 for(const m of actualPathMeshes){m.updateMatrixWorld(true);const a=m.geometry.getAttribute('position');if(!a)continue;const idx=m.geometry.index;const n=idx?idx.count:a.count;const p=new T.Vector3();for(let i=0;i<n;i++){p.fromBufferAttribute(a,idx?idx.getX(i):i).applyMatrix4(m.matrixWorld);world.push(p.x,p.y,p.z);}}
 const project=new RoadPaintProjector(Float32Array.from(world),4);
 const result=project.project(candidate.triangles,1,.003);
 // Fail closed for ambiguous overlays. Never put the grate on an unverified surface.
 if(result.metrics.fallbackTriangles>0||result.metrics.outputTriangles===0)return {mesh:null,audit:{enabled:false,reason:'actual path projection incomplete',...result.metrics}};
 const [a,b]=candidate.centerlineXZ,dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),tx=dx/L,tz=dz/L,nx=-tz,nz=tx;
 const uv=new Float32Array(result.positions.length/3*2);
 for(let i=0,k=0;i<result.positions.length;i+=3,k+=2){const x=result.positions[i]-a[0],z=result.positions[i+2]-a[1];uv[k]=(x*nx+z*nz)/candidate.widthEstimateM+.5;uv[k+1]=(x*tx+z*tz)/.30;}
 const geometry=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(result.positions,3)).setAttribute('uv',new T.BufferAttribute(uv,2));geometry.computeVertexNormals();
 const [map,normalMap,roughnessMap]=grateMaps();for(const texture of [map,normalMap,roughnessMap])texture.anisotropy=anisotropy;
 const material=new T.MeshStandardMaterial({map,normalMap,roughnessMap,metalness:.62,roughness:.97,normalScale:new T.Vector2(.48,.48),polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3,envMapIntensity:.68});
 const mesh=new T.Mesh(geometry,material);mesh.name='stage9-historical-photo-informed-promenade-grate';mesh.castShadow=false;mesh.receiveShadow=true;
 const audit={enabled:true,centerline:candidate.centerlineXZ,widthEstimateM:candidate.widthEstimateM,lengthEstimateM:candidate.lengthEstimateM,gapM:.003,pathTriangles:project.triangleCount,...result.metrics,drawCalls:1,textureBytes:128*256*4*3,confidence:'two historic geotagged photos 2015; present condition unverified; footprint estimate'};
 return {mesh,audit};
}
