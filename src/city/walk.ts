/** Baked walk grid: 25 cm cells with the height of the floor and the distance to the nearest obstacle.
 *  The player is pushed out along the slope of that distance, so walls are slid along smoothly at any angle. */
import type {Jobs} from './data';
const T=256,TN=20,CN=T*TN;export type Tile={h:Uint8Array,d:Uint8Array};
export class WalkGrid{private ix:Uint32Array;private raw:Uint8Array;private tiles:(Tile|null)[]=new Array(400).fill(null);private busy=new Map<number,Promise<void>>();
 constructor(file:Uint8Array,private jobs:Jobs){this.ix=new Uint32Array(file.slice(0,401*4).buffer);this.raw=file.subarray(401*4);}
 private load(k:number){if(this.tiles[k])return Promise.resolve();let p=this.busy.get(k);if(!p){p=this.jobs.inflate(this.raw.subarray(this.ix[k],this.ix[k+1]),131072).then(b=>{this.tiles[k]={h:b.subarray(0,65536),d:b.subarray(65536)};this.busy.delete(k);},()=>{this.busy.delete(k);});this.busy.set(k,p);}return p;}
 /** keeps the tiles around the player, forgets the distant ones */
 stream(x:number,z:number,r=75){const a:Promise<void>[]=[];for(let j=0;j<TN;j++)for(let i=0;i<TN;i++){const x0=-640+i*64,z0=-640+j*64,d=Math.hypot(Math.max(0,x0-x,x-x0-64),Math.max(0,z0-z,z-z0-64)),k=j*TN+i;if(d<r){if(!this.tiles[k])a.push(this.load(k));}else if(d>r+90&&this.tiles[k])this.tiles[k]=null;}return Promise.all(a);}
 private at(ix:number,iz:number,ch:'h'|'d'){if(ix<0||iz<0||ix>=CN||iz>=CN)return ch==='d'?0:255;const t=this.tiles[(iz>>8)*TN+(ix>>8)];return t?t[ch][(iz&255)*T+(ix&255)]:ch==='d'?0:0;}
 loaded(x:number,z:number){const i=Math.floor((x+640)/64),j=Math.floor((z+640)/64);return i>=0&&j>=0&&i<TN&&j<TN&&!!this.tiles[j*TN+i];}
 /** metres to the nearest obstacle, negative inside one */
 dist(x:number,z:number){const u=(x+640)*4-.5,v=(z+640)*4-.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;return((this.at(i,j,'d')*(1-a)+this.at(i+1,j,'d')*a)*(1-b)+(this.at(i,j+1,'d')*(1-a)+this.at(i+1,j+1,'d')*a)*b-128)/32;}
 /** height of the floor near the height y; ignores walls and other levels */
 floor(x:number,z:number,y:number){const u=(x+640)*4-.5,v=(z+640)*4-.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;let s=0,w=0,best=-9,bd=1e9;for(let q=0;q<2;q++)for(let p=0;p<2;p++){if(this.at(i+p,j+q,'d')<124)continue;const h=this.at(i+p,j+q,'h')/25-.5,k=(p?a:1-a)*(q?b:1-b);if(Math.abs(h-y)<bd){bd=Math.abs(h-y);best=h;}if(Math.abs(h-y)<.7){s+=h*k;w+=k;}}return w>.02?s/w:best>-9?best:y;}
 /** pushes a circle out of every obstacle; returns true when it touched something */
 push(p:{x:number,z:number},r:number){let hit=false;for(let n=0;n<4;n++){const d=this.dist(p.x,p.z);if(d>=r)break;const e=.2;let gx=this.dist(p.x+e,p.z)-this.dist(p.x-e,p.z),gz=this.dist(p.x,p.z+e)-this.dist(p.x,p.z-e);const l=Math.hypot(gx,gz);if(l<1e-4)break;hit=true;const k=Math.min(.35,r-d)/l;p.x+=gx*k;p.z+=gz*k;}return hit;}
 /** roof height of a solid cell, 0 = open or thin (lamp, tree, water) */
 private roof(ix:number,iz:number){return this.at(ix,iz,'d')>=128?0:this.at(ix,iz,'h')*.5;}
 solid(x:number,y:number,z:number){const i=Math.floor((x+640)*4),j=Math.floor((z+640)*4);return this.roof(i,j)>y;}
 /** free length of a camera arm from a to b (0..1) */
 arm(ax:number,ay:number,az:number,bx:number,by:number,bz:number,pad=.24){const L=Math.hypot(bx-ax,by-ay,bz-az),n=Math.ceil(L/.2);for(let i=1;i<=n;i++){const t=i/n,x=ax+(bx-ax)*t,y=ay+(by-ay)*t,z=az+(bz-az)*t;if(this.dist(x,z)<pad&&(this.solid(x,y,z)||this.solid(x+pad,y,z)||this.solid(x-pad,y,z)||this.solid(x,y,z+pad)||this.solid(x,y,z-pad)))return Math.max(0,(i-1)/n);}return 1;}
 /** nearest free place, for arrivals */
 free(x:number,z:number,r=.5){if(this.dist(x,z)>r)return{x,z};for(let q=1;q<60;q++)for(let a=0;a<16;a++){const X=x+Math.cos(a/16*6.283)*q*.6,Z=z+Math.sin(a/16*6.283)*q*.6;if(this.dist(X,Z)>r)return{x:X,z:Z};}return{x,z};}
}
