"""Recover a head from its portrait sheet, then bend the fitted source topology to it."""
import sys,numpy as np,cv2
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
from scipy import ndimage
from cast import *
YAW=[0,-40,-90,180,90,40]
def euler(y,p,r):
    cy,sy,cp,sp,cr,sr=np.cos(y),np.sin(y),np.cos(p),np.sin(p),np.cos(r),np.sin(r)
    return np.array([[cr,-sr,0],[sr,cr,0],[0,0,1]])@np.array([[1,0,0],[0,cp,-sp],[0,sp,cp]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])
def project(cam,X): # screen px; +X anatomical right is screen left in front view
    q=X@euler(*cam[:3]).T
    return np.stack([cam[4]-cam[3]*q[:,0],cam[5]-cam[3]*q[:,1]],1),q[:,2]
def solve(obs,T,use):
    """obs {view:(478,2)}, T template landmarks. Returns cameras and 3D points in template scale."""
    C=T.mean(0);cams={}
    for v,o in obs.items():
        s=(np.ptp(o[:,1])/np.ptp(T[:,1]));cams[v]=np.array([np.radians(YAW[v]),0,0,s,o[:,0].mean()+0,o[:,1].mean()])
        def f(c):return (project(np.r_[c[:3],c[3:]],T-C)[0]-o).ravel()
        cams[v]=least_squares(f,cams[v],loss='soft_l1',f_scale=4).x
    X=T-C
    for it in range(12):
        # points: linear LSQ per landmark with a prior toward the previous smooth estimate
        A=np.zeros((len(X),3,3));b=np.zeros((len(X),3));prior=.12 if it>3 else .5
        A+=np.eye(3)*prior;b+=(T-C)*0+X*prior
        for v,o in obs.items():
            R=euler(*cams[v][:3])*cams[v][3];P=np.stack([-R[0],-R[1]]);q=X@euler(*cams[v][:3]).T
            # landmarks on the far side of the face are guesses
            n=NRM@euler(*cams[v][:3]).T;w=np.clip((n[:,2]+.12)/.6,0,1)**1.0*(1/cams[v][3]**2)*use.get(v,1)
            A+=w[:,None,None]*(P.T@P)[None];b+=w[:,None]*((o-cams[v][4:6])@P)
        X=np.linalg.solve(A,b[:,:,None])[:,:,0]
        for v,o in obs.items():
            n=NRM@euler(*cams[v][:3]).T;w=np.sqrt(np.clip((n[:,2]+.12)/.6,0,1))
            lock=(v==0)
            def f(c):
                r=((project(c,X)[0]-o)*w[:,None]).ravel()
                return np.r_[r,30*np.sin(c[0])*lock,30*np.sin(c[2])]
            cams[v]=least_squares(f,cams[v],loss='soft_l1',f_scale=3).x
        # keep template size: normalise by overall spread
        k=np.linalg.norm(T-C)/np.linalg.norm(X-X.mean(0));m=X.mean(0);X=(X-m)*k
        for v in cams:
            R=euler(*cams[v][:3]);d=R@m;cams[v][4]-=cams[v][3]*d[0];cams[v][5]-=cams[v][3]*d[1];cams[v][3]/=k
    err={v:float(np.sqrt((((project(cams[v],X)[0]-o)**2).sum(1)*(np.clip(NRM@euler(*cams[v][:3])[2],0,1)>.2)).mean())) for v,o in obs.items()}
    return cams,X,C,err
if __name__=='__main__':
    who,tem=sys.argv[1:3]
    T=np.load(tem+'-lm.npy');bad=~np.isfinite(T[:,0]);good=np.where(~bad)[0]
    for i in np.where(bad)[0]:T[i]=T[good].mean(0)
    raw=np.load(who+'-face.npy');obs={v:raw[v,:,:2] for v in range(6) if np.isfinite(raw[v,0,0])}
    # outward normals of the landmark cloud
    c=T.mean(0)-np.array([0,0,55.]);NRM=(T-c);NRM/=np.linalg.norm(NRM,axis=1,keepdims=True)
    cams,X,C,err=solve(obs,T,{2:.5,4:.5})
    print(err);[print(v,np.degrees(cams[v][:3]).round(1),cams[v][3:].round(2)) for v in cams]
    print('IPD',np.linalg.norm(X[468]-X[473]),'template',np.linalg.norm(T[468]-T[473]),'moved',np.linalg.norm(X-(T-C),axis=1).mean(),np.abs(X-(T-C)).max(0))
    print('sym',X[33].round(1),X[263].round(1),X[234].round(1),X[454].round(1))
    np.savez(who+'-head.npz',X=X,C=C,T=T,**{f'cam{v}':cams[v] for v in cams})
