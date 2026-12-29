"""Captain Strider in his cruiser greatcoat. usage: strider_fit.py (in the work folder)"""
import pickle
from wear import *
W={'right-shoulder':[164,1384,-26],'right-elbow':[226,1108,-26],'right-wrist':[254,848,40],'left-shoulder':[-164,1384,-26],'left-elbow':[-226,1108,-26],'left-wrist':[-254,848,40],
 'right-hip':[96,900,0],'right-knee':[112,500,-8],'right-ankle':[122,120,-46],'left-hip':[-96,900,0],'left-knee':[-112,500,-8],'left-ankle':[-122,120,-46]}
w=Wardrobe('strider',W);rk=w.source('rook',17);HEM=480;WAIST=1090
def coat(p,J):
    # a tailored coat, broad in the shoulder and close at the waist
    q=p.copy();y=p[:,1];q[:,0]*=np.interp(y,[955,1100,1250,1400,1500],[1.06,1.06,1.06,1.06,1.04]);q[:,2]*=np.interp(y,[955,1100,1300,1500],[1.06,1.04,1.02,1.02]);q[:,1]+=np.interp(y,[955,1300,1500],[0,8,16]);return q
w.take(rk,['jacket'],coat,'jacket',keep=lambda p:p[:,1]>WAIST-30)
j=w.parts[-1]['p'];n=96;th=np.linspace(-np.pi,np.pi,n,endpoint=False);b=j[np.abs(j[:,1]-WAIST)<16];a=np.arctan2(b[:,2],b[:,0]);r=np.hypot(b[:,0],b[:,2])
R=np.array([np.percentile(r[k],80) if (k:=np.abs((a-t+np.pi)%(2*np.pi)-np.pi)<.12).sum()>3 else np.nan for t in th]);ok=np.isfinite(R);R=ndimage.gaussian_filter1d(np.interp(th,th[ok],R[ok],period=2*np.pi),2.5,mode='wrap')
# the pleated skirt falls from the half belt to the knee
ys=np.r_[np.arange(WAIST+6,HEM,-9.),HEM,HEM,HEM+30];V=[];F=[]
for i,y in enumerate(ys):
    t=(WAIST-y)/(WAIST-HEM);back=np.clip(-np.sin(th),0,1)**2;fold=6*max(t,0)*back*np.sin(11*th);rr=R*(1+.10*max(t,0))+fold-(7 if i>len(ys)-3 else 0)-(3 if i==0 else 0);V.append(np.c_[rr*np.cos(th),np.full(n,y),rr*np.sin(th)])
for i in range(len(ys)-1):
    for q in range(n):a0=i*n+q;a1=i*n+(q+1)%n;F+=[[a0,a1,a0+n],[a1,a1+n,a0+n]]
w.add(np.concatenate(V),F,'jacket')
sleeve=w.arm((1.12,1.12,1.08));w.take(rk,['sleeve'],lambda p,J:w.shorten(sleeve(p,J),838,1180,1.06),'sleeve')
w.take(rk,['hand'],w.arm((1.,1.04,1.08)),'hand')
w.take(rk,['trousers'],w.leg(1.04),'trousers',keep=lambda p:p[:,1]<HEM+90);w.take(rk,['boots'],w.leg(.98),'boots')
w.forearm(900,1.08)
w.gather();w.fit(hold=('hand','arm'),lo=640,face=930,hi=1500,low=(620,600));w.ground()
# The pilot's jacket is pockets, seams and doubled leather. Keep the outline it
# was fitted to and cut the greatcoat again as smooth panels around it.
def rings(q,ys,axis,n,pct,band,fill=None):
    """Outer radius of a garment about its axis at every height."""
    th=np.linspace(-np.pi,np.pi,n,endpoint=False);out=np.full((len(ys),n),np.nan)
    for i,y in enumerate(ys):
        k=np.abs(q[:,1]-y)<band
        if not k.any():continue
        c=axis(np.array([y]))[0];b=q[k][:,[0,2]]-c;a=np.arctan2(b[:,1],b[:,0]);r=np.hypot(*b.T)
        for m,t in enumerate(th):
            g=np.abs((a-t+np.pi)%(2*np.pi)-np.pi)<1.7*np.pi/n
            if g.sum()>1:out[i,m]=np.percentile(r[g],pct)
    if fill is not None:out[fill(ys[:,None],th[None])]=np.nan
    ok=np.isfinite(out);g=np.indices(out.shape)
    wide=np.c_[g[0][ok],g[1][ok]],out[ok];from scipy.interpolate import griddata
    pts=np.concatenate([wide[0]+[0,o] for o in(-n,0,n)]);v=np.tile(wide[1],3);r=griddata(pts,v,(g[0],g[1]),method='linear');near=griddata(pts,v,(g[0],g[1]),method='nearest');return th,np.where(np.isfinite(r),r,near)
def loft(V,m,n,flip=False,closed=True):
    F=[]
    for i in range(m-1):
        for q in range(n if closed else n-1):a0=i*n+q;a1=i*n+(q+1)%n;F+=[[a0,a1,a0+n],[a1,a1+n,a0+n]]
    F=np.array(F);return F[:,::-1] if flip else F
from scipy.interpolate import CubicSpline
body=w.p[w.lab=='jacket'];slv=w.p[w.lab=='sleeve'];zero=lambda y:np.c_[0*y,0*y-6];n=128
ys=np.r_[np.arange(HEM,1376,9.),np.arange(1376,1500,4.)]
# the open throat of the jacket and the armholes are bridged from the cloth around them
gap=lambda y,t:((np.abs(t-np.pi/2)<.42)&(y>1290))
th,R=rings(body,ys,zero,n,88,7,gap);R=ndimage.gaussian_filter(R,(1.6,1.4),mode=('nearest','wrap'))
# square, tailored shoulders over the top of the sleeves
f0,b0=[R[np.argmin(np.abs(ys-1330)),np.argmin(np.abs(th-a))] for a in(np.pi/2,-np.pi/2)]
ax=np.interp(ys,[1330,1380,1398,1408,1420,1436,1452,1470,1500],[176,184,184,176,156,128,104,88,78]);zf=np.interp(ys,[1330,1390,1420,1445,1470,1500],[f0,f0-10,f0-34,70,58,50]);zb=np.interp(ys,[1330,1400,1430,1460,1500],[b0,b0-2,b0-10,90,80])
c,q=np.abs(np.cos(th))[None],np.sin(th)[None];z=np.where(q>0,zf[:,None],zb[:,None]);E=((c/ax[:,None])**2.5+(np.abs(q)/z)**2.5)**(-1/2.5);E=ndimage.gaussian_filter1d(E,1.2,0);t=ss((ys-1325)/45)[:,None];R=R*(1-t)+E*t
keep=np.isin(w.lab,['jacket','sleeve']);re=-np.ones(len(keep),int);re[~keep]=np.arange((~keep).sum());P=[w.p[~keep]];Fs=[re[w.f[(~keep)[w.f].all(1)]]];Ls=[w.lab[~keep]];Ss=[w.srcs[~keep]];nv=[len(P[0])]
def put(V,F,lab):P.append(V);Fs.append(F+sum(nv));nv.append(len(V));Ls.append(np.full(len(V),lab,object));Ss.append(np.full(len(V),-1))
y3=np.r_[HEM+34,HEM,ys[1:]];R3=np.r_[R[:1]-8,R[:1]-1,R[1:]];V=np.concatenate([np.c_[r*np.cos(th),np.full(n,y),-6+r*np.sin(th)] for y,r in zip(y3,R3)]);put(V,loft(V,len(y3),n,True),'jacket')
# A stand collar with a turned leaf, open at the throat.
A=np.radians([0,45,90,125,150]);base=np.array([[0,1448,-90],[70,1442,-72],[106,1420,-14],[92,1398,44],[60,1384,78]]);tip=np.array([[0,1549,-80],[46,1547,-64],[67,1536,-12],[57,1518,38],[43,1490,68]],float)
g=np.linspace(-A[-1],A[-1],81)
def around(K):
    K=np.r_[(K[1:]*[-1,1,1])[::-1],K];return CubicSpline(np.r_[-A[1:][::-1],A],K)(g)
B,T=around(base),around(tip);rows=[];O=np.array([0,1470,-8.])
def leaf(us):
    r=[]
    for u,o in us:
        q=B+(T-B)*u;d=q-O;d[:,1]=0;d/=np.linalg.norm(d,axis=1,keepdims=True);r.append(q+d*(o+7*np.sin(np.pi*min(1,max(u,0)*1.05))*(1-u*.4)))
    return np.concatenate(r),len(r)
for us,lab in(([(u,0) for u in np.linspace(0,1,12)],'collar'),([(1.0,-4.6),(.85,-6),(.6,-6.5),(.3,-7),(.05,-7)],'lining'),([(.965,.9),(.985,1.8),(1.012,1.2),(1.018,-2.2),(1.0,-5),(.975,-5.6)],'piping')):
    V,m=leaf(us);put(V,loft(V,m,len(g),True,False),lab)
# Boards on the shoulders: dark wool in a braid border, with one square pip.
for sg in(1,-1):
    def slab(x0,x1,z0,z1,lift,lab,nx=14,nz=10):
        X,Z=np.meshgrid(np.linspace(x0,x1,nx),np.linspace(z0,z1,nz),indexing='ij');edge=np.maximum(np.abs(X-(x0+x1)/2)/((x1-x0)/2),np.abs(Z-(z0+z1)/2)/((z1-z0)/2))
        y=np.interp(X,[96,128,156,184,206],[1464,1445,1430,1415,1402])-(np.abs(Z+4)/60)**2*13+lift;V=np.c_[sg*X.ravel(),y.ravel(),Z.ravel()];F=loft(V,nx,nz,sg>0,False);e=[k*nz for k in range(nx)]+[(nx-1)*nz+k for k in range(1,nz)]+[k*nz+nz-1 for k in range(nx-2,-1,-1)]+[k for k in range(nz-2,0,-1)];n0=len(V);W=np.r_[V,V[e]-[0,5+lift*.6,0]];m=len(e)
        G=np.array([t for k in range(m) for t in([e[k],e[(k+1)%m],n0+k],[e[(k+1)%m],n0+(k+1)%m,n0+k])]);put(W,np.r_[F,G if sg>0 else G[:,::-1]],lab)
    slab(112,203,-42,30,4.2,'braid');slab(108,193,-33,21,5.4,'board');slab(128,146,-15,3,8.4,'braid',5,5)
for sg,sd in((1,'right'),(-1,'left')):
    q=slv[slv[:,0]*sg>0];ax=lambda y,sd=sd:w.axis(sd,y);yy=np.arange(838,1363,8.);m=56;t2,r=rings(q,yy,ax,m,85,8);r=ndimage.median_filter(np.c_[r[:,-4:],r,r[:,:4]],(5,7),mode='nearest')[:,4:-4];r=ndimage.gaussian_filter(r,(1.3,1.6),mode=('nearest','wrap'))
    r[yy<866]=r[np.argmin(np.abs(yy-870))];r*=1+.05*ss((yy-912)/-6)[:,None] # the turned cuff stands proud of the sleeve
    cap=np.linspace(.15,.99,9);yc=np.r_[yy[0]+30,yy[0]+3,yy,yy[-1]+52*cap];rc=np.concatenate([r[:1]-7,r[:1]-1.5,r,r[-1:]*np.sqrt(1-cap**3)[:,None]]);c=ax(yc)
    V=np.concatenate([np.c_[a[0]+b*np.cos(t2),np.full(m,y),a[1]+b*np.sin(t2)] for y,a,b in zip(yc,c,rc)]);put(V,loft(V,len(yc),m,True),'sleeve')
w.p,w.f,w.lab,w.srcs=map(np.concatenate,(P,Fs,Ls,Ss));side=np.where(w.p[:,0]>0,1,2);w.group=np.where(np.isin(w.lab,['sleeve','hand','arm','trousers','boots']),side,0);w.sheet('2')
pickle.dump(dict(p=w.p,f=w.f,lab=w.lab,src=w.srcs,W=w.W,fingers=w.fingers),open('strider-body.pkl','wb'));print(len(w.p),len(w.f))
