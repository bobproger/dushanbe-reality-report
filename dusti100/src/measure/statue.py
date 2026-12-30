"""Fit the 17 May 2025 morning statue study. Canon EOS R6 II 70 mm.
The result is used to model bronze reliefs and gesture. A crop / in-camera correction is possible.
"""
import numpy as np
from calibrate import *
import json
frame('N04','travel/04_6_00.jpg, 667x1000',667,1000,333.5,500,1950,290,-2.55,-45,1.6,.53,.25,
'toe:351,752,4 sun:247,107,11 head:345,227,6 lp:162,801,3 rp:570,800,3 lcap:263,752,5 rcap:453,752,5 llow:222,780,12 rlow:501,780,12 ltable:233,864,4 rtable:501,864,4 lcol:76,769,5 rcol:548,767,5 lin:190,165,22 rin:418,170,22 lchin:269,941,5 rchin:462,941,5')
P=json.loads((out/'points.json').read_text())
for letter,sign in [('l',-1),('r',1)]:
 for label,X,Y,Z in [('p',3.138,-17.04,5.09),('cap',1.555,-15.49,6.10),('low',2.375,-16.13,5.36),('table',2.06,-16.78,4.15),('col',5.348,-2.33,7.13),('in',2.756,-.32,19.42),('chin',1.52,-16.742,2.96)]:
  P[letter+label]=[X*sign,Y,Z]
c=cams['N04']
sol=least_squares(lambda v:cerrors(c,v,P),c['guess'],loss='soft_l1',f_scale=2,x_scale='jac')
v=sol.x;print(v)
d,w=repro(c,v,P)
errors={k:round(float(np.linalg.norm(err)),3) for k,err in zip(c['marks'],d)}
c.update(origin=v[:3].tolist(),R=orient(v[3:6]).tolist(),f_px=v[6],errors=errors,median_error_px=np.median(list(errors.values())),rms_error_px=np.sqrt((d**2).sum(1).mean()),extra_points={k:P[k] for k in c['marks']})
s=json.loads((out/'frames.json').read_text())
s['N04']=c;(out/'frames.json').write_text(json.dumps(s,indent=1))
R=np.array(c['R']);O=np.array(c['origin'])
print(c['median_error_px'], errors)
for k,e in zip(c['marks'],d):print(k,*np.round(e,1))
def U(x,y,depth):
 n=np.r_[np.array([x,y])-c['principal'],c['f_px']]@R
 return np.round((O+(-13.76+depth-O[1])*n/n[1]-[0,-13.76,6.1])[[0,2]],3)
if __name__=='__main__':
 for x,y,depth in [(345,227,-.38),(247,109,-1.63),(249,222,-1.62),(250,280,-1.37),(278,334,-.69),(340,292,-.51),(359,359,-.67),(429,394,-1.12),(436,444,-.5),(354,429,-.6),(383,750,-.62),(214,575,1.48)]:
  print(x,y,depth,U(x,y,depth))
