from figure import *
rng=np.random.default_rng(71);w=Figure('petra','nell',latest('nell'));hx=float(w.C[0])
def cheeks(p,lab):
    # A loose curl on the source head left dents beside the mouth. Let the skin there settle flat.
    from scipy.sparse import coo_matrix
    F=w.H['idx'];n=len(p);e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);e=np.r_[e,e[:,::-1]];A=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)).tocsr();A.data[:]=1;d=np.maximum(np.asarray(A.sum(1)).ravel(),1)
    x=np.abs(p[:,0]-w.C[0]);k=(ss((x-34)/8)*ss((p[:,1]-1532)/12)*ss((1606-p[:,1])/12)*ss((p[:,2]-6)/12)*np.isin(lab,['head','skin']))[:,None];q=p.copy()
    for _ in range(400):q+=k*.6*(A@q/d[:,None]-q)
    print('cheeks settled',np.abs(q-p).max().round(1),'mm');return q
w.head(skull=cheeks,x=((1400,1450,1480,1510),(46,48,54,60)),z=((1395,1430,1470,1510),(66,60,56,78)),back=((1400,1500),(-44,-52)),lo=1395,at=(1508,30),eyes=(.80,.58,.42))
w.front(['band'],x=50,y=(1385,1472),inset=13,label='neck') # her throat, below where the source head stops
w.clothes()
for lab,ch,tone in(('collar',10,GR),('stand',0,.075),('band',2,GR)):k,ff=w.w.part([lab]);w.S.add(w.p[k],ff,'jacket',np.full(3,tone),ch)
w.done()
c=charts_of(w.w,np.array([hx,8.]));a=list(c[2]);a[5]=493;c[2]=tuple(a);b=list(c[3]);b[5]=493;c[3]=tuple(b)
for k in(4,5):a=list(c[k]);a[5]=860;a[6]=1445;c[k]=tuple(a)
c[10]=(0,1860,1024,184,lambda P:np.array([0,-8.]),1380,1536)
skin=lambda P,N,c:ss((c[:,0]-c[:,2]-.07)/.06)*ss((lum(c)-.08)/.05)+1e-6
wool=lambda P,N,c:ss((.13-sat(c))/.04)*ss((.50-lum(c))/.05)+1e-6 # the scarf is paler than the coat
fl=lambda im:im.astype(np.float32)/255
low=[lambda s,b=b:(fl(s.w.BP[b]),mask(s.w.BP[b]),s.w.cz[f'body{b}'],.15,[2],lambda P,N,c:ss((690-P[:,1])/40),float(b in(0,3))) for b in(0,2,3,4)]
low+=[lambda s,i=i:(fl(s.w.TP[i]),mask(s.w.TP[i]),s.w.cz[f'torso{i}'],1.,[10],wool,1.) for i in range(4)]+[lambda s,i=i:(fl(s.w.FP[i]),mask(s.w.FP[i]),s.fc[i],2.,[10],wool,1.) for i in range(6)]
def face(i,P,N,c):
    # The profiles own the temples and the back of the cheeks, where loose hair crosses the other views.
    far=ss((np.abs(P[:,0]-w.C[0])-32)/14);z=P[:,2]
    if i==0:return 1-.92*far
    if i in(1,5):return 1-.96*far*ss((50-z)/22)*(z>-20)
    return 1-.9*ss((z-52)/14) if i in(2,4) else np.ones(len(P))
tex=w.paint(skin,cloth=wool,gaps=True,face=face,charts=c,extra=low,bare=1395,over=.4,collars=lambda P,N,c:ss((.15-sat(c))/.05)*ss((.54-lum(c))/.05)+1e-6);S=w.S
def clean(x,y,wd,h,good):
    t=tex[y:y+h,x:x+wd];g=good(t.reshape(-1,3)).reshape(h,wd)&w.on[y:y+h,x:x+wd];g=ndimage.binary_erosion(g,iterations=2);near=ndimage.distance_transform_edt(~g,return_distances=False,return_indices=True);q=t[near[0],near[1]];soft=ndimage.gaussian_filter(q,(4,4,0));t[~g]=soft[~g]
clean(1024,900,1024,384,lambda c:(c[:,0]-c[:,2]>.07)&(lum(c)>.09))
for x,y,wd,h in((0,900,1024,956),(1024,0,1024,900),(0,1860,1024,184)):clean(x,y,wd,h,lambda c:(lum(c)<.52)&(sat(c)<.15))
# Plain wool from the side of the sleeve covers what the arms and hands hid.
cut=cv2.resize(tex[400:660,1345:1441],(48,114),interpolation=cv2.INTER_AREA);cut=cut/np.maximum(ndimage.gaussian_filter(cut,(24,24,0)),1e-4)*np.median(tex[1100:1300,420:500].reshape(-1,3),0);cut=np.concatenate([cut,cut[:,::-1]],1);cut=np.concatenate([cut,cut[::-1]],0)
hid=np.zeros(tex.shape[:2],np.float32)
for x,y,wd,h in((206,985,146,470),(680,985,146,470),(1024,832,1024,68)):hid[y:y+h,x:x+wd]=1
hid=ndimage.gaussian_filter(hid,4)[...,None];yy,xx=np.mgrid[:tex.shape[0],:tex.shape[1]];tex[:]=tex*(1-hid)+cut[yy%cut.shape[0],xx%cut.shape[1]]*hid
# Thick silver and dark curls: a soft core over the skull, full behind and at
# the sides, under thousands of loose ringlets.
V=S.p[:w.NH].copy();F=w.HF;U=S.uv[:w.NH].copy();cen=V[F].mean(1);col=sample(tex,U[F].mean(1));ax=np.abs(cen[:,0]-hx)
line=np.interp(ax,[0,30,50,64],[1690,1686,1664,1624]);hair=(cen[:,1]>line)|(cen[:,2]<-14)&(cen[:,1]>1552)|(cen[:,2]<24)&(cen[:,1]>1618)
hair&=~((ax>60)&(cen[:,1]<1612)&(cen[:,2]>-30));print('hair faces',hair.sum())
def full(P):
    """How far the hair stands off the scalp, read from the sheet's outline."""
    back=ss((8-P[:,2])/70);side=ss((np.abs(P[:,0]-hx)-34)/30);brow=ss((P[:,2]-40)/30);t=9+37*back*ss((P[:,1]-1540)/30)*(1-.62*ss((P[:,1]-1660)/60))+9*side*(1-.6*brow)*(1-back)+3*brow;return t
nn=normals(V,F);a,b=S.pairs[(S.pairs<w.NH).all(1)].T;q=nn[a]+nn[b];nn[a]=nn[b]=q/np.maximum(np.linalg.norm(q,axis=1,keepdims=True),1e-9);near=np.where(hair[:,None],F,-1);use=np.unique(near[near>=0]);re=-np.ones(len(V),int);re[use]=np.arange(len(use));rim=np.zeros(len(V));cnt=np.bincount(F[~hair].ravel(),minlength=len(V))>0
dist,_=cKDTree(V[cnt&np.isin(np.arange(len(V)),use)]).query(V[use]);soft=ss(dist/26);core=V[use]+nn[use]*(full(V[use])*.62*soft+.6)[:,None];tone_=sample(tex,U[use]);rear=lambda P:(np.abs(P[:,0]-hx)<5)&(P[:,2]<0);ok=(sat(tone_)<.10)&(lum(tone_)<.36)&~rear(V[use]);uc=U[use].copy();uc[~ok]=uc[ok][cKDTree(V[use][ok]).query(V[use][~ok])[1]];CF=re[F[hair]];wide=np.ptp(uc[CF][:,:,0],1)>300 # faces over the rear seam would sample the whole width of the atlas
one=uc[CF[wide][:,:1]].repeat(3,1).reshape(-1,2);extra=core[CF[wide]].reshape(-1,3);CF=np.r_[CF[~wide],np.arange(len(extra)).reshape(-1,3)+len(core)];core=np.r_[core,extra];w.strands(core,CF,np.r_[uc,one],np.full((len(core),1),.34)*[1,1,1])
n,k,m=2100,4,17;R,N,Q=surface(V,F,U,hair.astype(float),n,rng);N=nn[cKDTree(V).query(R)[1]];t=np.linspace(0,1,m);d,_=cKDTree(V[cnt]).query(R);edge=ss((d+5)/28)
up=rng.normal(size=(n,3));A1=np.cross(N,up);A1/=np.linalg.norm(A1,axis=1,keepdims=True);A2=np.cross(N,A1);T=full(R)*(.25+.75*edge);deep=rng.random(n)**.5
cc=sample(tex,Q);bad=(sat(cc)>.10)|rear(R);Q[bad]=Q[~bad][cKDTree(R[~bad]).query(R[bad]+rng.normal(0,4,(bad.sum(),3)))[1]]
# Four hairs wind together round each ringlet's own axis, which leans out of the scalp.
r=(4.6+3.*rng.random(n))*(.55+.45*edge);ph=rng.random(n)*6.28;turn=(1.1+.7*rng.random(n))*2*np.pi*rng.choice([-1,1],n);run=12+9*rng.random(n);lift=rng.uniform(.25,.8,n);C=[];tone=[]
for j in range(k):
    a=(ph+j*.42)[:,None]+turn[:,None]*t;rr=(r*(1+.16*(((j*7)%4)-1.5)))[:,None]*(1-.35*t);along=(run+1.4*(j-1.5))[:,None]*(t-.5)+2.1*(j-1.5)
    C.append(R[:,None]+N[:,None]*((T*deep)[:,None]+lift[:,None]*along+.9*rr*np.sin(a)+2.)[:,:,None]+A1[:,None]*(rr*np.cos(a))[:,:,None]+A2[:,None]*((1-.5*lift)[:,None]*along)[:,:,None])
    tone.append((.26+.40*deep+.10*rng.random(n))[:,None]*(1+.42*np.sin(a)))
C=np.concatenate(C);tone=np.concatenate(tone);d0,near=cKDTree(V).query(C.reshape(-1,3));off=((C.reshape(-1,3)-V[near])*nn[near]).sum(1);top=full(V[near])+4;C=(C.reshape(-1,3)+nn[near]*(np.maximum(.8-off,0)-.8*np.maximum(off-top,0))[:,None]).reshape(n*k,m,3)
P,Fr=ribbons(C,.85,.5);Q=np.tile(Q,(k,1));cap=np.minimum(1,.50/np.maximum(lum(sample(tex,Q)),.05))
w.strands(P,Fr,np.repeat(Q,2*m,0),np.repeat(tone,2,1).reshape(-1,1)*np.repeat(cap,2*m)[:,None]*[1,1,1])
# Small gold drops hang from her ears.
def ball(at,rad):
    a=np.linspace(0,2*np.pi,17);b=np.linspace(0,np.pi,11);V=np.array([[np.sin(q)*np.cos(t),np.cos(q),np.sin(q)*np.sin(t)] for q in b for t in a])*rad+at;f=np.array([t for i in range(10) for j in range(16) for q in [i*17+j] for t in ([q,q+1,q+17],[q+1,q+18,q+17])]);return V,f
def metal(V,f,rgb):S.f=np.r_[S.f,f+len(S.p)];S.p=np.r_[S.p,V];S.lab=np.r_[S.lab,np.full(len(V),'locks',object)];S.rgb=np.r_[S.rgb,np.broadcast_to(rgb,(len(V),3))];S.uv=np.r_[S.uv,np.full((len(V),2),-1.)];S.chart=np.r_[S.chart,np.zeros(len(V),int)];S.src=np.r_[S.src,np.full(len(V),-1)]
for g in(1,-1):
    k=np.where((V[:,0]-hx)*g>0)[0];low=k[(V[k,2]>-20)&(V[k,2]<34)&(V[k,1]>1548)&(V[k,1]<1580)];e=low[np.argmax((V[low,0]-hx)*g)];at=V[e]+[g*1.5,-3,0]
    # The sheet's own earring is painted out of the skin behind.
    k=np.linalg.norm(V-(at-[0,18,0]),axis=1)<22;x0,y0=(U[k].min(0)-6).astype(int);x1,y1=(U[k].max(0)+6).astype(int);b=tex[y0:y1,x0:x1];g8=(np.clip(b,0,1)*255).astype(np.uint8);gold=ndimage.binary_dilation(lum(b)>np.median(lum(b.reshape(-1,3)))+.07,iterations=3);tex[y0:y1,x0:x1]=cv2.inpaint(g8,gold.astype(np.uint8),5,cv2.INPAINT_TELEA)/255.
    for off,rad in((0,2.6),(-7,1.8),(-17,(4.,7.4,4.))):metal(*ball(at+[g*.6,off,0],np.array(rad)),[.46,.33,.17])
# The delegation's red fan is pinned to her left lapel.
k=np.isin(S.chart,[2,10])&(np.hypot(S.p[:,0]+96,S.p[:,1]-1382)<26)&(S.p[:,2]>20);q=S.p[k];q=q[q[:,2]>np.median(q[:,2])];a,b,c0=np.linalg.lstsq(np.c_[q[:,:2],np.ones(len(q))],q[:,2],rcond=None)[0];up=(q[:,2]-q[:,:2]@[a,b]-c0).max()
def fan(r,lift,rgb,drop=0.):
    t=np.linspace(0,np.pi,25);x=np.r_[0,r*np.cos(t)]-96;y=np.r_[0,r*np.sin(t)]+1374-drop;V=np.c_[x,y,a*x+b*y+c0+up+lift];f=np.array([[0,i,i+1] for i in range(1,25)]);metal(np.r_[V,V-[0,0,2.5]],np.r_[f,f[:,::-1]+26,[[i,i+26,i+1] for i in range(1,25)],[[i+1,i+26,i+27] for i in range(1,25)]],rgb)
fan(17,1.2,[.58,.53,.44],1.8);fan(14.5,2.,[.42,.12,.09])
for t in(np.pi*.3,np.pi*.5,np.pi*.7):
    d=np.array([np.cos(t),np.sin(t)]);e=np.array([-d[1],d[0]])*.55;x=np.array([e,-e,d*14.5-e,d*14.5+e])+[-96,1374];metal(np.c_[x,x@[a,b]+c0+up+2.6],np.array([[0,1,2],[0,2,3]]),[.58,.53,.44])
w.save()
