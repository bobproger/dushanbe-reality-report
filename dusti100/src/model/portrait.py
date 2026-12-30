"""Portrait over a CC0 generic anatomical scaffold. See src/data/CC0.txt.
The beard, brows, diadem, hair rolls, and profile fitting are new sculpture geometry.
"""
from bronze import *
def fitted(p):
 x,Y,D=p.T
 X=np.abs(x)
 a=np.maximum(0,np.minimum(1,(D-.7)/.61))
 def E(x0,xw,y0,yw):return gauss((X-x0)/xw)*gauss((Y-y0)/yw)*a
 # Kerbel's full jaw, flatter brow and strong glabellar arch
 x1=x*(.603+.125*gauss((Y-6.36)/.403)+.026*gauss((Y-7.14)/.197))
 x1+=np.sign(x)*(.013*E(.112,.058,6.925,.177)+.018*E(.229,.13,6.63,.135))
 d=D+.055*E(.30,.34,7.472,.114)+.045*E(.132,.073,7.445,.19)+.079*E(.15,.237,6.257,.176)
 d+=.05*E(.37,.171,6.932,.182)+.055*E(.016,.15,7.159,.202)
 d-=.044*E(.318,.18,7.291,.105)+.041*E(.317,.081,6.661,.081)
 # Carved planes of brow, infraorbital hollow, cheek and nasolabial fold.
 d+=.072*E(.274,.247,7.482,.103)-.028*E(.293,.174,7.276,.147)+.027*E(.431,.217,7.037,.105)
 d-=.041*E(.164+.483*(6.839-Y),.036,6.697,.204)
 d+=.053*E(.032,.078,6.995,.186)+.049*E(.0,.261,6.271,.14)
 d+=.023*E(.347,.156,6.423,.125)
 d-=.04*E(.151,.13,6.568,.084)
 d+=.009*np.cos(x*102+Y*10)*E(.082,.096,7.549,.116)
 z=(Y-7.283)*.562+8.356
 z+=.024*E(.437,.229,7.442,.177)-.019*E(.11,.145,7.41,.162)
 z+=.038*E(.102,.207,6.781,.172)-.027*E(.288,.142,6.602,.14)
 z+=.044*E(.024,.135,6.945,.115)-.024*E(.143,.171,6.869,.083)-.021*E(.263,.112,6.578,.084)
 z+=.011*E(.025,.071,6.613,.143)
 x1+=np.sign(x)*(-.029*E(.293,.113,6.641,.139)-.021*E(.147,.055,6.939,.183)+.043*E(.558,.171,7.026,.171))
 y=.238-d*.598
 x1+=.039*(d-.63)-.065+.008*(7.43-Y)
 y+=x*.041
 return np.stack((x1,y,z),-1)
def subdiv(p,f):
 # Catmull-Clark, preserving rings bordering mouth and eyelids
 n=len(p);m=len(f);q=p[f].mean(1)
 ij=np.stack((f,np.roll(f,-1,1)),2).reshape(-1,2)
 e,ii,k=np.unique(np.sort(ij,1),axis=0,return_inverse=True,return_counts=True)
 ii=ii.ravel();l=np.zeros((len(e),3));np.add.at(l,ii,np.repeat(q,4,0))
 t=p[e].mean(1);w=(2*t+l)/(2+k[:,None]);w[k<2]=t[k<2]
 cc=np.zeros((n,3));j=f.ravel()
 np.add.at(cc,j,2*t[ii]+np.repeat(q,4,0))
 deg=np.bincount(j,minlength=n)[:,None].clip(1)
 pp=p+(cc/deg-3*p)/deg;pp[np.unique(e[k==1])]=p[np.unique(e[k==1])]
 ii+=n;g=np.stack([f,ii.reshape(f.shape),np.repeat(np.arange(m)+len(e)+n,4).reshape(f.shape),np.roll(ii.reshape(f.shape),1,1)],2)
 return np.concatenate([pp,w,q]),g.reshape(-1,4)
def skull():
 group('09 | Portrait')
 data=np.load(Path(__file__).resolve().parents[1]/'data/head.npz')
 p,f=data['p'].astype('d'),data['f']
 for i in range(detail(2,1,0,0)):p,f=subdiv(p,f)
 p=fitted(p)
 hairline=np.clip((p[:,2]-8.658)/.198,0,1)
 p[:,2]-=.116*hairline
 p[:,:2]=(p[:,:2]+[.068,.104])*(1-.154*hairline[:,None])-[.068,.104]
 # Single cylindrical seam at the nape
 uv=np.stack((np.arctan2(p[:,0]+.05,-p[:,1]-.06)*.508,p[:,2]),1)[f]
 seam=np.ptp(uv[:,:,0],axis=1)>1.5
 uv[seam,:,0] += (uv[seam,:,0]<0)*tau*.508
 buf('Portrait • face and ears',B).add(p+origin,f,uv=uv,s=True,c=1.057)
 import whiskers
 whiskers.cut(p)
 frontal=facing(p)
 for sign in [-1,1]:
  eye=fitted(xyz([[.307*sign,7.282,1.251]]))[0]
  eye+=[-.004,.016,.002]
  dome('Eyes',eye,(.131,.121,.123),c=.429,k=detail(32,16,10,6))
  dome('Pupils',eye+[.004,-.112,.006],(.033,.014,.033),c=.107)
  M=orient(eye+[.004,-.115,.004]+origin,(1,0,0),(0,0,1))
  torus('Incised iris',B,(0,0,0),.047,.0047,detail(30,16,11,7),6,M,c=.526)
  for s1 in [-1,1]:
   t=np.linspace(-1,1,detail(30,18,12,8));x=t*.112
   z=.008+s1*(1-t*t)**.65*(.042 if s1>0 else .035)
   y=-.119*np.sqrt(np.maximum(.018,1-(x/.137)**2-(z/.125)**2))
   e=eye+np.stack((x,y,z),-1)
   crest('Lid edges',e,.0095 if s1>0 else .006,c=.826)
   u=np.linspace(0,1,detail(12,8,5,4))[:,None]
   h=z+u*(.088 if s1>0 else .076)*s1
   X=x*(1+.327*u);r=np.sqrt(X*X+h*h)
   front=frontal(np.stack((eye[0]+X,eye[2]+h),-1).reshape(-1,2)).reshape(X.shape)
   D=np.minimum(y[None,:]+u*.072,-.125*np.sqrt(np.clip(1-(r/.132)**2,0,1)))
   blend=np.clip(u**1.42+.27*u,0,1)
   T=D*(1-blend)+(front-eye[1]+.023)*blend-.006*np.sin(pi*u)
   T+=.009*np.abs(t)**4*(1-u)
   S=np.stack((X,T,h),-1)+eye+origin
   surface('Eyelids',B,S,flip=s1<0,c=.913)
  # Recesses under the alae are darkened by oxidation.
  pt=[-.021+.048*sign,-.753,8.107]
  M=orient(pt,(1,0,0),(0,-.722,.692))
  oval('Nares',B,(0,0,0),(.027,.041,.012),detail(20,14,8,6),detail(11,8,6,5),(M[0],M[1]+origin),.213)
 column('Neck' ,[(6.91,-.053,.03,.537,.39),(7.16,-.045,.012,.493,.406),(7.41,-.041,.006,.369,.341),(7.71,-.042,-.011,.363,.355),(8.,-.05,-.013,.386,.32),(8.186,-.05,-.021,.292,.26)],detail(58,29,16,11),detail(49,20,12,7),func=lambda p,a,z:p+np.stack(np.broadcast_arrays(a*0,-.036*(angular(a,.49+z-7.49,.16)+angular(a,-.49-z+7.49,.16)),z*0),-1))
 # headband and rising stepped front
 hats=set(scene)
 o=origin+[-.067,-.097,8.618]
 lathe('Royal circlet',B,o,[(.431,0),(.498,.003),(.498,.031),(.477,.035),(.481,.052),(.479,.215),(.498,.242),(.499,.27),(.417,.276),(.293,.36),(.162,.38),(.062,.382)],detail(84,42,22,12))
 for zz in [.037,.216,.235]:
  torus('Circlet borders',B,o+[0,0,zz],.485,.012,detail(81,49,30,20),detail(8,6,4,4),c=1.147)
 for a in np.arange(4)*pi*.5+.047:
  M=orient(o+[.466*sin(a),-.466*cos(a),.252],(cos(a),sin(a),0),(0,0,1))
  for w,h in [(.212,.056),(.136,.143),(.057,.239)]:
   box('Crown merlons',B,(0,h/2,0),(w*2,h,.072),.009,M=M)
  for dx in [-1,1]:
   dome('Diadem bead',trans([dx*.122,.027,.044],M)-origin,(.021,.016,.024),c=.56)
  for j in range(3):
   b=a+j*pi/6
   M2=orient(o+[.476*sin(b),-.476*cos(b),.145],(cos(b),sin(b),0),(0,0,1))
   torus('Circlet chasing',B,(0,0,0),.041,.009,detail(28,16,10,7),6,M2,c=1.24)
   oval('Circlet chasing',B,(0,0,0),(.033,.033,.021),detail(16,10,8,6),7,M2,c=.764)
   if LOD<=1:
    a2=xyz([[-.109,0,.004],[0,-.056,.015],[.109,0,.004],[0,.056,.015]])
    tube('Diadem engraving',B,a2,.009,7,1.086,True,False,M2)
    box('Diadem rib',B,(.126,0,.0),(.024,.179,.051),.004,M=M2)
  for s1 in [-1,1]:
   q=xyz([[.194*s1,.009,.047],[.194*s1,.045,.047],[.118*s1,.045,.047],[.118*s1,.129,.047],[.043*s1,.129,.047],[.043*s1,.225,.047],[0,.225,.047]])
   tube('Stepped crest trim',B,q,.013,7,1.167,M=M)
   for h,w in [(.027,.162),(.091,.077),(.179,.0)]:
    oval('Inlay',B,(w*s1,h,.034),(.016,.014,.013),9,6,M,c=.48)

 for layer in set(scene)-hats:
  xyz0=np.frombuffer(scene[layer].vert,dtype="f4").reshape((-1,3))
  xyz0[:]=(xyz0-o)*[.993,1.275,.956]+o
 # Locks curl behind the lobes and over the nape, with chisel channels along the flow
 def grooves(a,t):return 1+.072*np.cos(6*a+3.16*t)+.035*np.cos(10*a-4.61*t)+.018*np.sin(14*a+4*t)
 for side in (-1,1):
  for jj,keys in enumerate([
   [(.393,-.171,8.43,.034,.035),(.418,-.193,8.347,.059,.053),(.465,-.177,8.263,.098,.078),(.539,-.149,8.18,.069,.062),(.473,-.121,8.129,.031,.043)],
   [(.377,.051,8.333,.057,.062),(.428,.052,8.158,.114,.118),(.504,.077,8.026,.108,.092),(.559,.107,7.982,.068,.076),(.491,.152,7.951,.044,.059),(.433,.163,8.004,.032,.026)],
   [(.349,.277,8.306,.049,.053),(.431,.219,8.064,.077,.108),(.421,.119,7.93,.109,.109),(.484,.128,7.827,.081,.061),(.413,.187,7.797,.045,.057),(.393,.203,7.85,.027,.021)],
   [(.394,.161,8.067,.063,.066),(.335,.229,7.919,.09,.103),(.374,.247,7.762,.103,.084),(.424,.197,7.686,.068,.082),(.396,.133,7.641,.054,.046),(.328,.111,7.676,.03,.04)]]):
   k=xyz(keys);k[:,0]=-.061+side*k[:,0]
   r=tendon('Temple curls',k,detail(33,18,11,7),detail(51,26,17,11),grooves,c=.87,axis=(1,0,0))
   if LOD<2:
    for j in range(3):
     path=r[np.arange(len(r)),np.int32(np.linspace(1,6,len(r))+j*r.shape[1]*.21)%r.shape[1]]
     crest('Incised curls',path,.005,c=1.047,k=6)
 for i in range(9):
  a=-1.03+i*2.06/8
  p=xyz([(w*sin(a)-.058,d*cos(a)-.051,z,r,r*.89) for w,d,z,r in ((.36,.456,8.661,.046),(.446,.527,8.426,.107),(.463,.562,8.265,.113),(.452,.509,7.986,.114),(.407,.488,7.833,.104),(.421,.546,7.706,.093),(.399,.452,7.642,.044))])
  p[:,0]+=.045*np.sin(np.arange(7)*1.53+1.2*i);p[:,2]+=.065*np.sin(np.arange(7)*.93+1.347*i)
  tendon('Nape',p,detail(28,16,10,7),detail(44,24,16,11),grooves,c=.869)
