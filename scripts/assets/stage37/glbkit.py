"""Small GLB reader/writer and mesh helpers for the Stage 37 building corrections (numpy and Pillow only)."""
import json,struct,io,numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
class GLB:
    def __init__(s,p):
        b=open(p,'rb').read();n=struct.unpack('<I',b[12:16])[0];s.j=json.loads(b[20:20+n]);s.b=b[28+n:]
    def acc(s,i):
        a=s.j['accessors'][i];v=s.j['bufferViews'][a['bufferView']];t=CT[a['componentType']];n=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);return np.frombuffer(s.b,t,a['count']*n,o).reshape(-1,n) if n>1 else np.frombuffer(s.b,t,a['count'],o)
    def view(s,i):v=s.j['bufferViews'][i];o=v.get('byteOffset',0);return s.b[o:o+v['byteLength']]
def components(P,I):
    """connected part of every triangle (vertices welded at 0.1 mm)"""
    u,w=np.unique(np.round(P,4),axis=0,return_inverse=True);w=w.reshape(-1);par=np.arange(len(u))
    def f(a):
        while par[a]!=a:par[a]=par[par[a]];a=par[a]
        return a
    for t in w[I]:
        a=f(t[0])
        for b in t[1:]:
            b=f(b)
            if a!=b:par[b]=a
    return np.array([f(i) for i in w[I[:,0]]])
class Soup:
    """triangles of one material: positions, normals, uv in `density` repeats per metre (box projected)"""
    def __init__(s,density=1.):s.P=[];s.N=[];s.U=[];s.I=[];s.n=0;s.d=density
    def add(s,P,N,U,I):P=np.asarray(P,np.float32);s.P.append(P);s.N.append(np.asarray(N,np.float32));s.U.append(np.asarray(U,np.float32));s.I.append(np.asarray(I,np.int64).reshape(-1,3)+s.n);s.n+=len(P)
    def quad(s,a,b,c,d):
        """counter-clockwise seen from outside"""
        Q=np.array([a,b,c,d],float);n=np.cross(Q[1]-Q[0],Q[3]-Q[0]);l=np.linalg.norm(n)
        if l<1e-9:return
        n/=l;k=np.argmax(abs(n));U=Q[:,[2,1]] if k==0 else Q[:,[0,2]] if k==1 else Q[:,[0,1]];s.add(Q,np.tile(n,(4,1)),U*s.d,[[0,1,2],[0,2,3]])
    def box(s,x0,x1,y0,y1,z0,z1,skip=''):
        A=lambda x,y,z:(x,y,z)
        if '-x' not in skip:s.quad(A(x0,y0,z0),A(x0,y0,z1),A(x0,y1,z1),A(x0,y1,z0))
        if '+x' not in skip:s.quad(A(x1,y0,z1),A(x1,y0,z0),A(x1,y1,z0),A(x1,y1,z1))
        if '-z' not in skip:s.quad(A(x1,y0,z0),A(x0,y0,z0),A(x0,y1,z0),A(x1,y1,z0))
        if '+z' not in skip:s.quad(A(x0,y0,z1),A(x1,y0,z1),A(x1,y1,z1),A(x0,y1,z1))
        if '+y' not in skip:s.quad(A(x0,y1,z1),A(x1,y1,z1),A(x1,y1,z0),A(x0,y1,z0))
        if '-y' not in skip:s.quad(A(x0,y0,z0),A(x1,y0,z0),A(x1,y0,z1),A(x0,y0,z1))
    def obox(s,a,b,y0,y1,t0,t1):
        """wall slab along the ground line a-b, from t0 to t1 metres to its left (outside of a clockwise x-z ring is the caller's choice)"""
        a=np.array(a,float);b=np.array(b,float);d=(b-a)/np.linalg.norm(b-a);n=np.array([-d[1],d[0]]);p=[a+n*t0,b+n*t0,b+n*t1,a+n*t1];v=lambda q,y:(q[0],y,q[1])
        R=[(p[1],p[0]),(p[2],p[1]),(p[3],p[2]),(p[0],p[3])];area=sum(p[i][0]*p[(i+1)%4][1]-p[(i+1)%4][0]*p[i][1] for i in range(4))
        if area<0:R=[(q,r) for r,q in R]
        for q,r in R:s.quad(v(q,y0),v(r,y0),v(r,y1),v(q,y1))
        top=[v(q,y1) for q in p];bot=[v(q,y0) for q in p]
        if area>0:top=top[::-1]
        else:bot=bot[::-1]
        s.quad(*top);s.quad(*bot)
    def done(s):return [np.concatenate(v) for v in(s.P,s.N,s.U)]+[np.concatenate(s.I)] if s.n else None
def write(path,src,prims,images=(),materials=()):
    """prims: [(node name, material index, P, N, U or None, I)]; textures, images and materials of `src` stay byte-identical, new ones are appended"""
    j=json.loads(json.dumps(src.j));V=[];B=bytearray();A=[]
    def view(b,target=None,stride=None):
        while len(B)%4:B.append(0)
        V.append({'buffer':0,'byteOffset':len(B),'byteLength':len(b),**({'target':target} if target else {})});B.extend(b);return len(V)-1
    for im in j['images']:im['bufferView']=view(src.view(im['bufferView']))
    for name,mime,b in images:j['images'].append({'name':name,'mimeType':mime,'bufferView':view(b)});j['textures'].append({'sampler':0,'source':len(j['images'])-1})
    j['materials']+=list(materials);j['meshes']=[];j['nodes']=[]
    def acc(a,ty,target,mm=False):
        a=np.ascontiguousarray(a);A.append({'bufferView':view(a.tobytes(),target),'componentType':{'f':5126,'H':5123,'I':5125}[a.dtype.char if a.dtype.char!='L' else 'I'],'count':len(a),'type':ty,**({'min':[float(v) for v in a.min(0)],'max':[float(v) for v in a.max(0)]} if mm else {})});return len(A)-1
    for name,m,P,N,U,I in prims:
        q={'POSITION':acc(P.astype(np.float32),'VEC3',34962,True),'NORMAL':acc(N.astype(np.float32),'VEC3',34962)}
        if U is not None:q['TEXCOORD_0']=acc(U.astype(np.float32),'VEC2',34962)
        t=np.uint16 if len(P)<65535 else np.uint32;j['meshes'].append({'name':name,'primitives':[{'attributes':q,'indices':acc(I.reshape(-1).astype(t),'SCALAR',34963),'material':m,'mode':4}]});j['nodes'].append({'mesh':len(j['meshes'])-1,'name':name})
    j['scenes']=[{'nodes':list(range(len(j['nodes']))),'name':'Scene'}];j['scene']=0;j['accessors']=A;j['bufferViews']=V;j['buffers']=[{'byteLength':len(B)}];j['asset']['generator']='dusti stage37 buildings'
    t=json.dumps(j,ensure_ascii=False,separators=(',',':')).encode();t+=b' '*(-len(t)%4)
    while len(B)%4:B.append(0)
    with open(path,'wb') as f:f.write(struct.pack('<4sII',b'glTF',2,28+len(t)+len(B))+struct.pack('<I4s',len(t),b'JSON')+t+struct.pack('<I4s',len(B),b'BIN\0')+bytes(B))
