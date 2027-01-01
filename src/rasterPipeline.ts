/**
 * Stage 35 dynamic resolution with a sharpening upscaler (what console and mobile engines do with FSR / SGSR).
 * The canvas keeps its full size. While the camera moves the scene is drawn into a part of it, copied to a texture (on tile based GPUs the
 * 4x MSAA samples are resolved inside the tile memory on the way) and enlarged with a five tap Catmull-Rom filter plus contrast limited
 * sharpening. Changing the scale is free: no buffer is reallocated. A resting camera gets the full resolution without any filter.
 */
import * as T from 'three';
const FRAG=`precision highp float;uniform highp sampler2D uT;uniform vec4 uS;uniform vec2 uI;uniform float uK;
vec3 t(vec2 p){return texture2D(uT,clamp(p,vec2(.5),uS.zw-.5)*uI).rgb;}
void main(){
 vec2 p=gl_FragCoord.xy*uS.xy,c=floor(p-.5)+.5,f=p-c;
 vec2 a=f*(-.5+f*(1.-.5*f)),b=1.+f*f*(-2.5+1.5*f),d=f*(.5+f*(2.-1.5*f)),e=f*f*(-.5+.5*f),m=b+d,q=c+d/m;
 vec3 s=t(q),l=t(vec2(c.x-1.,q.y)),r=t(vec2(c.x+2.,q.y)),u=t(vec2(q.x,c.y-1.)),v=t(vec2(q.x,c.y+2.));
 vec4 w=vec4(a.x*m.y,e.x*m.y,m.x*a.y,m.x*e.y);float g=m.x*m.y;
 vec3 o=(s*g+l*w.x+r*w.y+u*w.z+v*w.w)/(g+w.x+w.y+w.z+w.w);
 vec3 lo=min(s,min(min(l,r),min(u,v))),hi=max(s,max(max(l,r),max(u,v))),z=hi-lo;
 float k=uK*(1.-smoothstep(.2,.75,max(z.r,max(z.g,z.b))));
 o+=(s-.25*(l+r+u+v))*k;
 gl_FragColor=vec4(clamp(o,lo-z*.18,hi+z*.18),1.);
}`;
export class RasterPipeline{
 /** pixels per CSS pixel of the scene pass; the canvas itself stays at `out` */
 ratio:number;copies=0;
 private tex:T.FramebufferTexture|null=null;private quad=new T.Scene();private cam=new T.OrthographicCamera(-1,1,1,-1,0,1);private mat:T.ShaderMaterial;private w=0;private h=0;
 constructor(private renderer:T.WebGLRenderer,readonly out:number,initial:number,sharpen=.35){this.ratio=Math.min(out,initial);
  this.mat=new T.ShaderMaterial({name:'raster-upscale',uniforms:{uT:{value:null},uS:{value:new T.Vector4()},uI:{value:new T.Vector2()},uK:{value:sharpen}},vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FRAG,depthTest:false,depthWrite:false,toneMapped:false});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));const m=new T.Mesh(g,this.mat);m.frustumCulled=false;this.quad.add(m);this.measure();}
 get scaled(){return this.ratio<this.out*.985;}
 private measure(){const c=this.renderer.domElement,s=this.scaled?this.ratio/this.out:1;this.w=Math.max(16,Math.round(c.width*s));this.h=Math.max(16,Math.round(c.height*s));}
 /** size of the scene pass in pixels, for everything that depends on the projected size */
 get width(){this.measure();return this.w;}
 get height(){this.measure();return this.h;}
 render(draw:()=>void){
  const r=this.renderer;this.measure();if(!this.scaled){draw();return;}
  const W=r.domElement.width,H=r.domElement.height,w=this.w,h=this.h,p=r.getPixelRatio(),e=.01/p;
  r.setViewport(0,0,w/p+e,h/p+e);r.setScissor(0,0,w/p+e,h/p+e);r.setScissorTest(true);
  try{draw();}finally{r.setScissorTest(false);r.setViewport(0,0,W/p+e,H/p+e);r.setScissor(0,0,W/p+e,H/p+e);}
  const gl=r.getContext() as WebGL2RenderingContext;if(gl.isContextLost())return;
  if(!this.tex||this.tex.image.width!==W||this.tex.image.height!==H){this.tex?.dispose();this.tex=new T.FramebufferTexture(W,H);if(!gl.getContextAttributes()?.alpha){this.tex.format=T.RGBFormat;this.tex.internalFormat='RGB8';}/* same components as the canvas, otherwise the copy is invalid */this.tex.minFilter=this.tex.magFilter=T.LinearFilter;this.mat.uniforms.uT.value=this.tex;}
  const props=(r as any).properties.get(this.tex);if(!props.__webglTexture)r.initTexture(this.tex);
  r.state.activeTexture(gl.TEXTURE0);r.state.bindTexture(gl.TEXTURE_2D,(r as any).properties.get(this.tex).__webglTexture);gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h);r.state.unbindTexture();this.copies++;
  const u=this.mat.uniforms;u.uS.value.set(w/W,h/H,w,h);u.uI.value.set(1/W,1/H);const auto=r.info.autoReset;r.info.autoReset=false;try{r.render(this.quad,this.cam);}finally{r.info.autoReset=auto;}
 }
}
