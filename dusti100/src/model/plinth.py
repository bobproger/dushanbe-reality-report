"""Stepped granite platform. Measurements in survey/frames.json and supplementary Y00 & P09."""
from masonry import *
from shapely.ops import unary_union
G='Gilt';C='Cast';I='Ivory'
def podium():
 group('05 | Processional stairs')
 step=.173;flights=[]
 # Group breaks follow the conspicuous 5 + 4 + 4 risers in the axial and elevated photographs.
 for count,width,half,depth,back in [(5,17.39,10.34,37.36,18.65),(4,13.74,8.72,33.82,17.58),(4,10.35,7.52,30.62,10.52)]:
  for j in range(count):
   a=.397*j
   flights.append(octfront(width-a,half-(sqrt(2)-1)*a,-depth+a,-back))
 # Solid spine ensures that seams do not transmit light.
 for i,shape in enumerate(flights):
  z=(i+1)*step
  # Side portions between tiers return all the way back to the balustrades.
  covered=unary_union(flights[i+1:]) if i<12 else Polygon()
  visible=shape.difference(covered)
  if i==12:visible=visible.difference(rect(-50,-10.6,50,40))
  solid('Stair infill',J,shape.buffer(-.019,join_style='mitre'),-.048,z-.023)
  fascias('Split risers',P,shape.exterior.coords,z-step,z-.006,1.24,step,.041,.003,.0022,.078)
  if i in (4,8,12):
   plates('Landings',P,visible,z,1.24,.677,.042,.004,.003,.068,origin=(.62,shape.bounds[1]))
  else:
   # Mitred joints and a single stone across the depth of each regular tread
   ring=np.asarray(shape.exterior.coords)
   for j in range(6):
    a=ring[j];b=ring[j+1]
    if j==3:continue
    u=unit(b-a);v=np.array([-u[1],u[0]]);theta=atan2(u[1],u[0])
    r0=a-.002*u;r1=b+.002*u
    inset=.398
    k0=.414 if j!=4 else 0
    k1=.414 if j!=2 else 0
    section=Polygon([r0,r1,r1+v*inset-u*(k1*inset-.001),r0+v*inset+u*(k0*inset-.001)])
    pts=section.intersection(visible)
    plates('Cut treads',P,pts,z,1.18,.404,.035,.0033,.003,.072,theta,origin=(np.dot(a,u),np.dot(a,v)-.003))
   # Remaining portions of inner tread returns
   extra=visible.intersection(shape.buffer(-.397,join_style='mitre'))
   if extra.area>.2:plates('Cheek returns',P,extra,z,1.2,.64)
 # central processional platform and single step
 q=octfront(4.78,3.78,-23.49,-14.95)
 veneer('Ceremonial landing',P,q,2.245,2.403,1.27,.2,top=True)
 # converging staircases on either side of the central pedestal
 for sign in (-1,1):
  x=sign*5.48
  z0=2.249;h=(5.15-z0)/16
  for j in range(16):
   y=-16.28+.342*j;z=z0+(j+1)*h
   # stone treads run away from the plaza, split at the centre of each flight
   shape=rect(x-1.781,y,x+1.781,-10.50)
   solid('Flight infill',J,shape.buffer(-.014,join_style='mitre'),1.55,z-.021)
   fascias('Twin flight risers',P,[(x-1.78,y),(x+1.78,y)],z-h,z,1.2,h,.036,.003,.0025)
   plates('Twin flight treads',P,rect(x-1.78,y,x+1.78,y+(.342 if j<15 else .65)),z,1.18667,.343,.037,.0039,.0021,.08,origin=(x-1.78,y-.0005))
  for k,(x0,x1) in enumerate(((3.1,3.711),(7.25,8.94))):
   for j,(front,back,z) in enumerate([(-16.32,-13.54,3.48),(-13.54,-10.55,4.83)]):
    a,b=sorted((sign*x0,sign*x1))
    q=rect(a,front,b,back+.011)
    veneer('Balustrade returns',P,q,2.237,z,1.2,.63,top=True)
  # Lions face the avenue. Low plinths extend in front of the lateral returns.
  x=sign*9.16
  for j,(w,d,y,lo,hi,m) in enumerate([(2.66,6.16,-19.135,.865,2.883,P),(2.44,5.85,-19.212,2.883,2.988,H),(2.30,5.62,-19.224,2.988,3.082,C)]):
   q=rect(x-w/2,y-d/2,x+w/2,y+d/2)
   if j==0:veneer('Lion podium',m,q,lo,hi,1.31,.65,top=True)
   else:box('Lion pedestal trim',m,(x,y,(lo+hi)*.5),(w,d,hi-lo),.012)
  # Red-granite stepped flanks and projecting parapets
  for j,(xa,xb,front,back,z) in enumerate([(10.47,12.90,-22.44,-13.15,2.76),(12.88,15.40,-22.02,-13.37,1.92),(15.38,17.5,-21.43,-12.33,1.051)]):

   a,b=sorted((sign*xa,sign*xb));q=rect(a,front,b,back)
   veneer('Wing parapets',P,q,0,z,1.28,.672,top=True)
   if j==0:
    # Visible inset basin in the parapet
    q=rect(a+.20,front+.49,b-.20,back-.165)
    solid('Planting trench','Soil',q,z,z+.008)
def terrace():
 group('06 | Upper terraces')
 steps=[(22.875,-14.81,15.92,6.68,1.396),(20.944,-13.56,14.29,5.398,2.809),(19.03,-12.27,12.71,4.41,4.158),(17.102,-10.814,11.05,3.405,5.15)]
 rings=[]
 for x,y0,y1,cut,z in steps:
  q=octagon(x,y0,y1,cut)
  # leave actual openings to the upper flights; rear elevation has a recessed entrance
  q=q.difference(rect(-7.22,-37,7.22,-10.75)).difference(rect(-4.65,8.32,4.65,25))
  rings.append(q)
 for j,q in enumerate(rings):
  z=steps[j][4];z0=steps[j-1][4] if j else -.01
  top=q.difference(rings[j+1]) if j<3 else q
  veneer('Terrace '+str(j+1),P,q,z0,z,1.224,.69)
  plates('Parapet cap',P,top,z,1.3,.77,.045,.004,.002,.065)
  for s in (-1,1):
   w=steps[j][0];x=s*(w+.485);t=[.0,.89,.94,.98][j]
   if j:veneer('Lateral lug',P,rect(x-.49,-.91*t,x+.49,.91*t),z0-.02,z-.31,1,.58,top=True)
   fy=steps[j][1]-.58;x=s*(8.94+.487)
   if j>0:veneer('Apron return',P,rect(x-.49,fy-.58,x+.49,fy+.60),z0-.025,z-.36,1,.61,top=True)
 # wraparound coping with openings for stairs in front and to the rear
 q=rings[-1];edge=q.difference(q.buffer(-.423,join_style='mitre'))
 edge=edge.difference(rect(-7.68,-13,7.68,-9.7)).difference(rect(-5.15,7.8,5.15,17))
 veneer('Perimeter coping',P,edge,5.143,5.696,1.337,.55,top=True)
 for sign in [-1,1]:
  # Small ventilation grilles in the oblique wall
  a=xyz((sign*13.719,-10.813));b=xyz((sign*17.10,-7.445));u=unit(b-a)
  for i in range(7):
   center=a+u*(.5+.431*i)+[.024*sign,-.024]
   V=orient((*center,4.48),(u[0]*sign,u[1]*sign,0),(0,0,1))
   box('Grille lining','Joint',(0,0,-.019),(.255,.346,.045),.009,M=V)
   if LOD<2:
    for h in range(7):box('Vent slats',C,(0,-.136+h*.045,.009),(.225,.016,.018),.003,M=V)
 # A narrower secondary platform carries the arch and canopy columns
 for j,(w,d,h,z0) in enumerate([(26.80,10.235,.373,5.152),(25.32,8.6,.177,5.525)]):
  veneer('Arch terrace',P,rect(-w/2,-d/2,w/2,d/2),z0,z0+h,1.27,.42,top=True)
 for i in range(3):
  q=rect(-2.97,-6.35+i*.415,2.97,-3.65)
  veneer('Portal steps',P,q,5.151,5.151+.1825*(i+1),1.23,.18,top=True)
 for sign in (-1,1):
  x=sign*7.015
  q=rect(x-2.091,-2.953,x+2.091,2.953)
  veneer('Pylon bases',P,q,5.671,6.57,1.04,.84,top=True)
  box('Pylon head joint',H,(x,0,6.583),(4.19,5.93,.035),.006)
def rostrum():
 group('07 | Statue pedestal')
 # granite panel flanked by four recessed courses
 z0=2.4031;z1=5.102
 veneer('Podium body',P,rect(-3.133,-16.671,3.133,-10.69),2.236,z1,1.27,.635,top=True)
 for i in range(4):
  width=[6.277,6.074,4.676,4.438][i];height=[2.687,2.562,2.122,1.942][i]
  y=-17.038+i*.083
  w2=[6.074,4.676,4.438,4.075][i];h2=[2.562,2.122,1.942,1.742][i]
  a=(width-w2)/2;b=height-h2
  for sign in (-1,1):
   box('Recessed panel sides',P,(sign*(width-a)/2,y+.193,z0+h2/2),(a-.002,.391,h2),.004)
  box('Lintel',P,(0,y+.193,z0+(height+h2)/2),(width-.002,.391,b-.002),.005)
 box('Stone tablet',P,(0,-16.646,z0+.864),(4.075,.139,1.741),.004,c=.938)
 q=rect(-.886,-18.57,.886,-17.23);veneer('Wreath stand',P,q,2.40,2.741,1.74,.34,top=True)
 for w,d,z,h,material in [(4.75,4.74,5.103,.256,P),(3.795,3.991,5.36,.191,P),(3.111,3.461,5.55,.55,C)]:
  box('Statue mounting',material,(0,-13.76,z+h/2),(w,d,h),.019)
 for sign in (-1,1):
  for x,y,z in [(2.538,-16.684,5.115),(4.228,-22.691,2.416)]:
   x*=sign
   box('Floodlight shoe',C,(x,y,z+.015),(.323,.173,.03),.005)
   M=orient((x,y,z+.13),(1,0,0),(0,.611,-.791))
   box('Floodlight housing',C,(0,0,0),(.365,.221,.075),.022,M=M)
   box('Floodlight lens','Opal',(0,0,.04),(.307,.177,.008),.003,M=M)
def make():
 podium();terrace();rostrum()
