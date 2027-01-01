# 4 foliage clusters baked from the "Photorealistic Bush" leaves -> tight 2x2 atlas, alpha-coverage mips, UASTC
from atlas import *
im=Image.open(S+'out/tex/shrub_raw.png').convert('RGBA');A=Image.new('RGBA',(1024,1024))
for i in range(4):
    q=im.crop(((i%2)*512,(i//2)*512,(i%2)*512+512,(i//2)*512+512));al=q.getchannel('A');bb=al.getbbox()
    a=np.asarray(al)>0;ys,xs=np.nonzero(a);x0,x1=np.percentile(xs,[1,99]);y0,y1=np.percentile(ys,[1,99]);c=q.crop((int(x0),int(y0),int(x1),int(y1))).resize((500,500),Image.LANCZOS);A.paste(c,((i%2)*512+6,(i//2)*512+6))
a=np.asarray(A).astype(np.float32);l=a[...,:3]@np.array([.3,.59,.11]);rgb=a[...,:3];rgb=l[...,None]+(rgb-l[...,None])*1.12;rgb*=np.array([.80,.92,.74]);a[...,:3]=rgb
A=Image.fromarray(a.clip(0,255).astype(np.uint8));print(round(ktx(mips(A,'shrub',.42),S+'out/trees/shrub_leaf.ktx2',1,1),2),'MB')
B=Image.new('RGB',A.size,(150,170,200));B.paste(A,(0,0),A);B.save(S+'prev/shrub.jpg')
