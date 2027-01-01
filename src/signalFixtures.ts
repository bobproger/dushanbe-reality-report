// Photo-informed street furniture, not traffic simulation or a surveyed fixture model.
// Existing OSM signal points are retained; geometry and orientation are visual estimates.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
type Part={geos:T.BufferGeometry[],mat:T.MeshStandardMaterial};
export function createTehronSignalStyle(){
 const poleMat=new T.MeshStandardMaterial({color:0xb0b4b3,metalness:.64,roughness:.44});
 const frameMat=new T.MeshStandardMaterial({color:0xaeb3b0,metalness:.15,roughness:.50});
 const bodyMat=new T.MeshStandardMaterial({color:0x202326,roughness:.78,metalness:.08});
 const lensDark=new T.MeshStandardMaterial({color:0x24292a,roughness:.32,metalness:.08});
 const lensRed=new T.MeshStandardMaterial({color:0x9b1719,emissive:0x92171a,emissiveIntensity:.72,roughness:.30,metalness:.04});
 const parts=new Map<string,Part>();
 function addPart(key:string,g:T.BufferGeometry,mat:T.MeshStandardMaterial){if(g.index) {const n=g.toNonIndexed();g.dispose();g=n;}const p=parts.get(key)??{geos:[],mat};p.geos.push(g);parts.set(key,p);}
 const mkBox=(w:number,h:number,d:number,x:number,y:number,z:number)=>new T.BoxGeometry(w,h,d).translate(x,y,z);
 function roundBox(w:number,h:number,r:number,depth:number,x:number,y:number,z:number){
  const sh=new T.Shape();const a=-w*.5,b=w*.5,c=-h*.5,d=h*.5;
  sh.moveTo(a+r,c);sh.lineTo(b-r,c);sh.quadraticCurveTo(b,c,b,c+r);sh.lineTo(b,d-r);sh.quadraticCurveTo(b,d,b-r,d);sh.lineTo(a+r,d);sh.quadraticCurveTo(a,d,a,d-r);sh.lineTo(a,c+r);sh.quadraticCurveTo(a,c,a+r,c);
  return new T.ExtrudeGeometry(sh,{depth,steps:1,bevelEnabled:false,curveSegments:3}).translate(x,y,z);
 }
 // Front of the physical unit is local +Z; opaque back and silver perimeter.
 function housing(horizontal:boolean,mid:number,x:number,z:number,lit:boolean){
  const width=horizontal?1.12:.37,height=horizontal?.37:1.12;
  addPart('housing',roundBox(width,height,.13,.19,x,mid,z-.095),bodyMat);
  addPart('bezel',roundBox(width+.042,height+.042,.14,.022,x,mid,z+.095),frameMat);
  addPart('front',roundBox(width-.025,height-.025,.12,.018,x,mid,z+.118),bodyMat);
  for (let i=0;i<3;i++){
   const cx=x+(horizontal?(i-1)*.34:0),cy=mid+(horizontal?0:(1-i)*.34);
   // On the upright photographed signal the central opening is a countdown display,
   // rendered unpowered rather than inventing a current time or signal phase.
   if(!horizontal&&i===1){addPart('dark',roundBox(.245,.245,.03,.014,cx,cy,z+.138),lensDark);continue;}
   const ring=new T.TorusGeometry(.131,.018,5,16).translate(cx,cy,z+.146); addPart('housing',ring,bodyMat);
   const disc=new T.SphereGeometry(.114,16,8,0,Math.PI*2,0,Math.PI).scale(1,1,.18).translate(cx,cy,z+.15);
   addPart(lit&&i===0?'red':'dark',disc,lit&&i===0?lensRed:lensDark);
   const hood=new T.CylinderGeometry(.144,.144,.075,12,1,true,0,Math.PI).rotateX(Math.PI/2).rotateZ(Math.PI/2).translate(cx,cy,z+.18);
   addPart('housing',hood,bodyMat);
  }
 }
 function pole(h:number){addPart('pole',new T.CylinderGeometry(.058,.092,h,12).translate(0,h*.5,0),poleMat);addPart('pole',new T.CylinderGeometry(.13,.165,.17,12).translate(0,.085,0),poleMat);addPart('pole',new T.CylinderGeometry(.074,.074,.11,12).translate(0,h-.06,0),poleMat);}
 function create(vertical:boolean,armOffset:number){
  parts.clear();
  if(vertical){pole(3.48);housing(false,3.02,0,.045,true);}
  else{
   // 2020 and May 2025 photos show horizontal head on cantilever. Only used at the
   // existing westbound node, no extra pole. Arm length comes from modeled curb offset.
   pole(5.75);
   const length=Math.abs(armOffset),sign=Math.sign(armOffset)||1;
   const arm=new T.CylinderGeometry(.043,.065,length,10).rotateZ(Math.PI/2).translate(armOffset*.5,5.55,0);
   addPart('pole',arm,poleMat);housing(true,5.5,armOffset,.025,true);
   // Unlit adjacent rectangular display; no guessed timer reading.
   const tx=armOffset-sign*.91;
   addPart('housing',roundBox(.44,.43,.035,.14,tx,5.5,-.025),bodyMat);
   addPart('front',roundBox(.39,.36,.025,.018,tx,5.5,.125),bodyMat);
  }
  return [...parts.entries()].map(([name,p])=>{const geo=mergeGeometries(p.geos,false)!;p.geos.forEach(g=>g.dispose());return {name,geo,mat:p.mat};});
 }
 return {create};
}
