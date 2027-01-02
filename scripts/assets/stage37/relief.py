"""Stone relief of a crowd with an emblem in the middle: height field in metres, composed from simple carved shapes.
The real frieze (photos of 2009) shows a dense frieze of people and animals around a round emblem; the single figures here are free."""
import numpy as np
def relief(width,height,px,seed=7):
    W,H=int(width*px),int(height*px);Y,X=np.mgrid[0:H,0:W].astype(np.float32);X=(X+.5)/px;Y=height-(Y+.5)/px;F=np.zeros((H,W),np.float32);R=np.random.default_rng(seed)
    def put(x0,x1,y0,y1,fn):
        a,b=max(0,int(x0*px)),min(W,int(x1*px)+1);c,d=max(0,int((height-y1)*px)),min(H,int((height-y0)*px)+1)
        if a<b and c<d:F[c:d,a:b]=np.maximum(F[c:d,a:b],fn(X[c:d,a:b],Y[c:d,a:b]))
    def cap(ax,ay,bx,by,r,z,r2=None):
        r2=r if r2 is None else r2;m=max(r,r2)
        def f(x,y):
            dx,dy=bx-ax,by-ay;t=np.clip(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy+1e-9),0,1);q=r+(r2-r)*t;d2=(x-ax-dx*t)**2+(y-ay-dy*t)**2;return np.where(d2<q*q,z+np.sqrt(np.maximum(0,q*q-d2))*.62,0)
        put(min(ax,bx)-m,max(ax,bx)+m,min(ay,by)-m,max(ay,by)+m,f)
    def ell(cx,cy,rx,ry,z,h):put(cx-rx,cx+rx,cy-ry,cy+ry,lambda x,y:np.where(((x-cx)/rx)**2+((y-cy)/ry)**2<1,z+h*np.sqrt(np.maximum(0,1-((x-cx)/rx)**2-((y-cy)/ry)**2)),0))
    def person(x,s,z):
        h=s*R.uniform(.93,1.03);side=R.choice([-1,1]);hip=.5*h;sh=.80*h;lean=R.uniform(-.05,.05)*h;robe=R.random()<.6
        if robe:
            w0,w1=.10*h,R.uniform(.16,.21)*h;ph=R.uniform(0,6);put(x-.25*h,x+.25*h,0,sh,lambda u,v:np.where(abs(u-x-lean*v/sh)<w1+(w0-w1)*v/sh,z+.035+.016*np.sin((u-x)*(70-22*v/sh)+ph)*(1-v/sh*.6)+.03*np.sqrt(np.maximum(0,1-((u-x)/(w1+.01))**2)),0))
        else:
            k=R.uniform(.04,.16)*h;cap(x,hip,x+k*side,.27*h,.065*h,z,.052*h);cap(x+k*side,.27*h,x+k*side*R.uniform(.3,1.1),.03*h,.05*h,z,.036*h);cap(x,hip,x-k*side*.8,.25*h,.062*h,z*.7,.05*h);cap(x-k*side*.8,.25*h,x-k*side*1.3,.03*h,.048*h,z*.7,.034*h)
        cap(x,hip,x+lean,sh-.05*h,.085*h,z+.01,.105*h)
        for sgn in(-1,1):
            a=R.uniform(-1.5,.2) if R.random()<.7 else R.uniform(.4,1.3);ex=x+lean+sgn*.1*h+np.cos(a)*.17*h*sgn;ey=sh-.03*h+np.sin(a)*.17*h;b=a+R.uniform(-.2,1.2);cap(x+lean+sgn*.1*h,sh-.03*h,ex,ey,.038*h,z+.02,.032*h);cap(ex,ey,ex+np.cos(b)*.15*h*sgn,ey+np.sin(b)*.15*h,.031*h,z+.025,.024*h)
        hx=x+lean*1.3;ell(hx,.915*h,.055*h,.07*h,z+.02,.055)
        ell(hx,.955*h,.066*h,.042*h,z+.026,.05)
    def horse(x,s,z,d):
        ell(x,.56*s,.36*s,.17*s,z,.075);cap(x+d*.28*s,.62*s,x+d*.44*s,.95*s,.105*s,z,.07*s);cap(x+d*.43*s,.95*s,x+d*.60*s,.84*s,.06*s,z+.01,.042*s);cap(x-d*.33*s,.62*s,x-d*.47*s,.28*s,.04*s,z*.7,.02*s)
        for q,b in((.26,.06),(.17,-.05),(-.24,.07),(-.15,-.04)):cap(x+d*q*s,.45*s,x+d*(q+b)*s,.24*s,.055*s,z*.8,.036*s);cap(x+d*(q+b)*s,.24*s,x+d*(q+b*.4)*s,.02*s,.034*s,z*.8,.027*s)
    def sheaf(x,s):
        for a in np.linspace(-.5,.5,9):cap(x,.05,x+np.sin(a)*s,.05+np.cos(a)*s,.018,.02,.03)
        cap(x-.08*s,.45*s,x+.08*s,.45*s,.03,.04)
    c=width/2;em=height*.49
    for back in(True,False):
        x=.28
        while x<width-.25:
            if abs(x-c)>em+(.10 if back else .28):
                u=R.random()
                if not back and u<.13:horse(x+.35,height*R.uniform(.78,.9),.045,R.choice([-1,1]));x+=.75
                elif not back and u<.2:sheaf(x,height*.5)
                else:person(x,height*(.93 if back else R.choice([.9,.94,.72],p=[.45,.35,.2])),.012 if back else .05)
            x+=R.uniform(.34,.5) if back else R.uniform(.38,.62)
    cy=height*.5;ell(c,cy,em*.98,em*.98,.012,.03)
    for a in np.linspace(-.6,1.18*np.pi+.0,26):
        for r in(.80,.92):t=a;cap(c+np.cos(t)*em*r,cy+np.sin(t)*em*r*.98,c+np.cos(t+.13)*em*(r+.05),cy+np.sin(t+.13)*em*(r+.05),.035,.05,.012)
    for a in np.linspace(0,2*np.pi,25)[:-1]:cap(c+np.cos(a)*em*.28,cy-.06+np.sin(a)*em*.28,c+np.cos(a)*em*.6,cy-.06+np.sin(a)*em*.6,.018,.035,.008)
    ell(c,cy-.06,em*.24,em*.24,.045,.05);ell(c,cy+em*.72,em*.13,em*.13,.06,.05)
    return F
def maps(F,px):
    """normal map (OpenGL convention), base colour multiplier and ambient occlusion out of the height field"""
    gy,gx=np.gradient(F*px);n=np.dstack([-gx,gy,np.ones_like(F)]);n/=np.linalg.norm(n,axis=2,keepdims=True)
    def blur(a,r):
        k=np.hanning(2*r+3)[1:-1];k/=k.sum();p=np.pad(a,r,mode='edge');p=np.apply_along_axis(lambda v:np.convolve(v,k,'valid'),0,p);return np.apply_along_axis(lambda v:np.convolve(v,k,'valid'),1,p)
    r=max(2,int(.05*px));ao=np.clip(1-np.maximum(0,blur(F,r)-F)*11-np.maximum(0,blur(F,r*3)-F)*5,.35,1);return n,ao
