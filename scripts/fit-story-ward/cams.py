"""Register the torso and body sheets to the fitted head, front view first, then each other view by its outline."""
import sys,numpy as np
from scipy.optimize import minimize
from fithead import *
def reg_head(p,idx,m,yaw,s0,box,top,ylim_mm):
    """Fit scale and translation of a view so the head outline above ylim_mm agrees with mask m."""
    c,n=contour(m);R=H.euler(np.radians(yaw),0,0);h,w=m.shape
    sel=p[:,1]>ylim_mm;q=p[sel]@R.T
    # silhouette samples of the head: extreme x per height band and the crown
    ys=np.linspace(ylim_mm,p[:,1].max(),40);L=[];Rr=[]
    for a,b in zip(ys[:-1],ys[1:]):
        k=(q[:,1]>=a)&(q[:,1]<b)
        if k.sum()>3:L.append([q[k,0].min(),(a+b)/2]);Rr.append([q[k,0].max(),(a+b)/2])
    P=np.array(L+Rr+[[q[np.argmax(q[:,1]),0],q[:,1].max()]]);t=cKDTree(c)
    def f(x):
        s=np.exp(x[0]);uv=np.stack([x[1]-s*P[:,0],x[2]-s*P[:,1]],1);d,_=t.query(uv);return np.minimum(d,12).mean()/1
    best=None
    top_y=np.where(m.any(1))[0][0];cx=c[c[:,1]<top_y+60][:,0].mean()
    for ds in(.85,.93,1,1.07,1.16):
        s=s0*ds
        r=minimize(f,[np.log(s),cx+s*P[:,0].mean(),top_y+s*P[:,1].max()],method='Nelder-Mead',options=dict(maxiter=900,initial_simplex=None))
        if best is None or r.fun<best.fun:best=r
    return np.array([np.radians(yaw),0,0,np.exp(best.x[0]),best.x[1],best.x[2]]),best.fun
if __name__=='__main__':
    who=sys.argv[1];Z=np.load(who+'-fit-head.npz');p=Z['p'];idx=Z['idx'];hd=np.isin(Z['lab'],['head','hair']);out={}
    chin=p[Z['lab']=='head'][:,1].min() if 0 else None
    fit=Z['C'][1]
    for sheet,cols,views,s0 in(('body',6,{0:0,1:-40,2:-90,3:180,4:90,5:40},.4),):
        ps=panels(REF+f'{sheet}.png',cols,1)
        for i,yaw in views.items():
            m=mask(ps[i]);cam,e=reg_head(p[hd],None,m,yaw,s0,None,None,float(sys.argv[2]));ft=np.where(m.any(1))[0];print(sheet,i,cam[3:].round(3),round(e,2),'sole y mm',round((cam[5]-ft[-1])/cam[3],1),'top',ft[0]);out[f'{sheet}{i}']=cam
    np.savez(who+'-cams.npz',**out)
