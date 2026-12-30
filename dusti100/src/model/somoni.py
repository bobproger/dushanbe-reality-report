"""Bronze cloaked figure, hand-modelled to photographic silhouettes N04, A02, S11 and P09.
Scaffold is entirely volumetric. Rings are positioned using the two side references, then
reprojected against N04. No photograph is sampled by the renderer.
"""
from bronze import *
# Centre-line sections: reference row (N04), left/right contours, depth of centre, half depth.
dims=[
 (322,321,366,.087,.251),(326,300,373,.098,.331),(329,288,381,.075,.414),
 (334,274,383,.06,.475),(344,269,397,.053,.555),(356,273,406,.04,.66),
 (369,278,403,.04,.694),(383,281,397,.02,.693),(396,285,395,-.018,.699),
 (408,290,397,-.043,.69),(420,295,396,-.057,.643),(431,298,395,-.045,.623),
 (442,298,395,-.046,.638),(451,298,397,-.043,.673),(465,297,403,-.012,.714),
 (482,295,406,.017,.743),(503,293,408,.022,.755),(528,292,409,.038,.759),
 (554,290,408,.04,.764),(582,290,404,.045,.751),(604,290,402,.017,.732),
 (620,290,403,.011,.742),(649,289,405,.018,.779),(689,288,406,.025,.796),
 (712,290,403,.023,.804),(729,291,405,.022,.829),(743,291,406,.006,.854),
 (752,290,406,.0,.883)]
def section():
 v,l,r,y,d=xyz(dims).T
 q=back((l+r)/2,v,y)
 q[-1,2]=-.012
 return CubicSpline(q[::-1,2],np.stack((q[:,0],q[:,1],(back(r,v,y)[:,0]-back(l,v,y)[:,0])*.5,d),-1)[::-1],bc_type='natural'),q[0,2]
shape,ztop=section()
T=detail(180,92,46,28);V=detail(298,132,76,43)
def overlap(z):
 return .074+.504*np.exp(-z/.88)+.046*gauss((z-2.62)/.94)+.063*gauss((z-6.84)/.55)
def cut(z):
 return .107+.377*np.exp(-z/1.69)+.163*gauss((z-2.85)/1.68)+.103*gauss((z-6.71)/.45)
def cloth(a,z,dz=0):
 x,y,w,d=np.moveaxis(shape(z),-1,0)
 f=np.sin(a);g=np.cos(a);r=np.zeros_like(f+z)
 # first set of draped folds on hem and advancing right thigh
 r+=gauss((z-.15)/1.03)*(.05*np.sin(a*8+1+z*2.4)+.036*np.cos(a*13-z*2.1)+.023*np.cos(a*5+3*z))
 r+=gauss((z-1.03)/1.23)*(.06*angular(a,-.79+.58*z,.21)-.092*angular(a,-.39+.425*z,.112))
 r+=.067*angular(a,-.37-.04*z,.51)*gauss((z-2.37)/1.37)
 r-=.088*angular(a,.216+.024*z,.17)*gauss((z-2.14)/2.17)
 r+=.059*angular(a,.855-.059*z,.395)*gauss((z-3.2)/1.33)
 r+=.041*angular(a,-.823+.13*z,.149)*gauss((z-4.22)/1.1)
 r-=.034*angular(a,-.91+.109*z,.217)*gauss((z-4.86)/1.1)
 r+=.068*angular(a,-.776,.326)*gauss((z-2.44+.228*f)/.297)
 r-=.032*angular(a,-.452,.654)*gauss((z-1.93+.271*f)/.111)
 r+=.037*angular(a,-.451,.766)*gauss((z-1.66-.314*f)/.171)
 r-=.039*angular(a,-.446,.721)*gauss((z-1.41-.354*f)/.114)
 # Tunic, ribs and folds under the arms
 r+=.043*gauss((z-6.145-g*.087)/.273)*(angular(a,.524,.443)+angular(a,-.68,.416))
 r-=.034*gauss((z-5.864+.203*f)/.097)*angular(a,0,1.214)
 r-=.025*gauss((z-5.103+f*.043)/.043)
 r+=.021*gauss((z-5.193+.066*f)/.072)
 r+=.039*gauss((z-6.40)/.47)*np.cos(7*a+z*3.71)*angular(a,1.38,.67)
 r+=.031*gauss((z-6.27)/.61)*np.cos(7*a-z*4.12)*angular(a,-1.62,.51)
 # Back of the cloak, irregular chase marks and foundry joints
 r+=.067*(.68*np.cos(8*a+z*.86)-.39*np.sin(12*a+2.136*z))*angular(a,pi,1.27)
 r+=.005*np.sin(10*a+z*2.73)*np.cos(z*4-5*a)+.002*np.sin(23*a+z*7.2)*np.cos(5*a+z*8.2)
 for idx,h in enumerate([.91,2.33,4.03,5.078,6.33]):
  r-=.018*gauss((z-h-.073*np.cos(3*a+idx*1.2))/.017)
 # chest flap overlap, edge, diagonal turnback below knee
 t=overlap(z)
 r+=(.029*angular(a,t-.064,.119)-.025*angular(a,t+.04,.052))*np.clip((6.82-z)/.31,0,1)
 r+=.118*gauss((z-.7)/1.14)*angular(a,t+.22,.23)
 r-=.075*gauss((z-.72)/1.04)*angular(a,t+.04,.073)
 r+=np.asarray(dz)
 # Allow a more square silhouette of the long garment
 return np.stack(np.broadcast_arrays(x+f*(w+r),y-g*(d+r+.097*(f*f)),z),-1)
def gown():
 group('08 | Somoni • tunic')
 z=np.linspace(-.009,ztop,V)[:,None];a=tau*np.arange(T)[None]/T
 p=cloth(a,z)+origin
 surface('Wrap coat',B,p,True,s=True,c=.946,offset=(.41,.79))
 disk('Wrap coat',B,p[0],True);disk('Wrap coat',B,p[-1])
 # narrow tubular binding at the overlap and the folded-in continuation on the right leg
 z=np.linspace(.012,6.756,V//2);p=cloth(overlap(z),z,.008)
 crest('Sewn border',p,.016,c=1.12)
 z=np.linspace(.025,2.86,V//3)[:,None];t=np.linspace(0,1,T//9)[None]
 a=overlap(z)+t*(.596-.48*z/2.9)
 fold=.079*np.sin(t*pi)*np.clip(1.25-z/2.24,.04,1)+.034*(1-t)
 p=cloth(a,z,fold);surface('Turned back lapel',B,p+origin,c=.983)
 crest('Lapel seam',p[:,0],.015,c=1.11)
 # the ornamental trim is higher at centre than at the outside
 t=np.linspace(-1.92,.52,int(T*.59))
 e=(.120+.326*gauss((t+.141)/.829)+.014*np.sin(t*7.16))
 v=np.linspace(0,1,detail(15,8,5,3))[:,None]
 z=.011+v*e
 g=cloth(t,z,.014+.008*np.sin(pi*v))
 surface('Ornamental hem',B,g+origin,c=1.085)
 crest('Hem binding',g[-1],.018,c=1.29)
 crest('Hem binding',g[0],.019,c=1.19)
def cape():
 group('08 | Somoni • mantle')
 # Along the back from the right side (viewer left) of the tilted figure.
 # A range of prominent folds at the displaced lower corner is visible on S11.
 # Reference pixels of left edge, depth, right edge/depth, height sag, bow.
 data=xyz([(292,312,.115,374,.21,-.16,.09),(290,326,.29,396,.36,.013,.291),
 (283,348,.493,393,.45,.047,.361),(280,371,.54,395,.38,.011,.376),
 (279,394,.62,392,.42,-.04,.522),(281,414,.705,395,.51,-.047,.517),
 (283,426,.778,390,.483,.03,.644),(267,449,.98,388,.529,.06,.715),
 (250,479,1.25,382,.58,-.04,.806),(244,496,1.452,377,.63,-.094,.829),
 (241,514,1.679,367,.743,-.13,.839),(238,531,1.708,365,.843,-.265,.833),
 (232,546,1.596,363,.835,-.38,.799),(224,560,1.504,361,.841,-.427,.734),
 (213,571,1.548,352,.673,-.501,.606)])
 k,l=detail(135,71,39,22),detail(123,64,34,20)
 A=samples(data,l);U=np.linspace(0,1,k)[None,:];V=np.linspace(0,1,l)[:,None]
 x,v,y,x2,y2,sag,d=A.T
 left=back(x,v,y)[:,None,:];right=back(x2,v,y2)[:,None,:]
 p=left*(1-U[...,None])+right*U[...,None]
 # Scalloped edge, thick fabric and wind-blown gathering
 p[...,2]+=sag[:,None]*np.sin(U*pi)**1.09-.289*V**6*U-.232*V**5*gauss((U-.243)/.134)
 p[...,2]+=.157*np.sin(4.5*pi*U+1.28*V)*V**4-.065*np.cos(13*pi*U-1.4*V)*V**3
 p[...,1]+=np.sin(pi*U)**.63*d[:,None]+V**1.2*(.155*np.sin(U*tau*3.96-1.3*V)+.078*np.sin(U*tau*6.49+5.7*V)+.039*np.cos(45*U+6*V))
 p[...,1]+=.083*np.cos((V+.389*U)*tau*3.8)*np.sin(pi*V)
 p[...,0]+=.048*np.sin((V-.3*U)*tau*3.8)*np.sin(U*pi)*V
 p[...,0]+=.193*np.sin(17.5*U+.61*V)*V**1.72
 n=unit(np.cross(np.gradient(p,axis=1),np.gradient(p,axis=0)))
 for side in [-1,1]:
  q=p+n*(.049*side)+origin
  surface('Billowing mantle',B,q,flip=side<0,s=True,c=.929 if side>0 else .86)
 for i in [0,-1]:
  for j in [0,1]:
   q=(p if j==0 else p.transpose((1,0,2)))[i];a=(n if j==0 else n.transpose((1,0,2)))[i]
   surface('Mantle return',B,np.stack((q-.049*a,q+.049*a))+origin,flip=(j==1)^(i==0),c=.96)
   crest('Mantle piping',q,.051,c=1.02)
def body():
 gown();cape()
def make():
 import gesture,portrait,attire
 body();gesture.arms();gesture.baton();portrait.skull();attire.make()
