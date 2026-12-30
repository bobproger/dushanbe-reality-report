"""Dusti, sparse constrained multi-view survey. Pixel observations are hand-picked, not control-stage survey marks.
Commands: python src/measure/calibrate.py survey. Convention X to the right (north), Y into arch (west), Z up.
The coordinates correspond to source image crops tabulated in frames.json, not to the full original in all cases.
"""
import numpy as np, math,json,sys
from pathlib import Path
from scipy.optimize import least_squares
from math import pi,cos,sin,atan2
out=Path(sys.argv[1]);out.mkdir(exist_ok=True,parents=True)
# mean, sigma in m. Width parameters are half-widths. Heights measured from square datum.
pars=dict(
  arch=(40,.28),R=(8.85,.38),D=(2.6,.25),spring=(30.9,.6),foot=(7.2,.6),
  inner=(2.84,.3),inner_top=(33.6,.7),gold=(5.32,.32),rib=(6.16,.28),sheath=(18.5,1.4),
  crown=(44.5,.18),castle=(2.33,.22),ring=(41.7,.25),
  entablature=(12.35,.75),edge=(12.91,.72),edepth=(2.65,.25),
  statue=(11.5,.38),toe=(6.44,.48),fore=(13.7,1.23),sx=(1.85,.25),sz=(.36,.12),head=(9.27,.51),
  plinth=(3.25,.32),pf=(17.15,1.15),pt=(5.53,.4),landing=(2.22,.32),
  lion=(3.5,.22),lx=(10.42,.75),ly=(19.82,1.7),lz=(3.23,.41),
  stairx=(10.55,.52),stairy=(37.2,1.25),cut=(7.14,.67),wall=(22.85,.77),mid=(10,.9),back=(40,1.6),backz=(.96,.25))
keys=list(pars)
p0=np.array([m for m,s in pars.values()]); sig=np.array([s for m,s in pars.values()])
def points(v):
 p=dict(zip(keys,v))
 def g(k):return p[k]
 toe=g('toe');f=g('fore');h=g('statue');R=g('R');D=g('D')
 P={'ct':(0,-g('castle'),g('crown')),'c':(0,0,g('crown')),'cb':(0,0,g('ring')),
    'top':(0,-D,g('arch')),'topB':(0,D,g('arch')),'inner':(0,0,g('inner_top')),
    'toe':(0,-f,toe),'head':(0,-f,toe+g('head')),'sun':(-g('sx'),-f-1.54,toe+h-g('sz')),
    'p':(0,-g('pf'),g('pt')),'base':(0,-g('pf'),g('landing')),'map':(0,g('back'),g('backz'))}
 for l,k in [('l',-1),('r',1)]:
  P.update({l+n:(k*x,y,z) for n,x,y,z in [
    ('c',g('castle'),0,g('ring')+.74),('s',R,-D,g('spring')),('sB',R,D,g('spring')),
    ('b',R,-D,g('foot')),('bB',R,D,g('foot')),('rib',g('rib'),-D,g('foot')),
    ('g',g('gold'),-D*.91,g('spring')),('i',g('inner'),0,g('spring')-.31),('gold',g('inner'),-.13,g('sheath')),
    ('e',g('edge'),-g('edepth'),g('entablature')),('eB',g('edge'),g('edepth'),g('entablature')),
    ('p',g('plinth'),-g('pf'),g('pt')),('pb',g('plinth'),-g('pf'),g('landing')),
    ('lion',g('lx'),-g('ly')-1.15,g('lz')+g('lion')),('paw',g('lx'),-g('ly')-2.55,g('lz')),
    ('stair',g('stairx'),-g('stairy'),0),('cut',g('stairx')+g('cut'),-g('stairy')+g('cut'),0),
    ('wall',g('wall'),-g('mid'),1.36),('rear',g('wall'),g('mid'),1.36)]})
 return P
# Exact observation descriptions per source, with estimated point localization errors (pixels)
def obs(s):
 d={}
 for it in s.split():
  k,a=it.split(':');xy=[float(t) for t in a.split(',')];d[k]=xy+([3] if len(xy)==2 else [])
 return d
cams={}
def frame(name,file,w,h,cx,cy,f0,fs,x,y,z,zsig,pitch,observations,roll=0):
 cams[name]=dict(source=file,size=[w,h],principal=[cx,cy],f0=f0,f_sigma=fs,guess=[x,y,z,math.atan2(-x,-y)+(cx-w/2)/f0,pitch,roll,f0],z_sigma=zsig,marks=obs(observations))
frame('P09','wiki/09.jpg, crop +3122+1639',2200,1910,-176,325.5,10250,270,-170,-280,75,8,-.115,
'c:930,195,10 cb:930,282,5 lc:852,251,5 rc:1006,251,5 top:970,340,6 topB:890,325,7 ls:735,617,17 lsB:656,605,15 rs:1201,598,12 lb:725,1384,6 lbB:646,1357,14 rb:1195,1325,11 lrib:810,1378,7 inner:930,515,8 leB:575,1193,19 re:1250,1131,18 toe:1124,1444,16 sun:1126,1121,6 head:1140,1154,6 lp:1106,1494,6 rp:1274,1476,6 lpb:1108,1586,5 rpb:1274,1564,6 llion:1010,1504,6 rlion:1500,1454,7 lpaw:1036,1610,10 rpaw:1518,1554,10 lstair:1262,1830,5 rstair:1844,1754,5 rcut:1900,1680,7 lwall:430,1620,14 lrear:225,1534,38 map:370,1325,16')
frame('F07','travel/07_0_00.jpg',879,1024,439.5,512,1520,415,0,-82,1.6,.42,.23,
'ct:443,123,2 cb:443,188,6 lc:401,164 rc:485,164 top:442,195,2 ls:285,331,4 rs:598,331,4 lb:272,782 rb:609,782 lrib:333,782 rrib:550,782 lg:349,344,5 rg:534,344,5 inner:442,310 li:394,358 ri:490,358 lgold:392,550,5 rgold:492,550,5 le:216,673 re:667,673 sun:403,523 head:443,565 toe:444,773 lp:367,792 rp:521,792 lpb:367,862 rpb:521,862 llion:202,753 rlion:687,755 lpaw:202,836 rpaw:687,839')
frame('A00','travel/adv.jpg',900,600,450,300,845,230,-10,-72,1.68,.4,.29,
'ct:443,53 cb:440,90,4 lc:414,77 rc:465,77 top:440,97 ls:345,173,4 rs:533,176,4 lb:336,458 rb:538,459 lrib:371,458 rrib:503,459 inner:438,167 li:409,197 ri:466,197 lgold:405,315 rgold:469,315 le:296,388 re:575,396 toe:464,453 sun:446,295 head:465,322 lp:427,465 rp:524,466 lpb:427,511 rpb:524,511 llion:331,438 rlion:635,444 lpaw:332,493 rpaw:638,496 lcut:138,554,7 rcut:866,550,7')
frame('A06','travel/06_9_00.jpg, resize 1152x743',1152,743,576,371.5,1650,420,15,-108,1.65,.5,.18,
'ct:697,8,3 cb:705,63,6 lc:666,42 rc:743,42 top:704,79 ls:571,217,6 rs:836,209,6 lb:575,595 rb:846,590 inner:708,177 li:666,217 ri:750,217 lgold:670,396 rgold:753,393 le:529,507 re:902,497 toe:680,598 sun:640,413 head:676,438 lp:607,612 rp:723,612 lpb:607,664 rpb:723,664 llion:497,591 rlion:824,587 lpaw:497,649 rpaw:824,645')
frame('C00','wiki/00.jpg, resize 1650x831, crop 790x800+310+15',790,800,515,400,1840,370,20,-138,1.63,.39,.14,
'ct:380,72 lc:348,103 rc:414,103 top:381,134 ls:262,250 rs:499,250 lb:259,587 rb:500,587 inner:382,221 li:344,257 ri:419,257 lgold:344,403 rgold:420,403 le:217,509 re:545,507 toe:369,589 sun:340,426 head:367,450 lp:315,606 rp:414,606 lpb:315,650 rpb:414,650 llion:215,585 rlion:506,582 lpaw:215,635 rpaw:507,634')
frame('S12','wiki/12.jpg, resize 1200x645',1200,645,600,322.5,898,125,14,-58,1.63,.42,.14,
'ls:48,30,9 rs:330,30,10 lb:39,393 rb:339,393 lrib:88,393 rrib:290,393 li:158,36 ri:245,36 lgold:158,202,6 rgold:245,202,6 re:390,300 toe:150,387 sun:103,188 head:150,220 lp:61,403 rp:194,402 lpb:61,461 rpb:194,461 rlion:311,371 rpaw:311,435 rcut:495,495,8')
frame('B59','wiki/59.jpg, resize 1067x800',1067,800,533.5,400,832,100,-5,89,1.67,.41,.2,
'c:262,148 cb:262,180,3 rc:239,162 lc:285,162 topB:262,184 rsB:178,267 lsB:348,266 rbB:173,484 lbB:351,484 inner:262,242 ri:238,269 li:286,269 lgold:286,381 rgold:238,381 leB:373,429 reB:153,429 toe:247,497,7 sun:256,416 head:244,425')
cams['S12']['guess'][3]=.22
cams['B59']['guess'][3]=3.56
def orient(angles):
 a,b,c=angles
 z=np.array([sin(a)*cos(b),cos(a)*cos(b),sin(b)])
 x=np.array([cos(a),-sin(a),0]);y=np.cross(z,x)
 return np.array([cos(c)*x+sin(c)*y,cos(c)*y-sin(c)*x,z])
def project(c,v,pts):
 q=(pts-v[:3])@orient(v[3:6]).T
 return q[:,:2]*v[6]/q[:,2,None]+c['principal']
def repro(c,v,P):
 pts=np.array([P[k] for k in c['marks']]); goal=np.array(list(c['marks'].values()));uv=project(c,v,pts)
 return uv-goal[:,:2],goal[:,2:]
def cerrors(c,v,P):
 d,w=repro(c,v,P)
 return np.r_[(d/w).ravel(),(v[2]-c['guess'][2])/c['z_sigma'],(v[6]-c['f0'])/c['f_sigma'],v[5]/.03]
def fit():
 start=[]
 for n,c in cams.items():
  r=least_squares(lambda v:cerrors(c,v,points(p0)),c['guess'],loss='soft_l1',f_scale=4,x_scale='jac',bounds=([-450,-550,-6,c['guess'][3]-1.25,-.45,-.19,c['f0']*.58],[450,550,180,c['guess'][3]+1.25,.75,.19,c['f0']*1.95]))
  start.extend(r.x)
 def errors(v):
  x=v[:len(pars)];P=points(x)
  terms=[(x-p0)/sig,[(x[0]-x[1]-x[3])/.045]]
  for c,q in zip(cams.values(),v[len(pars):].reshape(-1,7)):terms.append(cerrors(c,q,P))
  return np.concatenate(terms)
 r=least_squares(errors,np.r_[p0,start],loss='soft_l1',f_scale=1.5,x_scale='jac',ftol=2.e-8)
 vals=r.x[:len(pars)];P=points(vals)
 print('Fit',r.cost,r.nfev)
 result={k:round(float(q),5) for k,q in zip(keys,vals)}
 print(result)
 for (n,c),v in zip(cams.items(),r.x[len(pars):].reshape(-1,7)):
  d,w=repro(c,v,P)
  errors={k:round(float(np.linalg.norm(err)),3) for k,err in zip(c['marks'],d)}
  c.update(origin=v[:3].tolist(),R=orient(v[3:6]).tolist(),f_px=v[6],errors=errors,median_error_px=np.median(list(errors.values())),rms_error_px=np.sqrt((d**2).sum(1).mean()))
  print(n,np.round(v,3),'median/rms',round(c['median_error_px'],2),round(c['rms_error_px'],2),'worst',sorted(errors.items(),key=lambda r:-r[1])[:3])
 (out/'frames.json').write_text(json.dumps(cams,indent=1))
 (out/'dimensions.json').write_text(json.dumps(result,indent=1))
 (out/'points.json').write_text(json.dumps(P,indent=1))
if __name__=='__main__':fit()
