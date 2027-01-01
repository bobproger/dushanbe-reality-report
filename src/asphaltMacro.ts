import * as T from 'three';
// Authored deterministic, seamless multi-scale dry asphalt discoloration.
// Real Tehron images show worn mottled gray and local darker repair spots;
// this is material variation, NOT claimed survey of particular cracks or repairs.
export function asphaltMacroTexture(){
 const n=192,data=new Uint8Array(n*n*4);
 function hash(x:number,y:number,s:number){let h=Math.imul(x+97,374761393)^Math.imul(y+33,668265263)^Math.imul(s,2246822519);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
 function noise(u:number,v:number,k:number,seed:number){const x=u*k,y=v*k,i=Math.floor(x),j=Math.floor(y);const tx=x-i,tz=y-j,fx=tx*tx*(3-2*tx),fz=tz*tz*(3-2*tz);const w=(a:number)=>((a%k)+k)%k;const a=hash(w(i),w(j),seed),b=hash(w(i+1),w(j),seed),c=hash(w(i),w(j+1),seed),d=hash(w(i+1),w(j+1),seed);return (a+(b-a)*fx)*(1-fz)+(c+(d-c)*fx)*fz;}
 const clamp=(x:number)=>Math.max(0,Math.min(1,x));
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const u=(i+.5)/n,v=(j+.5)/n;
  const broad=noise(u,v,6,13),mid=noise(u,v,18,19),fine=noise(u,v,47,23);
  // sparse, soft, irregular areas of worn/renewed aggregate, no hard-edged invented repairs
  const wear=noise(u,v,13,41)*.72+noise(u,v,37,43)*.28;
  const patch=T.MathUtils.smoothstep(wear,.66,.90);
  const col=.50+(broad-.5)*.29+(mid-.5)*.23+(fine-.5)*.14-.18*patch;
  const rough=.53+(mid-.5)*.22+(fine-.5)*.28+.12*patch;
  const o=(j*n+i)*4;data[o]=Math.round(255*clamp(col));data[o+1]=Math.round(255*clamp(rough));data[o+2]=0;data[o+3]=255;
 }
 const tex=new T.DataTexture(data,n,n,T.RGBAFormat);tex.name='stage8-authored-dry-asphalt-macro';tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex;
}
