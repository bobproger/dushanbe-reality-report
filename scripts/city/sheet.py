import sys,json,os
from PIL import Image
o=sys.argv[1];j=json.load(open(o+'.list'));a=[Image.open(f) for f in j['ims']];c=min(j['cols'],len(a));w,h=a[0].size;r=(len(a)+c-1)//c;s=Image.new('RGB',(c*w+(c-1)*4,r*h+(r-1)*4))
for i,x in enumerate(a):s.paste(x,((i%c)*(w+4),(i//c)*(h+4)))
s.save(o,quality=88);[os.remove(f) for f in j['ims']];os.remove(o+'.list')
