"""Read and write the fitted cast, orthographic raster and landmark helpers."""
import json, os, struct, numpy as np
from pathlib import Path
from numba import njit
REPO=str(Path(__file__).resolve().parents[2])+'/'
REF=os.environ.get('CAST_SHEETS',REPO+'docs/art-reference/hearth/ward-01/')
def latest(role):
    """The revision of a fitted source body that the game ships now."""
    r=[int(q[len(role)+1:-4]) for q in os.listdir(REPO+'assets/cast') if q.startswith(role+'-') and q[len(role)+1:-4].isdigit()]
    if len(r)!=1:raise SystemExit(f'expected one {role} body in assets/cast, found {r}')
    return r[0]
def read(path):
    b=open(path,'rb').read();assert b[:4]==b'RMC1'
    n=struct.unpack('<I',b[4:8])[0];meta=json.loads(b[8:8+n]);at=8+n
    N,T=meta['vertices'],meta['triangles'];fine=np.array(meta.get('fine') or [False]*len(meta['labels']))
    raw=np.frombuffer(b,np.uint8,N*10,at).reshape(N,10)
    q=raw[:,:6].copy().view('<i2').astype(float);mat=raw[:,9].copy();rgb=raw[:,6:9].copy()
    f=fine[mat][:,None]
    p=np.where(f,q*.005+np.array([0,1600,0]),q*.1)
    idx=np.frombuffer(b,'<u2',T*3,at+N*10).astype(np.int64).copy()
    if meta.get('batches'):
        k=0
        for base,count in meta['batches']: idx[k:k+count]+=base;k+=count
    return dict(meta=meta,p=p,rgb=rgb/255.,mat=mat,idx=idx.reshape(-1,3),labels=np.array(meta['labels'])[mat])
def rot(yaw):
    # camera yaw: subject turned so its nose points to screen right for +yaw
    a=np.radians(yaw);c,s=np.cos(a),np.sin(a)
    return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def normals(p,idx):
    n=np.zeros_like(p);fn=np.cross(p[idx[:,1]]-p[idx[:,0]],p[idx[:,2]]-p[idx[:,0]])
    for k in range(3):np.add.at(n,idx[:,k],fn)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
@njit(cache=True)
def raster(u,v,z,idx,w,h):
    depth=np.full((h,w),-1e18);face=np.full((h,w),-1,np.int64);bar=np.zeros((h,w,2))
    for t in range(len(idx)):
        a,b,c=idx[t];x0,y0,x1,y1,x2,y2=u[a],v[a],u[b],v[b],u[c],v[c]
        d=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(d)<1e-12:continue
        l=max(0,int(np.ceil(min(x0,x1,x2))));r=min(w-1,int(np.floor(max(x0,x1,x2))))
        lo=max(0,int(np.ceil(min(y0,y1,y2))));hi=min(h-1,int(np.floor(max(y0,y1,y2))))
        for y in range(lo,hi+1):
            for x in range(l,r+1):
                B=((x-x0)*(y2-y0)-(x2-x0)*(y-y0))/d;C=((x1-x0)*(y-y0)-(x-x0)*(y1-y0))/d
                if B<-1e-6 or C<-1e-6 or B+C>1+1e-6:continue
                q=z[a]*(1-B-C)+z[b]*B+z[c]*C
                if q>depth[y,x]:depth[y,x]=q;face[y,x]=t;bar[y,x,0]=B;bar[y,x,1]=C
    return depth,face,bar
def view(p,idx,yaw,scale,centre,w,h):
    """Orthographic. Anatomical right is +X; a front view shows it at screen left."""
    q=p@rot(yaw).T
    u=centre[0]-q[:,0]*scale;v=centre[1]-q[:,1]*scale
    return u,v,q[:,2],raster(u,v,q[:,2],idx,w,h)
def shade(p,idx,rgb,yaw,scale,centre,w,h,light=True):
    u,v,z,(d,f,b)=view(p,idx,yaw,scale,centre,w,h)
    img=np.full((h,w,3),.44);m=f>=0;t=idx[f[m]];B=b[m]
    W=np.stack([1-B.sum(1),B[:,0],B[:,1]],1)
    c=(rgb[t]*W[:,:,None]).sum(1)
    if light:
        n=normals(p,idx)@rot(yaw).T;nn=(n[t]*W[:,:,None]).sum(1);nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9)
        c=c*(.35+.75*np.clip(np.abs(nn@np.array([.25,.45,.86])),0,1))[:,None]
    img[m]=np.clip(c,0,1);return img,(d,f,b)
def joints(meta): return {k:np.array(v,float) for k,v in meta['joints'].items()}
