"""Street corrections after photographs (docs: PHOTO_SOURCES37.md). Needs shapely >= 2.1.
Writes public/geo/photo_streets_stage37.json: a patch on top of the untouched road-surfaces.json / street_details.json / local.json.
 - Jalol Ikromi street: January 2020 photos show 2+2 lanes, a double solid centre line, verges with plane trees at both kerbs (width read off the photo with
   the lane as the scale, about 15.5 m; the OSM centre line is kept).
 - Rudaki avenue, south-west carriageway: November 2019 photos show a grass verge with plane trees between kerb and pavement."""
import json,sys,os,math
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import unary_union,substring
import shapely
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..');G=lambda n:json.load(open(os.path.join(ROOT,'public/geo',n)))
R,S,L=G('road-surfaces.json'),G('street_details.json'),G('local.json');ways={r['id']:r for r in L['roads']};core=box(-250,-250,250,250)
T=lambda k:[Polygon(t).buffer(0) for t in R[k]]
def strip(line,a,b):
    """area between the lateral offsets a < b (right of the direction of travel positive; z points south, so this is shapely's left)"""
    f=lambda d:list(line.offset_curve(d,join_style='mitre').coords) if d else list(line.coords)
    return Polygon(f(a)+f(b)[::-1]).buffer(0)
def tris(g,minimum=.02):
    """constrained triangulation, cut at an eighth of the height grid (62.5 m) so that flat triangles follow the bilinear terrain within a few millimetres"""
    out=[];g=shapely.set_precision(g,.0005)
    G8=7.8125;shapely.prepare(g)
    for i in range(64):
        for j in range(64):
            cell=box(-250+G8*i,-250+G8*j,-250+G8*(i+1),-250+G8*(j+1))
            if not g.intersects(cell):continue
            c=g.intersection(cell)
            for p in getattr(c,'geoms',[c]):
                if p.geom_type!='Polygon' or p.area<minimum:continue
                for t in shapely.constrained_delaunay_triangles(p).geoms:
                    if t.area>.002:out.append([[round(x,4),round(z,4)] for x,z in list(t.exterior.coords)[:3]])
    return out
roads=unary_union(T('roadTriangles')).buffer(.01).buffer(-.01);side=unary_union(T('sidewalkTriangles')).buffer(.01).buffer(-.01);path=unary_union(T('pathTriangles')).buffer(.005).buffer(-.005)
built=unary_union([Polygon(b['points']).buffer(0) for b in L['buildings']])
# ---- Ikromi: from the south-west edge of the map to the junction
ik=LineString(ways[23350643]['points']);ik=LineString([(-57.317-21.179*.5,250+32.292*.5)]+list(ik.coords));n=ik.length;HALF=7.75;TAPER=16
body=substring(ik,0,n-TAPER);tip=substring(ik,n-TAPER,n);pts=[]
wide=strip(body,-HALF,HALF);m=8
for k in range(m):
    a,b=substring(tip,TAPER*k/m,TAPER*(k+1)/m),0;h=lambda u:3.5+(HALF-3.5)*(.5+.5*math.cos(math.pi*u))
    A,B=Point(a.coords[0]),Point(a.coords[-1]);d=math.hypot(B.x-A.x,B.y-A.y);nx,nz=-(B.y-A.y)/d,(B.x-A.x)/d;h0,h1=h(k/m),h((k+1)/m);wide=wide.union(Polygon([(A.x+nx*h0,A.y+nz*h0),(B.x+nx*h1,B.y+nz*h1),(B.x-nx*h1,B.y-nz*h1),(A.x-nx*h0,A.y-nz*h0)]))
wide=wide.buffer(.02).buffer(-.02).intersection(core).difference(built.buffer(.3));roads2=roads.union(wide)
inner=substring(ik,0,n-TAPER-4);zone=inner.buffer(15,cap_style='flat')
# right of the direction of travel north-east is the south-east side: verge, then pavement; the north-west side keeps the mapped footway behind a verge
vergeSE=strip(inner,HALF,HALF+1.75);paveSE=strip(inner,HALF+1.75,HALF+4.35);vergeNW=strip(inner,-HALF-2.75,-HALF)
ikside=strip(substring(ik,0,n),-9,9)
side2=side.difference(strip(inner,-HALF-4.5,HALF+4.4)).union(paveSE).difference(roads2).intersection(core)
# ---- Tehron street west of the square: June 2019 photos show about 10 m between the painted kerbs, the edge lines stay about 1.9 m inside them
te=LineString(ways[322290329]['points']);THALF,T0,T1=5.1,44.,55.
def tx(x):return 0 if x>=T1 else 1 if x<=T0 else .5+.5*math.cos(math.pi*(x-T0)/(T1-T0))
tp=[q for q in te.segmentize(2).coords if q[0]<T1+3];tp=sorted(tp);add=lambda s0,s1:Polygon([(x,z+s0*(3.35+(THALF-3.35)*tx(x))) for x,z in tp]+[(x,z+s1) for x,z in tp][::-1])
troad=Polygon([(x,z-(3.35+(THALF-3.35)*tx(x))) for x,z in tp]+[(x,z+(3.35+(THALF-3.35)*tx(x))) for x,z in tp][::-1]).buffer(0).simplify(.006).intersection(core);roads2=roads2.union(troad)
tpave=Polygon([(x,z+3) for x,z in tp if x<T0]+[(x,z+7.2) for x,z in tp if x<T0][::-1]).union(Polygon([(x,z-7.3) for x,z in tp if x<T0]+[(x,z-3) for x,z in tp if x<T0][::-1]))
tpave=tpave.buffer(0).simplify(.006);side2=side2.union(tpave).difference(roads2).intersection(core)
# ---- Rudaki, south-west carriageway: right of the direction of travel
ru=LineString(ways[1425281649]['points']);a=ru.project(Point(157,75));rs=substring(ru,a,ru.length);h=ways[1425281649]['width']/2
vergeRu=strip(rs,h,h+1.7);side2=side2.union(strip(rs,h+1.7,h+3.6)).difference(vergeRu).difference(roads2).difference(built.buffer(.2)).intersection(core)
crossings=unary_union([Polygon(t).buffer(.001) for t in S['zebraTriangles']]).buffer(2.2)
path2=path.difference(unary_union([roads2,vergeNW,tpave])).union(strip(inner,-HALF-4.6,-HALF-2.75).difference(unary_union([roads2,built.buffer(.2)])).intersection(core));verge=unary_union([vergeSE,vergeNW,vergeRu]).difference(roads2).difference(built.buffer(.4)).difference(path2).difference(crossings).intersection(core)
side2=side2.union(unary_union([vergeSE,vergeNW,vergeRu]).intersection(crossings).difference(roads2))
def diff(key,new):
    """keep the original triangles that are still right, replace the others"""
    old=T(key);keep=[];bad=[];p=shapely.prepared.prep(new.buffer(.004))
    for i,t in enumerate(old):(keep if p.contains(t) else bad).append(i)
    rest=new.difference(unary_union([old[i] for i in keep]).buffer(.0005)) if keep else new
    return {'remove':bad,'add':tris(rest.buffer(-.0015).buffer(.0015,join_style='mitre'))}
import shapely.prepared,shapely.affinity
out={'schema':'dusti-photo-streets/1','note':'Appearance corrections read off dated photographs; widths are estimates with the lane as the scale, not a survey. Base GIS files stay untouched.','patch':{'roadTriangles':diff('roadTriangles',roads2),'sidewalkTriangles':diff('sidewalkTriangles',side2),'pathTriangles':diff('pathTriangles',path2)},'vergeTriangles':tris(verge),'roadWidth':{'23350643':HALF*2}}
# kerbs: replace those of the two sides
tz=Polygon([(x,z-8.5) for x,z in tp]+[(x,z+8.5) for x,z in tp][::-1]).buffer(0);chg=unary_union([strip(ik,-14,14),strip(rs,0,h+6),tz]);keep=[];drop=[]
for i,c in enumerate(R['curbLines']):
    l=LineString(c)
    if l.length and l.intersection(chg).length>.3*l.length:drop.append(i)
new=[]
edge=roads2.boundary.intersection(unary_union([side2,verge]).buffer(.05)).intersection(chg.buffer(.5))
edge=shapely.line_merge(edge) if edge.geom_type!='LineString' else edge
for l in getattr(edge,'geoms',[edge]):
    if l.geom_type=='LineString' and l.length>.3:new.append([[round(x,3),round(z,3)] for x,z in l.simplify(.01).coords])
out['patch']['curbLines']={'remove':drop,'add':new}
# ---- markings of Ikromi
def dash(line,off,w,on,gap,a,b):
    r=[];s=a;L2=line.offset_curve(-off) if off else line;k=L2.length/line.length
    while s<b:
        e=min(b,s+on);q=substring(L2,s*k,e*k);r+=[[[round(x,3),round(z,3)] for x,z in list(t.exterior.coords)[:3]] for t in shapely.constrained_delaunay_triangles(q.buffer(w/2,cap_style='flat').intersection(core)).geoms if t.area>.0005];s=e+gap
    return r
end=n-TAPER-3;paint=[]
for o in(-.19,.19):paint+=dash(ik,o,.13,8,0,0,end)
for o in(-3.55,3.55):paint+=dash(ik,o,.12,1.5,4,2,end)
cross=unary_union([Polygon(t).buffer(.001) for t in S['zebraTriangles'] if abs(Polygon(t).centroid.y+60)<5 and Polygon(t).centroid.x<T1])
tl=substring(te,0,te.project(Point(T1+6,-60)));tl=LineString(sorted(tl.coords));paint+=[t for t in dash(tl,0,.13,1.6,3.4,1,tl.length) if cross.is_empty or cross.buffer(4).disjoint(Polygon(t))]
# former zebra stripes across Tehron get more stripes on both sides, the road is wider
zebra=[];cl=[] if cross.is_empty else list(getattr(cross.buffer(1.2),'geoms',[cross.buffer(1.2)]))
for c in cl:
    st=sorted([g for g in getattr(shapely.unary_union([cross.intersection(c)]).buffer(.002),'geoms',[])],key=lambda g:g.centroid.y)
    if len(st)<4:continue
    pitch=(st[-2].centroid.y-st[1].centroid.y)/(len(st)-3);print('zebra x %.1f'%c.centroid.x,len(st),'stripes, pitch %.2f'%pitch)
    for base,sg in((st[1],-1),(st[-2],1)):
        for k in range(1,6):
            g=shapely.affinity.translate(base,0,sg*pitch*k)
            if g.intersection(unary_union(st)).area>.05*g.area or not troad.buffer(-.25).contains(g):continue
            zebra+=[[[round(x,3),round(z,3)] for x,z in list(t.exterior.coords)[:3]] for t in shapely.constrained_delaunay_triangles(g).geoms if t.area>.001]
out['ikromiPaintTriangles']=paint+zebra
out['tehronKerb']={'x0':T0,'x1':T1,'shift':round(THALF-3.35-.025,3),'crossings':[round(c.centroid.x,1) for c in cl],'ways':[322290329],'width':THALF*2};out['roadWidth']['322290329']=THALF*2
def drop_old(k):return [i for i,t in enumerate(S.get(k) or []) if Polygon(t).centroid.distance(ik)<3 and Polygon(t).centroid.distance(Point(66,61))>6 or Polygon(t).centroid.distance(te)<.7 and Polygon(t).centroid.x<T1+6]
out['removePaint']={k:drop_old(k) for k in('laneDashTriangles','optionalInferredLaneDashTriangles')}
# ---- plane trees: both kerbs of Ikromi (2020), both sides of Rudaki (2019); positions are regular rows, not surveyed trees
import random;rnd=random.Random(37);trees=[];blocked=unary_union([roads2.buffer(.45),built.buffer(1.6),crossings]);ash=Polygon(G('rudaki_east_ashlar.json')['patchPolygonXZ'])
mapped=[LineString(r['points']) for r in L['treeRows']]
def row(line,off,step,a,b,h0,h1):
    s=a
    while s<b:
        q=line.interpolate(s);e=line.interpolate(min(line.length,s+.5));d=math.hypot(e.x-q.x,e.y-q.y)
        if d>0:
            nx,nz=-(e.y-q.y)/d,(e.x-q.x)/d;o=off+(rnd.uniform(-.18,.18));x,z=q.x+nx*o,q.y+nz*o;p=Point(x,z)
            if abs(x)<247.5 and abs(z)<247.5 and not blocked.contains(p) and not ash.buffer(.6).contains(p) and not path2.buffer(-.3).contains(p):
                hh=rnd.uniform(h0,h1);trees.append([round(x,2),round(z,2),round(hh,1),round(hh*rnd.uniform(.25,.3),2)])
        s+=step*rnd.uniform(.9,1.14)
row(ik,HALF+.85,7.4,20,n-TAPER-2,16,21);row(ik,-HALF-1.0,6.6,20,n-TAPER-2,16,21)
row(rs,h+.9,8.2,2,rs.length,16,21)
ne=LineString(ways[592240471]['points']);row(ne,ways[592240471]['width']/2+1.0,8.8,4,ne.length-18,15,20)
out['planeTrees']=trees
# ---- flower bed of the square along the south kerb of Tehron street (June 2019: red, yellow and white drifts); single plants are free
flowers=[];beds=[box(-24,-52.2,1,-48.2),box(5,-52.2,30,-48.2),box(34,-52.2,58,-48.2)];bed=unary_union(beds).difference(side2).difference(path2.buffer(.1)).difference(roads2.buffer(.3)).intersection(core)
for g in getattr(bed,'geoms',[bed]):
    if g.area<4:continue
    x0,z0,x1,z1=g.bounds;x=x0+.25
    while x<x1:
        z=z0+.25
        while z<z1:
            X,Z=x+rnd.uniform(-.14,.14),z+rnd.uniform(-.14,.14)
            if g.buffer(-.15).contains(Point(X,Z)):
                v=math.sin(X*.55)+1.1*math.cos(Z*1.9+X*.21);c=1 if v>1.05 else 2 if v<-1.35 else 0;flowers.append([round(X,2),round(Z,2),c,round(rnd.uniform(.85,1.2),2)])
            z+=.52
        x+=.52
out['flowers']=flowers;out['flowerBedTriangles']=tris(bed)
# ---- low iron fence on the median of Rudaki along both kerbs and pergola arches over the median walk (photos of 2019)
fence=[]
for line,hw,sgn in((rs,h,-1),(ne,ways[592240471]['width']/2,-1)):
    o=line.offset_curve(sgn*(hw+.45));s=0
    o=LineString(o.coords)
    while s+2<o.length:
        q,e=o.interpolate(s),o.interpolate(s+2);m_=Point((q.x+e.x)/2,(q.y+e.y)/2)
        if core.buffer(-1).contains(m_) and not roads2.buffer(.1).intersects(LineString([q,e])) and not crossings.intersects(m_) and not path2.buffer(.1).contains(m_) and min(r.distance(m_) for r in mapped)<9:fence.append([round(m_.x,2),round(m_.y,2),round(math.atan2(e.y-q.y,e.x-q.x),4)])
        s+=2
# tall dark fence behind both pavements of Ikromi with young conifers behind it (January 2020)
tall=[];no=unary_union([roads2.buffer(.4),side2.buffer(.05),path2.buffer(.05),built.buffer(.8)])
for off,a,b in((-HALF-5.6,20,n-62),(HALF+5.9,20,n-95)):
    s=a
    while s<b:
        q=ik.interpolate(s);e=ik.interpolate(s+2);d=q.distance(e);nx,nz=-(e.y-q.y)/d,(e.x-q.x)/d;m_=Point((q.x+e.x)/2+nx*off,(q.y+e.y)/2+nz*off)
        if core.buffer(-1).contains(m_) and not no.intersects(m_.buffer(.9)):tall.append([round(m_.x,2),round(m_.y,2),round(math.atan2(e.y-q.y,e.x-q.x),4)])
        if (s-a)%6<2:
            g=off+math.copysign(2.2+rnd.uniform(-.3,.5),off);c=Point(m_.x+nx*(g-off),m_.y+nz*(g-off))
            if core.buffer(-2).contains(c) and not no.buffer(1.2).contains(c):trees.append([round(c.x,2),round(c.y,2),round(rnd.uniform(3.2,6.8),1),round(rnd.uniform(1.0,1.6),2),4])
        s+=2
out['streetFence']=tall
out['medianFence']=fence
med=[p for p in L['paths'] if p['type']=='LineString' and LineString(p['points']).intersection(box(150,60,250,190)).length>60 and min(LineString(p['points']).intersection(box(150,60,250,190)).hausdorff_distance(r.intersection(box(150,60,250,190))) for r in mapped if r.intersects(box(160,70,249,160)))<14]
print('median walk',[(p['id'],round(LineString(p['points']).length)) for p in med])
arch=[]
for p in med[:1]:
    l=LineString(p['points']);s=14
    while s+12<l.length:
        for k in range(8):
            q=l.interpolate(s+k*1.5);e=l.interpolate(s+k*1.5+.3)
            if core.buffer(-2).contains(q):arch.append([round(q.x,2),round(q.y,2),round(math.atan2(e.y-q.y,e.x-q.x),4),1 if k<7 else 0])
        s+=26
out['pergola']=arch
json.dump(out,open(os.path.join(ROOT,'public/geo/photo_streets_stage37.json'),'w'),separators=(',',':'))
print({k:(len(v) if isinstance(v,list) else {a:(len(b['remove']),len(b['add'])) for a,b in v.items()} if k=='patch' else '') for k,v in out.items()},'area road %.0f -> %.0f, sidewalk %.0f -> %.0f, path %.0f -> %.0f, verge %.0f'%(roads.area,roads2.area,side.area,side2.area,path.area,path2.area,verge.area))
