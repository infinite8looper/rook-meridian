from figure import *
rng=np.random.default_rng(41);w=Figure('marr','rook',17);hx=float(w.C[0]);w.H=dict(w.H);w.H['cam3']=w.H['cam3']+np.array([0,0,0,0,19.,0])
w.head(x=((1380,1440,1492,1510),(56,56,57,68)),z=((1380,1412,1440,1470,1510),(70,66,56,58,84)),lo=1395,at=(1516,24),eyes=(1.05,.72,.46))
w.clothes();k,ff=w.w.part(['collar']);w.S.add(w.p[k],ff,'jacket',np.full(3,GR),10);k,ff=w.w.part(['stand']);w.S.add(w.p[k],ff,'jacket',np.array([.40,.375,.335]),0);w.done()
c=charts_of(w.w,np.array([hx,8.]));a=list(c[2]);a[5]=528;c[2]=tuple(a);b=list(c[3]);b[5]=528;c[3]=tuple(b);c[10]=(0,1860,1024,184,lambda P:np.array([0,-8.]),1395,1512)
for k in(4,5):a=list(c[k]);a[5]=1040;a[6]=1445;c[k]=tuple(a)
for k in(6,7):a=list(c[k]);a[6]=1110;c[k]=tuple(a)
skin=lambda P,N,c:ss((c[:,0]-c[:,2]-.10)/.08)*ss((lum(c)-.12)/.08)+1e-6
linen=lambda P,N,c:ss((lum(c)-.32)/.07)*ss((.21-sat(c))/.05)*ss((c[:,0]-c[:,2]-.028)/.02)+1e-6 # warmer than the backdrop
fl=lambda im:im.astype(np.float32)/255
low=[lambda s,b=b:(fl(s.w.BP[b]),mask(s.w.BP[b]),s.w.cz[f'body{b}'],.15,[2],lambda P,N,c:ss((720-P[:,1])/40),float(b in(0,3))) for b in(0,2,3,4)]
low+=[lambda s,i=i:(fl(s.w.TP[i]),mask(s.w.TP[i]),s.w.cz[f'torso{i}'],1.,[10],linen,1.) for i in range(4)]+[lambda s,i=i:(fl(s.w.FP[i]),mask(s.w.FP[i]),s.fc[i],2.,[10],linen,1.) for i in range(6)]
tex=w.paint(skin,cloth=linen,charts=c,extra=low,bare=1398,over=.4,collars=lambda P,N,c:ss((.19-sat(c))/.05)+1e-6,hips=None);S=w.S
def clean(x,y,wd,h,good):
    t=tex[y:y+h,x:x+wd];g=good(t.reshape(-1,3)).reshape(h,wd)&w.on[y:y+h,x:x+wd];g=ndimage.binary_erosion(g,iterations=2);near=ndimage.distance_transform_edt(~g,return_distances=False,return_indices=True);q=t[near[0],near[1]];soft=ndimage.gaussian_filter(q,(4,4,0));t[~g]=soft[~g]
clean(1024,900,1024,384,lambda c:(c[:,0]-c[:,2]>.15)&(lum(c)>.22))
# Plain linen from the side of the upper arm dresses the collar and whatever an arm hid.
cm=w.w.cz['torso1'];u,v=int(cm[4]+cm[3]*2),int(cm[5]-cm[3]*1285);cut=w.w.TP[1][v-46:v+46,u-34:u+34].astype(np.float32)/255;cut=cut/ndimage.gaussian_filter(cut,(18,18,0))*np.median(cut.reshape(-1,3),0);cut=cv2.resize(cut,None,fx=2.4,fy=2.4,interpolation=cv2.INTER_CUBIC);cut=np.concatenate([cut,cut[:,::-1]],1);cut=np.concatenate([cut,cut[::-1]],0)
def linen_fill(x,y,wd,h,gain,bad):
    t=tex[y:y+h,x:x+wd];yy,xx=np.mgrid[:h,:wd];k=ndimage.gaussian_filter(ndimage.binary_dilation(bad(t.reshape(-1,3)).reshape(h,wd),iterations=3).astype(np.float32),4)[...,None];k=np.minimum(1,k*1.6);t[:]=t*(1-k)+cut[yy%cut.shape[0],xx%cut.shape[1]]*gain*k
linen_fill(1024,0,1024,900,.94,lambda c:~((lum(c)>.40)&(sat(c)<.17)&(c[:,0]-c[:,2]>.03)));linen_fill(0,1860,1024,184,1.04,lambda c:np.ones(len(c),bool))
# Dense salt and pepper curls stand off the scalp.
V=S.p[:w.NH];F=w.HF;U=S.uv[:w.NH];cen=V[F].mean(1);col=sample(tex,U[F].mean(1));front=np.interp(np.abs(cen[:,0]-hx),[0,30,50,70],[1700,1696,1680,1630])
hair=(cen[:,1]>1538)&(lum(col)<.42)&(sat(col)<.13)&((cen[:,2]<30)|(cen[:,1]>front));hair&=~((cen[:,1]<1585)&(cen[:,2]>-30));hair&=~((np.abs(cen[:,0]-hx)>58)&(cen[:,1]<1632)&(cen[:,1]>1552)&(cen[:,2]>-22))
n=6800;R,N,Q=surface(V,F,U,hair.astype(float),n,rng);m=15;t=np.linspace(0,1,m);up=rng.normal(size=(n,3));A1=np.cross(N,up);A1/=np.linalg.norm(A1,axis=1,keepdims=True);A2=np.cross(N,A1)
r=3.2+3.4*rng.random((n,1));ph=rng.random((n,1))*6.28;a=ph+(1.0+1.0*rng.random((n,1)))*2*np.pi*rng.choice([-1,1],(n,1))*t
high=np.clip((R[:,1:2]-1540)/110,.30,1);lift=(7+15*rng.random((n,1)))*high*t**.7;tilt=rng.normal(0,.7,(n,2,1))*t*8;grow=.4+.6*t
C=R[:,None]+N[:,None]*(lift+r*.45*np.sin(a*.9))[:,:,None]+A1[:,None]*(grow*r*(np.cos(a)-np.cos(ph))+tilt[:,0])[:,:,None]+A2[:,None]*(grow*r*(np.sin(a)-np.sin(ph))+tilt[:,1])[:,:,None]
tree=cKDTree(V);Vn=normals(V,F);flat=C.reshape(-1,3)
for _ in range(3):
    _,i=tree.query(flat);d=((flat-V[i])*Vn[i]).sum(1);flat+=Vn[i]*np.maximum(0,2-d)[:,None]
C=flat.reshape(C.shape);good=~((C[:,:,2]>56)&(C[:,:,1]<1672)).any(1);C,Q,R=C[good],Q[good],R[good];n=len(C)
P,Fr=ribbons(C,1.35,.45);jit=Q+rng.normal(0,5,Q.shape);cc=sample(tex,jit);bad=(lum(cc)>.40)|(sat(cc)>.10);jit[bad]=Q[bad];bad=sat(sample(tex,jit))>.11;jit[bad]=Q[~bad][rng.integers(0,(~bad).sum(),bad.sum())]
grey=(rng.random(n)<np.clip(.10+.35*ss((1660-R[:,1])/50)*ss((R[:,2]+40)/40),0,.5));tone=np.repeat((np.where(grey,.62,.40)+.33*rng.random(n)**1.6)[:,None]*np.linspace(.66,1.08,m)[None],2,1).reshape(-1,1)*[1,1,1]
w.strands(P,Fr,np.repeat(jit,2*m,0),tone)
# The moustache hangs from the upper lip in short, coarse hairs.
lip=w.H['lip'];k=(np.abs(cen[:,0]-hx)<44)&(cen[:,1]>lip[1]+1)&(cen[:,1]<lip[1]+26)&(cen[:,2]>40)&(lum(col)<.22);n=1500;R,N,Q=surface(V,F,U,k.astype(float),n,rng);m=7;t=np.linspace(0,1,m)[None,:,None];sd=np.sign(R[:,:1]-hx)*ss(np.abs(R[:,:1]-hx)/14);D=np.c_[sd*(.55+.3*rng.random((n,1))),-.75+0*sd,.10+0*sd]+rng.normal(0,.14,(n,3))
C=R[:,None]+D[:,None]*(4+5*rng.random((n,1,1)))*t+N[:,None]*(.4+(1.4+1.6*rng.random((n,1,1)))*np.sin(np.pi*.8*t));C[:,:,1]=np.maximum(C[:,:,1],lip[1]+.8)
P,Fr=ribbons(C,.42,.3);w.strands(P,Fr,np.repeat(Q,2*m,0),np.repeat(.42+.4*rng.random(n),2*m)[:,None]*[1,1,1]);w.save()
