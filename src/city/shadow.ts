/** Two small sun maps instead of one big one redrawn every frame:
 *  the cached one (houses and trees, 140 m) is redrawn in pieces after the player has walked some metres,
 *  the dynamic one (player, nearest cars and people, 20 m) is a 512 px map drawn each frame. */
import * as T from 'three';
import {LIGHT} from './light';
const B=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
function target(s:number){const rt=new T.WebGLRenderTarget(s,s,{depthBuffer:true,stencilBuffer:false});rt.texture.generateMipmaps=false;const d=new T.DepthTexture(s,s,T.UnsignedIntType);d.compareFunction=T.LessEqualCompare;d.minFilter=d.magFilter=T.LinearFilter;rt.depthTexture=d;return rt;}
function aim(c:T.OrthographicCamera,x:number,y:number,z:number,half:number,size:number,far:number){const d=LIGHT.uSun.value;c.left=c.bottom=-half;c.right=c.top=half;c.near=1;c.far=far;c.up.set(0,1,0);c.position.set(x,y,z).addScaledVector(d,far*.6);c.lookAt(x,y,z);c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert();
 // snap to whole texels, otherwise edges crawl while walking
 const q=2*half/size,v=new T.Vector3(x,y,z).applyMatrix4(c.matrixWorldInverse),sx=v.x-Math.round(v.x/q)*q,sy=v.y-Math.round(v.y/q)*q;void sx;void sy;const o=new T.Vector3().applyMatrix4(c.matrixWorldInverse);const fx=o.x-Math.round(o.x/q)*q,fy=o.y-Math.round(o.y/q)*q;c.translateX(fx);c.translateY(fy);c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert();c.updateProjectionMatrix();}
const wall=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false,polygonOffset:true,polygonOffsetFactor:2.2,polygonOffsetUnits:4});
export class SunMaps{private near=[target(4),target(4)];private cams=[new T.OrthographicCamera(),new T.OrthographicCamera()];private cur=0;private centre=new T.Vector3(1e9,0,0);private step=-1;private list:T.Mesh[]=[];private rest:T.Object3D[]|null=null;private scene=new T.Scene();private dyn:T.WebGLRenderTarget;private dynCam=new T.OrthographicCamera();readonly dynScene=new T.Scene();pending=new T.Vector3();redraws=0;
 readonly half=72;constructor(private r:T.WebGLRenderer,private size=2048,private casters:(hit:(b:T.Box3)=>boolean)=>T.Mesh[],private trees:(x:number,z:number,r:number)=>T.Object3D[]){for(const t of this.near)t.dispose();this.near=[target(size),target(size)];this.dyn=target(512);LIGHT.uNear.value=this.near[0].depthTexture;LIGHT.uDyn.value=this.dyn.depthTexture;this.scene.matrixWorldAutoUpdate=false;}
 private keep<A>(fn:()=>A){const r=this.r,t=r.getRenderTarget(),ac=r.autoClear;const o=fn();r.autoClear=ac;r.setRenderTarget(t);return o;}
 invalidate(){this.centre.x=1e9;}
 /** returns true while a new map is being built */
 update(x:number,y:number,z:number,all=false){if(this.step<0){if(Math.hypot(x-this.centre.x,z-this.centre.z)<14)return false;this.pending.set(x,y,z);this.step=0;}
  const k=1-this.cur,c=this.cams[k],rt=this.near[k],r=this.r;const draw=()=>{if(this.step===0){aim(c,this.pending.x,this.pending.y,this.pending.z,this.half,this.size,420);const v=new T.Vector3(),H=this.half+2;this.list=this.casters(b=>{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<8;i++){v.set(i&1?b.max.x:b.min.x,i&2?b.max.y:Math.max(-1,b.min.y),i&4?b.max.z:b.min.z).applyMatrix4(c.matrixWorldInverse);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y);}return x1>-H&&x0<H&&y1>-H&&y0<H;});}
   r.setRenderTarget(rt);r.autoClear=false;if(this.step===0)r.clear(true,true,false);const s=this.scene;s.clear();const n=5;const part=this.list.splice(0,n);for(const m of part){const q=new T.Mesh(m.geometry,wall);q.matrixAutoUpdate=false;q.matrixWorld.copy(m.matrixWorld);q.matrix.copy(m.matrix);q.frustumCulled=false;s.add(q);}
   if(part.length)r.render(s,c);if(!part.length&&!this.rest)this.rest=this.trees(this.pending.x,this.pending.z,this.half*1.2);if(!part.length&&this.rest?.length){const t=this.rest.splice(0,2);s.clear();s.add(...t);r.render(s,c);s.clear();}if(!part.length&&!this.rest?.length){this.rest=null;this.step=-1;this.cur=k;this.centre.copy(this.pending);this.redraws++;LIGHT.uNear.value=rt.depthTexture;LIGHT.uNearM.value.copy(B).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);LIGHT.uNearOn.value=1;}else this.step++;};
  this.keep(()=>{do draw();while(all&&this.step>=0);});return this.step>=0;}
 /** the player and his closest neighbours */
 dynamic(x:number,y:number,z:number,on:boolean){LIGHT.uDynOn.value=on?1:0;if(!on)return;aim(this.dynCam,x,y+.6,z,10,512,60);this.keep(()=>{this.r.setRenderTarget(this.dyn);this.r.autoClear=true;this.r.render(this.dynScene,this.dynCam);});LIGHT.uDynM.value.copy(B).multiply(this.dynCam.projectionMatrix).multiply(this.dynCam.matrixWorldInverse);}
}
