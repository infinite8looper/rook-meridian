import sys,json,numpy as np,cv2
from scipy.interpolate import RBFInterpolator
from scipy.spatial import cKDTree
from scipy import ndimage
from cast import *;from mask import *
import head as H
def cam_view(p,idx,cam,w,h):
    q=p@H.euler(*cam[:3]).T;u=cam[4]-cam[3]*q[:,0];v=cam[5]-cam[3]*q[:,1]
    return u,v,q[:,2],raster(u,v,q[:,2]*cam[3],idx,w,h)
def contour(m,sub=1):
    c,_=cv2.findContours(m.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);c=max(c,key=len)[:,0].astype(float)
    k=5;t=np.roll(c,-k,0)-np.roll(c,k,0);n=np.stack([t[:,1],-t[:,0]],1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    # outward
    h,w=m.shape;s=np.clip((c+3*n).round().astype(int),0,[w-1,h-1]);flip=m[s[:,1],s[:,0]];n[flip]*=-1
    ok=(c[:,0]>2)&(c[:,1]>2)&(c[:,0]<w-3)&(c[:,1]<h-3)
    return c[ok],n[ok]
def smooth_field(P,src,d,sig,eps=.25,wt=None):
    """Kernel regression of sparse displacements, fading to zero away from evidence."""
    t=cKDTree(src);k=min(48,len(src));dist,i=t.query(P,k=k);w=np.exp(-.5*(dist/sig)**2)*(1 if wt is None else wt[i])
    return (w[:,:,None]*d[i]).sum(1)/(w.sum(1)[:,None]+eps)
def silhouettes(p,idx,movable,cams,masks,limits,iters=14,sig=(34,12),maxpx=30,free=(),stiff=None):
    """Pull the outline of a mesh onto painted outlines. limits[v](c)->bool selects trustworthy contour pixels."""
    p=p.copy();refs={}
    for v,m in masks.items():
        c,n=contour(m);ok=limits[v](c);refs[v]=(c[ok],n[ok],cKDTree(np.c_[c[ok],14*n[ok]]))
    for it in range(iters):
        S,D,Wt=[],[],[];rep={}
        for v in masks:
            h,w=masks[v].shape;cam=cams[v];u,vv,z,(dep,f,b)=cam_view(p,idx,cam,w,h);cc,cn=contour(f>=0)
            ok=limits[v](cc);cc,cn=cc[ok],cn[ok]
            if not len(cc):continue
            rc,rn,tr=refs[v];dd,j=tr.query(np.c_[cc,14*cn]);d2=rc[j]-cc;d2=cn*(d2*cn).sum(1,keepdims=True)*.65+d2*.35;good=(dd<maxpx)&((rn[j]*cn).sum(1)>.6)
            if v in free and it<8:
                t=np.median(d2[good],0);cam[4]+=t[0];cam[5]+=t[1];d2=d2-t
            rep[v]=float(np.abs(d2[good]).mean())
            # nearest surface vertex to each contour pixel
            on=np.unique(idx[f[f>=0]]);tv=cKDTree(np.c_[u[on],vv[on]]);_,k=tv.query(cc[good]);vi=on[k]
            R=H.euler(*cam[:3]);S.append(p[vi]);D.append((-d2[good][:,:1]*R[0]-d2[good][:,1:]*R[1])/cam[3]);Wt.append(np.ones(good.sum()))
        S,D,Wt=map(np.concatenate,(S,D,Wt));sg=sig[0]+(sig[1]-sig[0])*it/(iters-1)
        dp=smooth_field(p,S,D,sg,wt=Wt)*.8
        p+=dp*movable[:,None]
    return p,rep
