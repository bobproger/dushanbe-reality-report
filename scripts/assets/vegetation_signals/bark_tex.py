import urllib.request,os,sys,numpy as np
from PIL import Image
sys.path.insert(0,os.path.dirname(__file__));from leaf_tex import *
W=S+'work/tex/'
# bark per species, all normalised to 512x1024-ish squares
def sq(p,n,wh=(512,512)):Image.open(W+p).convert('RGB').resize(wh,Image.LANCZOS).save(S+'out/tex/'+n)
import json
m={'plane':('ef48_2.jpeg','ef48_3.png'),}
Image.open(W+'ef48_2.jpeg').size
if __name__=='__main__':
    for n,cut in(('plane',.42),('urban',.42),('ash',.42),('poplar',.4),('cypress',.36),('spruce',.36)):
        im=Image.open(S+'out/tex/%s_leaf.png'%n).convert('RGBA');im=im.resize((512,512),Image.LANCZOS) if n in('spruce',) else im
        print(n,len(mips(im,'leaf_'+n,cut)))
