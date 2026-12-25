"""Register each body view to its portrait, then the torso panels to the body.
usage: sheets.py WHO"""
import sys
from scipy.optimize import minimize
from fithead import *
who=sys.argv[1];Z=np.load(who+'-fit-head.npz');C=Z['C'];out={}
FP,BP=panels(REF+'face.png',3,2),panels(REF+'body.png',6,1)
g=lambda im:cv2.cvtColor(im,cv2.COLOR_RGB2GRAY).astype(np.float32)
def head(v):
    # the head alone: a portrait's shoulders are drawn at a slightly different size
    m=mask(FP[v]);chin=int(Z[f'cam{v}'][5]-Z[f'cam{v}'][3]*Z['X'][152][1])-4;x=np.where(m[8:chin-40].any(0))[0];return g(FP[v])[4:chin,x[0]:x[-1]+1],x[0],4
def match(v,ks):
    src,x0,y0=head(v);b=cv2.resize(g(BP[v])[:330],None,fx=3,fy=3,interpolation=cv2.INTER_CUBIC);best=(-1,)
    for k in ks:
        t=cv2.resize(src,None,fx=3*k,fy=3*k,interpolation=cv2.INTER_AREA if 3*k<1 else cv2.INTER_CUBIC);r=cv2.matchTemplate(b,t,cv2.TM_CCOEFF_NORMED);_,q,_,at=cv2.minMaxLoc(r)
        if q>best[0]:best=(q,k,(at[0]/3-x0*k,at[1]/3-y0*k))
    return best
for v in range(6):
    out[v]=match(v,np.linspace(.2,.42,45));print('body',v,round(out[v][0],3),round(out[v][1],3))
k0=np.median([out[v][1] for v in out]);cams={}
YAW={0:0,1:-40,2:-90,3:180,4:90,5:40}
for v in range(6):
    # Correlation settles the scale; the outline of the whole head settles its place.
    s,_,at=match(v,[k0]);pm,bm=mask(FP[v]),mask(BP[v]);chin=int(Z[f'cam{v}'][5]-Z[f'cam{v}'][3]*Z['X'][152][1]);top=lambda m:np.where(m.sum(1)>6)[0][0];span=lambda m,a,b:np.mean([[q[0],q[-1]] for q in (np.where(r)[0] for r in m[a:b]) if len(q)])
    pt,bt=top(pm),top(bm);ay=bt-pt*k0;ax=span(bm,bt+4,int(ay+(chin-30)*k0))-k0*span(pm,pt+15,chin-30);print('  moved',round(ax-at[0],1),round(ay-at[1],1));at=(ax,ay)
    c=Z[f'cam{v}'].copy();q=H.euler(*c[:3])@C;c[4]+=c[3]*q[0];c[5]+=c[3]*q[1]
    B=np.r_[np.radians(YAW[v]),0,0,c[3]*k0,at[0]+c[4]*k0,at[1]+c[5]*k0];foot=np.where(mask(BP[v]).any(1))[0][-1];cams[f'body{v}']=B
    print('body',v,round(s,3),B[3:].round(2),'sole',round((B[5]-foot)/B[3],1))
TP=panels(REF+'torso.png',4,1);size=[];level=[]
# The four panels share one ground line. Profiles settle the enlargement; a wide front view could shrink to a corner.
for i,bi in ((1,2),(3,4),(0,0),(2,3)):
    m=mask(TP[i]);h,w=m.shape;c,_=contour(m);bc,_=contour(mask(BP[bi]));t=cKDTree(bc);cam=cams[f'body{bi}'];best=None
    for a in((np.mean(size),) if len(size)>1 else (.42,.46,.5,.54,.58,.62,.68)):
        for dy in(0,.04,.08,.12,.16):
            f=lambda x:np.minimum(t.query(c[::3]*x[0]+x[1:])[0],6).mean()+200*max(0,abs(np.log(max(x[0],1e-3)/a))-(.004 if len(size)>1 else .2))+(.3*max(0,abs((cam[5]-x[2])/x[0]-np.mean(level))-5) if len(level)>1 else 0)
            r=minimize(f,[a,np.mean([bc[:,0].min(),bc[:,0].max()])-a*np.mean([c[:,0].min(),c[:,0].max()]),h*dy],method='Nelder-Mead',options=dict(maxiter=600))
            if best is None or r.fun<best.fun:best=r
    k,tx,ty=best.x;size.append(k);level.append((cam[5]-ty)/k);cams[f'torso{i}']=np.array([cam[0],0,0,cam[3]/k,(cam[4]-tx)/k,(cam[5]-ty)/k]);print('torso',i,round(k,3),'err',round(best.fun,2),cams[f'torso{i}'][3:].round(2))
# The model is symmetric, so front and rear views centre on the whole figure rather than on a turned head.
for k,im,lo,hi in(('torso0',TP[0],950,1440),('torso2',TP[2],950,1440),('body0',BP[0],250,1440),('body3',BP[3],250,1440)):
    c=cams[k];m=mask(im);a,b=int(max(0,c[5]-c[3]*hi)),int(min(m.shape[0]-2,c[5]-c[3]*lo));x=np.mean([[q[0],q[-1]] for q in (np.where(r)[0] for r in m[a:b]) if len(q)]);print(k,'recentred',round((x-c[4])/c[3],1),'mm');c[4]=x
np.savez(who+'-cams.npz',**cams)
# a millimetre grid over the front, side and rear panels, to read the joints from
o=[]
for i in range(4):
    im=TP[i].copy();cm=cams[f'torso{i}'];R=H.euler(*cm[:3])
    for y in range(600,1600,50):
        yy=int(cm[5]-cm[3]*y)
        if 0<=yy<im.shape[0]:
            im[yy]=im[yy]//2+[60,0,0] if y%100==0 else im[yy]*.8;
            if y%100==0:cv2.putText(im,str(y),(2,yy-2),0,.45,(255,220,60),1)
    for x in range(-400,401,50):
        xx=int(cm[4]-cm[3]*x)
        if 0<=xx<im.shape[1]:
            im[:,xx]=im[:,xx]*.75+(np.array([0,40,60]) if x%100==0 else 0);
            if x%100==0:cv2.putText(im,str(x),(xx+2,12),0,.42,(120,255,255),1)
    o.append(im)
cv2.imwrite(who+'-grid.jpg',np.concatenate(o,1)[:,:,::-1])
