/** Workbench: shows kit meshes with the real city material, sky and tone mapping. Not part of the game. */
import * as T from 'three';
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js';
import {cityMaterial,packedGeometry,CITY} from '../../../src/city/material';
import {LIGHT} from '../../../src/city/light';
import {loadSky} from '../../../src/city/sky';
const W=innerWidth,H=innerHeight,r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(W,H);r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.62;document.body.append(r.domElement);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(50,W/H,.3,4000);scene.fog=new T.FogExp2(0xa9bccb,.00042);
(window as any).ready=(async()=>{
 const k=new KTX2Loader().setTranscoderPath('/pub/basis_stage14/').detectSupport(r);const[a,n]=await Promise.all([k.loadAsync('/tex/albedo.ktx2'),k.loadAsync('/tex/normal.ktx2')]);for(const t of[a,n]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;}a.colorSpace=T.SRGBColorSpace;CITY.uAlb.value=a;CITY.uNrm.value=n;
 const blank=new T.DataTexture(new Uint8Array([0,255,255,255]),1,1);blank.needsUpdate=true;LIGHT.uShade.value=blank;const dt=new T.DepthTexture(4,4);dt.compareFunction=T.LessEqualCompare;LIGHT.uNear.value=dt;
 {const v=new ArrayBuffer(80),i=new Int16Array(v),b=new Int8Array(v),u=new Uint8Array(v);[[-1,1],[1,1],[1,-1],[-1,-1]].forEach((p,k)=>{i[k*10]=p[0]*30000;i[k*10+2]=p[1]*30000;i[k*10+3]=6;b[k*20+9]=127;i[k*10+6]=p[0]*30000;i[k*10+7]=p[1]*30000;u.set([190,186,178,255],k*20+16);});const g=new T.Mesh(packedGeometry(new Uint8Array(v),new Uint16Array([0,1,2,0,2,3])),cityMaterial());g.scale.setScalar(.01);g.updateMatrixWorld();g.position.y=-.01;g.frustumCulled=false;scene.add(g);}
 await loadSky('/pub/',r,scene);return true;})();
const mat=cityMaterial();mat.side=T.FrontSide;let cur:T.Mesh|null=null,rt:T.WebGLRenderTarget|null=null;
(window as any).load=async(name:string)=>{const[j,v,i]=await Promise.all([fetch('/m/'+name+'.json').then(r=>r.json()),fetch('/m/'+name+'.v').then(r=>r.arrayBuffer()),fetch('/m/'+name+'.i').then(r=>r.arrayBuffer())]);if(cur)scene.remove(cur);const g=packedGeometry(new Uint8Array(v),new Uint32Array(i));cur=new T.Mesh(g,mat);cur.frustumCulled=false;cur.scale.setScalar(j.scale);cur.position.set(j.origin[0],j.origin[1],j.origin[2]);cur.updateMatrixWorld();scene.add(cur);
 // sun map of the whole model
 const R=j.radius*1.15,S=4096,sc=new T.OrthographicCamera(-R,R,R,-R,1,R*6);sc.position.copy(LIGHT.uSun.value).multiplyScalar(R*3);sc.lookAt(0,R*.2,0);sc.updateMatrixWorld();sc.updateProjectionMatrix();rt?.dispose();rt=new T.WebGLRenderTarget(S,S);rt.depthTexture=new T.DepthTexture(S,S,T.UnsignedIntType);rt.depthTexture.compareFunction=T.LessEqualCompare;rt.depthTexture.magFilter=rt.depthTexture.minFilter=T.LinearFilter;
 const dm=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false,polygonOffset:true,polygonOffsetFactor:2.5,polygonOffsetUnits:4});const old=cur.material;cur.material=dm;r.setRenderTarget(rt);r.clear();r.render(new T.Scene().add(cur) as T.Scene,sc);r.setRenderTarget(null);cur.material=old;scene.add(cur);
 LIGHT.uNear.value=rt.depthTexture;LIGHT.uNearM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(sc.projectionMatrix).multiply(sc.matrixWorldInverse);LIGHT.uNearOn.value=1;return j;};
(window as any).shot=(p:number[],t:number[],fov:number)=>{cam.fov=fov;cam.position.set(p[0],p[1],p[2]);cam.lookAt(t[0],t[1],t[2]);cam.updateProjectionMatrix();r.render(scene,cam);return r.info.render.triangles;};
