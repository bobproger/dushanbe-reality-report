#!/usr/bin/env python3
"""plan.py OUT.json [debug.png] : the invented compact city. Real places stand in roughly their real order along Rudaki avenue
and the Varzob river; everything between them (streets, blocks, houses, trees) is generated. x east, z south, metres."""
import json,sys,math,os,random
import numpy as np
from shapely.geometry import Polygon,LineString,Point,box,MultiPolygon
from shapely.ops import unary_union,substring
from shapely.affinity import rotate,translate
from shapely.strtree import STRtree
from shapely import prepare
H=os.path.dirname(os.path.abspath(__file__));FP=json.load(open(H+'/footprints.json'));R=random.Random(40);S=640;OUT=760
def q(v):return round(v,2)
def polys(g):
    if g.is_empty:return []
    return [p for p in (g.geoms if hasattr(g,'geoms') else [g]) if p.geom_type=='Polygon' and p.area>.4]
def place(pts,x,z,ry,s=1):
    c,n=math.cos(ry),math.sin(ry);return Polygon([(x+(c*a+n*b)*s,z+(-n*a+c*b)*s) for a,b in pts])
def rect(x,z,w,d,ry):return place([(-w/2,d/2),(w/2,d/2),(w/2,-d/2),(-w/2,-d/2)],x,z,ry)
# ------------------------------------------------------------------ streets
ROADS=[('rudaki','Проспект Рудаки',24,[(-14,-OUT),(-14,-430),(0,-230),(0,170),(0,370),(5,497)]),
('ayni','Улица Айни',15,[(222,-OUT),(222,-430),(234,-230),(230,-30),(230,170),(236,370),(236,497)]),
('saadi','Улица Саади Шерози',14,[(452,-OUT),(446,-430),(450,-230),(446,-30),(452,170),(450,370),(450,497),(450,OUT)]),
('emb','Набережная Варзоба',12,[(-283,-OUT),(-292,-430),(-280,-230),(-280,-30),(-288,170),(-276,370),(-284,497),(-290,OUT)]),
('west','Улица Мирзо Турсунзода',14,[(-398,-OUT),(-408,-415),(-396,-230),(-398,-30),(-404,170),(-392,370),(-400,OUT)]),
('somoni','Проспект Исмоили Сомони',17,[(-OUT,-415),(-408,-415),(-292,-430),(-14,-430),(222,-430),(446,-430),(OUT,-430)]),
('nav_w','Улица Навруз',13,[(-OUT,-230),(-396,-230)]),('shev','Улица Шевченко',14,[(-280,-230),(0,-230),(234,-230),(450,-230),(OUT,-236)]),
('stad_w','Улица Стадион',13,[(-OUT,-30),(-398,-30)]),('bokht','Улица Бохтар',14,[(-280,-30),(0,-30),(230,-30),(446,-30),(OUT,-24)]),
('dusti','Улица Дусти Халкхо',17,[(-OUT,176),(-404,170),(-288,170),(0,170),(230,170),(452,170),(OUT,170)]),
('ain5','Улица Шота Руставели',14,[(-OUT,370),(-392,370),(-276,370),(0,370),(236,370),(450,370),(OUT,366)]),
('vokzal','Привокзальная улица',15,[(-284,497),(5,497),(236,497),(450,497)])]
RIV=LineString([(-341,-820),(-350,-420),(-338,-230),(-339,-30),(-346,170),(-334,370),(-345,820)])
def smooth(pts,n=3):
    p=[np.array(a,float) for a in pts]
    for _ in range(n):
        o=[p[0]]
        for a,b in zip(p,p[1:]):o+=[a*.82+b*.18,a*.18+b*.82]
        p=o+[p[-1]]
    return LineString(p)
RD={r[0]:dict(name=r[1],w=r[2],line=smooth(r[3],2)) for r in ROADS};RIV=smooth(RIV.coords,3);channel=RIV.buffer(29,cap_style=2);water=RIV.buffer(26.5,cap_style=2)
road=unary_union([r['line'].buffer(r['w']/2,cap_style=2) for r in RD.values()]).buffer(3.2).buffer(-6.4).buffer(3.2);road=road.union(unary_union([r['line'].buffer(r['w']/2,cap_style=2) for r in RD.values()]))
# rounded street corners: fill the concave corners of the street network
road=road.buffer(6,join_style=1).buffer(-6,join_style=1)
world=box(-OUT,-OUT,OUT,OUT);city=box(-S,-S,S,S);bridge=road.intersection(channel.buffer(.5));land=world.difference(road).difference(channel)
blocks=[b for b in polys(land) if b.area>300]
# ------------------------------------------------------------------ landmarks: name, title, x, z, ry, scale
P=math.pi;LM=[('mosque','Соборная мечеть Душанбе',-517,-527,0,.9),('navruz','Дворец Кохи Навруз',-482,-323,P/2,1),('stadium','Стадион Душанбе',-520,-130,0,.97),('ismaili','Исмаилитский центр',-533,38,0,1),('amphi','Амфитеатр',-456,112,0,.95),('circus','Государственный цирк',-500,272,0,1),
('istiqlol','Монумент «Истиклол»',-150,-536,0,1),('museum','Национальный музей',-212,-252,0,1),('theatre','Национальный театр',-88,-296,0,.84),('palace','Дворец Нации',-196,-128,P/2,1),('flagpole','Флагшток 165 м',-62,-72,0,1),
('somoni','Площадь Дусти · памятник Сомони',-66,70,P/2,1),('library','Национальная библиотека',-236,70,P/2,1),('rudaki42','Рудаки 42',-58,270,P/2,1),('rudaki','Памятник Рудаки',-190,292,P,1),('gate','Ворота парка Рудаки',-190,200,P,1),('mehrgon','Рынок Мехргон',-168,430,0,1),
('serena','Отель Душанбе Серена',112,-542,0,1),('vahdat','Дворец Кохи Вахдат',66,-352,-P/2,1),('rohat','Чайхона Рохат',36,-270,-P/2,1),('parliament','Здание парламента',64,-130,-P/2,.86),('telecom','Башни Таджиктелеком',72,42,-P/2,.92),('plaza','Душанбе Плаза',172,104,0,1),('antiquities','Музей древностей',46,214,-P/2,1),
('tajikistan','Гостиница Таджикистан',340,-66,0,1),('korvon','Торговый центр Корвон',346,112,0,1),('station','Железнодорожный вокзал',5,562,P,1),('airport','Аэропорт Душанбе',545,468,-P/2,1)]
occ=[];body=[];marks=[]
for n,t,x,z,ry,s in LM:
    b=place(FP[n]['base'],x,z,ry,s);occ.append(b.buffer(2));body.append(b);marks.append(dict(n=n,t=t,x=x,z=z,ry=ry,s=s))
    if b.intersects(road.union(channel)):print('!! landmark on the street:',n,round(b.intersection(road).area),round(b.intersection(channel).area))
for i in range(len(body)):
    for j in range(i):
        if body[i].buffer(1).intersects(body[j]):print('!! overlap',LM[i][0],LM[j][0])
bd={m['n']:b for m,b in zip(marks,body)}
G=dict(walk=[],rose=[],plaza=[],path=[],park=[],lawn=[],court=[],soil=[],flower=[],lot=[],lane=[],apron=[])
# ------------------------------------------------------------------ squares, lakes, parks
lake1=translate(Point(0,0).buffer(1,32),0,0);from shapely.affinity import scale as sc
def ell(x,z,a,b):return translate(sc(Point(0,0).buffer(1,40),a,b),x,z)
lakes=[dict(p=ell(-78,-152,37,44).union(ell(-96,-178,30,26)).buffer(4).buffer(-4)),dict(p=ell(-190,246,30,13)),dict(p=ell(118,-476,34,9)),dict(p=box(-98,46,-94,94).buffer(.1) if 0 else Polygon())]
lakes=[l for l in lakes if not l['p'].is_empty];LK=unary_union([l['p'] for l in lakes])
sq=[('plaza',box(-164,-14,-26,154)),('plaza',bd['palace'].buffer(6).union(box(-144,-140,-120,-116))),('plaza',Point(-62,-72).buffer(30)),('plaza',bd['istiqlol'].buffer(26)),('plaza',bd['museum'].buffer(5).union(bd['theatre'].buffer(7)).union(box(-262,-256,-40,-238))),('plaza',box(-60,508,76,546)),('plaza',bd['mosque'].buffer(6)),('plaza',bd['navruz'].buffer(7).union(box(-456,-350,-424,-296))),('plaza',bd['stadium'].buffer(5)),('plaza',bd['circus'].buffer(9)),('plaza',bd['serena'].buffer(4).union(box(94,-470,142,-450).buffer(2)).union(box(104,-520,132,-440))),('plaza',bd['vahdat'].buffer(5).union(box(10,-364,36,-340))),('plaza',bd['rohat'].buffer(3)),('plaza',bd['parliament'].buffer(5)),('plaza',bd['telecom'].buffer(6)),('plaza',bd['plaza'].buffer(5)),('plaza',bd['antiquities'].buffer(4)),('plaza',bd['tajikistan'].buffer(5)),('plaza',bd['korvon'].buffer(5).union(box(290,140,402,158))),('plaza',bd['mehrgon'].buffer(5).union(box(-215,468,-120,486))),('plaza',bd['rudaki42'].buffer(4)),('plaza',bd['gate'].buffer(8)),('plaza',bd['rudaki'].buffer(5)),('plaza',bd['ismaili'].buffer(3)),('plaza',bd['amphi'].buffer(5)),('plaza',bd['airport'].buffer(4).union(box(470,404,512,532)))]
apron=box(578,372,OUT,OUT).difference(road.buffer(6));rails=box(-262,576,436,594)
parks=[box(-274,-424,-20,-240),box(-274,-OUT,-22,-440),box(-274,-222,-14,-38),box(-274,178,-100,362),box(-640,-22,-412,162),box(-580,200,-420,350),box(-640,-407,-404,-238),box(-640,-222,-404,-38),box(-640,-640,-406,-424),box(8,-480,214,-438),box(12,-222,104,-38)]
PARK=unary_union(parks)
# ------------------------------------------------------------------ houses
DIST=[((-640,-640,-404,640),'west'),((-274,-640,-20,-440),'new'),((-274,370,0,497),'old'),((0,-640,222,-430),'new'),((0,-430,234,-30),'old'),((0,-30,230,170),'old'),((0,170,236,370),'old'),((0,370,236,497),'old'),((234,-640,446,-430),'new'),((234,-430,450,-230),'micro'),((234,-230,446,-30),'old'),((230,-30,452,170),'new'),((236,170,450,370),'micro'),((236,370,450,497),'mahalla'),((446,-640,640,-430),'mahalla'),((446,-430,640,-230),'mahalla'),((446,-230,640,-30),'new'),((446,-30,640,170),'micro'),((446,170,640,370),'mahalla'),((-284,497,450,640),'mahalla')]
def dist(p):
    for (a,b,c,d),k in DIST:
        if a<=p[0]<=c and b<=p[1]<=d:
            if k=='west':return 'mahalla' if p[1]>350 and p[0]<-510 else 'micro' if p[1]>350 else 'new'
            return k
    return 'micro'
houses=[];hp=[];core=unary_union([bd[n] for n in bd]);keep=unary_union([core.buffer(4)]+[p for _,p in sq]+[LK.buffer(6),channel.buffer(14),apron,rails.buffer(5)])
def front(ry):return (math.sin(ry),math.cos(ry))
def ok(p,inner,gap):
    if not inner.contains(p) or p.intersects(keep):return False
    return not any(p.distance(h)<gap for h in hp if abs(h.centroid.x-p.centroid.x)+abs(h.centroid.y-p.centroid.y)<140)
def add(t,x,z,w,d,ry,fl,**k):
    houses.append(dict(t=t,x=q(x),z=q(z),w=q(w),d=q(d),ry=round(ry,4),fl=fl,seed=len(houses)+11,**k));hp.append(rect(x,z,w,d,ry))
def spec(k,main):
    if k=='old':return ('soviet',R.uniform(34,58),14,4 if main or R.random()<.6 else 5,dict(shop=int(main or R.random()<.35))) if R.random()<.86 else ('shops',R.uniform(20,32),13,2,{})
    if k=='new':
        r=R.random();return ('tower',R.choice([24.8,27.9,31]),21,R.randint(11,18),{}) if r<.56 else ('office',R.choice([30,36]),19,R.randint(6,10),{}) if r<.8 else ('panel',R.uniform(40,56),13,9,dict(shop=1))
    if k=='micro':return ('panel',R.uniform(38,62),13,R.choice([9,9,9,5,12]),dict(shop=int(R.random()<.3)))
    return ('mahalla',R.uniform(17,21),R.uniform(21,25),1,{})
IN=box(-S+4,-S+4,S-4,S-4);YARD=[]
for b in blocks:
    b2=b.intersection(IN)
    for bb in polys(b2):
        if bb.area<900:continue
        k=dist((bb.representative_point().x,bb.representative_point().y));setb=6.5 if k!='mahalla' else 3.4;inner=bb.buffer(-setb).difference(PARK.buffer(-1)) if 1 else bb
        ring=LineString(bb.buffer(-setb-.6,join_style=2).exterior.coords) if not bb.buffer(-setb-.6).is_empty and bb.buffer(-setb-.6,join_style=2).geom_type=='Polygon' else None
        if ring is None:continue
        if Polygon(ring).exterior.is_ccw is False:ring=LineString(list(ring.coords)[::-1])
        L=ring.length;s=4.
        while s<L-10:
            p=ring.interpolate(s);kk=dist((p.x,p.y));t,w,d,fl,o=spec(kk,p.distance(RD['rudaki']['line'])<26)
            a=ring.interpolate(s);c=ring.interpolate(min(L,s+w));dx,dz=c.x-a.x,c.y-a.y;l=math.hypot(dx,dz)
            if l<w*.985 or abs(a.x)>S-8 or abs(a.y)>S-8:s+=5;continue
            # outward normal of the ring (to the street)
            n1=(dz/l,-dx/l);m=((a.x+c.x)/2,(a.y+c.y)/2);out=Point(m[0]+n1[0]*3,m[1]+n1[1]*3);ins=Polygon(ring).contains(out);n1=(-n1[0],-n1[1]) if ins else n1
            ry=math.atan2(n1[0],n1[1]);x,z=m[0]-n1[0]*d/2,m[1]-n1[1]*d/2;r=rect(x,z,w,d,ry)
            if ok(r,inner,.12 if kk=='mahalla' else 7):add(t,x,z,w,d,ry,fl,**o);s+=w+(.35 if kk=='mahalla' else R.uniform(8,15))
            else:s+=5
        # inside of the block
        x0,y0,x1,y1=bb.bounds
        if k=='mahalla' or dist((x0+60,y1-40))=='mahalla':
            for iz in range(int((y1-y0)/24)+1):
                for ix in range(int((x1-x0)/20.4)+1):
                    w,d=20,22.5;x=x0+12+ix*20.4;pair=iz%2;z=y0+14+(iz//2)*52+(0 if pair else 23);ry=0 if pair==0 else P;r=rect(x,z,w,d,ry)
                    if dist((x,z))=='mahalla' and ok(r,bb.buffer(-4).difference(PARK),.1) and R.random()<.94:add('mahalla',x,z,w,d,ry,1)
        if k in('micro','old','new'):
            for z in np.arange(y0+52,y1-44,46 if k=='micro' else 52):
                for x in np.arange(x0+46,x1-40,31):
                    w=R.choice([42,49,56]) if k=='micro' else 40;r=rect(x,z,w,13,0)
                    if dist((x,z))==k and ok(r,bb.buffer(-16).difference(PARK),17):add('panel' if k!='old' or R.random()<.4 else 'soviet',x,z,w,13,0 if R.random()<.5 else P,9 if k=='micro' else R.choice([4,5]))
# one school in each dense quarter
for i,h in enumerate(houses):
    if h['t']=='panel' and h['seed']%17==3:h.update(t='school',fl=3,shop=0)
HU=unary_union([p.buffer(.01) for p in hp])
# ------------------------------------------------------------------ ground of every block
for kind,p in sq:G[kind].append(p)
plaza=unary_union([p for _,p in sq]).difference(road).difference(channel);walks=[];lanesM=[]
big=unary_union([RD[n]['line'].buffer(RD[n]['w']/2+w) for n,w in(('rudaki',9.5),('somoni',5.5),('dusti',5.5))]);small=road.buffer(3.6);allwalk=unary_union([big,small]).intersection(land)
strip=RD['rudaki']['line'].buffer(12+4.2).difference(RD['rudaki']['line'].buffer(12+1.0)).intersection(land).difference(road.difference(RD['rudaki']['line'].buffer(13)).buffer(5)).difference(plaza)
# bed strip is broken by crossings every 46 m
cuts=unary_union([Point(RD['rudaki']['line'].interpolate(s)).buffer(3.5) .union(LineString([(-60,RD['rudaki']['line'].interpolate(s).y),(60,RD['rudaki']['line'].interpolate(s).y)]).buffer(2.2)) for s in range(20,1290,46)]);strip=strip.difference(cuts)
walk=allwalk.difference(strip).difference(plaza)
mah=unary_union([rect(h['x'],h['z'],h['w'],h['d'],h['ry']) for h in houses if h['t']=='mahalla']) if houses else Polygon()
mblk=mah.buffer(9).buffer(-5.5).intersection(land);lane=mblk.difference(mah).difference(allwalk).difference(plaza).difference(PARK)
tall=unary_union([rect(h['x'],h['z'],h['w'],h['d'],h['ry']) for h in houses if h['t']!='mahalla']);court=tall.buffer(5.2,join_style=2).buffer(3).buffer(-3).intersection(land).difference(allwalk).difference(plaza).difference(mah.buffer(.5)).difference(PARK.difference(tall.buffer(5)))
# parking lots: x,z,w,d,ry (bays along w on both sides)
LOTS=[(-262,-390,44,18,0),(-150,-392,60,18,0),(300,20,64,18,0),(396,-4,48,18,0),(484,440,18,60,0),(484,520,18,50,0),(-430,-92,18,60,0),(-432,-550,18,70,0),(40,-196,1,1,0),(330,-130,60,18,0),(-430,280,18,60,0),(120,-190,18,44,0),(-236,420,18,60,0),(178,-360,18,70,0),(330,250,60,18,0),(140,300,60,18,0)]
lots=[];LU=Polygon();fixed=unary_union([core.buffer(2),HU.buffer(2),allwalk,LK.buffer(4),mblk])
for x,z,w,d,ry in LOTS:
    p=rect(x,z,w,d,ry)
    if w<5 or not land.contains(p) or p.intersects(fixed):print('lot skipped',x,z);continue
    lots.append((x,z,w,d));LU=LU.union(p)
# ways from the squares to the streets
paths=[]
def way(pts,w):paths.append(LineString(pts).buffer(w/2,cap_style=2,join_style=1))
way([(-150,-440),(-150,-500)],9);way([(-150,-570),(-150,-640)],7);way([(-282,-536),(-20,-536)],6);way([(-250,-600),(-150,-536),(-50,-610)],4);way([(-250,-460),(-150,-536),(-50,-460)],4)
way([(-190,186),(-190,232)],9);way([(-190,262),(-190,300)],9);way([(-282,292),(-100,292)],5);way([(-262,190),(-190,292),(-262,352)],4);way([(-118,190),(-190,292),(-118,352)],4);way([(-190,316),(-190,366)],6)
way([(-120,-128),(-14,-128)],6) if 0 else None;way([(-62,-36),(-62,-100)],8);way([(-118,-60),(-20,-72)],5);way([(-30,-226),(-30,-36)],4);way([(-124,-226),(-124,-36)],5);way([(-90,-222),(-90,-210)],6)
way([(-410,-130),(-440,-130)],12);way([(-520,-222),(-520,-200)],10);way([(-520,-62),(-520,-36)],10);way([(-533,80),(-533,166)],6);way([(-533,112),(-480,112)],5);way([(-408,112),(-430,112)],6);way([(-620,-16),(-620,160)],4);way([(-533,-4),(-533,-24)],5)
way([(-500,320),(-500,364)],12);way([(-398,272),(-450,272)],10);way([(-500,180),(-500,222)],8);way([(-410,-323),(-430,-323)],20);way([(-620,-400),(-620,-244)],4);way([(-517,-426),(-517,-440)],16);way([(-408,-527),(-436,-527)],12)
way([(24,-438),(210,-438)],3);way([(0,-130),(28,-130)],14);way([(112,-130),(216,-130)],5);way([(12,42),(36,42)],12);way([(12,214),(28,214)],8);way([(172,146),(172,166)],8);way([(172,64),(172,-24)],6);way([(-112,270),(-90,270)],6)
path=unary_union([p for p in paths if p is not None]).union(LK.buffer(4.5)).intersection(land).difference(LK).difference(allwalk).difference(plaza).difference(LU).difference(HU.buffer(.3)).difference(mblk.difference(PARK))
used=unary_union([allwalk,plaza,path,LU,court,lane,LK,rails.buffer(3),apron]);green=land.difference(used)
parkg=green.intersection(PARK);lawn=green.difference(parkg).difference(mah)
# flower beds: rings round monuments and strips on squares
beds=[Point(-62,-72).buffer(27).difference(Point(-62,-72).buffer(24)).difference(box(-66,-120,-58,-30)).difference(box(-100,-76,-20,-68)),Point(-150,-536).buffer(56).difference(Point(-150,-536).buffer(52.5)).difference(unary_union([LineString([(-150,-640),(-150,-440)]).buffer(6),LineString([(-282,-536),(-20,-536)]).buffer(5),LineString([(-250,-600),(-50,-472)]).buffer(4),LineString([(-250,-472),(-50,-600)]).buffer(4)]))]
for z0 in(0,24,104,128):beds.append(box(-52,z0,-32,z0+12));
for x0 in(-150,-132):beds+= [box(x0,-4,x0+12,40),box(x0,100,x0+12,144)]
beds+=[box(-54,512,-30,522),box(40,512,70,522),box(-450,-346,-430,-334),box(-450,-312,-430,-300)]
beds=unary_union(beds).difference(core.buffer(3)).intersection(plaza.union(parkg));flower=strip.union(beds)
plaza=plaza.difference(beds);parkg=parkg.difference(beds)
ground=dict(asphalt=road.difference(channel.buffer(.5)).intersection(world),bridge=bridge,walk=walk,plaza=plaza,path=path,park=parkg,lawn=lawn,court=court.difference(LU),lane=lane,lot=LU,flower=flower,rail=rails.difference(plaza),apron=apron.difference(unary_union([plaza,allwalk])))
# ------------------------------------------------------------------ paint on the asphalt
MK=[]  # quads [x,z,len,wid,angle(dir),kind]
def along(line,off):
    """parallel line, positive = right-hand side of the direction (x east, z south)"""
    c=[np.array(p) for p in line.coords];o=[]
    for i in range(len(c)):
        t=[v/np.hypot(*v) for v in ([c[i]-c[i-1]] if i else [])+([c[i+1]-c[i]] if i+1<len(c) else [])];m=sum(t);n=m/np.hypot(*m);k=1/max(.5,float(np.dot(n,t[0])));o.append((c[i][0]-n[1]*off*k,c[i][1]+n[0]*off*k))
    return LineString(o)
names=list(RD);cross=[]
for i,a in enumerate(names):
    for b in names[:i]:
        g=RD[a]['line'].intersection(RD[b]['line'].buffer(.5))
        if not g.is_empty:c=g.centroid;cross.append((c.x,c.y,a,b))
NS={'rudaki','ayni','saadi','emb','west'}
def zone(line,w,pt,other):return None
xz=[]
for x,z,a,b in cross:
    ra,rb=(a,b) if a in NS else (b,a);xz.append(dict(x=q(x),z=q(z),ns=ra,ew=rb,hn=RD[rb]['w']/2,he=RD[ra]['w']/2))
def nearx(p,w,extra=0):
    for c in xz:
        if abs(p.x-c['x'])<c['he']+7+extra and abs(p.y-c['z'])<c['hn']+7+extra:return True
    return False
for n,r in RD.items():
    L=r['line'].length;w=r['w'];nl=6 if w>=22 else 4 if w>=17 else 2
    for s in np.arange(2,L-2,1.5):
        pass
    def dash(off,l,gap,wd):
        ln=along(r['line'],off);s=2.
        while s+l<ln.length:
            a,b=ln.interpolate(s),ln.interpolate(s+l)
            if not nearx(a,w) and not nearx(b,w) and abs(a.x)<OUT and abs(a.y)<OUT:MK.append([q((a.x+b.x)/2),q((a.y+b.y)/2),q(a.distance(b)),wd,round(math.atan2(b.y-a.y,b.x-a.x),4)])
            s+=l+gap
    lw=(w-1.)/nl
    if nl>=4:dash(.16,6,0,.13);dash(-.16,6,0,.13)
    else:dash(0,3,5,.13)
    for i in range(1,nl//2):dash(i*lw,3,6,.12);dash(-i*lw,3,6,.12)
CW=[]
for c in xz:
    for ax,rn in(('ns',c['ns']),('ew',c['ew'])):
        ln,w=RD[rn]['line'],RD[rn]['w'];s0=ln.project(Point(c['x'],c['z']));h=(c['hn'] if ax=='ns' else c['he'])
        for sg in(-1,1):
            s=s0+sg*(h+4.6)
            if s<3 or s>ln.length-3:continue
            p,p2=ln.interpolate(s-.5),ln.interpolate(s+.5);an=math.atan2(p2.y-p.y,p2.x-p.x);cx,cz=(p.x+p2.x)/2,(p.y+p2.y)/2
            if abs(cx)>S or abs(cz)>S:continue
            CW.append(dict(x=q(cx),z=q(cz),a=round(an,4),w=w));n=int((w-1)/1.0)
            for i in range(n):o=(i-(n-1)/2)*1.0;MK.append([q(cx-math.sin(an)*o),q(cz+math.cos(an)*o),3.4,.5,round(an,4)])
            s2=s+sg*3;p=ln.interpolate(s2);off=sg*w/4;MK.append([q(p.x-math.sin(an)*-off*-1),q(p.y+math.cos(an)*-off*-1),.35,q(w/2-.6),round(an,4)])
# ------------------------------------------------------------------ trees: x z h r type (see realTrees.ts)
TR=[];tg={}
def tree(x,z,h,r,t,mind=3.2):
    if abs(x)>OUT-4 or abs(z)>OUT-4:return
    p=Point(x,z);k=(int(x//6),int(z//6))
    for i in(-1,0,1):
        for j in(-1,0,1):
            for a,b in tg.get((k[0]+i,k[1]+j),[]):
                if (a-x)**2+(b-z)**2<mind*mind:return
    if noTree.contains(p):return
    tg.setdefault(k,[]).append((x,z));TR.append([q(x),q(z),q(h),q(r),t])
noTree=unary_union([core.buffer(2.2),HU.buffer(2.0),road.buffer(.8),channel.buffer(.8),LK.buffer(1.5),LU.buffer(-.5),apron,rails.buffer(2),unary_union([LineString([(c['x']-20,c['z']),(c['x']+20,c['z'])]).buffer(.1) for c in xz])]);prepare(noTree)
noTreeP=path.union(lane).buffer(.5)
for n,off,step,t,h in(('rudaki',12+2.6,8.5,6,13),('somoni',8.5+1.3,10,2,10),('dusti',8.5+1.3,10,0,10),('ayni',7.5+1.2,11,1,9),('saadi',7+1.2,11,0,9),('shev',7+1.2,10,2,9),('bokht',7+1.2,10,1,9),('ain5',7+1.2,10,0,9),('vokzal',7.5+1.2,10,2,9),('emb',6+1.2,10,1,9),('west',7+1.2,10,2,10),('nav_w',6.5+1.2,10,0,9),('stad_w',6.5+1.2,10,1,9)):
    for sg in(-1,1):
        ln=along(RD[n]['line'],off*sg)
        for s in np.arange(4,ln.length,step):
            p=ln.interpolate(s)
            if nearx(p,0,2):continue
            tree(p.x,p.y,h*R.uniform(.82,1.2),h*.34*R.uniform(.9,1.15),t)
def scatter(g,n,types,h0,h1,mind):
    if g.is_empty:return
    prepare(g);x0,y0,x1,y1=g.bounds;k=0
    for _ in range(n*12):
        if k>=n:break
        x,z=R.uniform(x0,x1),R.uniform(y0,y1)
        if g.contains(Point(x,z)):
            t=R.choice(types);h=R.uniform(h0,h1)*(1.1 if t in(4,9) else 1);c0=len(TR);tree(x,z,h,h*(.16 if t==5 else .24 if t in(4,8,9) else .36),t,mind);k+=len(TR)-c0
inC=parkg.intersection(city);
for pk,types,dens in((parks[1],[0,1,2,4,6],150),(parks[0],[4,4,0,8],210),(parks[2],[4,4,0,2,6],190),(parks[3],[6,0,1,4,7],190),(parks[4],[0,2,1,4],190),(parks[5],[2,0],220),(parks[6],[4,8,0],200),(parks[7],[0,1],240),(parks[8],[2,0,8],240),(parks[9],[4,7],160),(parks[10],[4,4,8],150)):
    g=inC.intersection(pk).difference(noTreeP);scatter(g,int(g.area/dens),types,7,13,5)
g=lawn.intersection(city).difference(noTreeP).buffer(-1);scatter(g,int(g.area/170),[0,1,2,0,2,1,6,4],6.5,12,5)
out=lawn.union(parkg).difference(box(-S-4,-S-4,S+4,S+4)).buffer(-2);scatter(out,int(out.area/420),[0,1,2,5,0],8,15,6)
for z in range(-96,-38,8):tree(-112,z,9,1.3,5)
for i in range(18):a=i/18*2*P;tree(-150+68*math.cos(a),-536+68*math.sin(a),9,2.2,4)
for z in range(-10,156,11):tree(-160,z,8,1.2,5)
# ------------------------------------------------------------------ street furniture
PR=[]
def prop(n,x,z,ry=0,y=0):PR.append([n,q(x),y,q(z),round(ry,4)])
for n,r in RD.items():
    w=r['w'];main=n in('rudaki','somoni','dusti')
    for sg in(-1,1):
        ln=along(r['line'],(w/2+.75)*sg)
        for s in np.arange(9 if sg>0 else 9+(0 if w>16 else 15),ln.length-4,30 if w<22 else 27):
            p,p2=ln.interpolate(s),ln.interpolate(s+.4)
            if nearx(p,0,-1) or channel.buffer(-3).contains(p) or abs(p.x)>S+60 or abs(p.y)>S+60:continue
            c=r['line'].interpolate(r['line'].project(p));prop('lampStreet' if not n=='rudaki' else 'lampRudaki',p.x,p.y,math.atan2(c.x-p.x,c.y-p.y))
        ln=along(r['line'],(w/2+(4.85 if n=='rudaki' else 3.0))*sg)
        for s in np.arange(20,ln.length-4,46 if main else 92):
            p=ln.interpolate(s)
            if nearx(p,0,3) or channel.contains(p) or abs(p.x)>S or abs(p.y)>S or core.buffer(1).contains(p):continue
            c=r['line'].interpolate(r['line'].project(p));ry=math.atan2(c.x-p.x,c.y-p.y)
            if main:prop('bench',p.x,p.y,ry)
            prop('bin',p.x+math.cos(ry)*1.9,p.y-math.sin(ry)*1.9,ry)
for g in polys(path)+polys(plaza.intersection(PARK)):
    for ring in[g.exterior]:
        for s in np.arange(6,ring.length,23):
            p=ring.interpolate(s)
            if allwalk.buffer(1).contains(p) or core.buffer(1.5).contains(p) or not city.contains(p) or LK.buffer(.3).contains(p):continue
            c=g.representative_point() if 0 else ring.interpolate(s+.5);t=math.atan2(c.y-p.y,c.x-p.x);nx,nz=-math.sin(t),math.cos(t);ins=g.contains(Point(p.x+nx,p.y+nz));nx,nz=(nx,nz) if ins else (-nx,-nz);k=int(s//23)%3
            if g.contains(Point(p.x+nx*1.,p.y+nz*1.)):prop('bench' if k==1 else 'lampPark' if k==0 else 'bin',p.x+nx*.7,p.y+nz*.7,math.atan2(nx,nz))
for c in xz:
    if abs(c['x'])>S or abs(c['z'])>S:continue
    if 'emb' in(c['ns'],) and c['ew'] in('bokht','shev'):continue
    for sx in(-1,1):
        for sz in(-1,1):
            x,z=c['x']+sx*(c['he']+1.1),c['z']+sz*(c['hn']+1.1)
            if road.contains(Point(x,z)):x+=sx*1.6;z+=sz*1.6
            prop('signal',x,z,{(1,1):0,(-1,-1):P,(1,-1):P/2,(-1,1):-P/2}[(sx,sz)])
# parked cars: bays of the lots and the kerbs of quiet courts
CARS=[]
for x,z,w,d in lots:
    lng=max(w,d);n=int((lng-3)/2.7)
    for i in range(n):
        o=(i-(n-1)/2)*2.7
        for sg in(-1,1):
            px,pz=(x+o,z+sg*(d/2-2.9)) if w>=d else (x+sg*(w/2-2.9),z+o);a=(0 if sg<0 else P) if w>=d else (P/2 if sg<0 else -P/2)
            e=o-1.35;MK.append([q(x+e if w>=d else px),q(pz if w>=d else z+e),5,.11,round((P/2 if w>=d else 0),4)])
            if R.random()<.62:CARS.append([q(px),q(pz),round(a+(P if R.random()<.4 else 0),4),R.randrange(1000),.15])
cp=court.union(lane);prepare(cp);bad=HU.buffer(1.1);prepare(bad)
for h in houses:
    if h['t'] in('mahalla',):continue
    c,n=math.cos(h['ry']),math.sin(h['ry'])
    for i in range(int(h['w']/6.4)):
        lx=-h['w']/2+4+i*6.4;lz=-h['d']/2-3.6;x,z=h['x']+c*lx+n*lz,h['z']-n*lx+c*lz
        r=rect(x,z,4.6,1.9,h['ry'])
        if R.random()<.4 and cp.contains(r):CARS.append([q(x),q(z),round(h['ry']+P/2,4),R.randrange(1000),.15])
for n in('ayni','saadi','shev','bokht','ain5','vokzal','west'):
    r=RD[n]
    for sg in(-1,1):
        ln=along(r['line'],(r['w']/2-1.15)*sg)
        for s in np.arange(6,ln.length-6,6.2):
            p,p2=ln.interpolate(s),ln.interpolate(s+1)
            if R.random()<.30 and not nearx(p,0,9) and abs(p.x)<S and abs(p.y)<S and not channel.buffer(4).contains(p):CARS.append([q(p.x),q(p.y),round(math.atan2(p2.x-p.x,p2.y-p.y)+(P if sg<0 else 0),4),R.randrange(1000),0])
# traffic lanes (right-hand traffic) and walking rings for people
LANES=[]
for n,r in RD.items():
    w=r['w'];nl=6 if w>=22 else 4 if w>=17 else 2;lw=(w-1.)/nl
    for sg in(-1,1):
        for i in range(nl//2):
            if nl>=6 and i==2:continue
            off=(i+.5)*lw if nl>2 else 1.75
            ln=along(r['line'],off*sg);co=list(ln.coords)
            if sg<0:co=co[::-1]
            LANES.append(dict(r=n,p=[[q(a),q(b)] for a,b in co]))
PED=[]
for b in blocks:
    c=b.intersection(box(-S+6,-S+6,S-6,S-6))
    for bb in polys(c):
        g=bb.buffer(-2.15).difference(RD['rudaki']['line'].buffer(12+6.7))
        for gg in polys(g):
            if gg.exterior.length>160:PED.append([[q(a),q(b2)] for a,b2 in gg.simplify(.3).exterior.coords])
WP=[[(-150,-460),(-150,-500),(-98,-536),(-150,-590),(-204,-536),(-150,-500)],[(-40,-6),(-40,150),(-112,150),(-112,-6)],[(-190,190),(-190,230),(-155,262),(-156,300),(-226,300),(-224,262),(-190,230)],[(-40,512),(60,512),(60,536),(-40,536)],[(-120,-216),(-30,-216),(-30,-104),(-120,-104)]]
for w in WP:PED.append([[q(a),q(b)] for a,b in w+[w[0]]])
# hedges along the park ways, with gaps to walk through; bridge pavements
gaps=unary_union([Point(ring.interpolate(s)).buffer(1.5) for g in polys(path) for ring in[g.exterior] for s in np.arange(4,ring.length,17)]) if not path.is_empty else Polygon()
hedge=path.buffer(1.35,join_style=2).difference(path.buffer(.62,join_style=2)).intersection(parkg.buffer(-.2)).difference(gaps).difference(unary_union([p.buffer(1.5) for p in lanesM+[LK.buffer(5)]])).difference(core.buffer(3)).difference(allwalk.buffer(1.5)).difference(plaza.buffer(1.2))
hedge=unary_union([p for p in polys(hedge) if p.area>1.6]);TR=[t for t in TR if not hedge.buffer(.4).contains(Point(t[0],t[1]))] if len(TR)<1 else TR
bwalk=unary_union([bridge.difference(RD[n]['line'].buffer(RD[n]['w']/2-2.3)).intersection(RD[n]['line'].buffer(RD[n]['w']/2+.1)) for n in('somoni','dusti','ain5')]).intersection(channel.buffer(.5))
ground['bridge']=bridge.difference(bwalk);ground['bwalk']=bwalk
KERB=unary_union([b.boundary for b in blocks]).difference(channel.buffer(1)).intersection(box(-OUT+.5,-OUT+.5,OUT-.5,OUT-.5))
# ------------------------------------------------------------------ write
def pj(g,tol=.05):
    o=[]
    for p in polys(g):
        p=p.simplify(tol)
        o.append([[[q(a),q(b)] for a,b in list(r.coords)[:-1]] for r in[p.exterior,*p.interiors]])
    return o
def lines(g):return [list(l.coords) for l in (g.geoms if hasattr(g,'geoms') else [g]) if l.geom_type=='LineString' and l.length>.05]
from shapely.ops import linemerge
def cut(C,n,tol):
    o={}
    for i in range(n):
        for j in range(n):
            b=box(-768+i*C,-768+j*C,-768+(i+1)*C,-768+(j+1)*C);c={}
            for k,v in PG.items():
                g=v.intersection(b)
                if not g.is_empty:
                    r=pj(g,tol)
                    if r:c[k]=r
            if C==64:
                g=KERB.intersection(b)
                if not g.is_empty:
                    g=linemerge(g) if g.geom_type=='MultiLineString' else g;c['kerb']=[[[q(a),q(b2)] for a,b2 in l] for l in lines(g)]
            if c:o[f'{i}_{j}']=c
    return o
PG={k:v for k,v in ground.items() if not v.is_empty};PG['hedge']=hedge;[prepare(v) for v in PG.values()]
# which side of a kerb line is the street: +1 when the street lies to the right of the drawing direction (x east, z south)
def side(l):
    a,b=np.array(l[0]),np.array(l[1]);m=(a+b)/2;t=(b-a)/max(1e-6,np.hypot(*(b-a)));return 1 if road.contains(Point(m[0]-t[1]*.2,m[1]+t[0]*.2)) else -1
C1=cut(64,24,.03);C2=cut(128,12,.25)
for c in C1.values():
    if 'kerb' in c:c['kerb']=[l if side(l)>0 else l[::-1] for l in c['kerb']]
BR=[]
for n in('somoni','dusti','ain5'):
    g=RD[n]['line'].intersection(channel.buffer(.5));c=list(g.coords);BR.append([q(c[0][0]),q(c[-1][0]),q(c[0][1]),q(c[-1][1]),RD[n]['w']])
J=dict(S=S,OUT=OUT,bridges=BR,c1=C1,c2=C2,ground={k:pj(v.intersection(world) if not v.is_empty else v) for k,v in ground.items()},blocks=pj(unary_union(blocks)),channel=pj(channel.intersection(world)),river=pj(water.intersection(world)),lakes=[pj(l['p'])[0] for l in lakes],marks=marks,houses=houses,paint=MK,trees=TR,props=PR,cars=CARS,lanes=LANES,ped=PED,cross=[c for c in xz if abs(c['x'])<S and abs(c['z'])<S],roads=[dict(n=n,t=r['name'],w=r['w'],p=[[q(a),q(b)] for a,b in r['line'].simplify(.2).coords]) for n,r in RD.items()],rail=[-262,576,436,594],apron=[578,372,OUT,OUT])
json.dump(J,open(sys.argv[1],'w'),separators=(',',':'),ensure_ascii=False)
print('houses',len(houses),{t:sum(h['t']==t for h in houses) for t in set(h['t'] for h in houses)},'trees',len(TR),'props',len(PR),'cars',len(CARS),'paint',len(MK),'lanes',len(LANES),'ped',len(PED),'cross',len(J['cross']))
if len(sys.argv)>2:
    from PIL import Image,ImageDraw
    K=1.6;im=Image.new('RGB',(int(2*OUT*K),)*2,'#9db37a');d=ImageDraw.Draw(im);f=lambda a:[((x+OUT)*K,(z+OUT)*K) for x,z in a]
    col=dict(asphalt='#4a4d50',bridge='#5a5d60',walk='#c9b8ac',plaza='#e3dccb',path='#d8cbb2',park='#6f9a4c',lawn='#88a862',court='#9a9894',lane='#b5a690',lot='#63666a',flower='#d2604a',rail='#8a7a66',apron='#b0b0ae',bwalk='#c9b8ac',hedge='#2f5a24')
    for k,v in J['ground'].items():
        if k in('park','lawn') and 0:continue
        for p in v:
            d.polygon(f(p[0]),fill=col[k])
            for h in p[1:]:d.polygon(f(h),fill='#ff00ff' if k not in('walk','lawn','park','path','plaza','court','lane','asphalt') else None) if 0 else None
    for k in('park','lawn','path','lane','court','plaza','flower','lot','walk'):
        for p in J['ground'][k]:
            if len(p)==1:d.polygon(f(p[0]),fill=col[k])
    for p in J['river']:d.polygon(f(p[0]),fill='#5f95a8')
    for p in J['ground']['bridge']:d.polygon(f(p[0]),fill=col['bridge'])
    for l in J['lakes']:d.polygon(f(l[0]),fill='#5f95a8')
    hc=dict(soviet='#e0a080',panel='#c8c8d8',tower='#e8c860',office='#70a0c0',school='#d0e090',shops='#d080c0',mahalla='#b06050')
    for h,p in zip(houses,hp):d.polygon(f(p.exterior.coords),fill=hc[h['t']],outline='#333')
    for m,b in zip(marks,body):d.polygon(f(b.exterior.coords),fill='#ffffff',outline='#c00000');d.text(((m['x']+OUT)*K-20,(m['z']+OUT)*K),m['n'],fill='#c00000')
    for t in TR:x,z=f([t[:2]])[0];d.ellipse((x-2,z-2,x+2,z+2),fill='#1f5a24')
    for c in CARS:x,z=f([c[:2]])[0];d.rectangle((x-1.5,z-1.5,x+1.5,z+1.5),fill='#2030a0')
    im.save(sys.argv[2])
