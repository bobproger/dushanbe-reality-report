#!/usr/bin/env python3
"""outlines of the letters used on roof signs (DejaVu fonts, free licence) -> glyphs.json"""
import json,os,sys
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
D='/usr/share/fonts/truetype/dejavu/';T=set(''.join(['ЧОЙХОНАИ РОХАТ','КОРВОН','МЕҲРГОН','ДУШАНБЕ ВОКЗАЛ','Душанбе','ТОҶИКИСТОН МЕҲМОНХОНАИ','КОХИ НАВРӮЗ','ТЕРМИНАЛИ 1','СИРК','ИСТИҚЛОЛ','SERENA HOTEL','ОСОРХОНАИ МИЛЛИИ','КОХИ ВАҲДАТ','ДУШАНБЕ ПЛАЗА','ТЕАТРИ','DUSHANBE','ВАРЗИШГОҲ','Чойхонаи','Корвон','АМФИТЕАТР','БОҒИ РӮДАКӢ','МАРКАЗИ ИСМОИЛИЯ','МАЙДОНИ ДӮСТӢ','ТОҶ','0123456789.-']))
def ar(p):return sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(p,p[1:]+p[:1]))/2
def inside(pt,poly):
    x,y=pt;c=False
    for (x1,y1),(x2,y2) in zip(poly,poly[1:]+poly[:1]):
        if (y1>y)!=(y2>y) and x<(x2-x1)*(y-y1)/(y2-y1)+x1:c=not c
    return c
out={}
for key,f in(('sans','DejaVuSans-Bold'),('serif','DejaVuSerif-Bold'),('script','DejaVuSerif-BoldItalic')):
    p=D+f+'.ttf'
    if not os.path.exists(p):p=D+('DejaVuSerif-Bold.ttf' if 'erif' in f else 'DejaVuSans-Bold.ttf')
    t=TTFont(p);gs=t.getGlyphSet();cm=t.getBestCmap();G={}
    for ch in sorted(T):
        n=cm.get(ord(ch))
        if not n:print('missing',key,ch);continue
        pen=DecomposingRecordingPen(gs);gs[n].draw(pen);C=[];cur=[]
        for op,a in pen.value:
            if op=='moveTo':cur=[a[0]]
            elif op=='lineTo':cur.append(a[0])
            elif op=='qCurveTo':
                pts=list(a);p0=cur[-1]
                for i,c in enumerate(pts[:-1]):
                    e=pts[-1] if i==len(pts)-2 else((c[0]+pts[i+1][0])/2,(c[1]+pts[i+1][1])/2)
                    for k in(1,2,3):s=k/3;cur.append(((1-s)**2*p0[0]+2*s*(1-s)*c[0]+s*s*e[0],(1-s)**2*p0[1]+2*s*(1-s)*c[1]+s*s*e[1]))
                    p0=e
            elif op=='closePath':
                q=[cur[0]]
                for z in cur[1:]:
                    if abs(z[0]-q[-1][0])+abs(z[1]-q[-1][1])>3:q.append(z)
                if abs(q[0][0]-q[-1][0])+abs(q[0][1]-q[-1][1])<=3:q.pop()
                C.append(q)
        k=.28 if key=='script' and 'Italic' not in p else 0;C=[[(round(a+k*b),round(b)) for a,b in c] for c in C]
        outer=[c for c in C if ar(c)<0];holes=[c for c in C if ar(c)>0];g=[[o]+[h for h in holes if inside(h[0],o)] for o in outer];G[ch]={'a':gs[n].width,**({'c':g} if g else {})}
    out[key]={'cap':1493,'g':G}
json.dump(out,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'glyphs.json'),'w'),ensure_ascii=False,separators=(',',':'))
