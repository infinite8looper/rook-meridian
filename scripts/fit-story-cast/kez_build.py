from figure import *
rng=np.random.default_rng(57);w=Figure('kez','rook',17);w.head(x=((1375,1445,1510),(50,58,70)),z=((1375,1435,1466,1492,1515),(44,42,46,62,84)),lo=1404,at=(1510,34))
w.front(['jacket'],y=(1340,1492),inset=8,opening=(34,80));w.front(['jacket'],x=54,y=(1010,1376),inset=6,opening=(40,86),chart=2,label='jacket')
w.clothes();w.done()
skin=lambda P,N,c:ss((c[:,0]-c[:,2]-.10)/.08)*ss((lum(c)-.14)/.08)+1e-6
tex=w.paint(skin,gaps=True,bare=0,over=.5,collars=lambda P,N,c:ss((.17-sat(c))/.05)+1e-6);S=w.S
# Loose curls stand out from the whole crown and fall over the ears and brow.
V=S.p[:w.NH];F=w.HF;U=S.uv[:w.NH];cen=V[F].mean(1);col=sample(tex,U[F].mean(1));hx=w.C[0];front=np.interp(np.abs(cen[:,0]-hx),[0,30,50,70],[1708,1704,1692,1636])
hair=(cen[:,1]>1528)&(lum(col)<.30)&~((cen[:,1]<1590)&(cen[:,2]>-34))&((cen[:,2]<34)|(cen[:,1]>front));hair&=~((np.abs(cen[:,0]-hx)>58)&(cen[:,1]<1632)&(cen[:,1]>1552)&(cen[:,2]>-20))
n=5200;R,N,Q=surface(V,F,U,hair.astype(float),n,rng);m=17;t=np.linspace(0,1,m)
up=rng.normal(size=(n,3));A1=np.cross(N,up);A1/=np.linalg.norm(A1,axis=1,keepdims=True);A2=np.cross(N,A1)
r=5.5+5.5*rng.random((n,1));ph=rng.random((n,1))*6.28;a=ph+(1.0+1.1*rng.random((n,1)))*2*np.pi*rng.choice([-1,1],(n,1))*t
low=np.clip((R[:,1:2]-1540)/120,.35,1);lift=(14+27*rng.random((n,1)))*low*t**.7;tilt=rng.normal(0,.8,(n,2,1))*t*11;grow=.35+.65*t
C=R[:,None]+N[:,None]*(lift+r*.45*np.sin(a*.9))[:,:,None]+A1[:,None]*(grow*r*(np.cos(a)-np.cos(ph))+tilt[:,0])[:,:,None]+A2[:,None]*(grow*r*(np.sin(a)-np.sin(ph))+tilt[:,1])[:,:,None]-np.array([0,1.,0])*(9*t**2)[None,:,None]
tree=cKDTree(V);Vn=normals(V,F);flat=C.reshape(-1,3)
for _ in range(3):
    _,i=tree.query(flat);d=((flat-V[i])*Vn[i]).sum(1);flat+=Vn[i]*np.maximum(0,3-d)[:,None]
C=flat.reshape(C.shape);good=~((C[:,:,2]>58)&(C[:,:,1]<1668)).any(1)&(lum(sample(tex,Q))<.32);C=C[good];Q=Q[good];n=len(C)
P,Fr=ribbons(C,1.9,.45);jit=Q+rng.normal(0,5,Q.shape);cc=sample(tex,jit);bad=(lum(cc)>.32)|(sat(cc)>.13);jit[bad]=Q[bad];tone=np.repeat((.44+.40*rng.random(n)**1.6)[:,None]*np.linspace(.62,1.08,m)[None],2,1).reshape(-1,1)*[1,1,1]
w.strands(P,Fr,np.repeat(jit,2*m,0),tone);w.save()
