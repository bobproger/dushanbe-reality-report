/** Kit mesh -> the packed vertex format of the runtime: 20 bytes per vertex
 *  int16 x,y,z (scale metres/unit, relative to origin), int16 layer | int8 n.xyz,0 | int16 u,v (1/1024 tile) | uint8 tint.rgb (sqrt), ao */
export const STRIDE=20;
export function pack(k,origin=[0,0,0],scale){const n=k.P.length/3;if(!scale){let m=0;for(let i=0;i<k.P.length;i++)m=Math.max(m,Math.abs(k.P[i]-origin[i%3]));scale=Math.max(1/500,m/32760);}
 const b=Buffer.alloc(n*STRIDE),map=new Map(),re=new Uint32Array(n);let c=0;const cl=(v,a)=>Math.max(-a,Math.min(a,Math.round(v)));
 for(let i=0;i<n;i++){const o=c*STRIDE;for(let j=0;j<3;j++)b.writeInt16LE(cl((k.P[3*i+j]-origin[j])/scale,32767),o+2*j);b.writeInt16LE(k.L[i],o+6);for(let j=0;j<3;j++)b.writeInt8(cl(k.N[3*i+j]*127,127),o+8+j);b.writeInt8(0,o+11);b.writeInt16LE(cl(k.U[2*i]*1024,32767),o+12);b.writeInt16LE(cl(k.U[2*i+1]*1024,32767),o+14);for(let j=0;j<4;j++)b.writeUInt8(k.C[4*i+j],o+16+j);
  if(Math.abs(k.U[2*i])>31.99||Math.abs(k.U[2*i+1])>31.99)pack.over=(pack.over||0)+1;const key=b.toString('latin1',o,o+STRIDE),q=map.get(key);if(q===undefined){map.set(key,c);re[i]=c++;}else re[i]=q;}
 const idx=new Uint32Array(k.I.length);let m=0;for(let i=0;i<k.I.length;i+=3){const a=re[k.I[i]],d=re[k.I[i+1]],e=re[k.I[i+2]];if(a===d||d===e||a===e)continue;idx[m++]=a;idx[m++]=d;idx[m++]=e;}
 return{vertex:new Uint8Array(b.buffer,b.byteOffset,c*STRIDE).slice(),count:c,index:idx.slice(0,m),scale,origin};}
