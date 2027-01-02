/** Larger facade pieces shared by landmarks and ordinary houses. */
import {Kit,M,arch,rect,circle,ccw,offset,FOUND,v3} from './kit.mjs';
import {G,W,flag} from './lm_a.mjs';
const {PI,sin,cos,round,max,min,floor}=Math;
export const edge=(f,u0,u1,d=0,k)=>[k.fp(f,u0,0,d),k.fp(f,u1,0,d)].map(p=>[p[0],p[2]]);
/** straight moulding along a facade frame */
export function strip(k,f,u0,u1,y,prof,mat){k.sweep(edge(f,u0,u1,0,k),f.o[1]+y,prof,mat,{closed:false});if(k.lod<1)for(const[u,s]of[[u0,-1],[u1,1]]){const P=prof.map(q=>k.fp(f,u,y+q[1],q[0]));for(let i=1;i+1<P.length;i++)s>0?k.tri(P[0],P[i+1],P[i],mat):k.tri(P[0],P[i],P[i+1],mat);}}
export const CORN=(o,h)=>[[0,0],[o*.25,0],[o*.25,h*.25],[o*.55,h*.5],[o*.9,h*.58],[o*.9,h*.75],[o,h*.8],[o,h],[0,h]];
export const BAND=(o,h)=>[[0,0],[o,0],[o,h],[0,h]];
/** pilaster with plain base and cap */
export function pilaster(k,f,u,y0,y1,w,d,mat,cap=mat){if(k.lod>1)return;const b=(u0,u1,a,c,dd,m)=>{const P=(x,y,z)=>k.fp(f,x,y,z);k.quad(P(u0,a,dd),P(u1,a,dd),P(u1,c,dd),P(u0,c,dd),m);k.quad(P(u0,a,0),P(u0,a,dd),P(u0,c,dd),P(u0,c,0),m,{ao:.8});k.quad(P(u1,a,dd),P(u1,a,0),P(u1,c,0),P(u1,c,dd),m,{ao:.8});if(!k.lod)k.quad(P(u0,c,dd),P(u1,c,dd),P(u1,c,0),P(u0,c,0),m);};
 b(u-w/2,u+w/2,y0,y1,d,mat);if(!k.lod){b(u-w*.62,u+w*.62,y0,y0+w*.45,d*1.35,cap);b(u-w*.6,u+w*.6,y1-w*.28,y1,d*1.5,cap);b(u-w*.56,u+w*.56,y1-w*.75,y1-w*.5,d*1.2,cap);}}
/** classical facade: rusticated ground floor, regular windows with surrounds, pilasters, cornice, attic balustrade */
export function classic(k,a,b,y0,o){const{floors=3,fh=4.2,gh=4.8,bay=4.2,wall,trim,ground=wall,w=1.5,h=2.3,pil='flat',pd=.28,pw=.75,pdbl=false,pilFrom=1,cor=.9,corH=1.3,attic=1.1,arched=-1,garch=false,surround=true,skip=()=>false,corner=1.2,sill=true,top='balustrade',glassRow,base=.9,cells}=o,f=k.frame(a,b,y0),L=f.L,n=max(1,round((L-2*corner)/bay)),bw=(L-2*corner)/n,H=gh+(floors-1)*fh;
 const C=i=>corner+(i+.5)*bw;for(let fl=0;fl<floors;fl++){const v0=fl?gh+(fl-1)*fh:FOUND-y0,v1=gh+fl*fh,ops=[],arc=fl===arched||(fl===0&&garch);for(let i=0;i<n;i++){if(skip(i,fl,n))continue;const yy=(fl?v0+.95:base+.35),hh=arc?h+.35:fl?h:min(gh-base-1,h+.3);ops.push(W(C(i),yy,w,hh,{t:arc?'round':'rect',cell:cells?cells(i,fl):undefined,reveal:trim}));}
  k.wall(f,0,L,v0,v1,fl?wall:ground,k.lod>1?[]:ops);if(!k.lod&&surround&&fl)for(const q of ops){const u0=q.cx-w/2-.14,u1=q.cx+w/2+.14;if(sill){const P=(u,v,d)=>k.fp(f,u,v,d);k.quad(P(u0,q.y-.16,.14),P(u1,q.y-.16,.14),P(u1,q.y,.14),P(u0,q.y,.14),trim);k.quad(P(u0,q.y,.14),P(u1,q.y,.14),P(u1,q.y,0),P(u0,q.y,0),trim);}if(q.t==='rect'){const P=(u,v,d)=>k.fp(f,u,v,d);k.quad(P(u0,q.y+q.h+.02,.16),P(u1,q.y+q.h+.02,.16),P(u1,q.y+q.h+.3,.2),P(u0,q.y+q.h+.3,.2),trim);k.quad(P(u0,q.y+q.h+.3,.2),P(u1,q.y+q.h+.3,.2),P(u1,q.y+q.h+.32,0),P(u0,q.y+q.h+.32,0),trim);k.quad(P(u0,q.y+q.h+.02,0),P(u1,q.y+q.h+.02,0),P(u1,q.y+q.h+.02,.16),P(u0,q.y+q.h+.02,.16),trim,{ao:.5});}}}
 if(base)k.face(f,[[0,FOUND-y0],[L,FOUND-y0],[L,base],[0,base]],[],G.granG,.12),k.quad(k.fp(f,0,base,.12),k.fp(f,L,base,.12),k.fp(f,L,base,0),k.fp(f,0,base,0),G.granG);
 if(gh)strip(k,f,0,L,gh-.42,CORN(.34,.42),trim);
 if(pil!=='none'&&k.lod<2){const py0=pilFrom?gh:base;for(let i=0;i<=n;i++){const u=corner+i*bw;if(pil==='flat'){if(pdbl)for(const s of[-.55,.55])pilaster(k,f,u+s*pw*1.3,py0,H-.2,pw,pd,trim);else pilaster(k,f,u,py0,H-.2,pw,pd,trim);}else{const p=k.fp(f,u,0,pd);k.column(p[0],p[2],y0+py0,y0+H-.1,pw/2,trim,{cap:pil,seg:12});}}}
 strip(k,f,0,L,H,CORN(cor,corH),trim);if(!k.lod)for(let i=0;i<floor(L/.9);i++){const u=.45+i*.9,P=(x,y,d)=>k.fp(f,x,y,d);k.quad(P(u-.13,H+corH*.3,cor*.78),P(u+.13,H+corH*.3,cor*.78),P(u+.13,H+corH*.56,cor*.82),P(u-.13,H+corH*.56,cor*.82),trim,{ao:.8});}
 if(attic){const p=edge(f,.15,L-.15,-.25,k);if(top==='balustrade'){k.balustrade(p,y0+H+corH,attic,trim,{step:.55});for(let i=0;i<=n&&k.lod<2;i++){const c=k.fp(f,corner+i*bw,0,-.25);k.box(c[0]-.32,y0+H+corH,c[2]-.32,c[0]+.32,y0+H+corH+attic*1.15,c[2]+.32,trim);}}else k.face(f,[[0,H+corH],[L,H+corH],[L,H+corH+attic],[0,H+corH+attic]],[],wall);}
 return H+corH;}
/** pointed-arch niche in a rectangular majolica field */
export function iwan(k,f,cx,y,pw,ph,aw,ah,{depth=.5,fill=null,span,rim,off=.06,seg=9,reveal,uv,noSill}={}){const p=arch('pointed',cx,y,aw,ah,k.lod?4:seg);if(span)k.face(f,[[cx-pw/2,y],[cx+pw/2,y],[cx+pw/2,y+ph],[cx-pw/2,y+ph]],[p],span,off);if(rim&&!k.lod){k.tube([...p.slice(1),p[0]].map(q=>k.fp(f,q[0],q[1],off+.02)),.11,rim,5);}k.open(f,p,depth+off,reveal||rim||span,fill,{d:off,uv,noSill});return p;}
/** dome with raised white gores */
export function goreDome(k,x,z,y,r,h,body,ribm,n,type='persian'){k.dome(x,z,y,r,h,body,{type,seg:n>20?32:20});if(k.lod<2){const P=Kit.DOME[type];for(let i=0;i<(k.lod?n/2:n);i++){const a=i/(k.lod?n/2:n)*PI*2;k.tube(P.slice(0,-1).filter((_,j)=>!k.lod||j%2===0).map(p=>[x+p[0]*r*cos(a),y+p[1]*h,z+p[0]*r*sin(a)]),P.slice(0,-1).filter((_,j)=>!k.lod||j%2===0).map(p=>r*PI/n*.42*(.25+.75*p[0])),ribm,k.lod?3:5);}}}
export const uvM=(f,m)=>(u,v)=>[u/m.su,v/m.sv];
