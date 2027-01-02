#!/usr/bin/env python3
"""checks.py WORKDIR : questions about the whole map, answered cell by cell (25 cm grid, 26 million cells).
 1 does any wall or corner hang over open ground?   2 is there a place that cannot be left on foot?
 3 is every arrival point, parked car, lamp, bench and tree where it should be?   Exit code 1 on failure."""
import sys,json,math,numpy as np
from collections import Counter,deque
from scipy import ndimage as nd
D=sys.argv[1];P=json.load(open(D+'/plan.json'));W=json.load(open('public/city/world.json'));F=json.load(open('scripts/city/footprints.json'));bad=0
def say(ok,t):
    global bad;bad+=not ok;print('PASS' if ok else 'FAIL',t)
# ---- 1. hanging walls: cells where a wall starts in the air above ground one can walk under (bake.c, float.txt)
ALLOW={'rudaki42':('bay windows over the entrance steps',280),'stadium':('inclined columns of the stand',240),'train':('coaches above their wheels',900),'plane':('bodies of the parked planes',80)};PL=[l for l in open('scripts/city/build.mjs') if 'plane(k));' in l][0];import re;PL=[(float(a),float(b)) for a,b in re.findall(r'k\.at\((\d+),BY,(\d+),[^)]*?\(\)=>plane',PL)]
assert len(PL)==2
def owner(x,z):
    if abs(z-P['rail'][1]-12)<2.2:return 'train'
    if any(math.hypot(x-a,z-b)<34 and abs(z-b)<20 for a,b in PL):return 'plane'
    for m in P['marks']:
        c,s=math.cos(m['ry']),math.sin(m['ry']);dx,dz=x-m['x'],z-m['z'];u,v=(dx*c-dz*s)/m['s'],(dx*s+dz*c)/m['s'];b=F[m['n']];q=[*b['base'],*b.get('body',b['base'])];xs=[a[0] for a in q];zs=[a[1] for a in q]
        if min(xs)-9<u<max(xs)+9 and min(zs)-9<v<max(zs)+9:return m['n']
    h=min(P['houses'],key=lambda h:(h['x']-x)**2+(h['z']-z)**2);return h['t']+' %d %d'%(h['x'],h['z'])
C=Counter();
for l in open(D+'/float.txt'):
    v=l.split()
    if len(v)>=2:C[owner(float(v[0]),float(v[1]))]+=1
say(all(n<=ALLOW.get(k,('',3))[1] for k,n in C.items()),'hanging walls: '+(', '.join(f'{k} {n} cells ({ALLOW[k][0] if k in ALLOW else "edge of a cell" if n<4 else "NOT EXPECTED"})' for k,n in C.most_common()) or 'none'))
# ---- 2. reachability for a body of 60 cm
raw=np.fromfile(D+'/walk.bin','u1').reshape(20,20,2,256,256);H=raw[:,:,0].transpose(0,2,1,3).reshape(5120,5120);d=(raw[:,:,1].transpose(0,2,1,3).reshape(5120,5120).astype(np.float32)-128)/32
free=d>.26;lab,n=nd.label(free);size=np.bincount(lab.ravel());main=int(size[1:].argmax()+1);g=lambda x,z:(int((z+640)*4),int((x+640)*4))
pock=[(i,s/16) for i,s in enumerate(size) if i and i!=main and s/16>1.2];tot=size[1:].sum()/16
say(size[main]/16/tot>.97,f'walkable {tot:.0f} m2, one connected city {size[main]/16:.0f} m2 ({size[main]/16/tot*100:.1f} %), closed pockets larger than 1.2 m2: {len(pock)}')
ob=nd.find_objects(lab);low=[(i,s) for i,s in pock if s>20 and np.median(H[ob[i-1]][lab[ob[i-1]]==i])<22];say(not low,f'rooms behind the walls that a slit opens: {len(low)}');big=sorted(pock,key=lambda p:-p[1])[:8]
for i,s in big:
    o=ob[i-1];print('     pocket %.0f m2 at'%s,round((o[1].start+o[1].stop)/8-640),round((o[0].start+o[0].stop)/8-640),owner((o[1].start+o[1].stop)/8-640,(o[0].start+o[0].stop)/8-640))
# ---- 3. things in their places
b=[m['n'] for m in W['marks'] if lab[g(m['spawn'][0],m['spawn'][1])]!=main];say(not b,f'arrival points inside the connected city: {len(W["marks"])-len(b)} of {len(W["marks"])} {b}')
inside=lambda x,z:abs(x)<636 and abs(z)<636
cars=[c for c in W['cars'] if inside(c[0],c[1])];blocked=[c for c in cars if d[g(c[0],c[1])]<.6];say(len(blocked)<=len(cars)*.01,f'parked cars {len(cars)}, standing in a wall or post: {len(blocked)} {[(round(c[0]),round(c[1])) for c in blocked[:6]]}')
T=np.fromfile('public/city/trees.bin','<f4').reshape(-1,5);roof=(d<=0)&(H>6);t=[q for q in T if inside(q[0],q[1]) and roof[g(q[0],q[1])] and d[g(q[0],q[1])]<-.6];say(len(t)<=3,f'trees {len(T)}, growing through a house: {len(t)} {[(round(float(q[0])),round(float(q[1]))) for q in t[:6]]}')
k=0;w=[]
for kind,v in W['props'].items():
    for p in v:
        if inside(p[0],p[2]):
            k+=1
            if roof[g(p[0],p[2])] and d[g(p[0],p[2])]<-.5:w.append((kind,round(p[0]),round(p[2])))
say(len(w)<=2,f'lamps, benches, signals {k}, inside a house: {len(w)} {w[:6]}')
on=[p for L in W['ped'] for p in L if inside(*p)];r=[p for p in on if lab[g(*p)]!=main];say(len(r)<len(on)*.01,f'points of the walking routes {len(on)}, not reachable: {len(r)}')
L=[q for l in W['lanes'] for q in l['p'] if inside(*q)];r=[q for q in L if d[g(*q)]<1.0];say(len(r)==0,f'points of the traffic lanes {len(L)}, closer than 1 m to an obstacle: {len(r)} {r[:5]}')
sys.exit(bad>0)
