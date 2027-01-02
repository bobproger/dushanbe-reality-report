#!/usr/bin/env python3
"""minimap.py plan.json OUT.jpg : the picture of the radar and of the big map, drawn from the plan (1 px = .75 m)."""
import json,sys,math
from PIL import Image,ImageDraw,ImageFilter
P=json.load(open(sys.argv[1]));K=2048/1536*2;im=Image.new('RGB',(4096,4096),'#5d7350');d=ImageDraw.Draw(im);f=lambda a:[((x+768)*K,(z+768)*K) for x,z in a]
def fill(k,c):
    for cell in P['c1'].values():
        for p in cell.get(k,[]):
            if len(p)==1:d.polygon(f(p[0]),fill=c)
            else:
                m=Image.new('1',im.size);e=ImageDraw.Draw(m);e.polygon(f(p[0]),fill=1)
                for h in p[1:]:e.polygon(f(h),fill=0)
                xs=[q[0] for q in f(p[0])];ys=[q[1] for q in f(p[0])];b=(max(0,int(min(xs))-1),max(0,int(min(ys))-1),min(4096,int(max(xs))+2),min(4096,int(max(ys))+2));im.paste(Image.new('RGB',(b[2]-b[0],b[3]-b[1]),c),b[:2],m.crop(b))
d.rectangle((0,0,4096,4096),fill='#566b4a')
for k,c in(('lawn','#5c7450'),('park','#4d6b41'),('court','#6d7170'),('lane','#77736a'),('walk','#8d8f8c'),('plaza','#a3a097'),('path','#98917f'),('lot','#63686b'),('flower','#9a5a4a'),('apron','#85898a'),('rail','#5a5048'),('asphalt','#33383c')):fill(k,c)
for p in P['river']:d.polygon(f(p[0]),fill='#3f6f86')
for k,c in(('bridge','#33383c'),('bwalk','#8d8f8c')):fill(k,c)
for l in P['lakes']:d.polygon(f(l[0]),fill='#3f6f86')
def rc(h,g=0):
    c,s=math.cos(h['ry']),math.sin(h['ry']);return [(h['x']+c*a+s*b,h['z']-s*a+c*b) for a,b in((-h['w']/2-g,h['d']/2+g),(h['w']/2+g,h['d']/2+g),(h['w']/2+g,-h['d']/2-g),(-h['w']/2-g,-h['d']/2-g))]
for h in P['houses']:d.polygon(f(rc(h)),fill='#b3aea4' if h['t']!='mahalla' else '#9b8577',outline='#6b675f')
import os
F=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/footprints.json'))
for m in P['marks']:
    c,s=math.cos(m['ry'])*m['s'],math.sin(m['ry'])*m['s'];b=F[m['n']]['body'] or F[m['n']]['base'];d.polygon(f([(m['x']+c*a+s*b2,m['z']-s*a+c*b2) for a,b2 in b]),fill='#e2c98a',outline='#8d7339')
im.resize((2048,2048),Image.LANCZOS).save(sys.argv[2],quality=86,optimize=True)
