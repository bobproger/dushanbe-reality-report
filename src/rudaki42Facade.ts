import {sha256Portable} from './parkInnerFinish';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

export function filterCapitalBeadGeometry(source:T.BufferGeometry,mask:Uint8Array){
 const ix=source.index;
 if(!ix||ix.count%3||source.groups.length>1)throw Error('unexpected capital source geometry');
 const removed:number[]=[];let kept=0;
 for(let i=0;i<ix.count;i+=3){const a=mask[ix.getX(i)],b=mask[ix.getX(i+1)],c=mask[ix.getX(i+2)];if(a&&b&&c)removed.push(i);else {if(a||b||c)throw Error('mixed bead/non-bead triangle, preserve source');kept+=3;}}
 if(!removed.length)return {geometry:source,removed:0};
 const data=ix.array instanceof Uint16Array?new Uint16Array(kept):new Uint32Array(kept);let cursor=0;
 for(let i=0;i<ix.count;i+=3){const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2);if(mask[a]&&mask[b]&&mask[c])continue;data[cursor++]=a;data[cursor++]=b;data[cursor++]=c;}
 const geo=new T.BufferGeometry();for(const [k,v] of Object.entries(source.attributes))geo.setAttribute(k,v);
 geo.setIndex(new T.BufferAttribute(data,1));geo.boundingBox=source.boundingBox;geo.boundingSphere=source.boundingSphere;
 return {geometry:geo,removed:removed.length};
}
function expectedCapitalCenters(){const out:T.Vector3[]=[];const cx=205.2526,cz=-4.02,cols:number[][]=[];for(let j=0;j<8;j++)cols.push([179-cx,cz-12.6+j*3.6,1.18,9.70,.50]);for(const [center,width]of [[-38.7,10.6],[36.2,9.5]])for(let k=0;k<4;k++)cols.push([179.7-cx,cz-center-width*.44+k*width*.29,1.13,9.42,.45]);for(const [x,y,z,h,r]of cols)for(let k=0;k<8;k++){const a=k*Math.PI/4;out.push(new T.Vector3(x+r*.86*Math.cos(a),z+h-.28,-(y+r*.86*Math.sin(a))));}return out;}
/** Public-exterior, photo-verified scope only. Accepted GLB source stays immutable. */
export class Rudaki42Facade {
 private frame:T.Mesh|null=null; private plinth:T.Mesh|null=null;
 private originalFrame:T.MeshStandardMaterial|null=null; private originalPlinth:T.MeshStandardMaterial|null=null;
 private detailFrame:T.MeshStandardMaterial|null=null;private detailPlinth:T.MeshStandardMaterial|null=null;
 private stone:T.Mesh|null=null;private stoneOriginal:T.BufferGeometry|null=null;private beadMask:Uint8Array|null=null;private filtered=new Map<T.BufferGeometry,{geometry:T.BufferGeometry,removed:number}>();private capitalEnabled=false;private removedBeads=0;private relief:T.Group|null=null;private bounds=new T.Box3();private near=true;private enabled=false;
 private components=0;private selectedComponents=0;private reliefTriangles=0;private reason='not-prepared';
 constructor(private root:T.Group){}
 async prepare(base:string,high:boolean,capitals=false){
  const frame=this.root.getObjectByName('old_parliament_glassFrame'),plinth=this.root.getObjectByName('old_parliament_plinth'),stone=this.root.getObjectByName('old_parliament_stoneLedge');
  if(!(frame instanceof T.Mesh)||!(plinth instanceof T.Mesh)||!(stone instanceof T.Mesh)||!(frame.material instanceof T.MeshStandardMaterial)||!(plinth.material instanceof T.MeshStandardMaterial)||!(stone.material instanceof T.MeshStandardMaterial)){this.reason='accepted mesh signature missing';return;}
  const g=frame.geometry,p=g.getAttribute('position'),ix=g.index;
  if(p.itemSize!==3||p.count!==8904||ix?.count!==13356||frame.material.name!=='glassFrame'||plinth.material.name!=='plinth'||stone.material.name!=='stoneLedge'){this.reason='accepted primitive signature mismatch';return;}
  // Exact welded disconnected box components. Window mullions + 38 black portal bars.
  const parent=Int32Array.from({length:p.count},(_,i)=>i),weld=new Map<string,number>();
  const find=(a:number)=>{while(parent[a]!==a){parent[a]=parent[parent[a]];a=parent[a];}return a;};
  const join=(a:number,b:number)=>{a=find(a);b=find(b);if(a!==b)parent[b]=a;};
  for(let i=0;i<p.count;i++){const key=p.getX(i)+','+p.getY(i)+','+p.getZ(i),old=weld.get(key);if(old===undefined)weld.set(key,i);else join(i,old);}
  for(let i=0;i<ix.count;i+=3){const a=ix.getX(i);join(a,ix.getX(i+1));join(a,ix.getX(i+2));}
  const groups=new Map<number,number[]>();for(let i=0;i<p.count;i++){const k=find(i),a=groups.get(k);if(a)a.push(i);else groups.set(k,[i]);}
  const mask=new Float32Array(p.count);let selected=0;
  for(const a of groups.values()){
   if(a.length!==24){this.reason='unexpected frame component layout';return;}
   const min=new T.Vector3(Infinity,Infinity,Infinity),max=new T.Vector3(-Infinity,-Infinity,-Infinity);
   for(const i of a){const pt=new T.Vector3(p.getX(i),p.getY(i),p.getZ(i));min.min(pt);max.max(pt);}
   const d=max.clone().sub(min),center=min.clone().add(max).multiplyScalar(.5);
   // Only 57 exact front-exterior mullions (Stage 38 geometry; the new portico, corner and avenue bays have white joinery of their own). Tall + horizontal black portal bars do not match.
   if(d.y>=2&&d.y<=2.55&&Math.max(d.x,d.z)<.13&&center.x< -16){for(const i of a)mask[i]=1;selected++;}
  }
  if(groups.size!==371||selected!==57){this.reason='scope mismatch; original preserved';return;}
  this.frame=frame;this.plinth=plinth;this.originalFrame=frame.material;this.originalPlinth=plinth.material;this.components=groups.size;this.selectedComponents=selected;
  // Additional attribute only; exact vertices/indices remain intact and copied by original LOD builder.
  g.setAttribute('rudaki42Joinery',new T.BufferAttribute(mask,1));
  this.detailFrame=this.originalFrame.clone();this.detailFrame.name='rudaki42-scoped-white-joinery';
  this.detailFrame.onBeforeCompile=(shader)=>{
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute float rudaki42Joinery; varying float vRudakiJoinery;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRudakiJoinery=rudaki42Joinery;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying float vRudakiJoinery;')
    .replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.735,.68),vRudakiJoinery);')
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.64,vRudakiJoinery);')
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.02,vRudakiJoinery);');
  };this.detailFrame.customProgramCacheKey=()=> 'rudaki42-front-joinery-v1';this.detailFrame.needsUpdate=true;
  this.detailPlinth=this.originalPlinth.clone();this.detailPlinth.name='rudaki42-public-granite-seams';
  this.detailPlinth.onBeforeCompile=(shader)=>{
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vR42P;varying vec3 vR42N;').replace('#include <begin_vertex>','#include <begin_vertex>\nvR42P=position;vR42N=normal;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vR42P;varying vec3 vR42N;')
    .replace('#include <map_fragment>',`#include <map_fragment>
     bool r42Front=vR42P.x< -16.0&&vR42N.x< -.50;
     if(r42Front){float cell=(vR42P.z+.19)/.94;float edge=min(fract(cell),1.-fract(cell));float aa=max(fwidth(cell),.0005);float seam=(1.-smoothstep(.002,.004+aa,edge))*clamp(.01/aa,0.,1.);float panel=.975+.05*fract(sin(floor(cell)*17.461)*43758.5453);diffuseColor.rgb*=panel*(1.-.31*seam);}
    `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(r42Front)roughnessFactor=mix(roughnessFactor,.48,.55);');
  };this.detailPlinth.customProgramCacheKey=()=> 'rudaki42-front-plinth-v1';this.detailPlinth.needsUpdate=true;
  if(capitals)try{
   const orig=stone.geometry,sp=orig.getAttribute('position');if(sp.count!==116456||orig.index?.count!==227148)throw Error('accepted stone primitive signature mismatch');
   const maskResponse=await fetch(base+'models/rudaki42_capital_beads_mask.bin');if(!maskResponse.ok)throw Error('bead mask missing');const maskBytes=await maskResponse.arrayBuffer();const raw=new Uint8Array(maskBytes);
   if(raw.length!==Math.ceil(sp.count/8)||sha256Portable(raw)!=='21510b4ba1b15d0d20e4659d414ec489873ed8feed7c7f7965d9338f13967f63')throw Error('bead mask dimensions/hash');
   const mask=new Uint8Array(sp.count),centers=expectedCapitalCenters(),hits=new Set<number>();let selected=0;
   for(let i=0;i<sp.count;i++)if(raw[i>>3]&(1<<(i&7))){mask[i]=1;selected++;const q=new T.Vector3(sp.getX(i),sp.getY(i),sp.getZ(i));let best=Infinity,k=-1;for(let j=0;j<centers.length;j++){const d=q.distanceToSquared(centers[j]);if(d<best){best=d;k=j;}}
    if(best>.20*.20||k<0||Math.abs(q.y-centers[k].y)>.1601)throw Error('bead outside exact capital envelope');hits.add(k);
   }
   if(selected!==13568||hits.size!==128)throw Error('bead mask component signature');
   const full=filterCapitalBeadGeometry(orig,mask);if(full.removed!==15360)throw Error('bead triangle signature');
   const reliefResponse=await fetch(base+'models/rudaki42_capital_relief.glb');if(!reliefResponse.ok)throw Error('capital relief missing');const reliefBytes=await reliefResponse.arrayBuffer();if(sha256Portable(new Uint8Array(reliefBytes))!=='959ba8c229bcfa6b65c2024691c60957ded5c8bb0f77e1a860a9f7843e653e47')throw Error('capital relief hash');const gltf=await new GLTFLoader().parseAsync(reliefBytes,base+'models/');let total=0,count=0;
   gltf.scene.traverse(o=>{if(!(o instanceof T.Mesh))return;count++;total+=(o.geometry.index?.count||o.geometry.getAttribute('position').count)/3;});
   if(count!==1||total!==6656)throw Error('capital detail signature mismatch');
   gltf.scene.traverse(o=>{if(!(o instanceof T.Mesh))return;const previous=o.material;o.material=stone.material;o.castShadow=high;o.receiveShadow=true;if(previous instanceof T.Material)previous.dispose();});
   gltf.scene.name='rudaki42-public-capital-detail';gltf.scene.visible=false;
   this.root.add(gltf.scene);this.relief=gltf.scene;this.root.updateWorldMatrix(true,true);this.bounds.setFromObject(gltf.scene);this.reliefTriangles=total;this.stone=stone;this.stoneOriginal=orig;this.beadMask=mask;this.filtered.set(orig,full);
  }catch(e){console.warn('Optional Rudaki42 exterior relief unavailable; original mesh retained',e);}
  this.reason='prepared';
 }
 set(on:boolean,capitals=false){this.enabled=Boolean(on)&&this.reason==='prepared';this.capitalEnabled=Boolean(capitals)&&!!this.relief&&!!this.beadMask;if(this.frame&&this.originalFrame&&this.detailFrame)this.frame.material=this.enabled?this.detailFrame:this.originalFrame;if(this.plinth&&this.originalPlinth&&this.detailPlinth)this.plinth.material=this.enabled?this.detailPlinth:this.originalPlinth;if(this.relief)this.relief.visible=this.capitalEnabled&&this.near;}
 // Applied after original LOD source validation. Geometry position/normal/UV arrays shared
 // unchanged; separate cached index copy removes only 128 complete prior bead components.
 filterSource(mesh:T.Mesh,source:T.BufferGeometry){if(mesh!==this.stone||!this.capitalEnabled||!this.near||!this.beadMask||source.getAttribute('position')!==this.stoneOriginal?.getAttribute('position'))return source;
  try{let r=this.filtered.get(source);if(!r){r=filterCapitalBeadGeometry(source,this.beadMask);this.filtered.set(source,r);}this.removedBeads=r.removed;return r.geometry;}catch(e){this.capitalEnabled=false;if(this.relief)this.relief.visible=false;this.removedBeads=0;console.warn('Rudaki42 capital filter fallback',e);return source;}
 }
 // LOW only: 55–65m hysteresis for small relief. HIGH keeps full detail and
 // directly switches original full geometry; native index filtering also affects shadows.
 updateView(camera:T.Camera,high:boolean,inspect=false){if(!this.relief)return;const d=this.bounds.distanceToPoint(camera.position);if(high||inspect||d<55)this.near=true;else if(d>65)this.near=false;this.relief.visible=this.capitalEnabled&&this.near;if(high&&this.stone&&this.stoneOriginal)this.stone.geometry=this.filterSource(this.stone,this.stoneOriginal);if(!this.relief.visible)this.removedBeads=0;}
 get info(){return {enabled:this.enabled,capitalEnabled:this.capitalEnabled,reason:this.reason,components:this.components,selectedComponents:this.selectedComponents,reliefTriangles:this.reliefTriangles,reliefVisible:this.relief?.visible||false,removedBeadTriangles:this.removedBeads,originalFrameRestored:this.frame?.material===(this.enabled?this.detailFrame:this.originalFrame),originalPlinthRestored:this.plinth?.material===(this.enabled?this.detailPlinth:this.originalPlinth)};}
}
