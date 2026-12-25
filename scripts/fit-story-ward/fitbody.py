"""Bend a dressed source body to a person's sheets. Joint marks set each segment; outlines finish the cloth."""
import json
from fithead import *
A=REPO+'assets/cast/'
ss=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
SEG=[('shoulder','elbow'),('elbow','wrist'),('wrist','hand')]
def limb(p,J,K,side,chain,widths,scale=1.,at=None):
    """Blend segment frames down a hanging limb; each keeps its own cross section times scale."""
    P=[J[f'{side}-{k}'] for k in chain];Q=[K[f'{side}-{k}'] for k in chain];out=[]
    for i in range(len(chain)):
        a,b=(P[i],P[i+1]) if i+1<len(P) else (P[i-1],P[i]);c,d=(Q[i],Q[i+1]) if i+1<len(Q) else (Q[i-1],Q[i])
        o,q=P[i],Q[i];f=(b-a)/np.linalg.norm(b-a);g=(d-c)/np.linalg.norm(d-c);k=np.linalg.norm(d-c)/np.linalg.norm(b-a) if i+1<len(P) else 1.
        ax=np.cross(f,g);cs=f@g;Kx=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);R=np.eye(3)+Kx+Kx@Kx/(1+cs)
        sc=scale if np.isscalar(scale) else scale[i]
        v=p-o;al=(v@f)[:,None]*f;out.append(q+((v-al)*sc+al*k)@R.T)
    r=out[0].copy()
    for i in range(1,len(out)):
        t=ss((P[i][1]+widths[i-1]-(p if at is None else at)[:,1])/(2*widths[i-1]))[:,None];r=r*(1-t)+out[i]*t
    return r
def weld(p):
    _,inv=np.unique((p*50).round().astype(np.int64),axis=0,return_inverse=True);return inv.ravel()
def relax(p0,p1,idx,fixed,n=20,w=.5):
    """Smooth the displacement over the surface so no fold is torn between two marks."""
    from scipy.sparse import coo_matrix,diags
    inv=weld(p0);N=inv.max()+1;e=inv[np.r_[idx[:,[0,1]],idx[:,[1,2]],idx[:,[2,0]]]];e=np.r_[e,e[:,::-1]]
    M=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(N,N)).tocsr();M.data[:]=1;d=np.asarray(M.sum(1)).ravel();M=diags(1/np.maximum(d,1))@M
    D=np.zeros((N,3));cnt=np.bincount(inv,minlength=N)
    for k in range(3):D[:,k]=np.bincount(inv,(p1-p0)[:,k],N)/cnt
    fx=np.zeros(N);np.maximum.at(fx,inv,fixed)
    for _ in range(n):D=D+(M@D-D)*w*(1-fx)[:,None]
    return p0+D[inv]
def grouped(p,idx,group,cams,masks,limits,iters,sig,maxpx=22,gain=.8):
    p=p.copy();refs={}
    for v,m in masks.items():
        c,n=contour(m);ok=limits[v](c);refs[v]=(c[ok],n[ok],cKDTree(np.c_[c[ok],14*n[ok]]))
    for it in range(iters):
        S,D,G=[],[],[];rep={}
        for v in masks:
            h,w=masks[v].shape;cam=cams[v];u,vv,z,(dep,f,b)=cam_view(p,idx,cam,w,h);cc,cn=contour_all(f>=0);ok=limits[v](cc);cc,cn=cc[ok],cn[ok]
            rc,rn,tr=refs[v];dd,j=tr.query(np.c_[cc,14*cn]);d2=rc[j]-cc;d2=cn*(d2*cn).sum(1,keepdims=True);good=(dd<maxpx)&((rn[j]*cn).sum(1)>.6);rep[v]=round(float(np.abs(d2[good]).mean()),2)
            cx,cy=cc[good].astype(int).T;t=f[np.clip(cy,0,h-1),np.clip(cx,0,w-1)];ok2=t>=0;tri=idx[t[ok2]];bb=np.stack([(u[tri[:,k]]-cx[ok2])**2+(vv[tri[:,k]]-cy[ok2])**2 for k in range(3)],1);vi=tri[np.arange(len(tri)),bb.argmin(1)]
            R=H.euler(*cam[:3]);q=d2[good][ok2];S.append(p[vi]);D.append((-q[:,:1]*R[0]-q[:,1:]*R[1])/cam[3]);G.append(group[vi])
        S,D,G=map(np.concatenate,(S,D,G));sg=sig[0]+(sig[1]-sig[0])*it/max(1,iters-1)
        for g in np.unique(group):
            if g<0:continue
            m=group==g;k=G==g
            if k.sum()>20:p[m]+=smooth_field(p[m],S[k],D[k],sg)*gain
    return p,rep
def contour_all(m):
    out=[]
    cs,_=cv2.findContours(m.astype(np.uint8),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    h,w=m.shape;C,N=[],[]
    for c in cs:
        if len(c)<40:continue
        c=c[:,0].astype(float);k=5;t=np.roll(c,-k,0)-np.roll(c,k,0);n=np.stack([t[:,1],-t[:,0]],1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
        s=np.clip((c+3*n).round().astype(int),0,[w-1,h-1]);n[m[s[:,1],s[:,0]]]*=-1;ok=(c[:,0]>2)&(c[:,1]>2)&(c[:,0]<w-3)&(c[:,1]<h-3);C.append(c[ok]);N.append(n[ok])
    return np.concatenate(C),np.concatenate(N)
import fithead;fithead.contour=contour_all;contour=contour_all
