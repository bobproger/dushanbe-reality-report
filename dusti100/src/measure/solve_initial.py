import numpy as np,cv2
from scipy.optimize import least_squares
f=10245; K=np.array([[f,0,-176],[0,f,325.5],[0,0,1.]])
def dat(r=8.5,d=2.9,s=30.5,h=7.6):
 return np.array([
 (-10.6,-37.4,0,1262,1830,5),(10.6,-37.4,0,1844,1754,5),(17.8,-30.3,0,1900,1680,7),(-23.4,10.6,1.4,225,1534,14),(-23.4,-6.8,1.4,430,1620,13),(0,39,1,370,1325,18),
 (-r,-d,h,725,1384,6),(-r,d,h,646,1378,6),(r,-d,h,1195,1325,9),(-r,d,s,656,608,14),(-r,-d,s,735,624,13),(r,-d,s,1201,598,12),(0,-d,s+r,970,340,6),(0,d,s+r,890,325,7),
 (0,0,s+r+1.6,930,279,5),(0,0,s+r+4.3,930,199,9)])
def project(v,xyz):
 return cv2.projectPoints(np.ascontiguousarray(xyz,dtype=float),v[:3],v[3:6],K,None)[0][:,0]
def res(v):
 a=dat(*v[6:10]);return np.r_[((project(v,a[:,:3])-a[:,3:5])/a[:,5,None]).flatten(),(v[6:10]-[8.5,2.9,30.5,7.6])/[1,.8,2,1]]
a=dat()
ret,r,t=cv2.solvePnP(a[:,:3].copy(),a[:,3:5].copy(),K,None)
result=least_squares(res,np.r_[r.flatten(),t.flatten(),8.5,2.9,30.5,7.6])
v=result.x
R=cv2.Rodrigues(v[:3])[0];O=-R.T@v[3:6]
def intersect(u,w,z,ax=2):
 n=R.T@np.linalg.inv(K)@np.array([u,w,1])
 return np.round(O+(z-O[ax])*n/n[ax],2)
if __name__=='__main__':
 print(v,O);a=dat(*v[6:10]);print(np.round(np.c_[a[:,:3],a[:,3:5],project(v,a[:,:3])-a[:,3:5]],2))
 for u,w in [(1140,1444),(1126,1116),(930,195),(935,334),(1120,1585),(1190,1627),(1150,1650)]:
  print(u,w,intersect(u,w,0,0))
 for u,w,z in [(468,417,4.5),(777,382,4.5),(500,465,3.5),(608,493,2.5),(793,470,2.5),(218,461,1.5),(338,390,6),(707,347,6)]:
  print(u,w,z,intersect(u*2,w*2+700,z))
