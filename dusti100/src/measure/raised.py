"""Independent fit to an additional near-axial elevated reference. Use for step and terrace profiles."""
import numpy as np
from calibrate import *
import json
frame('Y00','yan/00.jpg',824,1024,412,512,1620,490,-5,-142,25,7,-.06,
'ct:415,131,2 cb:415,171 lc:384,151 rc:443,151 top:414,187 ls:315,286 rs:512,286 lb:315,571 rb:511,570 lrib:347,571 rrib:478,571 inner:413,260 li:382,293 ri:444,293 lgold:383,420,7 rgold:444,420,7 le:278,500 re:544,501 toe:420,598 sun:400,460 head:421,486 lp:383,615 rp:462,615 lpb:383,653 rpb:462,653 llion:306,610 rlion:545,607 lpaw:306,653 rpaw:545,652 lstair:287,748 rstair:595,746 lcut:188,726 rcut:671,720')
P=json.loads((out/'points.json').read_text())
c=cams['Y00']
sol=least_squares(lambda v:cerrors(c,v,P),c['guess'],loss='soft_l1',f_scale=2,x_scale='jac')
v=sol.x;print(v)
d,w=repro(c,v,P)
errors={k:round(float(np.linalg.norm(err)),3) for k,err in zip(c['marks'],d)}
c.update(origin=v[:3].tolist(),R=orient(v[3:6]).tolist(),f_px=v[6],errors=errors,median_error_px=np.median(list(errors.values())),rms_error_px=np.sqrt((d**2).sum(1).mean()))
s=json.loads((out/'frames.json').read_text())
s['Y00']=c;(out/'frames.json').write_text(json.dumps(s,indent=1))
R=np.array(c['R']);O=np.array(c['origin'])
print(errors)
def U(x,y,z,axis=2):
 n=np.r_[np.array([x/2.5+122,y/2.5+480])-c['principal'],c['f_px']]@R
 return np.round(O+(z-O[axis])*n/n[axis],2)
for z,E in [(0,[(407,673),(1174,666),(163,616),(1377,595)]),(.862,[(437,619),(1150,610),(474,603),(1102,595)]),(1.552,[(473,572),(1096,567),(523,547),(1035,541)]),(2.252,[(536,520),(1021,511),(457,511),(600,416),(608,433),(793,440)]),(2.414,[(635,467),(887,465),(605,459)]),(3.08,[(459,436),(1055,426)]),(5.13,[(493,312),(595,312),(874,312),(982,312)]),(5.7,[(225,278),(320,292),(495,295),(1196,278)]),(4.28,[(171,328),(285,352)]),(2.85,[(135,365),(258,389)]),(1.42,[(94,413),(220,446)])]:
 print(z,*[tuple(map(float,U(x,y,z)[:2])) for x,y in E])
