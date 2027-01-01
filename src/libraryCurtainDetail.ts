import * as T from 'three';

/** Photo-observed central north curtain wall and optional eight shaft stone courses.
 * Existing Stage6 geometry, UVs, textures, materials and full/distance models unchanged.
 * All changes are reversible shader hooks on exact accepted material/mesh pairs. */
type RecordM={material:T.MeshStandardMaterial,before:T.MeshStandardMaterial['onBeforeCompile'],beforeKey:T.MeshStandardMaterial['customProgramCacheKey'],install:(s:any)=>void,key:string,kind:'glass'|'frame'|'columns'};
const specs={
 libGlassBlue:{full:[192,288],far:[192,288]},
 libGlassDark:{full:[3420,16410],far:[3420,16410]},
 libFrame:{full:[90120,138420],far:[57048,88812]},
 libTrim:{full:[263259,414000],far:[151697,243108]}
} as const;
const scope=`bool libNorthCurtain(vec3 p) {
 return p.x>-10.9&&p.x<14.55&&p.z>=-36.36&&p.z<=-34.30&&
 (((p.y>=5.44)&&(p.y<=14.73))||((p.y>=15.97)&&(p.y<=35.57)));
}
bool libMainShaft(vec3 p){
 if(p.x< -8.7||p.x>12.2||p.z< -39.3||p.z> -36.6)return false;
 if(!((p.y>17.11&&p.y<34.31)||(p.y>6.34&&p.y<14.20)))return false;
 vec2 q=p.xz;
 vec2 a=q-vec2(-7.68,-37.520505),b=q-vec2(-1.43,-38.359848),c=q-vec2(5.07,-38.359848),d=q-vec2(11.32,-37.520505);
 float r=min(min(dot(a,a),dot(b,b)),min(dot(c,c),dot(d,d)));
 return r>.1369&&r<.7396;
}
float libThinJoint(float cell,float width,float aa){
 float d=min(fract(cell),1.0-fract(cell));aa=max(aa,.0001);
 return (1.0-smoothstep(width,width+aa,d))*clamp(width*1.8/aa,0.0,1.0);
}`;
function localShader(s:any){
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLibraryDetailPos;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLibraryDetailPos=position;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLibraryDetailPos;\n'+scope);
}
function glassShader(s:any,dark:boolean){
 localShader(s);
 // 2025 photo central bay has regular 11px horizontal pitch over ~65px/6.5m
 // inter-column spacing; rows ~17px over ~180px/19.47m tall glazing.
 // 1.10m vertical / ~1.85m horizontal are visual estimates in accepted metres,
 // NOT measured dimensions; local-X projection approximates shallow curved arc.
 const target=dark?'vec3(.050,.083,.108)':'vec3(.067,.112,.144)';
 s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  bool libCurtainFace=libNorthCurtain(vLibraryDetailPos);
  float libPanelJoint=0.,libPanelVariation=0.;
  if(libCurtainFace){
   vec2 libPanelGrid=vec2((vLibraryDetailPos.x-1.82)/1.10,(vLibraryDetailPos.y-(vLibraryDetailPos.y>15.5?16.03:5.50))/1.85);
   vec2 libPanelAA=max(fwidth(libPanelGrid),vec2(.0001));
   libPanelJoint=max(libThinJoint(libPanelGrid.x,.012,libPanelAA.x),libThinJoint(libPanelGrid.y,.009,libPanelAA.y));
   libPanelVariation=fract(sin(dot(floor(libPanelGrid),vec2(12.9898,78.233)))*43758.5453);
   vec3 blueGray=${target}*(.96+.08*libPanelVariation);
   diffuseColor.rgb=mix(blueGray,vec3(.025,.039,.047),libPanelJoint*.76);
  }
 `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(libCurtainFace)roughnessFactor=mix(.155+.045*libPanelVariation,.46,libPanelJoint);')
 .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nif(libCurtainFace)metalnessFactor=mix(.42,.17,libPanelJoint);');
}
function frameShader(s:any){
 localShader(s);
 // Existing central mullions are sparse and unusually bright; observed grid is dark.
 // Top narrow silver glazing band and existing lower door leaves are outside exact scope.
 s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nbool libCurtainFrame=libNorthCurtain(vLibraryDetailPos);if(libCurtainFrame)diffuseColor.rgb=vec3(.046,.062,.071);')
 .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(libCurtainFrame)roughnessFactor=.48;')
 .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nif(libCurtainFrame)metalnessFactor=.22;');
}
function columnShader(s:any){
 localShader(s);
 // Photo-confirmed subtle horizontal masonry courses on cylindrical shafts.
 // Bases, capitals, relief, window trims, roof and signage remain identical.
 s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  float libStoneCell=(vLibraryDetailPos.y-(vLibraryDetailPos.y>16.?17.12:6.36))/.72;
  float libStoneAA=max(fwidth(libStoneCell),.0001);
  if(libMainShaft(vLibraryDetailPos)) {
   float libJ=libThinJoint(libStoneCell,.004,libStoneAA);
   diffuseColor.rgb*=1.-.17*libJ;
  }`);
}
export class LibraryCurtainDetail{
 private materials:RecordM[]=[];private enabledGlass=false;private enabledColumns=false;private reason='not-prepared';private distanceShared=false;
 constructor(full:T.Group,distance:T.Group|null){
  for(const name of Object.keys(specs) as (keyof typeof specs)[]){
   const f=full.getObjectByName('national_library_'+name),s=specs[name];
   if(!(f instanceof T.Mesh)||!(f.material instanceof T.MeshStandardMaterial)||f.material.name!==name||f.geometry.getAttribute('position')?.count!==s.full[0]||f.geometry.index?.count!==s.full[1]){this.reason='full accepted primitive mismatch '+name;this.materials=[];return;}
   if(distance){const d=distance.getObjectByName('national_library_'+name);if(!(d instanceof T.Mesh)||d.material!==f.material||d.geometry.getAttribute('position')?.count!==s.far[0]||d.geometry.index?.count!==s.far[1]){this.reason='distance/material-sharing mismatch '+name;this.materials=[];return;}}
   const m=f.material,before=m.onBeforeCompile,beforeKey=m.customProgramCacheKey,key=m.customProgramCacheKey();
   this.materials.push({material:m,before,beforeKey,key,kind:name==='libTrim'?'columns':name==='libFrame'?'frame':'glass',install:name==='libTrim'?columnShader:name==='libFrame'?frameShader:(s)=>glassShader(s,name==='libGlassDark')});
  }
  this.distanceShared=!!distance;this.reason='prepared';
 }
 set(glass:boolean,columns=false){
  if(this.reason!=='prepared')return;
  this.enabledGlass=!!glass;this.enabledColumns=!!columns;
  for(const r of this.materials){const enabled=r.kind==='columns'?this.enabledColumns:this.enabledGlass;const already=r.material.onBeforeCompile!==r.before;if(enabled===already)continue;if(enabled){
    r.material.onBeforeCompile=function(s,renderer){r.before.call(this,s,renderer);r.install(s);};
    r.material.customProgramCacheKey=()=>r.key+':dusti-library15-'+r.material.name;
   }else{r.material.onBeforeCompile=r.before;r.material.customProgramCacheKey=r.beforeKey;}
   r.material.needsUpdate=true;
  }
 }
 get info(){return {reason:this.reason,glass:this.enabledGlass,columns:this.enabledColumns,distanceShared:this.distanceShared,materialHooks:this.materials.map(r=>({name:r.material.name,kind:r.kind,enabled:r.material.onBeforeCompile!==r.before})),extraDrawCalls:0,extraTextures:0,geometryChanged:false};}
}
