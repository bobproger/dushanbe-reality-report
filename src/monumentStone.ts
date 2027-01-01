import {MonumentBaseScan} from './monumentBaseScan';
import * as T from 'three';
import {ktx2Twin} from './ktx2Textures';
// Strict GLTF parser mesh/material associations and exact source JSON names.
// No spatial guesses or material-name regex across the scene.
type Pair={mesh:T.Mesh,original:T.MeshStandardMaterial,detail:T.MeshStandardMaterial,meshName:string,materialName:string};
const permitted:Record<string,Record<string,'granite'|'light'|'marble'>>={
 mapped_base_granite:{granite:'granite'},
 mapped_base_graniteLight:{graniteLight:'light'},
 'Plaza.Porticoes':{granite:'granite','Rose.001':'granite','Ivory.001':'marble','Ashlar.001':'marble'},
 'Plaza.Podium':{granite:'granite',graniteLight:'light'}
};
export class MonumentStone {
 private pairs:Pair[]=[];
 private _enabled=false;
 private scopedGeometryPreserved=true;
 private protected: {mesh:T.Mesh,material:T.Material|T.Material[],geometry:T.BufferGeometry}[]=[];
 private detailTextures:T.Texture[]=[];
 private baseScan:MonumentBaseScan|null=null;
 private chosen(p:Pair){return this.baseScan?.materialFor(p.mesh)??(this._enabled?p.detail:p.original);}
 get scanInfo(){return this.baseScan?.info??null;}
 async setScan(on:boolean){const ok=await this.baseScan?.set(on);this.set(this._enabled);return !!ok;}
 constructor(private scene:T.Object3D){}
 get info(){return {enabled:this._enabled,affected:this.pairs.map(p=>[p.meshName,p.materialName]),protected:this.protected.length,protectedMaterialIntact:this.protected.every(p=>p.mesh.material===p.material),protectedInitialGeometryUnchanged:this.protected.every(p=>p.mesh.geometry===p.geometry),protectedGeometryIds:this.protected.map(p=>p.mesh.geometry.uuid),originalMaterialsRestored:this.pairs.every(p=>p.mesh.material===this.chosen(p)),scopedGeometryPreserved:this.scopedGeometryPreserved,extraTextures:this.detailTextures.length};}
 set(enabled:boolean){this._enabled=Boolean(enabled);for(const p of this.pairs){const g=p.mesh.geometry;p.mesh.material=this.chosen(p);this.scopedGeometryPreserved&&=p.mesh.geometry===g;}}
 async prepare(gltf:any,base:string,aniso:number,scanHigh=false){
  const assoc=gltf.parser?.associations, json=gltf.parser?.json;
  if(!assoc||!json)return;
  const candidates:{mesh:T.Mesh,material:T.MeshStandardMaterial,meshName:string,materialName:string,kind:'granite'|'light'|'marble'}[]=[];
  this.scene.traverse(o=>{
   if(!(o instanceof T.Mesh))return;
   const m=o.material, a=assoc.get(o), spec=json.meshes?.[a?.meshes], primitive=spec?.primitives?.[a?.primitives], mat=json.materials?.[primitive?.material], meshName=spec?.name,materialName=mat?.name,kind=permitted[meshName]?.[materialName];
   if(kind && m instanceof T.MeshStandardMaterial && m.name===materialName && m.map && m.normalMap && o.geometry.getAttribute('normal'))candidates.push({mesh:o,material:m,meshName,materialName,kind});
   else this.protected.push({mesh:o,material:m,geometry:o.geometry});
  });
  // Fail closed for model revisions: expected precisely 8 primitives, no loose matches.
  if(candidates.length!==8){console.warn('Somoni exterior detail not installed: wrong original stone subset',candidates.map(c=>[c.meshName,c.materialName]));return;}
  const loader=new T.TextureLoader();
  try{
   const [granite,marble]=await Promise.all(['granite','marble'].map(async n=>(await ktx2Twin('textures/somoni_exterior_stone/'+n+'.png'))??await loader.loadAsync(base+'textures/somoni_exterior_stone/'+n+'.png') as T.Texture));
   for(const tex of [granite,marble]){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.NoColorSpace;tex.anisotropy=aniso;}
   this.detailTextures=[granite,marble];
   for(const c of candidates){
    const detail=c.material.clone(), kind=c.kind, isMarble=kind==='marble';
    const data=isMarble?marble:granite;
    const seams=isMarble?'vec2(vStonePos.y/.64,p.x/.94)':kind==='light'?'p/vec2(1.06,.78)':'vec2(p.x/.94,p.y/.82)';
    const tint=isMarble?'vec3(.91,.94,1.01)':kind==='light'?'vec3(1.025,1.035,1.045)':'vec3(.87,.82,.84)';
    detail.onBeforeCompile=(shader)=>{
     shader.uniforms.stoneDetailTex={value:data};
     shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vStonePos; varying vec3 vStoneNormal;').replace('#include <begin_vertex>','#include <begin_vertex>\nvStonePos=(modelMatrix*vec4(position,1.)).xyz; vStoneNormal=normalize(mat3(modelMatrix)*normal);');
     shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vStonePos; varying vec3 vStoneNormal; uniform sampler2D stoneDetailTex;
      vec2 stoneProject(const vec3 pos,const vec3 nn){vec3 n=abs(nn);if(n.y>n.x&&n.y>n.z)return pos.xz;return n.x>n.z?pos.zy:pos.xy;}
      float stoneJoint(float cell){float edge=min(fract(cell),1.-fract(cell));float aa=max(fwidth(cell),.0005);return (1.-smoothstep(.002,.003+aa,edge))*clamp(.025/aa,0.,1.);}
     `).replace('#include <map_fragment>',`#include <map_fragment>
      vec2 p=stoneProject(vStonePos, vStoneNormal);
      float detailGrain=texture2D(stoneDetailTex,p/${isMarble?'1.2':'.42'}).r;
      vec2 jointUV=${seams};
      float seam=max(stoneJoint(jointUV.x),${isMarble?'0.0':'stoneJoint(jointUV.y)'});
      float hashPanel=fract(sin(dot(floor(jointUV),vec2(12.9898,78.233)))*43758.5453);
      float gain=${isMarble?'(.61+.69*detailGrain)':'(.51+.98*detailGrain)'};
      diffuseColor.rgb*=gain*${tint}*(.965+.07*hashPanel);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*${isMarble?'.72':'.74'},seam*.7);
     `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor*mix(${isMarble?'.82':'.60'},${isMarble?'1.05':'.91'},detailGrain)+seam*.08,.27,.96);
     `);
    };
    detail.customProgramCacheKey=()=> 'somoni-exterior-stone-v1-'+kind;
    detail.needsUpdate=true;
    this.pairs.push({...c,original:c.material,detail});
   }
   this.baseScan=new MonumentBaseScan(this.pairs,base,aniso,scanHigh);
  }catch(err){console.warn('Somoni stone detail unavailable, original materials preserved',err);}
 }
}
