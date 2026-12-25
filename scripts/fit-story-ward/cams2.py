import sys
from cams import *
who,ylim,S=sys.argv[1],float(sys.argv[2]),float(sys.argv[3])
Z=np.load(who+'-fit-head.npz');p=Z['p'];hd=np.isin(Z['lab'],['head','hair']);out={}
V={0:0,1:-40,2:-90,3:180,4:90,5:40};B=panels(REF+f'body.png',6,1);BM=[mask(x) for x in B]
def fixed(m,yaw,s):
    top=np.where(m.any(1))[0][0];q=p[hd&(p[:,1]>ylim)]@H.euler(np.radians(yaw),0,0).T;c,_=contour(m);t=cKDTree(c)
    ys=np.linspace(ylim,q[:,1].max(),40);P=[]
    for a,b in zip(ys[:-1],ys[1:]):
        k=(q[:,1]>=a)&(q[:,1]<b)
        if k.sum()>3:P+=[[q[k,0].min(),(a+b)/2],[q[k,0].max(),(a+b)/2]]
    P=np.array(P);cx=c[c[:,1]<top+60][:,0].mean()
    f=lambda x:np.minimum(t.query(np.stack([x[0]-s*P[:,0],x[1]-s*P[:,1]],1))[0],10).mean()
    r=minimize(f,[cx+s*P[:,0].mean(),top+s*q[:,1].max()],method='Nelder-Mead');return np.array([np.radians(yaw),0,0,s,*r.x]),r.fun
for i,y in V.items():
    out[f'body{i}'],e=fixed(BM[i],y,S);b=np.where(BM[i].any(1))[0][-1];print('body',i,out[f'body{i}'][3:].round(2),round(e,2),'sole',round((out[f'body{i}'][5]-b)/S,1))
TP=panels(REF+f'torso.png',4,1)
for i,(bi,y) in enumerate([(0,0),(2,-90),(3,180),(4,90)]):
    m=mask(TP[i]);h,w=m.shape;c,_=contour(m);bc,_=contour(BM[bi]);lo=np.array([bc[:,0].min(),bc[:,1].min()])
    cam=out[f'body{bi}'];best=None;t=cKDTree(bc)
    for k0 in(.5,.56,.62,.68,.74):
        for dy in(.06,.1,.14,.18):
            f=lambda x:np.minimum(t.query(c[::3]*x[0]+x[1:])[0],6).mean()
            r=minimize(f,[k0,np.mean([bc[:,0].min(),bc[:,0].max()])-k0*np.mean([c[:,0].min(),c[:,0].max()]),h*dy],method='Nelder-Mead',options=dict(maxiter=600))
            if best is None or r.fun<best.fun:best=r
    k,tx,ty=best.x;out[f'torso{i}']=np.array([np.radians(y),0,0,cam[3]/k,(cam[4]-tx)/k,(cam[5]-ty)/k]);print('torso',i,'k',round(k,3),'err',round(best.fun,2),out[f'torso{i}'][3:].round(3))
np.savez(who+'-cams.npz',**out)
