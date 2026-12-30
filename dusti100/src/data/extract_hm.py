"""Optional regeneration of head.npz from MakeHuman (CC0) hm08. See CC0.txt."""
from pathlib import Path
import numpy as np,sys
v=[];f=[];g=''
for line in open(sys.argv[1]):
 a=line.split()
 if not a:continue
 if a[0]=='v':v.append(list(map(float,a[1:])))
 if a[0]=='g':g=a[1]
 if a[0]=='f' and g=='body':f.append([int(t.split('/')[0])-1 for t in a[1:]])
v=np.array(v);f=np.array(f)
f=f[np.all(v[f,1]>5.879,axis=1)]
ids,I=np.unique(f.ravel(),return_inverse=True)
np.savez_compressed(Path(__file__).with_name('head.npz'),p=v[ids].astype('f4'),f=I.reshape(-1,4).astype('i4'))
