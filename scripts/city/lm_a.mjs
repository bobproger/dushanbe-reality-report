/** Kohi Navruz, National Museum, Istiqlol tower, flagpole. Proportions: OSM outlines + the photos listed in PHOTO_SOURCES40.md. */
import {Kit,M,arch,rect,circle,ccw,offset,FOUND,v3} from './kit.mjs';
const {PI,sin,cos,atan2,hypot,round,max,min}=Math;
export const G={dark:M('metal','#15181b'),gold:M('metal','#c79a3c'),goldD:M('metal','#9a7226'),steel:M('metal','#8d9296'),white:M('metal','#eceae4'),glass:M('window'),curtain:M('curtain'),office:M('office'),wood:M('wood','#6b4326'),granD:M('granite','#4a4644'),granR:M('granite','#6d4a42'),granG:M('granite','#8c8a86'),slab:M('slab','#c9c2b4'),roof:M('roof','#8f8d88'),grass:M('grass'),hedge:M('hedge'),red:M('metal','#c0262c'),green:M('metal','#1e8a3c')};
/** window with glass cell picked from the atlas */
export const W=(cx,y,w,h,o={})=>({cx,y,w,h,t:o.t||'rect',depth:o.depth??.22,fill:o.fill||G.glass,cell:o.cell||[(round(cx*7+y*3)%4+4)%4,(round(cx*3+y*5)%3+3)%3,4],seg:o.seg||5,reveal:o.reveal,rise:o.rise});
export function flag(k,x,y,z,h,w=2.2,ry=0){k.cyl(x,z,y,y+h,.05,G.steel,{seg:6});const n=k.lod?2:6,hh=w*.5;k.at(x,y+h-hh-.1,z,ry,()=>{for(const[a,b,m]of[[0,.29,G.green],[.29,.71,G.white],[.71,1,G.red]])for(let i=0;i<n;i++){const P=(t,v)=>[.05+t*w,v*hh-.16*t*w*.5,sin(t*7)*.10*w*t];for(const s of[1,-1]){const q=[P(i/n,a),P((i+1)/n,a),P((i+1)/n,b),P(i/n,b)];s>0?k.quad(...q,m):k.quad(q[1],q[0],q[3],q[2],m);}}});}
export function lamp(k,x,z,y=0,h=5,n=3){k.prop('lampClassic',x,y,z);}
// ---------------------------------------------------------------- Kohi Navruz
const nv={st:M('ashlar','#d9cdbb'),sm:M('panel','#ddd2c1'),dk:M('panel','#8a7f74'),or:M('girih','#dccfb8'),blue:M('metal','#9fd3dc'),deep:M('metal','#2b4fa0'),rib:M('metal','#e6dfcf'),pl:M('granite','#7d6a62')};
/** two-storey palace front with a loggia above, from a to b (outside on the right-hand rule of the kit) */
function navFront(k,a,b,y0,{bay=5.2,h1=8.2,h2=8.6,loggia=true,plinth=1.6,ends=true}={}){const f=k.frame(a,b,y0),L=f.L,n=max(1,round((L-2)/bay)),e=(L-n*bay)/2,m=nv;
 k.face(f,[[0,FOUND-y0],[L,FOUND-y0],[L,plinth],[0,plinth]],[],m.pl,.25);k.quad(k.fp(f,0,plinth,.25),k.fp(f,L,plinth,.25),k.fp(f,L,plinth,0),k.fp(f,0,plinth,0),m.sm);
 const o1=[],o2=[];for(let i=0;i<n;i++){const c=e+(i+.5)*bay;for(const s of[-.24,.24]){o1.push(W(c+s*bay,plinth+.5,1.25,2.3),W(c+s*bay,plinth+3.3,1.25,2.2));}}
 k.wall(f,0,L,plinth,h1,m.st,k.lod>1?[]:o1);
 if(k.lod<2)for(let i=0;i<=n;i++){const c=e+i*bay;for(const s of i===0?[.42]:i===n?[-.42]:[-.42,.42]){const P=(u,d)=>k.fp(f,c+s+u,0,d);const q=[P(-.27,.04),P(.27,.04),P(.27,.42),P(-.27,.42)].map(p=>[p[0],p[2]]);k.prism([q[3],q[2],q[1],q[0]],y0+plinth,y0+h1-1.1,m.dk);}}
 const F=(y,out,h,mt)=>{const p=[k.fp(f,0,0,0),k.fp(f,L,0,0)].map(p=>[p[0],p[2]]);k.sweep(p,y0+y,[[.0,0],[out*.5,0],[out*.5,h*.35],[out*.8,h*.45],[out*.8,h*.7],[out,h*.78],[out,h],[0,h]],mt,{closed:false});};
 F(h1-1.1,.75,1.1,m.sm);if(!k.lod)for(let i=0;i<L/.62;i++){const u=.3+i*.62,A=k.fp(f,u,h1-.72,.38),B=k.fp(f,u+.3,h1-.72,.38);k.quad(k.fp(f,u,h1-.72,.62),k.fp(f,u+.3,h1-.72,.62),k.fp(f,u+.3,h1-.45,.62),k.fp(f,u,h1-.45,.62),m.dk);}
 const top=h1+h2,d=loggia?2.6:0;// upper wall, set back when there is a loggia
 const o=[];for(let i=0;i<n;i++){const c=e+(i+.5)*bay;for(const s of[-.22,.22])o.push(W(c+s*bay,h1+1.0,1.2,4.6,{t:'round'}));}k.wall(f,0,L,h1,top-1.5,m.st,k.lod>1?[]:o,{d:-d});
 if(loggia){k.quad(k.fp(f,0,h1,0),k.fp(f,L,h1,0),k.fp(f,L,h1,-d),k.fp(f,0,h1,-d),m.sm,{ao:.8});k.quad(k.fp(f,0,top-1.5,-d),k.fp(f,L,top-1.5,-d),k.fp(f,L,top-1.5,0),k.fp(f,0,top-1.5,0),m.or,{ao:.55});
  for(let i=0;i<=n;i++){const p=k.fp(f,e+i*bay,0,-.55);k.column(p[0],p[2],y0+h1,y0+top-1.5,.42,m.sm,{cap:'tajik',seg:12});}
  if(k.lod<2)for(let i=0;i<n;i++){const A=k.fp(f,e+i*bay+.5,0,-.55),B=k.fp(f,e+(i+1)*bay-.5,0,-.55);k.balustrade([[A[0],A[2]],[B[0],B[2]]],y0+h1,1.05,m.sm,{step:.42});}
  for(const u of[0,L]){const s=u?1:-1,A=k.fp(f,u,h1,0),B=k.fp(f,u,h1,-d),C=k.fp(f,u,top-1.5,-d),D=k.fp(f,u,top-1.5,0);}}
 {const p=[k.fp(f,0,0,0),k.fp(f,L,0,0)].map(p=>[p[0],p[2]]);k.sweep(p,y0+top-1.5,[[0,0],[.12,0],[.12,.7],[.35,.8],[.8,1.05],[.95,1.15],[.95,1.5],[.2,1.5],[.2,1.6]],m.sm,{closed:false});
  if(!k.lod)for(let i=0;i<n;i++)for(const s of[.25,.75]){const u=e+(i+s)*bay;k.quad(k.fp(f,u-.9,top-1.36,.15),k.fp(f,u+.9,top-1.36,.15),k.fp(f,u+.9,top-.9,.15),k.fp(f,u-.9,top-.9,.15),m.or);}
  const q=p.map(p=>p);k.balustrade([k.fp(f,.2,0,.0),k.fp(f,L-.2,0,.0)].map(p=>[p[0],p[2]]),y0+top,1.15,m.sm,{step:.5});
  if(k.lod<2)for(let i=0;i<=n;i++){const c=k.fp(f,e+i*bay,0,.02);k.box(c[0]-.45,y0+top,c[2]-.45,c[0]+.45,y0+top+1.45,c[2]+.45,m.sm);}}
 return top;}
function navDome(k,x,z,y,r,h){const m=nv;k.lathe(x,z,y,[[r*1.04,0],[r*1.04,r*.10],[r*1.1,r*.13],[r*1.1,r*.2],[r*1.0,r*.22],[r,r*.3]],m.sm,{seg:40,smooth:false});const P=Kit.DOME.persian.map(p=>[p[0]*r*.97,p[1]*h]),Y=y+r*.3;k.lathe(x,z,Y,P,m.blue,{seg:40});
 if(k.lod<2){const n=8;for(let i=0;i<n;i++){const a=i/n*PI*2;k.tube(P.slice(0,-1).map(p=>[x+p[0]*1.012*cos(a),Y+p[1],z+p[0]*1.012*sin(a)]),r*.018,m.rib,5);
  // painted zigzag and scrolls of each segment
  const on=(t,h2,e=1.006)=>{const A=a+t*PI*2/n;let R=0;for(let j=0;j+1<P.length;j++)if(h2*h>=P[j][1]&&h2*h<=P[j+1][1]){const q=(h2*h-P[j][1])/(P[j+1][1]-P[j][1]);R=P[j][0]+(P[j+1][0]-P[j][0])*q;}return[x+R*e*cos(A),Y+h2*h,z+R*e*sin(A)];};
  for(let s=0;s<4;s++){const t0=s/4,t1=(s+.5)/4,t2=(s+1)/4,N=v3.norm([cos(a+t1*PI*2/n),.35,sin(a+t1*PI*2/n)]);k.mesh([on(t0,.02),on(t2,.02),on(t1,.20)],[0,2,1],N,m.deep);if(!k.lod)k.tube([on(t0,.05,1.01),on(t1,.22,1.01),on(t2,.05,1.01)],r*.012,M('metal','#e2c64a'),4);}
  if(!k.lod)for(const[c,pts]of[['#d6454a',[[.5,.30],[.36,.42],[.38,.54],[.5,.50],[.62,.54],[.64,.42],[.5,.30]]],['#3f79b8',[[.22,.34],[.3,.5],[.5,.62],[.7,.5],[.78,.34]]],['#e2c64a',[[.3,.62],[.5,.74],[.7,.62]]]])k.tube(pts.map(p=>on(p[0],p[1],1.008)),r*.010,M('metal',c),4);}}
 k.finial(x,z,Y+h,r*.55,G.gold);}
function navPavilion(k,x,z,r=5){const m=nv;k.lathe(x,z,FOUND,[[r*.95,0],[r*.95,1.8-FOUND],[r*1.1,1.9-FOUND],[r*1.1,2.3-FOUND]],m.pl,{seg:24,smooth:false});k.flat(circle(x,z,r*1.1,24),2.3,m.sm);for(let i=0;i<10;i++){const a=i/10*PI*2+(i%2?.12:-.12);k.column(x+cos(a)*r*.86,z+sin(a)*r*.86,2.3,9.2,.34,m.sm,{cap:'tajik',seg:10});}
 k.lathe(x,z,9.2,[[r*.6,0],[r*1.0,0],[r*1.0,.5],[r*1.06,.6],[r*1.06,1.4],[r*1.14,1.6],[r*1.14,2.2],[r*.9,2.2]],m.sm,{seg:28,smooth:false});k.flat(circle(x,z,r,24),9.25,m.or,{down:true});navDome(k,x,z,11.3,r*.9,r*.72);k.solid(circle(x,z,r*1.05,12),0,2.2);}
export function navruz(k){const m=nv,y=.9;
 k.podium(rect(-66,-96,66,30),FOUND,.3,G.granG,G.slab);
 // wings (swept forward), long rear hall, portal
 const wing=s=>{const ry=s*.235,P=(u,w)=>[s*(15+u*cos(.235)+w*sin(.235)),3+u*sin(.235)*.9-w*cos(.235)];const q=[P(0,0),P(48,0),P(48,32),P(0,32)];return s>0?q:[q[1],q[0],q[3],q[2]];};
 for(const s of[1,-1]){const q=wing(s);const H=navFront(k,q[0],q[1],y,{});navFront(k,q[2],q[3],y,{loggia:false});const e=s>0?[q[1],q[2]]:[q[3],q[0]];navFront(k,e[0],e[1],y,{loggia:false});const p=ccw(q);k.flat(offset(p,-.3),y+H-.02,G.roof);k.solid(p,0,18);
  // open loggia needs the roof slab and side cheeks
  for(const c of[s>0?q[1]:q[0]]){const cx=c[0]-s*3.2,cz=c[1]-3.5;k.lathe(cx,cz,y+H,[[3.1,0],[3.1,.5],[2.7,.6]],m.sm,{seg:8,smooth:false});navDome(k,cx,cz,y+H+.5,2.5,2.0);}}
 const bx=21,z0=-26,z1=-76;const H=navFront(k,[bx,z0],[bx,z1],y,{});navFront(k,[-bx,z1],[-bx,z0],y,{});k.flat(rect(-bx+.3,z1,bx-.3,z0),y+H-.02,G.roof);k.solid(rect(-bx,z1,bx,z0),0,18);
 // lake rotunda
 const cz=-76,R=21.5,N=18;k.lathe(0,cz,FOUND,[[R-3.4,0],[R-3.4,y+15-FOUND]],m.st,{seg:48});for(let i=0;i<N;i++){const a=PI+i/(N-1)*PI,x=cos(a)*(R-.8),z=cz+sin(a)*(R-.8);k.column(x,z,y,y+14.2,.95,m.sm,{cap:'tajik',seg:14});}
 if(k.lod<2)for(let i=0;i<N-1;i++){const a=PI+(i+.5)/(N-1)*PI,r=R-3.35,t=.055;for(const[yy,hh]of[[1.2,5],[7.6,5]]){const P=(t2,v)=>[cos(a+t2)*r,y+yy+v,cz+sin(a+t2)*r];k.quad(P(t,0),P(-t,0),P(-t,hh),P(t,hh),G.glass,{uv:[[.01,.51],[.24,.51],[.24,.74],[.01,.74]],n:[cos(a),0,sin(a)]});}}
 k.lathe(0,cz,y+14.2,[[R-3.4,0],[R,0],[R,1.1],[R+.5,1.3],[R+.5,2],[R+.9,2.2],[R+.9,2.8],[R-.4,2.8],[R-.4,3.6]],m.sm,{seg:56,smooth:false});k.flat(circle(0,cz,R-.4,40),y+17.9,G.roof);if(k.lod<2)k.balustrade(Array.from({length:21},(_,i)=>{const a=PI-.1+i/20*(PI+.2);return[cos(a)*(R+.4),cz+sin(a)*(R+.4)];}),y+17,1.15,m.sm,{step:.5});
 k.lathe(0,cz,y+17.8,[[15.6,0],[15.6,2.6],[16.4,2.9],[16.4,3.5],[15,3.5]],m.sm,{seg:48,smooth:false});navDome(k,0,cz,y+20.4,15,12.6);k.solid(circle(0,cz,R-3,20),0,24);
 // portal
 const pz=7,pd=13,hw=16,ph=27,f=k.frame([-hw,pz],[hw,pz],y);
 for(const s of[-1,1]){for(const[c,w,o]of[[13.6,2.1,.9],[9.6,1.7,.55]]){k.box(s*c-w,FOUND,pz-1,s*c+w,y+ph,pz+o,m.st,{faces:'fblr'});if(k.lod<2){for(const t of[-.62,0,.62])k.box(s*c+t*w-.16,y+2,pz+o,s*c+t*w+.16,y+ph-4.6,pz+o+.12,m.dk,{faces:'flrt'});for(const yy of[ph-3.7])k.box(s*c-w*.55,y+yy,pz+o,s*c+w*.55,y+yy+1.9,pz+o+.1,m.or,{faces:'flrtd'});}
   k.cornice(rect(s*c-w,pz-1,s*c+w,pz+o),y+ph,.5,1.4,m.sm);k.box(s*c-w*1.05,y+ph+1.4,pz-1,s*c+w*1.05,y+ph+3,pz+o+.1,m.sm);if(k.lod<2)navDome(k,s*c,pz-.2,y+ph+3,1.35,1.15);}}
 const iw=7.8;k.wall(f,hw-iw-.3,hw+iw+.3,0,ph,m.or,[{t:'pointed',cx:hw,y:0,w:11.4,h:16.5,depth:9,fill:null,reveal:m.sm,seg:12}],{d:0});
 if(!k.lod){const p=arch('pointed',hw,0,12.6,17.2,12);k.tube(p.slice(2).concat([p[0]]).map(q=>k.fp(f,q[0],q[1],.06)),.16,m.sm,5);}
 k.wall(k.frame([-5.9,pz-8.9],[5.9,pz-8.9],y),0,11.8,0,17,m.sm,[{t:'pointed',cx:5.9,y:.05,w:7.5,h:11,depth:.5,fill:G.wood,uv:(u,v)=>[u/3.6,v/5.2]}]);
 k.box(-9.7,y+ph-4.5,pz-.2,9.7,y+ph-1.1,pz+.75,m.sm,{faces:'flrtd'});k.text('КОХИ НАВРӮЗ',0,y+ph-3.6,pz+.9,1.7,G.gold,{font:'script',depth:.15});
 k.sweep([[-hw-.1,pz-pd],[-hw-.1,pz+.2],[hw+.1,pz+.2],[hw+.1,pz-pd]],y+ph,[[0,0],[.5,.3],[.9,.9],[.9,1.4],[0,1.4]],m.sm,{closed:false});k.prism(rect(-hw,pz-pd-20,hw,pz-9.3),y+8,y+ph+1.2,m.st,null);k.flat(rect(-hw,pz-pd-20,hw,pz-.6),y+ph+1.2,G.roof);for(const s of[-1,1])k.box(s>0?hw-.1:-hw,FOUND,pz-pd,s>0?hw:-hw+.1,y+ph+1.2,pz-.6,m.st,{faces:s>0?'r':'l'});k.solid(rect(-hw,pz-pd-20,-5.8,pz),0,28);k.solid(rect(5.8,pz-pd-20,hw,pz),0,28);k.solid(rect(-6,pz-pd-20,6,pz-8.8),0,28);
 if(k.lod<2)k.balustrade([[-hw+.6,pz+.1],[hw-.6,pz+.1]],y+ph+1.4,1.2,m.sm);navDome(k,0,pz-pd-3,y+ph+1.2,9.6,9.6);flag(k,0,y+ph+16,pz-pd-3,7,3.4);
 // steps, pools with pavilions
 k.stairs(-15,15,pz+4.2,.3,y,G.slab,{n:4,run:.5});k.podium(rect(-15,pz-1,15,pz+2.2),.3,y,G.granG,G.slab);for(const s of[-1,1]){k.ring?.();navPavilion(k,s*46,-58,5.4);k.extra.push({water:circle(s*46,-58,12,28),y:.45,rim:1});}
 k.lod<2&&[[-58,20],[58,20],[-30,24],[30,24],[-60,-20],[60,-20]].forEach(p=>k.prop('lampClassic',p[0],.3,p[1]));}
// ---------------------------------------------------------------- National Museum
const mu={br:M('brick','#a4685a'),st:M('ashlar','#d8c9b2'),sm:M('panel','#dccfba'),rf:M('seam','#9c6f66'),pl:M('granite','#b9ada0'),gl:M('curtain','#2c5f63'),dr:M('tilefacade','#aaa69c')};
export function museum(k){const m=mu,y=3.6;
 // three temple fronts on a battered plinth, front faces +z
 const X=[[-50,-20],[-14,14],[20,50]];k.sweep([[-52,-8],[-52,2],[52,2],[52,-8]],FOUND,[[3,0],[.2,y-FOUND],[0,y-FOUND]],m.pl,{closed:false});k.flat(rect(-52.4,-44,52.4,2.3),y,G.slab);k.solid(rect(-53,-44,53,3.6),0,18);
 for(const[a,b]of X){const z=-1.2,f=k.frame([a,z],[b,z],y),L=b-a,h=13.4,n=8,ops=[];for(const u of[L*.27,L*.73]){ops.push(W(u,1.2,2.9,4.6),W(u,6.7,2.9,4.4,{t:'round'}));}k.wall(f,0,L,0,h,m.br,ops);
  for(const[x0,x1]of[[a,a-.01],[b+.01,b]])0;k.quad([b,y,z],[b,y,z-20],[b,y+h,z-20],[b,y+h,z],m.br);k.quad([a,y,z-20],[a,y,z],[a,y+h,z],[a,y+h,z-20],m.br);
  for(let i=0;i<=n;i++){const x=a+.5+(L-1)*i/n;k.column(x,z+1.5,y,y+h-.2,.55,m.st,{cap:'doric',seg:14});}
  k.box(a-.3,y+h-.2,z-20,b+.3,y+h+1.4,z+2.2,m.sm);k.cornice(rect(a-.3,z-20,b+.3,z+2.2),y+h+1.4,.7,.9,m.sm);// low copper-red hipped roof
  const zc=z-6,Y=y+h+2.3,T=Y+3.4,o=.6;k.quad([a-o,Y,z+2.8],[b+o,Y,z+2.8],[b-6,T,zc],[a+6,T,zc],m.rf);k.tri([b+o,Y,z+2.8],[b+o,Y,z-20],[b-6,T,zc],m.rf);k.quad([b+o,Y,z-20],[a-o,Y,z-20],[a+6,T,zc],[b-6,T,zc],m.rf);k.tri([a-o,Y,z-20],[a-o,Y,z+2.8],[a+6,T,zc],m.rf);}
 for(const[a,b]of[[-20,-14],[14,20]]){const f=k.frame([a,-6],[b,-6],y);k.wall(f,0,b-a,0,12,m.br,[W((b-a)/2,0,3.4,9,{fill:G.office,cell:[0,0,1]})]);}
 // main hall behind, pale concrete roof, truncated glass cone with the emblem
 const back=[[-52,-22],[52,-22],[52,-52],[40,-52],[40,-46],[-28,-46],[-46,-46],[-55,-40],[-52,-30]];const P=ccw(back);P.forEach((p,i)=>{const q=P[(i+1)%P.length],f=k.frame(p,q,FOUND);if(f.L>12){const n=Math.floor(f.L/5),o=[];for(let j=0;j<n;j++)o.push(W((j+.5)*f.L/n,6,1.5,6));k.wall(f,0,f.L,0,16.6,m.br,k.lod>1?[]:o);}else k.wall(f,0,f.L,0,16.6,m.br);});k.flat(P,16,M('concrete','#cbc5b8'));k.cornice(P,15.4,.7,1.6,m.sm);k.solid(P,0,17);
 const cx=-6,cz=-38;k.lathe(cx,cz,16,[[17.5,0],[17.2,1],[16.6,7],[15,13],[13.4,15.5],[12.6,15.8],[12.2,15.4]],m.dr,{seg:56});k.at(cx,31.4,cz,0,()=>{k.flat(circle(0,0,12.3,40),0,m.gl);emblem(k,11);});
 // long gallery with a saw-tooth roof
 for(const[a,b]of[[[52,-20],[52,-100]],[[34,-100],[34,-46]],[[52,-100],[34,-100]]]){const f=k.frame(a,b,FOUND),n=round(f.L/5),o=[];for(let j=0;j<n;j++)o.push(W((j+.5)*f.L/n,5.6,1.6,7));k.wall(f,0,f.L,0,17,m.br,k.lod>1?[]:o);if(k.lod<2)for(let j=0;j<=n;j++){const p=k.fp(f,j*f.L/n,0,.35);k.column(p[0],p[2],FOUND,14,.45,m.st,{cap:'doric',seg:10});}}
 k.box(33.4,15.2,-100.6,52.6,17,-20,m.sm);for(let i=0;i<9;i++){const z=-24-i*8.2;k.quad([35,17,z],[51,17,z],[51,20.4,z-1.6],[35,20.4,z-1.6],m.rf);k.quad([35,20.4,z-1.6],[51,20.4,z-1.6],[51,17,z-7.6],[35,17,z-7.6],m.rf);for(const x of[35,51]){const t=[[x,17,z],[x,17,z-7.6],[x,20.4,z-1.6]];x>40?k.tri(...t,m.rf):k.tri(t[0],t[2],t[1],m.rf);}}
 k.solid(rect(34,-100,52,-40),0,20);}
/** relief of the state emblem used on the museum roof: crown, seven stars, sunrise, wreath, book (own drawing) */
function emblem(k,R){if(k.lod>1)return;const gold=M('metal','#d8a92c'),wh=M('metal','#e9e6db'),cr=M('metal','#d8cdb4'),red=G.red,gr=G.green,tl=M('metal','#5cc0b0'),y=.12;const bar=(x0,z0,x1,z1,w,mt,h=.3)=>{const d=hypot(x1-x0,z1-z0),n=[-(z1-z0)/d*w/2,(x1-x0)/d*w/2];k.prism([[x0+n[0],z0+n[1]],[x1+n[0],z1+n[1]],[x1-n[0],z1-n[1]],[x0-n[0],z0-n[1]]],0,h,mt,mt);};
 for(let i=0;i<18;i++){const a=PI*(1.08+i/17*.84);bar(cos(a)*R*.30,R*.18+sin(a)*R*.30,cos(a)*R*.62,R*.18+sin(a)*R*.62,.34,gold);}
 k.prism(circle(0,R*.16,R*.3,24),0,.35,gold,gold);k.prism([[-R*.62,R*.38],[0,R*.30],[R*.62,R*.38],[R*.62,R*.16],[0,R*.06],[-R*.62,R*.16]],0,.6,cr,wh);k.prism([[-R*.66,R*.62],[0,R*.54],[R*.66,R*.62],[R*.62,R*.42],[0,R*.34],[-R*.62,R*.42]],0,.5,cr,cr);
 for(const s of[-1,1])for(let i=0;i<11;i++){const a=PI/2+s*(.55+i*.19),r=R*.80,x=cos(a)*r,z=sin(a)*r,c=i%4===0?red:i%4===1?wh:i%4===2?gr:(s>0?gold:wh);bar(x-cos(a)*R*.11,z-sin(a)*R*.11,x+cos(a+.3)*R*.12,z+sin(a+.3)*R*.12,R*.15,c,.35+.05*(i%3));if(i>4)bar(x,z,x+cos(a-s*.9)*R*.2,z+sin(a-s*.9)*R*.2,R*.07,s>0?gold:tl,.4);}
 k.prism([[-R*.22,-R*.16],[R*.22,-R*.16],[R*.26,-R*.34],[R*.13,-R*.26],[0,-R*.40],[-R*.13,-R*.26],[-R*.26,-R*.34]],0,.5,gold,gold);for(let i=0;i<7;i++){const a=PI*(1.2+i*.1);k.prism(circle(cos(a)*R*.62,R*.04+sin(a)*R*.62,R*.045,5),0,.4,gold,gold);}}
// ---------------------------------------------------------------- Istiqlol (Independence) tower, 121 m
const iq={st:M('marble','#e4d9c6'),warm:M('panel','#d9b99a'),gold:M('metal','#cfa64a'),lat:M('panjara','#cda447'),gl:M('curtain','#7d86a8'),gr:M('granite','#8f5f55')};
export function istiqlol(k){const m=iq,s8=(r,r2,n=8,o=PI/8)=>Array.from({length:n*2},(_,i)=>{const a=o-i/(n*2)*PI*2,q=i%2?r2:r;return[q*cos(a),q*sin(a)];});
 k.podium(circle(0,0,34,32),FOUND,.6,m.gr,G.slab);k.prism(s8(31,25),.6,4.2,m.warm,M('slab','#d8cbb5'));k.solid(circle(0,0,27,16),0,20);
 // swelling trumpet base with eight buttresses and screens between them
 const B=[[22.5,0],[19,3],[15.6,8],[13,14],[11.6,20],[11.2,23]];k.lathe(0,0,4.2,B,M('office','#4c5a50'),{seg:32,uvr:20});for(let i=0;i<8;i++){const a=i/8*PI*2+PI/8,w=.19;const P=(t,r,y)=>[cos(a+t)*r,y,sin(a+t)*r];for(let j=0;j+1<B.length;j++){const[r0,y0]=B[j],[r1,y1]=B[j+1],q=1.07,w0=w*(.8+.5*r0/22),w1=w*(.8+.5*r1/22);k.quad(P(w0,r0*q,4.2+y0),P(-w0,r0*q,4.2+y0),P(-w1,r1*q,4.2+y1),P(w1,r1*q,4.2+y1),m.warm);if(k.lod<2)for(const s of[-1,1]){const c=[P(s*w0,r0*q,4.2+y0),P(s*w0,r0*.98,4.2+y0),P(s*w1,r1*.98,4.2+y1),P(s*w1,r1*q,4.2+y1)];s>0?k.quad(c[1],c[0],c[3],c[2],m.st):k.quad(...c,m.st);}}
  const b=a+PI/8;k.at(cos(b)*25.5,0,sin(b)*25.5,PI/2-b,()=>{k.box(-4,FOUND,-3,4,7.2,3.4,m.warm);if(k.lod<2){k.cornice(rect(-4,-3,4,3.4),7.2,.5,.9,m.st);const f=k.frame([-4,3.42],[4,3.42],.6);k.open(f,arch('pointed',4,0,4.2,5.6),.0,m.st,i%2?G.wood:G.office,{uv:(u,v)=>[u/3,v/5]});k.lathe(0,0,8,[[2.6,0],[2.6,.7]],m.st,{seg:16});k.dome(0,0,8.7,2.4,2.1,M('seam','#7fa39a'),{type:'persian',seg:18});k.finial(0,0,10.8,1.4,m.gold);}else k.dome(0,0,7.2,2.6,3,M('seam','#7fa39a'),{seg:8});});}
 // ring gallery, shaft with violet-blue glass, eight rising spiral ribbons of pierced gold
 k.lathe(0,0,27.2,[[11.2,0],[13,.6],[13.4,1.4],[13.4,3.2],[14,3.5],[14,4.1],[12.6,4.1],[12.6,5.2],[11.4,5.4],[10.4,6.4],[10,7]],m.gold,{seg:44,smooth:false});if(!k.lod)for(let i=0;i<44;i++){const a=i/44*PI*2;k.box(cos(a)*13.5-.2,28.9,sin(a)*13.5-.2,cos(a)*13.5+.2,30.3,sin(a)*13.5+.2,m.st,{faces:'fblr'});}
 const y0=34,y1=84,R=t=>9.2-2.2*t;k.lathe(0,0,y0,[[R(0)-.9,0],[R(.5)-.9,(y1-y0)/2],[R(1)-.9,y1-y0]],m.gl,{seg:28,uvr:6});if(k.lod<2)for(let i=1;i<9;i++){const t=i/9;k.lathe(0,0,y0+t*(y1-y0)-.25,[[R(t)-.9,0],[R(t)-.55,0],[R(t)-.55,.5],[R(t)-.9,.5]],m.gold,{seg:28,smooth:false});}
 for(const dir of[1,-1])for(let i=0;i<4;i++){const n=k.lod?12:26,w=k.lod>1?.2:.155;for(let j=0;j<n;j++){const A=t=>i/4*PI*2+dir*t*PI*1.55+(dir>0?0:.4),P=(t,e,o)=>{const a=A(t)+e,r=R(t)+o;return[cos(a)*r,y0+t*(y1-y0),sin(a)*r];};const t0=j/n,t1=(j+1)/n,o=dir>0?.35:.1;k.quad(P(t0,w,o),P(t0,-w,o),P(t1,-w,o),P(t1,w,o),m.lat);if(!k.lod){for(const s of[-1,1]){const c=[P(t0,s*w,o),P(t0,s*(w+.03),o+.22),P(t1,s*(w+.03),o+.22),P(t1,s*w,o)];s<0?k.quad(...c,m.gold):k.quad(c[1],c[0],c[3],c[2],m.gold);const d=[P(t0,s*(w+.03),o+.22),P(t0,s*(w+.03),o-.3),P(t1,s*(w+.03),o-.3),P(t1,s*(w+.03),o+.22)];s<0?k.quad(...d,m.gold):k.quad(d[1],d[0],d[3],d[2],m.gold);}}}}
 // head: observation drum, ribbed bell, crown
 k.lathe(0,0,y1,[[6.1,0],[8.6,2.2],[9.2,3],[9.2,5],[9.7,5.3],[9.7,6.2],[8.6,6.2]],m.gold,{seg:36,smooth:false});k.lathe(0,0,y1+6.2,[[7.4,0],[7.4,2.6]],m.lat,{seg:32});k.lathe(0,0,y1+8.8,[[7.6,0],[7.9,.3],[7.9,1],[8.1,1.2],[8.1,4.2],[7.7,4.4]],m.gold,{seg:36,smooth:false});
 if(k.lod<2)for(let i=0;i<24;i++){const a=i/24*PI*2;k.at(0,0,0,0,()=>{const c=cos(a),s=sin(a);k.tube([[c*8.3,y1+8.6,s*8.3],[c*8.45,y1+11,s*8.45],[c*8.35,y1+14.4,s*8.35]],.28,m.gold,5);});}
 k.lathe(0,0,y1+13.2,[[8.3,0],[8.1,.6],[6.6,2.4],[5,4.6],[4.1,7],[3.9,8.2],[3.1,8.4]],m.gold,{seg:k.lod?24:64,rib:{n:24,amp:.07}});
 const cy=y1+21.6;k.lathe(0,0,cy,[[1.6,0],[1.3,1],[1.5,1.6],[2.6,2.6],[4.3,4.4],[4.9,5.4],[4.4,5.6]],m.gold,{seg:20,smooth:false});for(let i=0;i<8;i++){const a=i/8*PI*2;k.at(cos(a)*4.3,cy+5.4,sin(a)*4.3,PI/2-a,()=>{const h=[5.4,3.2][i%2];k.box(-.95,0,-.35,.95,h*.62,.35,m.gold,{faces:'fblrt'});k.box(-.55,h*.62,-.3,.55,h,.3,m.gold,{faces:'fblrt'});});}
 k.lod<2&&circle(0,0,31,12).forEach(p=>k.prop('lampClassic',p[0]*1.02,.6,p[1]*1.02));}
// ---------------------------------------------------------------- flagpole 165 m with a 60 x 30 m flag
export function flagpole(k){const r=1.9;k.podium(circle(0,0,16,28),FOUND,.5,G.granR,G.slab);k.podium(circle(0,0,9,24),.5,1.4,G.granR,G.slab);k.lathe(0,0,1.4,[[5,0],[4.6,2.6],[3.4,3],[3,4.4],[r+.2,4.8]],G.granR,{seg:24,smooth:false});k.lathe(0,0,5,[[r,0],[r*.72,90],[r*.36,158]],G.white,{seg:20});k.ball(0,164.6,0,1.3,G.gold,12);k.solid(circle(0,0,5,10),0,160);
 if(k.extra)k.extra.push({bigflag:[0,163,0,46,23]});}
