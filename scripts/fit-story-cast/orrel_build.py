from figure import *
rng=np.random.default_rng(67);w=Figure('orrel','rook',17);hx=float(w.C[0])
def relax(hp,hl):
    """The skin folds over itself in the middle of the chin and leaves a dark dot. Smooth that spot flat."""
    f=w.H['idx'][np.isin(hl,['head'])[w.H['idx']].all(1)];_,same=np.unique(np.round(hp,2),axis=0,return_inverse=True);same=same.ravel();n=same.max()+1;p=np.zeros((n,3));p[same]=hp;q=same[f]
    r=np.linalg.norm(p-(w.H['lip']+np.array([0,-20,-8])),axis=1);amount=.6*np.clip((17-r)/8,0,1);amount[~np.isin(np.arange(n),q)]=0;spot=q[(r[q]<9).all(1)]
    e=np.unique(np.sort(np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,0]]]),1),axis=0);e=np.concatenate([e,e[:,::-1]]);deg=np.maximum(np.bincount(e[:,0],minlength=n),1)[:,None]
    def folded():
        z=np.cross(p[spot[:,1]]-p[spot[:,0]],p[spot[:,2]]-p[spot[:,0]])[:,2]
        return int(min((z<0).sum(),(z>0).sum()))
    before=folded()
    for _ in range(150):p+=(np.stack([np.bincount(e[:,0],p[e[:,1],k],minlength=n) for k in range(3)],1)/deg-p)*amount[:,None]
    print('chin: folded triangles',before,'to',folded(),'of',len(spot));return p[same]
w.head(skull=relax,x=((1380,1440,1480,1510),(50,52,56,66)),z=((1380,1420,1455,1480,1510),(44,46,54,62,84)),lo=1400,at=(1508,30),eyes=(.95,.70,.50))
w.clothes()
for lab,ch,tone in(('collar',10,GR),('stand',0,.082),('band',0,.082)):k,ff=w.w.part([lab]);w.S.add(w.p[k],ff,'jacket',np.full(3,tone),ch)
w.done()
c=charts_of(w.w,np.array([hx,8.]));a=list(c[2]);a[5]=476;c[2]=tuple(a);b=list(c[3]);b[5]=476;c[3]=tuple(b)
for k in(4,5):a=list(c[k]);a[5]=806;a[6]=1445;c[k]=tuple(a)
c[10]=(0,1860,1024,184,lambda P:np.array([0,-8.]),1396,1536)
skin=lambda P,N,c:ss((c[:,0]-c[:,2]-.07)/.06)*ss((lum(c)-.08)/.05)+1e-6
wool=lambda P,N,c:ss((.15-sat(c))/.05)*ss((.30-lum(c))/.07)+1e-6
fl=lambda im:im.astype(np.float32)/255
low=[lambda s,b=b:(fl(s.w.BP[b]),mask(s.w.BP[b]),s.w.cz[f'body{b}'],.15,[2],lambda P,N,c:ss((690-P[:,1])/40),float(b in(0,3))) for b in(0,2,3,4)]
low+=[lambda s,i=i:(fl(s.w.TP[i]),mask(s.w.TP[i]),s.w.cz[f'torso{i}'],1.,[10],wool,1.) for i in range(4)]+[lambda s,i=i:(fl(s.w.FP[i]),mask(s.w.FP[i]),s.fc[i],2.,[10],wool,1.) for i in range(6)]
tex=w.paint(skin,cloth=wool,charts=c,extra=low,bare=1395,over=.4,collars=lambda P,N,c:ss((.15-sat(c))/.05)*ss((.32-lum(c))/.07)+1e-6);S=w.S
def clean(x,y,wd,h,good):
    t=tex[y:y+h,x:x+wd];g=good(t.reshape(-1,3)).reshape(h,wd)&w.on[y:y+h,x:x+wd];g=ndimage.binary_erosion(g,iterations=2);near=ndimage.distance_transform_edt(~g,return_distances=False,return_indices=True);q=t[near[0],near[1]];soft=ndimage.gaussian_filter(q,(4,4,0));t[~g]=soft[~g]
clean(1024,900,1024,384,lambda c:(c[:,0]-c[:,2]>.07)&(lum(c)>.09))
for x,y,wd,h in((0,900,1024,956),(1024,0,1024,900),(0,1860,1024,184)):clean(x,y,wd,h,lambda c:(lum(c)<.30)&(sat(c)<.13))
# Plain wool from the side of the sleeve covers what the arms and hands hid.
u,v=862,1010;cut=tex[v:v+300,u:u+96].copy();cut=cut/np.maximum(ndimage.gaussian_filter(cut,(24,24,0)),1e-4)*np.median(tex[1100:1300,420:500].reshape(-1,3),0);cut=np.concatenate([cut,cut[:,::-1]],1);cut=np.concatenate([cut,cut[::-1]],0)
hid=np.zeros(tex.shape[:2],np.float32)
for x,y,wd,h in((206,985,146,400),(680,985,146,400),(40,1356,950,156),(1024,838,1024,62)):hid[y:y+h,x:x+wd]=1
hid=ndimage.gaussian_filter(hid,4)[...,None];yy,xx=np.mgrid[:tex.shape[0],:tex.shape[1]];tex[:]=tex*(1-hid)+cut[yy%cut.shape[0],xx%cut.shape[1]]*hid
# Cropped grey hair: short tight curls close to the scalp, white at the temples.
V=S.p[:w.NH];F=w.HF;U=S.uv[:w.NH];cen=V[F].mean(1);col=sample(tex,U[F].mean(1))
line=np.interp(np.abs(cen[:,0]-hx),[0,30,48,62],[1693,1690,1676,1640]);hair=(cen[:,1]>1545)&((sat(col)<.115)|(cen[:,1]>1712)|(cen[:,2]<-60)&(cen[:,1]>1580))&((cen[:,2]<40)|(cen[:,1]>line));hair&=~((cen[:,1]<1602)&(cen[:,2]>-48));hair&=~((np.abs(cen[:,0]-hx)>62)&(cen[:,1]<1640)&(cen[:,1]>1552)&(cen[:,2]>-26));print('hair faces',hair.sum())
n=12000;R,N,Q=surface(V,F,U,hair.astype(float),n,rng);m=9;t=np.linspace(0,1,m);up=rng.normal(size=(n,3));A1=np.cross(N,up);A1/=np.linalg.norm(A1,axis=1,keepdims=True);A2=np.cross(N,A1)
r=1.3+1.5*rng.random((n,1));ph=rng.random((n,1))*6.28;a=ph+(.7+.7*rng.random((n,1)))*2*np.pi*rng.choice([-1,1],(n,1))*t
lift=(2.2+4.2*rng.random((n,1)))*np.clip((R[:,1:2]-1545)/70,.35,1)*t**.8;grow=.5+.5*t
C=R[:,None]+N[:,None]*(lift+.4)[:,:,None]+A1[:,None]*(grow*r*(np.cos(a)-np.cos(ph)))[:,:,None]+A2[:,None]*(grow*r*(np.sin(a)-np.sin(ph)))[:,:,None]
P,Fr=ribbons(C,.8,.5);cc=sample(tex,Q);bad=sat(cc)>.10;good=np.where(~bad)[0];Q[bad]=Q[rng.choice(good,bad.sum())]
tone=np.repeat((.40+.27*rng.random(n))[:,None]*np.linspace(.75,1.12,m)[None],2,1).reshape(-1,1)*[1,1,1]
w.strands(P,Fr,np.repeat(Q,2*m,0),tone);w.save()
