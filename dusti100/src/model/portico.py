"""White side porticoes on the Somoni monument. Roof and slender pillars are visible in P09, S12, B59 and the night image."""
from geo import *
def make():
 group('08 | Side canopies')
 for sign in (-1,1):
  x=10.561*sign;M='Ivory';W='Buff';Q='Joint'
  box('Portico foot','Porphyry',(x,0,5.875),(3.134,5.18,.422),.017,cut=.063)
  for dx in (-.842,1.037):
   for y in (-1.865,0,1.865):
    a=x+dx*sign
    box('Abacus',M,(a,y,6.149),(.483,.483,.139),.01)
    lathe('Tapered shafts',M,(a,y,0),[(.213,6.213),(.227,6.233),(.224,6.274),(.191,6.303),(.184,6.342),(.191,6.361),(.164,6.407),(.147,10.65),(.151,10.71),(.193,10.734),(.19,10.764),(.165,10.781),(.185,10.922),(.24,11.021),(.243,11.066),(.271,11.082),(.267,11.155)],detail(32,20,12,8))
    box('Square capitals',W,(a,y,11.196),(.548,.541,.134),.009)
    if LOD<2:
     for h,r in [(6.417,.167),(10.716,.16),(11.063,.243)]:torus('Tori',W,(a,y,h),r,.012,20,6)
     for k in range(10):
      u=k*tau/10
      v=axis_frame((a+.19*cos(u),y+.19*sin(u),10.917),(cos(u),sin(u),0),(0,0,1))
      oval('Leaf motif',M,(0,0,0),(.132,.051,.026),9,6,v)
  for y,dy,w in [(0,2.096,3.336),(-1.776,1.48,2.55),(1.776,1.48,2.55)]:
   for z,h,marg,m in [(11.253,.098,.007,W),(11.35,.054,.085,M),(11.408,.069,.118,W),(11.478,.081,.14,M),(11.56,.47,0,M),(12.03,.019,.036,Q),(12.05,.078,.104,W),(12.124,.07,.132,M),(12.194,.108,.187,M)]:
    box('Entablature',m,(x,y,z+h*.5),(w+marg,dy+marg,h),.009)
   if LOD<=1:
    # Panel joints on fascia
    for sy in (-1,1):
     for i in [-1,0,1]:
      box('Fascia panels',M,(x+i*w/3,y+sy*dy/2,11.805),(w/3-.009,.027,.426),.007,c=rng.uniform(.9,1.045))
    for i in range(9):
     for sy in (-1,1):box('Dentils',W,(x+sign*(i-4)*w/10,y+sy*(dy/2+.016),11.98),(.09,.065,.096),.006)
