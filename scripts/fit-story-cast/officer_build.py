from figure import *
rng=np.random.default_rng(59);w=Figure('officer','rook',17);BAND=1652;hx=float(w.C[0])
w.head(x=((1420,1470,1520),(54,58,70)),z=((1420,1470,1500,1525),(52,52,60,84)),back=((1420,1525),(-64,-80)),lo=1452,at=(1520,30))
# The patrol cap: a straight band, a soft flat crown and a short stiff brim.
hp=w.H['p'];k=(np.abs(hp[:,1]-BAND)<8)&np.isin(w.H['lab'],['head']);b=hp[k][:,[0,2]];c=(b.min(0)+b.max(0))/2;n=72;th=np.linspace(-np.pi,np.pi,n,endpoint=False);a=np.arctan2(b[:,1]-c[1],b[:,0]-c[0]);r=np.hypot(*(b-c).T);R=np.array([np.percentile(r[np.abs((a-q+np.pi)%(2*np.pi)-np.pi)<.16],90) for q in th]);R=ndimage.gaussian_filter1d(R,2,mode='wrap')
rows=[(-5,2),(-6,7),(0,8.5),(30,9),(34,7.5),(37,9.5),(60,9),(72,5),(79,-6),(82,-26),(83,-50),(83.5,-400)];V=[];F=[]
for dy,o in rows:rr=np.maximum(R+o,.5);V.append(np.c_[c[0]+rr*np.cos(th),BAND+dy+.05*(rr*np.sin(th))*(dy>40)*.6,c[1]+rr*np.sin(th)])
for i in range(len(rows)-1):
    for q in range(n):a0=i*n+q;a1=i*n+(q+1)%n;F+=[[a0,a0+n,a1],[a1,a0+n,a1+n]]
w.S.add(np.concatenate(V),np.array(F),'cap',np.full(3,GR),10)
f=np.linspace(np.radians(18),np.radians(162),40);RF=np.interp(f,th,R)+7;V=[];F=[];cols=9
for top in(1.6,-1.6):
    for i in range(cols):
        t=i/(cols-1);reach=58*np.sin((f-f[0])/(f[-1]-f[0])*np.pi)**.55*t;V.append(np.c_[c[0]+(RF+reach)*np.cos(f),BAND-2+top-20*t*t*np.sin(f)-7*np.cos(f)**2*t,c[1]+(RF+reach)*np.sin(f)])
m=len(f)
for s0 in(0,cols):
    for i in range(cols-1):
        for q in range(m-1):a0=(s0+i)*m+q;t0=[[a0,a0+m,a0+1],[a0+1,a0+m,a0+m+1]];F+=[x[::-1] for x in t0] if s0==0 else t0
for q in range(m-1):a0=(cols-1)*m+q;a1=(2*cols-1)*m+q;F+=[[a0,a0+1,a1],[a0+1,a1+1,a1]]
w.S.add(np.concatenate(V),np.array(F),'cap',np.array([.10,.10,.112]),0)
w.clothes();w.done()
ch=charts_of(w.w,np.array([hx,8.]));a=list(ch[1]);a[3]=660;ch[1]=tuple(a);ch[10]=(0,660,1024,240,lambda P:np.array([hx,c[1]]),1640,1742)
fc={v:w.H[f'cam{v}'].copy() for v in range(6)}
for v in fc:q=H.euler(*fc[v][:3])@w.C;fc[v][4]+=fc[v][3]*q[0];fc[v][5]+=fc[v][3]*q[1]
extra=[lambda s,i=i:(s.w.FP[i].astype(np.float32)/255,mask(s.w.FP[i]),fc[i],1.,[10],None,0.) for i in range(6)]
hands=lambda P,N,c:ss((.30-lum(c))/.10)+1e-6
tex=w.paint(None,hands=hands,extra=extra,charts=ch,gaps=True);S=w.S
# Short dark hair below the band, combed down and back.
V=S.p[:w.NH];F=w.HF;U=S.uv[:w.NH];cen=V[F].mean(1);col=sample(tex,U[F].mean(1));hair=(cen[:,1]<BAND+4)&(cen[:,1]>1530)&(lum(col)<.17)&(cen[:,2]<34)&~((np.abs(cen[:,0]-hx)>66)&(cen[:,1]<1640)&(cen[:,2]>-26))
n=2600;R0,N,Q=surface(V,F,U,hair.astype(float),n,rng);dark=lum(sample(tex,Q))<.15;R0,N,Q=R0[dark],N[dark],Q[dark];n=len(Q);m=5;t=np.linspace(0,1,m);flow=np.array([0,-1.,-.25])*np.ones_like(N)+rng.normal(0,.16,N.shape);flow-=N*(flow*N).sum(1,keepdims=True);flow/=np.linalg.norm(flow,axis=1,keepdims=True)+1e-6;L=12+9*rng.random((n,1))
C=R0[:,None]+flow[:,None]*(L*t)[:,:,None]+N[:,None]*(1.2+2.6*np.sin(np.pi*.6*t)*rng.random((n,1)))[:,:,None]
P,Fr=ribbons(C,.8,.4);tone=np.repeat((.42+.3*rng.random(n))[:,None]*np.ones(m)[None],2,1).reshape(-1,1)*[1,1,1];w.strands(P,Fr,np.repeat(Q,2*m,0),tone);w.save()
