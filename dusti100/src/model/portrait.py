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
 x1=x*(.603+.172*gauss((Y-6.36)/.403)+.026*gauss((Y-7.14)/.197))
 x1+=np.sign(x)*(.013*E(.112,.058,6.925,.177)+.018*E(.229,.13,6.63,.135))
 d=D+.088*E(.30,.34,7.472,.114)+.045*E(.132,.073,7.445,.19)+.079*E(.15,.237,6.257,.176)
 d+=.05*E(.37,.171,6.932,.182)+.055*E(.016,.15,7.159,.202)
 d-=.086*E(.318,.18,7.291,.105)+.041*E(.317,.081,6.661,.081)
 d+=.012*np.cos(x*102+Y*10)*E(.082,.096,7.549,.116)
 z=(Y-7.283)*.585+8.417
 z+=.053*E(.462,.229,7.442,.177)-.052*E(.11,.145,7.41,.162)
 z+=.038*E(.102,.207,6.781,.172)-.027*E(.288,.142,6.602,.14)
 y=.238-d*.598
 x1+=.084*(d-.63)-.067+.013*(7.43-Y)
 y+=x*.06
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
 buf('Portrait • face and ears',B).add(p+origin,f,s=True,c=1.057)
 for sign in [-1,1]:
  eye=fitted(xyz([[.307*sign,7.282,1.251]]))[0]
  dome('Eyes',eye,(.129,.116,.115),c=.74,k=detail(32,16,10,6))
  dome('Pupils',eye+[.004,-.112,.006],(.046,.009,.044),c=.19)
  a=xyz([[.102,7.355,1.448],[.175,7.401,1.48],[.307,7.431,1.491],[.461,7.481,1.432],[.585,7.411,1.305]])
  a[:,0]*=sign
  hair=fitted(samples(a,detail(24,15,8,5)))
  crest('Brow',hair,.015+.023*np.sin(np.linspace(0,pi,len(hair))),c=.677)
  v=xyz([[0,6.743,1.586],[.072,6.774,1.586],[.16,6.709,1.548],[.248,6.655,1.526],[.332,6.519,1.427]])
  v[:,0]*=sign;v=fitted(samples(v,detail(24,15,8,5)))
  crest('Moustache',v,.018+.024*np.sin(np.linspace(0,pi,len(v))),c=.744)
 column('Neck',[(6.91,-.053,.03,.537,.39),(7.16,-.045,.012,.493,.406),(7.41,-.041,.006,.369,.341),(7.71,-.042,-.011,.363,.355),(8.,-.05,-.013,.386,.32),(8.186,-.05,-.021,.292,.26)],detail(58,29,16,11),detail(49,20,12,7),func=lambda p,a,z:p+np.stack(np.broadcast_arrays(a*0,-.036*(angular(a,.49+z-7.49,.16)+angular(a,-.49-z+7.49,.16)),z*0),-1))
 # headband and rising stepped front
 o=origin+[-.058,-.084,8.434]
 lathe('Royal circlet',B,o,[(.431,0),(.496,.013),(.481,.052),(.479,.235),(.498,.242),(.499,.27),(.417,.276),(.293,.36),(.162,.38),(.062,.382)],detail(84,42,22,12))
 for a in np.arange(4)*pi*.5+.081:
  M=orient(o+[.466*sin(a),-.466*cos(a),.252],(cos(a),sin(a),0),(0,0,1))
  for w,h in [(.22,.071),(.125,.171),(.057,.264)]:
   box('Crown merlons',B,(0,h/2,0),(w*2,h,.072),.009,M=M)
  for dx in [-1,1]:
   dome('Diadem bead',trans([dx*.122,.027,.044],M)-origin,(.021,.016,.024),c=.56)
  for j in range(5):
   b=a+j*pi*.1
   M2=orient(o+[.476*sin(b),-.476*cos(b),.145],(cos(b),sin(b),0),(0,0,1))
   torus('Circlet chasing',B,(0,0,0),.058,.013,detail(28,16,10,7),6,M2,c=1.24)
   oval('Circlet chasing',B,(0,0,0),(.041,.041,.025),detail(16,10,8,6),7,M2,c=.684)
 # Rolls behind ears
 for sign in (-1,1):
  for j in range(4):
   x=-.054+sign*[.397,.447,.412,.346][j]
   y=[.014,.043,.141,.237][j];z=[8.257,8.099,7.904,7.786][j]
   R=detail(19,12,8,6)
   a=np.linspace(.02,pi*1.27,R)
   branch=np.column_stack((x-sign*.112*np.cos(a),y-.138*np.sin(a),z+.088*np.sin(2*a-.19)))
   crest('Hair rolls',branch,.063+.043*np.sin(np.linspace(0,pi,R)),c=.899)
