// bake.c : everything the phone would otherwise have to work out every frame.
//  in : DIR/tri.bin  float32 x,y,z * 3 per triangle (lod 0 of the whole city), DIR/bake_in.bin (see bake.mjs: water, trees, props, cars)
//  out: DIR/walk.bin  64 m tiles, 256x256 x {height|roof, distance to the nearest obstacle}; DIR/shade.raw 1536x1536 x 3; DIR/pvs.bin; DIR/float.txt
// gcc -O3 -march=native -fopenmp -o bake bake.c -lm
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
#include <omp.h>
#define N 5120          /* 0.25 m cells over +-640 */
#define VB 128          /* vertical voxels of 0.1 m from y=-1 */
#define W 1536          /* 1 m cells over +-768 */
#define HV 128          /* 1 m vertical voxels from y=0 */
typedef struct{uint64_t a,b;}bits;
static inline void setb(bits*v,int i){uint64_t m=1ull<<(i&63);if(i<64)__atomic_fetch_or(&v->a,m,__ATOMIC_RELAXED);else __atomic_fetch_or(&v->b,m,__ATOMIC_RELAXED);}
static inline int getb(const bits*v,int i){return i<0||i>=128?0:i<64?(v->a>>i)&1:(v->b>>(i-64))&1;}
static float*rd(const char*d,const char*n,long*c){char p[600];snprintf(p,600,"%s/%s",d,n);FILE*f=fopen(p,"rb");if(!f){perror(p);exit(1);}fseek(f,0,2);long s=ftell(f);rewind(f);float*b=malloc(s);if(fread(b,1,s,f)!=s)exit(1);fclose(f);*c=s/4;return b;}
static FILE*wr(const char*d,const char*n){char p[600];snprintf(p,600,"%s/%s",d,n);FILE*f=fopen(p,"wb");if(!f){perror(p);exit(1);}return f;}
static float SUN[3]={.46f,.63f,.60f};
static float halton(int i,int b){float f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i/=b;}return r;}
int main(int ac,char**av){const char*D=av[1];double t0=omp_get_wtime();long nt;float*T=rd(D,"tri.bin",&nt);nt/=9;long ni;float*IN=rd(D,"bake_in.bin",&ni);
 bits*V=calloc((size_t)N*N,16),*U=calloc((size_t)N*N,16);uint8_t*X=calloc((size_t)W*W*HV,1);float*top=malloc(4l*W*W);for(long i=0;i<(long)W*W;i++)top[i]=0;
 float*roof=malloc(4l*N*N);for(long i=0;i<(long)N*N;i++)roof[i]=-9;
 // ---- sample every triangle densely
#pragma omp parallel for schedule(dynamic,2000)
 for(long t=0;t<nt;t++){const float*p=T+t*9;float e1[3],e2[3];for(int i=0;i<3;i++){e1[i]=p[3+i]-p[i];e2[i]=p[6+i]-p[i];}
  float n[3]={e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]},ln=sqrtf(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]);if(ln<1e-7f)continue;int up=n[1]/ln>.62f;
  float l1=sqrtf(e1[0]*e1[0]+e1[1]*e1[1]+e1[2]*e1[2]),l2=sqrtf(e2[0]*e2[0]+e2[1]*e2[1]+e2[2]*e2[2]);float ymin=fminf(p[1],fminf(p[4],p[7]));
  for(int pass=0;pass<2;pass++){float st=pass?.5f:(up&&ymin<.3f&&p[1]==p[4]&&p[1]==p[7])?.16f:.10f;if(!pass&&ymin>11.6f)continue;int a=(int)(l1/st)+1,b=(int)(l2/st)+1;
   for(int i=0;i<=a;i++){float u=(float)i/a;int bb=(int)((1-u)*b+.999f);if(bb<1)bb=1;for(int j=0;j<=bb;j++){float v=(1-u)*j/bb,x=p[0]+e1[0]*u+e2[0]*v,y=p[1]+e1[1]*u+e2[1]*v,z=p[2]+e1[2]*u+e2[2]*v;
    if(pass){int ix=(int)(x+768),iz=(int)(z+768);if(ix<0||iz<0||ix>=W||iz>=W)continue;long o=(long)iz*W+ix;if(y>top[o]){uint32_t nv,ov;memcpy(&nv,&y,4);uint32_t*tp=(uint32_t*)&top[o];ov=__atomic_load_n(tp,__ATOMIC_RELAXED);while(1){float of;memcpy(&of,&ov,4);if(!(y>of)||__atomic_compare_exchange_n(tp,&ov,nv,1,__ATOMIC_RELAXED,__ATOMIC_RELAXED))break;}}int iy=(int)floorf(y);if(iy>=0&&iy<HV)X[o*HV+iy]=1;}
    else{int ix=(int)((x+640)*4),iz=(int)((z+640)*4);if(x<-640||z<-640||ix>=N||iz>=N)continue;long o=(long)iz*N+ix;int iy=(int)floorf((y+1)*10+.001f);if(iy>=0&&iy<VB){setb(&V[o],iy);if(up)setb(&U[o],iy);}if(y>roof[o])roof[o]=y;}}}}}
 // high geometry seen from below for the camera raster
#pragma omp parallel for
 for(int z=0;z<N;z++)for(int x=0;x<N;x++){long o=(long)z*N+x;float h=top[(long)(z/4+128)*W+(x/4+128)];if(h>roof[o]&&h>11.6f)roof[o]=h;}
 fprintf(stderr,"voxels %.1fs\n",omp_get_wtime()-t0);
 // ---- obstacles that are drawn as instances or as water
 uint8_t*B=calloc((size_t)N*N,1);/* 1 water, 2 thin thing (camera ignores it) , 4 car*/ long q=0;int nw=(int)IN[q++];
 for(int w=0;w<nw;w++){int n=(int)IN[q++];float*P=IN+q;q+=2*n;float x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(int i=0;i<n;i++){x0=fminf(x0,P[2*i]);x1=fmaxf(x1,P[2*i]);z0=fminf(z0,P[2*i+1]);z1=fmaxf(z1,P[2*i+1]);}
  for(int z=fmaxf(0,(z0+640)*4);z<=fminf(N-1,(z1+640)*4);z++)for(int x=fmaxf(0,(x0+640)*4);x<=fminf(N-1,(x1+640)*4);x++){float X0=(x+.5f)/4-640,Z0=(z+.5f)/4-640;int in=0;for(int i=0,j=n-1;i<n;j=i++)if((P[2*i+1]>Z0)!=(P[2*j+1]>Z0)&&X0<(P[2*j]-P[2*i])*(Z0-P[2*i+1])/(P[2*j+1]-P[2*i+1])+P[2*i])in^=1;if(in)B[(long)z*N+x]|=1;}}
 int nc=(int)IN[q++];for(int c=0;c<nc;c++,q+=3){float cx=IN[q],cz=IN[q+1],r=IN[q+2];for(int z=(cz-r+640)*4;z<=(cz+r+640)*4;z++)for(int x=(cx-r+640)*4;x<=(cx+r+640)*4;x++){if(x<0||z<0||x>=N||z>=N)continue;float dx=(x+.5f)/4-640-cx,dz=(z+.5f)/4-640-cz;if(dx*dx+dz*dz<=r*r+.01f)B[(long)z*N+x]|=2;}}
 int nb=(int)IN[q++];for(int c=0;c<nb;c++,q+=5){float cx=IN[q],cz=IN[q+1],hw=IN[q+2],hl=IN[q+3],a=IN[q+4],r=hw+hl,cs=cosf(a),sn=sinf(a);for(int z=(cz-r+640)*4;z<=(cz+r+640)*4;z++)for(int x=(cx-r+640)*4;x<=(cx+r+640)*4;x++){if(x<0||z<0||x>=N||z>=N)continue;float dx=(x+.5f)/4-640-cx,dz=(z+.5f)/4-640-cz,l=dx*sn+dz*cs,s=dx*cs-dz*sn;if(fabsf(l)<hl&&fabsf(s)<hw)B[(long)z*N+x]|=4;}}
 int ntr=(int)IN[q++];float*TR=IN+q;q+=4l*ntr;/* x z h r */ int nsd=(int)IN[q++];float*SD=IN+q;q+=2*nsd;
 int nbr=(int)IN[q++]; // bridge decks
 for(int w=0;w<nbr;w++){int n=(int)IN[q++];float*P=IN+q;q+=2*n;float x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(int i=0;i<n;i++){x0=fminf(x0,P[2*i]);x1=fmaxf(x1,P[2*i]);z0=fminf(z0,P[2*i+1]);z1=fmaxf(z1,P[2*i+1]);}
  for(int z=fmaxf(0,(z0+640)*4);z<=fminf(N-1,(z1+640)*4);z++)for(int x=fmaxf(0,(x0+640)*4);x<=fminf(N-1,(x1+640)*4);x++){float X0=(x+.5f)/4-640,Z0=(z+.5f)/4-640;int in=0;for(int i=0,j=n-1;i<n;j=i++)if((P[2*i+1]>Z0)!=(P[2*j+1]>Z0)&&X0<(P[2*j]-P[2*i])*(Z0-P[2*i+1])/(P[2*j+1]-P[2*i+1])+P[2*i])in^=1;if(in)B[(long)z*N+x]&=~1;}}
 // ---- flood of the walkable surface from the streets
 int16_t*H=malloc(2l*N*N);for(long i=0;i<(long)N*N;i++)H[i]=-1;int*Q=malloc(4l*N*N*2);long qh=0,qt=0,cap=2l*N*N;
 for(int s=0;s<nsd;s++){int x=(SD[2*s]+640)*4,z=(SD[2*s+1]+640)*4;if(x<0||z<0||x>=N||z>=N)continue;long o=(long)z*N+x;for(int i=14;i>7;i--)if(getb(&U[o],i)){if(H[o]<0){H[o]=i;Q[qt++]=o;}break;}}
 static const int dx4[4]={1,-1,0,0},dz4[4]={0,0,1,-1};
 while(qh<qt){long o=Q[qh++%cap];int x=o%N,z=o/N,h=H[o];for(int d=0;d<4;d++){int nx=x+dx4[d],nz=z+dz4[d];if(nx<0||nz<0||nx>=N||nz>=N)continue;long p=(long)nz*N+nx;if(H[p]>=0||B[p])continue;int f=-1;for(int i=h+4;i>=h-4&&i>=0;i--)if(getb(&U[p],i)){int ok=1;for(int k=i+4;k<=i+18;k++)if(getb(&V[p],k)){ok=0;break;}if(ok){f=i;break;}}if(f>=0){H[p]=f;if(qt-qh<cap)Q[qt++%cap]=p;}}}
 // a ledge higher than a step between two walkable cells is a wall: block its lower side
 uint8_t*ledge=calloc((size_t)N*N,1);long walk=0;for(int z=1;z<N-1;z++)for(int x=1;x<N-1;x++){long o=(long)z*N+x;if(H[o]<0)continue;walk++;for(int d=0;d<4;d++){long p=o+dx4[d]+dz4[d]*(long)N;if(H[p]>=0&&H[p]-H[o]>5)ledge[o]=1;}}
 fprintf(stderr,"walkable %.0f m2 of %d, %.1fs\n",walk/16.,1280*1280,omp_get_wtime()-t0);
 // exact surface height
 float*S=malloc(4l*N*N);for(long i=0;i<(long)N*N;i++)S[i]=-9;
#pragma omp parallel for schedule(dynamic,2000)
 for(long t=0;t<nt;t++){const float*p=T+t*9;double a=(double)(p[3]-p[0])*(p[8]-p[2])-(double)(p[6]-p[0])*(p[5]-p[2]);if(fabs(a)<1e-9||a>0)continue;/* up-facing in x,z */float x0=fminf(p[0],fminf(p[3],p[6])),x1=fmaxf(p[0],fmaxf(p[3],p[6])),z0=fminf(p[2],fminf(p[5],p[8])),z1=fmaxf(p[2],fmaxf(p[5],p[8]));if(fminf(p[1],fminf(p[4],p[7]))>11)continue;
  for(int z=fmaxf(0,ceilf((z0+640)*4-.5f));z<=fminf(N-1,(z1+640)*4-.5f);z++)for(int x=fmaxf(0,ceilf((x0+640)*4-.5f));x<=fminf(N-1,(x1+640)*4-.5f);x++){long o=(long)z*N+x;if(H[o]<0)continue;float X0=(x+.5f)/4-640,Z0=(z+.5f)/4-640;double w1=((double)(X0-p[0])*(p[8]-p[2])-(double)(p[6]-p[0])*(Z0-p[2]))/a,w2=((double)(p[3]-p[0])*(Z0-p[2])-(double)(X0-p[0])*(p[5]-p[2]))/a;if(w1<-.001||w2<-.001||w1+w2>1.001)continue;float y=p[1]+w1*(p[4]-p[1])+w2*(p[7]-p[1]),c=(H[o]+.5f)/10-1;if(fabsf(y-c)<.18f&&y>S[o])S[o]=y;}}
 for(long i=0;i<(long)N*N;i++)if(H[i]>=0&&S[i]<-5)S[i]=H[i]/10.f-1+.05f;
 // ---- signed distance to the nearest obstacle (two-pass chamfer is enough at this size)
 float*Dp=malloc(4l*N*N),*Dn=malloc(4l*N*N);for(long i=0;i<(long)N*N;i++){int w=H[i]>=0&&!ledge[i];Dp[i]=w?99:0;Dn[i]=w?0:99;}
 #define REL(a,o,p,c) if(a[p]+c<a[o])a[o]=a[p]+c
 float*A[2]={Dp,Dn};
#pragma omp parallel for
 for(int k=0;k<2;k++){float*a=A[k];for(int z=1;z<N-1;z++)for(int x=1;x<N-1;x++){long o=(long)z*N+x;REL(a,o,o-1,1.f);REL(a,o,o-N,1.f);REL(a,o,o-N-1,1.4142f);REL(a,o,o-N+1,1.4142f);}for(int z=N-2;z>0;z--)for(int x=N-2;x>0;x--){long o=(long)z*N+x;REL(a,o,o+1,1.f);REL(a,o,o+N,1.f);REL(a,o,o+N+1,1.4142f);REL(a,o,o+N-1,1.4142f);}}
 FILE*f=wr(D,"walk.bin");static uint8_t tile[2*256*256];for(int tz=0;tz<20;tz++)for(int tx=0;tx<20;tx++){for(int z=0;z<256;z++)for(int x=0;x<256;x++){long o=(long)(tz*256+z)*N+tx*256+x;int w=H[o]>=0&&!ledge[o];float d=w?Dp[o]-.5f:-(Dn[o]-.5f);int s=(int)lrintf(128+d*.25f*32);tile[65536+z*256+x]=s<0?0:s>255?255:s;
   int h;if(H[o]>=0)h=(int)lrintf((S[o]+.5f)*25);else h=(B[o]&3)?0:(B[o]&4)?3:(int)ceilf(roof[o]*2);tile[z*256+x]=h<0?0:h>255?255:h;}fwrite(tile,1,sizeof tile,f);}fclose(f);
 fprintf(stderr,"walk grid %.1fs\n",omp_get_wtime()-t0);
 // ---- things that float: a low underside above walkable ground with nothing beneath it
 {const int FR=getenv("FR")?atoi(getenv("FR")):12,FG=getenv("FG")?atoi(getenv("FG")):3;FILE*g=wr(D,"float.txt");long c=0;for(int z=0;z<N;z++)for(int x=0;x<N;x++){long o=(long)z*N+x;/* ground voxel near 0..0.2 then empty then wall rising at least 1.5 m */int gr=-1;for(int i=9;i<13;i++)if(getb(&U[o],i))gr=i;if(gr<0){for(int i=9;i<14;i++)if(getb(&V[o],i)){gr=99;break;}if(gr==99)continue;gr=10;}int a=-1;for(int i=gr+1;i<gr+18&&i<VB;i++)if(getb(&V[o],i)){a=i;break;}if(a<gr+FG)continue;int run=0;for(int i=a;i<VB&&getb(&V[o],i);i++)run++;int sup=0;if(run>=FR)for(int dz=-1;dz<2&&!sup;dz++)for(int dx=-1;dx<2;dx++){int nx=x+dx,nz=z+dz;if(nx<0||nz<0||nx>=N||nz>=N)continue;long r=(long)nz*N+nx;int all=1;for(int i=gr+1;i<a;i++)if(!getb(&V[r],i)){all=0;break;}if(all){sup=1;break;}}
  if(run>=FR&&!sup){/* is the gap open to the street? walk through the air of the gap */
   int lv=(gr+a)/2+((a-gr)>3);static int st[900];static long vis[900];int sn=0,vn=0,open=0;st[sn++]=o;vis[vn++]=o;while(sn&&!open&&vn<600){long q0=st[--sn];int qx=q0%N,qz=q0/N;for(int d=0;d<4;d++){int nx=qx+dx4[d],nz=qz+dz4[d];if(nx<1||nz<1||nx>=N-1||nz>=N-1)continue;long r=(long)nz*N+nx;if(getb(&V[r],lv))continue;int seen=0;for(int i=0;i<vn;i++)if(vis[i]==r){seen=1;break;}if(seen)continue;if(H[r]>=0&&H[r]<lv){open=1;break;}if(vn<890){vis[vn++]=r;st[sn++]=r;}}}
   if(open){c++;fprintf(g,"%.2f %.2f %.1f %d\n",(x+.5)/4-640,(z+.5)/4-640,(a-gr)/10.,run);}}}fclose(g);fprintf(stderr,"cells with a wall floating over the ground: %ld\n",c);}
 if(ac>2)return 0; // bake DIR float : only the walk grid and the search for floating walls
 // ---- 1 m voxels: which air is connected to the sky -> solid columns that can hide things
 {size_t n=(size_t)W*W*HV;uint8_t*E=X;/*0 air 1 shell 2 outside*/for(long o=0;o<(long)W*W;o++)for(int y=HV-1;y>=0&&E[o*HV+y]==0;y--)E[o*HV+y]=2;
  int ch=1,it=0;while(ch&&it++<60){ch=0;for(int dir=0;dir<2;dir++)for(int zz=0;zz<W;zz++){int z=dir?W-1-zz:zz;for(int xx=0;xx<W;xx++){int x=dir?W-1-xx:xx;long o=((long)z*W+x)*HV;for(int yy=0;yy<HV;yy++){int y=dir?yy:HV-1-yy;if(E[o+y])continue;if((x&&E[o-HV+y]==2)||(x<W-1&&E[o+HV+y]==2)||(z&&E[o-(long)W*HV+y]==2)||(z<W-1&&E[o+(long)W*HV+y]==2)||(y&&E[o+y-1]==2)||(y<HV-1&&E[o+y+1]==2)){E[o+y]=2;ch=1;}}}}}
  fprintf(stderr,"outside air, %d sweeps %.1fs\n",it,omp_get_wtime()-t0);(void)n;}
 float*occ=calloc((size_t)W*W,4),*oc2=calloc((size_t)W*W,4);for(long o=0;o<(long)W*W;o++){int y=1;while(y<HV&&X[o*HV+y]!=2)y++;occ[o]=y>1?y-1:0;}
 for(int z=1;z<W-1;z++)for(int x=1;x<W-1;x++){float m=1e9;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++)m=fminf(m,occ[(long)(z+a)*W+x+b]);oc2[(long)z*W+x]=m;}
 double os=0;for(long o=0;o<(long)W*W;o++)os+=oc2[o]>2;fprintf(stderr,"occluding area %.0f m2\n",os);
 // ---- shade: height up to which the sun is blocked, and open sky at the ground and 10 m above
 float*can=calloc((size_t)W*W,4),*cb=calloc((size_t)W*W,4);for(int t=0;t<ntr;t++){float cx=TR[4*t],cz=TR[4*t+1],h=TR[4*t+2],r=TR[4*t+3];for(int z=cz-r+768;z<=cz+r+768;z++)for(int x=cx-r+768;x<=cx+r+768;x++){if(x<0||z<0||x>=W||z>=W)continue;float dx=x+.5f-768-cx,dz=z+.5f-768-cz,d=(dx*dx+dz*dz)/(r*r);if(d>1)continue;float hh=h*(.62f+.38f*sqrtf(1-d));long o=(long)z*W+x;if(hh>can[o]){can[o]=hh;cb[o]=h*(.62f-.34f*sqrtf(1-d));}}}
 uint8_t*SH=malloc(4l*W*W);float hl=sqrtf(SUN[0]*SUN[0]+SUN[2]*SUN[2]),sx=SUN[0]/hl,sz=SUN[2]/hl,tn=SUN[1]/hl;
#pragma omp parallel for schedule(dynamic,16)
 for(int z=0;z<W;z++)for(int x=0;x<W;x++){float R=0,RB=0;for(float d=1.f;d<190;d+=d<12?.7f:1.f){float X0=x+.5f+sx*d,Z0=z+.5f+sz*d;int a=X0,b=Z0;if(a<0||b<0||a>=W||b>=W)break;long o=(long)b*W+a;float y=top[o]-tn*d;if(y>R)R=y;if(y>RB)RB=y;if(can[o]>0&&cb[o]-tn*d<1.2f){y=can[o]-tn*d;if(y>R)R=y;}}
  float g[2];for(int k=0;k<2;k++){float e=k?10.5f:.6f,s=0;for(int a=0;a<12;a++){float an=(a+.5f)/12*6.2831853f,c=cosf(an),n=sinf(an),m=0;for(float d=1.6f;d<75;d*=1.32f){int A2=x+.5f+c*d,B2=z+.5f+n*d;if(A2<0||B2<0||A2>=W||B2>=W)break;long o=(long)B2*W+A2;float h=fmaxf(top[o],can[o]*.55f)-e;if(h/d>m)m=h/d;}s+=1-m*m/(1+m*m);/* cos^2 weighted open part */}g[k]=s/12;}
  uint8_t*o=SH+4l*((long)z*W+x);int r=(int)lrintf(R*2);o[0]=r>255?255:r;o[1]=(int)lrintf(255*g[0]);o[2]=(int)lrintf(255*g[1]);r=(int)lrintf(RB*2);o[3]=r>255?255:r;}
 f=wr(D,"shade.raw");fwrite(SH,4,(size_t)W*W,f);fclose(f);fprintf(stderr,"shade %.1fs\n",omp_get_wtime()-t0);
 // ---- potentially visible set: 32 m view squares x 64 m render cells, 2.5D horizon from many eye points
 for(int t=0;t<ntr;t++)(void)0;float*vt=malloc(4l*W*W);for(long o=0;o<(long)W*W;o++)vt[o]=fmaxf(fmaxf(top[o],can[o]),.3f);
 static uint8_t P[1600][72];long tot=0;int used=0;
#pragma omp parallel for schedule(dynamic,8) reduction(+:tot,used)
 for(int v=0;v<1600;v++){int vx=v%40,vz=v/40;float x0=-640+vx*32,z0=-640+vz*32;int got=0,gi=0;for(int s=0;s<400;s++){float ex,ez;/* edges and corners first, then the inside: a courtyard may not touch any edge */if(s<80){if(got>=16)continue;float e=halton(s+1,2);int side=s&3;ex=x0+(side==0?.2f:side==1?31.8f:e*32);ez=z0+(side==2?.2f:side==3?31.8f:e*32);}else{if(gi>=30)break;ex=x0+halton(s,2)*32;ez=z0+halton(s,3)*32;}
   int gx=(ex+640)*4,gz=(ez+640)*4;if(gx<0||gz<0||gx>=N||gz>=N)continue;long go=(long)gz*N+gx;if(H[go]<0)continue;if(oc2[(long)(int)(ez+768)*W+(int)(ex+768)]>2)continue;got++;gi+=s>=80;float ey=S[go]+4.6f;
   for(int a=0;a<640;a++){float an=a/640.f*6.2831853f+s*.00173f,c=cosf(an),n=sinf(an),hz=-9;float d=1;while(d<1500){float X0=ex+768+c*d,Z0=ez+768+n*d;if(X0<0||Z0<0||X0>=W||Z0>=W)break;int ix=X0,iz=Z0;long o=(long)iz*W+ix;if((vt[o]-ey)/d>hz){int k=(iz>>6)*24+(ix>>6);P[v][k>>3]|=1<<(k&7);}if(oc2[o]>0){float q2=(oc2[o]-ey)/(d+.5f);if(q2>hz)hz=q2;if(hz>.9f&&d>10){/* only towers can rise above */}}d+=d<60?.8f:d<250?1.3f:2.2f;}}}
  if(got){used++;for(int i=0;i<72;i++)tot+=__builtin_popcount(P[v][i]);}else memset(P[v],255,72);}
 f=wr(D,"pvs.bin");fwrite(P,1,sizeof P,f);fclose(f);fprintf(stderr,"pvs: %d view squares, on average %.0f of 576 cells visible, %.1fs\n",used,(double)tot/used,omp_get_wtime()-t0);return 0;}
