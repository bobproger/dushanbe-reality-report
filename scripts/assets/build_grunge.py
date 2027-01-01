#!/usr/bin/env python3
"""Procedural, tileable weathering map (own work): R blotches, G stains/spots, B fine scuffs. 512 px."""
import os,sys,numpy as np
from PIL import Image
R=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(__file__),'..','..');N=512;rng=np.random.default_rng(34)
def noise(f): # periodic value noise
    g=rng.random((f,f));t=np.arange(N)*f/N;i=t.astype(int);u=t-i;u=u*u*(3-2*u);j=(i+1)%f;a=g[np.ix_(i,i)];b=g[np.ix_(i,j)];c=g[np.ix_(j,i)];d=g[np.ix_(j,j)];U,V=u[None,:],u[:,None];return (a*(1-U)+b*U)*(1-V)+(c*(1-U)+d*U)*V
fbm=lambda f,o,g=.55:sum(noise(f*2**k)*g**k for k in range(o))/sum(g**k for k in range(o))
def warp(a,x,y,k):
    yy,xx=np.mgrid[0:N,0:N];return a[(yy+(y-.5)*k).astype(int)%N,(xx+(x-.5)*k).astype(int)%N]
eq=lambda a:np.argsort(np.argsort(a.ravel())).reshape(a.shape)/(N*N-1.)
r=eq(warp(fbm(4,7),fbm(3,5),fbm(5,5),190));yy,xx=np.mgrid[0:N,0:N]/N;spots=np.zeros((N,N))
for _ in range(260):
    x,y,s,w=rng.random(),rng.random(),rng.uniform(.002,.011)**1.0,rng.uniform(.35,1);dx=np.abs(xx-x);dy=np.abs(yy-y);d=np.hypot(np.minimum(dx,1-dx),np.minimum(dy,1-dy));spots=np.maximum(spots,w*np.clip(1.6-d/s,0,1))
g=np.clip(.55*eq(warp(fbm(9,5),fbm(6,4),fbm(7,4),120))**2.2+.75*spots,0,1)
b=eq(np.abs(warp(fbm(12,6,.7),fbm(6,4),fbm(6,4),260)-.5))
d=R+'/public/textures/stage34_grunge';os.makedirs(d,exist_ok=True);Image.fromarray((np.dstack([r,g,b])*255).astype(np.uint8)).save(d+'/grunge.png',optimize=True)
