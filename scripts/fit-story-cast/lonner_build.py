from figure import *
rng=np.random.default_rng(41);w=Figure('lonner','rook',17);w.head(x=((1360,1430,1500),(50,58,70)),z=((1360,1420,1452,1480,1505),(46,42,46,62,84)),lo=1392,at=(1500,34))
w.front(['jacket'],y=(1330,1482),inset=8,opening=(34,80));w.front(['jacket'],x=52,y=(1010,1366),inset=6,opening=(40,86),chart=2,label='jacket')
w.clothes();w.band('left',850,8,1.8,[.30,.48,.66],'strap');w.done()
c=charts_of(w.w,np.array([w.C[0],8.]));a=list(c[2]);a[5]=545;c[2]=tuple(a);b=list(c[3]);b[5]=600;c[3]=tuple(b)
skin=lambda P,N,c:ss((c[:,0]-c[:,2]-.10)/.08)*ss((lum(c)-.14)/.08)+1e-6
tex=w.paint(skin,charts=c,bare=0,over=.5);S=w.S
# Uncut hair falls back from the forehead and over the ears.
V=S.p[:w.NH];F=w.HF;U=S.uv[:w.NH];cen=V[F].mean(1);col=sample(tex,U[F].mean(1));hx=w.C[0];front=np.interp(np.abs(cen[:,0]-hx),[0,30,50,70],[1712,1706,1690,1640])
hair=(cen[:,1]>1520)&(lum(col)<.30)&(sat(col)<.17)&~((cen[:,1]<1585)&(cen[:,2]>-30))&((cen[:,2]<40)|(cen[:,1]>front));hair&=~((np.abs(cen[:,0]-hx)>58)&(cen[:,1]<1622)&(cen[:,1]>1545)&(cen[:,2]>-14))
n=3400;R,N,Q=surface(V,F,U,hair.astype(float),n,rng);m=16;t=np.linspace(0,1,m)
top=np.array([hx,1722.,30.]);flow=R-top;flow-=N*(flow*N).sum(1,keepdims=True);flow/=np.linalg.norm(flow,axis=1,keepdims=True)+1e-6;flow=flow+[0,-.35,-.55]*np.ones_like(flow);flow-=N*(flow*N).sum(1,keepdims=True)*.9;flow/=np.linalg.norm(flow,axis=1,keepdims=True)+1e-6
L=(38+34*rng.random((n,1)))*np.where(R[:,1:2]<1570,.55,1);side=np.cross(N,flow);wave=(4.6+4.4*rng.random((n,1)));ph=rng.random((n,1))*6.28;freq=(1.5+.9*rng.random((n,1)))*2*np.pi
out=(5+15*rng.random((n,1)))*np.sin(np.pi*np.minimum(t*.62+.04,.6));drop=-.32*L*t**2
C=R[:,None]+flow[:,None]*(L*t)[:,:,None]+N[:,None]*(out+wave*.6*np.sin(freq*t+ph)*t)[:,:,None]+side[:,None]*(wave*(np.cos(freq*t+ph)-np.cos(ph)))[:,:,None]+np.array([0,1.,0])*drop[:,:,None]
# keep every lock outside the skull and off the face
tree=cKDTree(V);Vn=normals(V,F);flat=C.reshape(-1,3)
for _ in range(3):
    _,i=tree.query(flat);d=((flat-V[i])*Vn[i]).sum(1);flat+=Vn[i]*np.maximum(0,4-d)[:,None]
C=flat.reshape(C.shape);face=(C[:,:,2]>62)&(C[:,:,1]<1668);good=~face.any(1)&(sat(sample(tex,Q))<.17)&(lum(sample(tex,Q))<.34);C=C[good];Q=Q[good];n=len(C)
P,Fr=ribbons(C,1.9,.4);jit=Q+rng.normal(0,5,Q.shape);cc=sample(tex,jit);bad=(lum(cc)>.32)|(sat(cc)>.2);jit[bad]=Q[bad];tone=np.repeat((.44+.52*rng.random(n)**1.6)[:,None]*np.linspace(.8,1.15,m)[None],2,1).reshape(-1,1)*[1,1,1]
w.strands(P,Fr,np.repeat(jit,2*m,0),tone);w.save()
