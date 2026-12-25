from figure import *
rng=np.random.default_rng(23);w=Figure('witness','nell',latest('nell'));w.head(x=((1380,1440,1500),(46,52,62)),z=((1380,1430,1455,1480,1505),(42,40,44,62,84)),lo=1396,at=(1500,34))
w.front(['jacket']);w.clothes();w.watch('left',906);w.done()
skin=lambda P,N,c:ss((c[:,0]-c[:,2]-.12)/.08)*ss((lum(c)-.14)/.08)+1e-6
tex=w.paint(skin);S=w.S
# Coils grow from everywhere the portrait paints hair, each its own strip.
V=S.p[:w.NH];F=w.HF;U=S.uv[:w.NH];cen=V[F].mean(1);col=sample(tex,U[F].mean(1));hair=(sat(col)<.16+.10*lum(col))&(cen[:,1]>1520);hair&=~((cen[:,2]>62)&(cen[:,1]<1668));hair&=~((np.abs(cen[:,0])>58)&(cen[:,1]<1628)&(cen[:,1]>1560)&(cen[:,2]>-8)&(cen[:,2]<40))
hair&=~((cen[:,1]<1606)&(cen[:,2]>-6))
n=3000;R,N,Q=surface(V,F,U,hair.astype(float),n,rng);m=11;up=rng.normal(size=(n,3));A1=np.cross(N,up);A1/=np.linalg.norm(A1,axis=1,keepdims=True);A2=np.cross(N,A1);t=np.linspace(0,1,m);r=(4.8+4.4*rng.random((n,1)));ph=rng.random((n,1))*6.28;turn=(1.1+.7*rng.random((n,1)))*2*np.pi*rng.choice([-1,1],(n,1));a=ph+turn*t;rise=(6+8*rng.random((n,1)))*t**.8-2;tilt=rng.normal(0,.45,(n,2,1))*t*9
C=R[:,None]+N[:,None]*rise[:,:,None]+A1[:,None]*(r*np.cos(a)-r*np.cos(ph)+tilt[:,0])[:,:,None]+A2[:,None]*(r*np.sin(a)-r*np.sin(ph)+tilt[:,1])[:,:,None]
good=sat(sample(tex,Q))<.2;C=C[good];Q=Q[good];n=len(C);P,Fr=ribbons(C,1.8,.5);jit=Q+rng.normal(0,4,Q.shape);c=sample(tex,jit);bad=sat(c)>.2;jit[bad]=Q[bad];tone=np.repeat((.46+.40*rng.random(n))[:,None]*np.linspace(.72,1.12,m)[None],2,1).reshape(-1,1)*[1,1,1]
w.strands(P,Fr,np.repeat(jit,2*m,0),tone);w.save()
