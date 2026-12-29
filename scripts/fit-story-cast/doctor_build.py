from figure import *
rng=np.random.default_rng(31);w=Figure('doctor','nell',latest('nell'))
def cheeks(p,lab):
    # A loose curl on the source head left dents beside the mouth. Let the skin there settle flat.
    from scipy.sparse import coo_matrix
    F=w.H['idx'];n=len(p);e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);e=np.r_[e,e[:,::-1]];A=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)).tocsr();A.data[:]=1;d=np.maximum(np.asarray(A.sum(1)).ravel(),1)
    x=np.abs(p[:,0]-w.C[0]);k=(ss((x-34)/8)*ss((p[:,1]-1532)/12)*ss((1606-p[:,1])/12)*ss((p[:,2]-6)/12)*np.isin(lab,['head','skin']))[:,None];q=p.copy()
    for _ in range(400):q+=k*.6*(A@q/d[:,None]-q)
    print('cheeks settled',np.abs(q-p).max().round(1),'mm');return q
w.head(skull=cheeks,x=((1400,1450,1510),(42,46,58)),z=((1400,1440,1470,1510),(30,34,42,70)),back=((1400,1500),(-50,-62)),lo=1405,at=(1508,34))
w.clothes();w.done()
skin=lambda P,N,c:ss((c[:,0]-c[:,2]-.10)/.08)*ss((lum(c)-.12)/.08)+1e-6
hips=lambda P,N,c:ss((.10-(c[:,0]-c[:,1]))/.05)+1e-6 # hands hang in front of the pockets
def above(w):
    """No panel looks down on the shoulders. Lay the canvas yoke there, cut from the band across her back."""
    k=2.;H0,W0=360,760;cam=np.array([0,np.pi/2,0,k,W0/2,H0/2]);M=H.euler(*cam[:3])
    if M[2,1]<0:cam[1]=-np.pi/2;M=H.euler(*cam[:3])
    y,x=np.mgrid[:H0,:W0];q=np.stack([(cam[4]-x)/k,(cam[5]-y)/k,0*x],-1)@M;im=w.w.TP[2].astype(np.float32)/255;cm=w.w.cz['torso2']
    patch=sample_at(im,*[v.ravel() for v in np.meshgrid(cm[4]+cm[3]*np.linspace(-45,45,60),cm[5]-cm[3]*np.linspace(1443,1454,8))]);cloth=np.median(patch,0)
    noise=np.random.default_rng(5).normal(size=(H0,W0));weave=1+.05*ndimage.gaussian_filter(noise,.7)*2+.35*ndimage.gaussian_filter(noise,9)*3;rgb=cloth*weave[...,None];rgb*=(1-.40*np.exp(-((q[...,2]-15)/1.4)**2)-.18*np.exp(-((q[...,2]-10)/.7)**2))[...,None]
    on=np.ones((H0,W0),bool);return (rgb,on,cam,30.,[2,4,5],lambda P,N,c:ss((N[:,1]-.30)/.12)*(P[:,1]>1395)*ss((18-P[:,2])/2)*ss((np.abs(P[:,0])-60)/3),1.)
def sample_at(im,u,v):return np.stack([ndimage.map_coordinates(im[...,i],[v,u],order=1,mode='nearest') for i in range(3)],-1)
def face(i,P,N,c):
    # The profiles own the temples and the back of the cheeks, where loose hair crosses the other views.
    far=ss((np.abs(P[:,0]-w.C[0])-32)/14);z=P[:,2]
    if i==0:return 1-.92*far
    if i in(1,5):return 1-.96*far*ss((50-z)/22)*(z>-20)
    return 1-.9*ss((z-52)/14) if i in(2,4) else np.ones(len(P))
tex=w.paint(skin,gaps=True,face=face,hips=hips,extra=(above,));S=w.S
# The low bun: strands wound in three ropes round a soft core at the nape.
V=S.p[:w.NH].copy();U=S.uv[:w.NH].copy();dark=lambda u:(lum(sample(tex,u))<.24)&(sat(sample(tex,u))<.09)
back=np.where((V[:,2]<-30)&(V[:,1]>1545)&(V[:,1]<1690)&(np.abs(V[:,0])<62)&dark(U))[0];tree=cKDTree(V[back][:,:2]);uv=lambda P:U[back][tree.query(P[:,:2])[1]]
hx=float(w.C[0]);skull=V[back][:,2].min();B=np.array([hx,1581.,skull+16.]);R=np.array([50.,45.,40.])
a=np.linspace(0,2*np.pi,41);b=np.linspace(0,np.pi,21);core=np.array([[np.sin(q)*np.cos(t),np.cos(q),np.sin(q)*np.sin(t)] for q in b for t in a])*R*.90+B;F=np.array([t for i in range(20) for j in range(40) for q in [i*41+j] for t in ([q,q+1,q+41],[q+1,q+42,q+41])]);w.strands(core,F,uv(core),np.full((len(core),1),.5)*[1,1,1])
n,m=2300,17;t=np.linspace(0,1,m)[None];rope=rng.integers(0,3,n)[:,None];s0=rng.random((n,1))*2*np.pi;arc=(1.0+.9*rng.random((n,1)));th=s0+arc*t
coil=.16+.35*rope;q=rng.normal(0,.10,(n,1));over=.05*np.sin(4.1*th+rope*1.7);pr=np.abs(coil+q+over);lift=np.sqrt(np.maximum(1-pr**2,.03));braid=6.5*np.sin(3.3*th+rope*2.1+rng.normal(0,.3,(n,1)))
C=np.stack([R[0]*pr*np.cos(th)*1.05,R[1]*pr*np.sin(th),-(R[2]*lift+braid*.7+3*rng.random((n,1)))],2)+rng.normal(0,.5,(n,1,3))+B
P,Fr=ribbons(C,.95,.5);jit=np.repeat(C[:,m//2]+rng.normal(0,5,(n,3)),2*m,0);groove=np.repeat((.66+.06*braid)[:,:,None],2,2).reshape(-1,1);tone=np.repeat(.62+.45*rng.random(n),2*m)[:,None]*groove*[1,1,1];w.strands(P,Fr,uv(jit),tone)
# Fine hairs lift off the combed crown and temples.
F=w.HF;cen=V[F].mean(1);col=sample(tex,U[F].mean(1));hair=(lum(col)<.33)&(sat(col)<.10)&(cen[:,1]>1590)&(cen[:,2]<58);hair&=~((np.abs(cen[:,0])>56)&(cen[:,1]<1640)&(cen[:,2]>-22)&(cen[:,2]<42))
n,m=1500,9;Rt,N,Q=surface(V,F,U,hair.astype(float),n,rng);t=np.linspace(0,1,m)[None,:,None];knot=B-Rt;knot-=N*(knot*N).sum(1,keepdims=True);knot/=np.linalg.norm(knot,axis=1,keepdims=True)+1e-9
C=Rt[:,None]+knot[:,None]*(22+24*rng.random((n,1,1)))*t+N[:,None]*(.3+(.8+4.2*rng.random((n,1,1))**5)*np.sin(np.pi*t))+np.cumsum(rng.normal(0,.35,(n,m,3)),1);d,i=cKDTree(V).query(C.reshape(-1,3));nn=normals(V,F)[i];off=((C.reshape(-1,3)-V[i])*nn).sum(1);C=(C.reshape(-1,3)+nn*np.maximum(.4-off,0)[:,None]).reshape(n,m,3)
P,Fr=ribbons(C,.40,.2);w.strands(P,Fr,np.repeat(Q,2*m,0),np.repeat(.50+.42*rng.random(n),2*m)[:,None]*[1,1,1]);w.save()
