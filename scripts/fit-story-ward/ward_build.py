import sys,pickle
from build import *
voss = '--voss' in sys.argv
rng=np.random.default_rng(19)
B=np.load('ward-fit-body.npz',allow_pickle=True);Hd=np.load('ward-fit-head.npz',allow_pickle=True);W={k:np.array(v) for k,v in json.loads(str(B['J'])).items()}
def tuck(q):
    # the throat stays inside the collar; only the shirt front shows below it
    y=q[:,1];t=ss((1500-y)/40);lim=np.interp(y,[1400,1440,1500],[60,66,74]);x=np.sign(q[:,0])*np.minimum(np.abs(q[:,0]),lim);z=np.minimum(q[:,2],np.interp(y,[1380,1420,1460,1500],[62,58,56,80]));z=np.maximum(z,np.interp(y,[1400,1500],[-70,-86]))
    r=q.copy();r[:,0]=q[:,0]+(x-q[:,0])*t;r[:,2]=q[:,2]+(z-q[:,2])*t;return r
rk=read(A+'rook-17.bin');cz=np.load('ward-cams.npz');GR=.502
p,f,L=B['p'].copy(),B['idx'],B['lab'].astype(object);inv=weld(p)
def laplace(p,f,mask,n):
    from scipy.sparse import coo_matrix,diags
    inv=weld(p);N=inv.max()+1;e=inv[np.r_[f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]];e=np.r_[e,e[:,::-1]];M=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(N,N)).tocsr();M.data[:]=1
    M=diags(1/np.maximum(np.asarray(M.sum(1)).ravel(),1))@M;q=np.zeros((N,3));q[inv]=p;m=np.zeros(N);m[inv]=mask
    for _ in range(n):q=q+(M@q-q)*(.6*m)[:,None]
    return q[inv]
k=(L=='sleeve')&(p[:,0]<0);wy=W['left-wrist'][1];y=p[k,1];p[k,1]=np.where(y<wy+130,wy+130-(wy+130-y)*(130-46)/(130-y.min()+wy),y);print('cuff',y.min()-wy,p[k,1].min()-wy)
sole=p[L=='boots'][:,1].min();legs=np.isin(L,['trousers','boots'])
def ground(q):q=q.copy();q[...,1]=np.where(q[...,1]<860,860-(860-q[...,1])*860/(860-sole),q[...,1]);return q
p[legs]=ground(p[legs])
for k in W:
    if 'knee' in k or 'ankle' in k:W[k]=ground(W[k][None])[0]
j=L=='jacket';m=j&(np.abs(p[:,0])>70)&(p[:,1]>1330);p=laplace(p,f,np.where(j,ss((np.abs(p[:,0])-62)/30)*ss((p[:,1]-1320)/40),0),45)
def shell(lab,least):
    # retire the source's applied piping and pockets; this coat brings its own in pigment
    global f
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
    inv=weld(p);m=np.isin(L[f[:,0]],lab);e=inv[np.r_[f[m][:,[0,1]],f[m][:,[1,2]]]];N=inv.max()+1;_,q=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(N,N)),False);cnt=np.bincount(q[np.unique(e)],minlength=N);print(lab,np.sort(cnt)[::-1][:12]);ok=cnt[q[inv[f[:,0]]]]>=least;f=f[~m|ok]
shell(['jacket'],4000);shell(['sleeve'],2500)
S=Person();dark=.5
tri=L[f[:,0]]
def sub(lab):
    k=np.isin(L,lab);re=-np.ones(len(L),int);re[k]=np.arange(k.sum());return k,re[f[k[f].all(1)]]
hp,hf,hl=Hd['p'].copy(),Hd['idx'],Hd['lab'].astype(object);hrgb=rk['rgb'][Hd['src']]
if voss:
    from voss import brow, forearms, shirt
    forearms(p,L,W)
    brow(hp,hl)
# head and throat, eyes and mouth
for lab,ch in((['head','neck'],1),):
    k=np.isin(hl,lab);hp=tuck(hp);re=-np.ones(len(hl),int);re[k]=np.arange(k.sum());ff=re[hf[k[hf].all(1)]];ff=ff[hp[k][ff][:,:,1].min(1)>1372];S.add(hp[k],ff,hl[k],np.full(3,GR),ch,src=Hd['src'][k]);HF=ff;NH=len(hp[k])
if voss:
    from voss import study
    study(S,hp,hl,hrgb)
    S.P[0]=hp[k]
for lab in('eye','mouth','mouth-upper','mouth-lower','mouth-tongue'):
    k=hl==lab;re=-np.ones(len(hl),int);re[k]=np.arange(k.sum());c=hrgb[k].copy()
    if lab=='eye' and not voss:
        # hazel iris to the gray blue in the portrait
        lum=c.mean(1);iris=(c[:,0]-c[:,2]>.06)&(lum>.12)&(lum<.62)&(hp[k][:,2]>hp[k][:,2].max()-9);c[iris]=lum[iris,None]*np.array([.86,1.02,1.14])
    S.add(hp[k],re[hf[k[hf].all(1)]],hl[k],c,0,src=Hd['src'][k])
k,ff=sub(['jacket']);S.add(p[k],ff,'jacket',np.full(3,GR),2)
# snug the rib knit round the wrist, as both sheets show
for sd,g_ in(('right',1),('left',-1)):
    k=(L=='sleeve')&(p[:,0]*g_>0);lo_=p[k,1].min();a_=(L=='arm')&(p[:,0]*g_>0)&(np.abs(p[:,1]-lo_-12)<16)
    if a_.sum()<6:a_=np.isin(L,['arm','hand'])&(p[:,0]*g_>0)&(np.abs(p[:,1]-lo_-12)<30)
    c_=(p[a_].min(0)+p[a_].max(0))/2;h_=(p[a_].max(0)-p[a_].min(0))/2;v_=p[k];t_=1-ss((v_[:,1]-lo_-28)/62)
    e_=np.hypot((v_[:,0]-c_[0])/(h_[0]+6),(v_[:,2]-c_[2])/(h_[2]+6));m_=np.maximum(e_,1e-6);want=1+.10*np.tanh((m_-1.1)/.4);f_=1+(np.minimum(want/m_,1)-1)*t_
    print(sd,'cuff',a_.sum(),h_.round(1),np.percentile(e_[v_[:,1]<lo_+25],[5,50,95]).round(2));v_[:,0]=c_[0]+(v_[:,0]-c_[0])*f_;v_[:,2]=c_[2]+(v_[:,2]-c_[2])*f_;p[k]=v_
# the forearm ends just inside the rib knit
q_=(L[f[:,0]]=='arm')&(p[f][:,:,1].max(1)>W['left-wrist'][1]+(175 if voss else 84));f=f[~q_]
for s in(1,-1):
    for lab,ch in((['sleeve'],4),(['hand','arm'],6)):
        k=np.isin(L,lab)&(p[:,0]*s>0);re=-np.ones(len(L),int);re[k]=np.arange(k.sum());ff=re[f[k[f].all(1)]];S.add(p[k],ff,L[k],np.full(3,GR),ch+(s<0),src=np.where(k)[0])
k,ff=sub(['trousers','boots']);pp=p[k];sidec=np.where(pp[:,1]>770,3,np.where(pp[:,0]>0,8,9))
# split triangles that straddle charts
q=[pp];nf=ff.copy();cc=[sidec];ll=[L[k]];n=len(pp);dup={};ps=[]
for t in range(len(ff)):
    c=sidec[ff[t]]
    if (c==c[0]).all():continue
    g=np.bincount(c).argmax()
    for a in range(3):
        if c[a]!=g:
            key=(ff[t,a],g)
            if key not in dup:dup[key]=n;n+=1;q.append(pp[ff[t,a]][None]);cc.append(np.array([g]));ll.append(L[k][ff[t,a]][None] if hasattr(L[k][ff[t,a]],'shape') else np.array([L[k][ff[t,a]]],object));ps.append((ff[t,a],dup[key]))
            nf[t,a]=dup[key]
S.add(np.concatenate(q),nf,np.concatenate(ll),np.full(3,GR),np.concatenate(cc))
# Harness: webbing bridges the hollows of the jacket, steel plates ride on it
J=p[j]
def girdle(x0):
    c=np.array([1235.,-15.]);k=np.abs(J[:,0]-x0)<14;y,z=J[k,1]-c[0],J[k,2]-c[1];a=np.arctan2(y,z);r=np.hypot(y,z);g=np.linspace(-1.0,np.pi+1.0,220);a=np.where(a<-1.6,a+2*np.pi,a)
    R=np.array([r[np.abs(a-x)<.035].max(initial=0) for x in g]);ok=R>0;R=np.interp(g,g[ok],R[ok]);X=np.c_[R*np.cos(g),R*np.sin(g)]
    from scipy.spatial import ConvexHull
    h=X[ConvexHull(X).vertices];ah=np.arctan2(h[:,1],h[:,0]);ah=np.where(ah<-1.6,ah+2*np.pi,ah);o=np.argsort(ah);y1=np.interp(g,ah[o],h[o,0]*0+np.hypot(h[o,0],h[o,1]))
    R2=np.maximum(R,.35*R+.65*np.minimum(y1,R+14));R2=ndimage.gaussian_filter1d(R2,3,mode='nearest');return c[0]+R2*np.sin(g),c[1]+R2*np.cos(g),g
def strap(side):
    # x centre along the strap, front hem to back hem, from the sheets
    xf,xt,xb=(118,124,112) if side>0 else(-124,-130,-118)
    yL,zL,g=girdle(side*(abs(xt)-27));yR,zR,_=girdle(side*(abs(xt)+27));yL=np.minimum(yL,yR+9)
    lo=(yL+yR)/2;front=np.where((g<np.pi/2)&(lo>1088))[0][0];bk=np.where((g>np.pi/2)&(lo>1030))[0][-1]
    a=np.arange(front,bk+1);xc=np.interp(g[a],[g[front],np.pi/2,g[bk]],[xf,xt,xb])
    inner=np.c_[xc-side*27,yL[a],zL[a]];outer=np.c_[xc+side*27,yR[a],zR[a]];mid=(inner+outer)/2;T=np.gradient(mid,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True)
    X=(outer-inner);X/=np.linalg.norm(X,axis=1,keepdims=True);Nn=np.cross(X,T);Nn*=np.sign((Nn*(mid-np.array([0,1235,-15]))).sum(1))[:,None]
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(mid,axis=0),axis=1))];return mid,X,Nn,T,d
def slab(mid,X,Nn,d,s0,s1,w,lift,th,row,bevel=1.6,seg=None,total=1.):
    n=seg or max(3,int((s1-s0)/9));s=np.linspace(s0,s1,n);I=lambda A:np.stack([np.interp(s,d,A[:,k]) for k in range(3)],1)
    m,x,nn=I(mid),I(X),I(Nn);x/=np.linalg.norm(x,axis=1,keepdims=True);nn/=np.linalg.norm(nn,axis=1,keepdims=True)
    prof=[(-w/2,lift),(-w/2,lift+th-bevel),(-w/2+bevel,lift+th),(-w/6,lift+th),(w/6,lift+th),(w/2-bevel,lift+th),(w/2,lift+th-bevel),(w/2,lift)];V,UV=[],[]
    for i in range(n):
        for a,b in prof:V.append(m[i]+x[i]*a+nn[i]*b);UV.append([s[i]/total*1016+4,row+46+a/70*88])
    q=len(prof);Fc=[]
    for i in range(n-1):
        for k in range(q-1):a=i*q+k;Fc+=[[a,a+1,a+q],[a+1,a+q+1,a+q]]
    for i in(0,n-1):
        for k in range(1,q-1):Fc.append([i*q,i*q+k,i*q+k+1] if i else [i*q,i*q+k+1,i*q+k])
    V,Fc=np.array(V),np.array(Fc);c=V[Fc].mean(1);nf=np.cross(V[Fc[:,1]]-V[Fc[:,0]],V[Fc[:,2]]-V[Fc[:,0]]);base=V.reshape(n,q,3)[:,[0,-1]].mean((0,1));k=((nf*(c-V.reshape(n,q,3).mean(1)[np.minimum(np.arange(len(Fc))*n//len(Fc),n-1)])).sum(1)).sum()<0
    return V,(Fc[:,::-1] if k else Fc),np.array(UV)
straps=[];bind=[];bn=0
for si,side in enumerate(() if voss else (1,-1)):
    mid,X,Nn,T,d=strap(side);Ltot=d[-1];row=1856+96*si;top=d[np.argmax(mid[:,1])]
    v,fc,uv=slab(mid,X,Nn,d,0,Ltot,47,-1.0,4.6,row,1.2,total=Ltot);S.add(v,fc,'equipment',np.full(3,GR),10+si,uv);bind.append(np.arange(len(v))//8+bn);bn+=len(v)//8
    # stations read off the front and rear panels, millimetres from the crown of the shoulder
    for a,b,w in((-150,-94,62),(-90,-42,58),(-38,8,58),(12,52,58),(56,104,58),(108,166,62),(-232,-206,54),(-196,-176,56),(-305,-268,54),(232,258,54),(300,336,54)):
        s0,s1=np.clip([top+a,top+b],4,Ltot-4)
        if s1-s0<12:continue
        v,fc,uv=slab(mid,X,Nn,d,s0,s1,w,1.5,6.2 if w>57 else 4.4,row,1.8,total=Ltot);S.add(v,fc,'plate',np.full(3,GR),10+si,uv);bind.append(np.full(len(v),bn));bn+=1
# A plain steel-cased watch on the left wrist
ak=np.isin(L,['arm','hand'])&(p[:,0]<0)&(np.abs(p[:,1]-(W['left-wrist'][1]+27))<9);aw=p[ak];wc=np.r_[(aw.min(0)+aw.max(0))/2];wr=(aw.max(0)-aw.min(0))/2+2.2;print('watch',wc,wr,ak.sum())
g=np.linspace(0,2*np.pi,49)[:-1];prof=[(-10,0),(-11,1.6),(-9.5,2.8),(9.5,2.8),(11,1.6),(10,0)];wv=[];wf=[]
for dy,o in prof:wv.append(np.c_[wc[0]+(wr[0]+o)*np.cos(g),np.full(48,wc[1]+dy),wc[2]+(wr[2]+o)*np.sin(g)])
for a_ in range(5):
    for t in range(48):q0=a_*48+t;q1=a_*48+(t+1)%48;wf+=[[q0,q0+48,q1],[q1,q0+48,q1+48]]
S.add(np.concatenate(wv),np.array(wf),'strap',np.array([.055,.055,.06]),0)
rows=[(0,20.5),(6.5,21),(8.5,19.5),(8.6,17),(7.4,16.6),(7.4,0.)];cv=[];cf=[];tone=[[.16,.16,.17]]*4+[[.03,.032,.035]]*2
for o,r in rows:cv.append(np.c_[np.full(48,wc[0]-wr[0]+3-o),wc[1]+r*np.sin(g),wc[2]+r*np.cos(g)])
for a_ in range(5):
    for t in range(48):q0=a_*48+t;q1=a_*48+(t+1)%48;cf+=[[q0,q1,q0+48],[q1,q1+48,q0+48]]
S.add(np.concatenate(cv),np.array(cf),'watch',np.repeat(np.array(tone),48,0),0)
for ang,l_ in((.5,12),(2.2,9)):
    d=np.array([0,np.sin(ang),np.cos(ang)]);n_=np.array([0,-d[2],d[1]]);x_=wc[0]-wr[0]-4.9;o_=np.array([x_,wc[1],wc[2]]);S.add(np.array([o_-n_*.7,o_+n_*.7,o_+d*l_+n_*.5,o_+d*l_-n_*.5]),np.array([[0,1,2],[0,2,3],[0,2,1],[0,3,2]]),'watch',np.array([.62,.60,.54]),0)
S.done();S.p=S.p.astype(float)
def line(a,b):
    a,b=W[a],W[b]
    return lambda P:np.stack([np.interp(P[:,1],[b[1],a[1]],[b[0],a[0]]),np.interp(P[:,1],[b[1],a[1]],[b[2],a[2]])])
def arm(sd):
    ks=[W[f'{sd}-{k}'] for k in('wrist','elbow','shoulder')];return lambda P:np.stack([np.interp(P[:,1],[k[1] for k in ks],[k[i] for k in ks]) for i in(0,2)])
def leg(sd):
    ks=[W[f'{sd}-{k}'] for k in('ankle','knee','hip')];return lambda P:np.stack([np.interp(P[:,1],[k[1] for k in ks],[k[i] for k in ks]) for i in(0,2)])
hc=np.array([Hd['C'][0],8.])
charts={1:(0,0,1024,900,lambda P:hc,1390,1775),2:(0,900,1024,700,lambda P:np.array([0,-8.]),880,1545),3:(0,1600,1024,256,lambda P:np.array([0,-5.]),735,965),
 4:(1024,0,512,900,arm('right'),850,1500),5:(1536,0,512,900,arm('left'),850,1500),6:(1024,900,512,384,lambda P:np.array([W['right-wrist'][0]-8,P[:,2].mean()]),670,975),7:(1536,900,512,384,lambda P:np.array([W['left-wrist'][0]+8,P[:,2].mean()]),670,975),
 8:(1024,1284,512,764,leg('right'),0,785),9:(1536,1284,512,764,leg('left'),0,785)}
if voss:
    for ch,side in [(6,'right'),(7,'left')]:
        charts[ch]=(*charts[ch][:4],arm(side),670,1060)
S0=len(S.p);unwrap(S,charts)
fl=lambda ps:[x.astype(np.float32)/255 for x in ps];FP,TP,BP=[panels(REF+f'{n}.png',c,r) for n,c,r in(('face',3,2),('torso',4,1),('body',6,1))]
fc={v:Hd[f'cam{v}'].copy() for v in range(6)}
for v in fc:c=Hd['C'];q=H.euler(*fc[v][:3])@c;fc[v][4]+=fc[v][3]*q[0];fc[v][5]+=fc[v][3]*q[1]
V=[]
coll=1452
for i,im in enumerate(fl(FP)):
    V.append((im,mask(FP[i]),fc[i],{0:3.,3:1.}.get(i,1.),[1],None,1.))
    V.append((im,mask(FP[i]),fc[i],1.4 if i in(0,2,3,4) else .0,[2,10,11],lambda P,N,c:ss((P[:,1]-1405)/40),0.))
lum=lambda c:c@np.array([.3,.55,.15]);sat=lambda c:c.max(1)-c.min(1)
skin=lambda P,N,c:ss((c[:,0]-c[:,2]-.10)/.08)*ss((lum(c)-.16-.14*ss((P[:,1]-868)/14))/.08)+1e-6
def cloth(side):
    # steel belongs to the harness and lamplight to the zip, not to the twill
    def f(P,N,c):
        w=1-ss((lum(c)-.36)/.06)*(1-ss((sat(c)-.10)/.05))*(np.abs(P[:,0])>45)
        if voss:w=shirt(P,N,c)
        if side:w=w*np.where(P[:,0]*side>-60,1,0)
        return w+1e-6
    return f
for i,im in enumerate(fl(TP)):
    m=mask(TP[i]);cm=cz[f'torso{i}'];sd={1:1,3:-1}.get(i,0);own=float(i in(0,2))
    half=(lambda P,N,c,sd=sd:np.where(P[:,0]*sd>-60,1,0)) if sd else None
    V.append((im,m,cm,1.,[3,10,11],half,own));V.append((im,m,cm,1.,[2],cloth(sd),own))
    V.append((im,m,cm,9. if sd else 1.,[4,5],cloth(sd),.2 if sd else .1))
    V.append((im,m,cm,1.,[6,7],skin,.5))
    V.append((im,m,cm,.02,[1],lambda P,N,c:ss((1470-P[:,1])/20),0.))
for b in(0,2,3,4):V.append((fl(BP)[b],mask(BP[b]),np.r_[cz[f'body{b}'][:3],cz[f'body{b}'][3],cz[f'body{b}'][4:]],.15,[3,8,9],None,float(b in(0,3))))
if voss:
    # The turnaround was painted without glasses. Exclude the metal from
    # visibility while projecting the skin. Leave shirt fabric to the torso.
    V=[(im,m,cam,prior,chs,flt,fb) for im,m,cam,prior,chs,flt,fb in V if chs!=[2,10,11]]
    tex,on=bake(S,V,2048,4.,solid=S.lab!='spectacles',clear=lambda P,ch:np.zeros(len(P),bool))
else:
    tex,on=bake(S,V,2048,4.,clear=lambda P,ch:(ch==7)&(P[:,1]>866))
# Short crop: tapered hairs along the painted growth, coloured from the scalp beneath them
hv=S.p[:NH];tr=HF;cen=hv[tr].mean(1);uvc=S.uv[:NH][tr].mean(1);col=sample(tex,uvc);lumc=col@[.3,.5,.2];top=ss((cen[:,1]-1640)/50)
sc=(lumc<(.33 if voss else .25))&(cen[:,1]>1585)&~((cen[:,1]<1642)&(cen[:,2]>20))&~((np.abs(cen[:,0])>66)&(cen[:,1]<1625)&(cen[:,2]>-30)&(cen[:,2]<25))
ar=np.linalg.norm(np.cross(hv[tr[:,1]]-hv[tr[:,0]],hv[tr[:,2]]-hv[tr[:,0]]),axis=1)*sc*(.25+top);pick=rng.choice(len(tr),15000,p=ar/ar.sum());ab=rng.random((len(pick),2));fl_=ab.sum(1)>1;ab[fl_]=1-ab[fl_]
a,b,c=[hv[tr[pick,k]] for k in range(3)];root=a+(b-a)*ab[:,:1]+(c-a)*ab[:,1:];ua,ub,uc=[S.uv[:NH][tr[pick,k]] for k in range(3)];ur=ua+(ub-ua)*ab[:,:1]+(uc-ua)*ab[:,1:]
nn=normals(hv,tr);nr=nn[tr[pick]].mean(1);nr/=np.linalg.norm(nr,axis=1,keepdims=True);nr*=np.sign((nr*(root-[Hd['C'][0],1640,-10])).sum(1))[:,None]
tt=top[pick][:,None];crown=np.array([Hd['C'][0]+6,1760,-45.]);grow=root-crown;grow/=np.linalg.norm(grow,axis=1,keepdims=True);grow=grow*(tt)+np.array([0,-1,-.35])*(1-tt)
dr=nr*(.34*tt+.16)+grow*.72+rng.normal(0,.22,(len(root),3));dr/=np.linalg.norm(dr,axis=1,keepdims=True);ln=(2.6+rng.random((len(root),1))*2.6+tt*(4.2+3.4*rng.random((len(root),1))));wd=np.cross(dr,rng.normal(size=dr.shape));wd/=np.linalg.norm(wd,axis=1,keepdims=True);wd*=.42+.26*tt
root=root-nr*.8;mid=root+dr*ln*.55+nr*.4;tip=root+dr*ln+grow*ln*.12;HV=np.stack([root-wd,root+wd,mid+wd*.7,mid-wd*.7,tip],1).reshape(-1,3);n=len(root);q=np.arange(n)[:,None]*5;HI=np.concatenate([q+[0,1,2],q+[0,2,3],q+[3,2,4]]);HU=np.repeat(ur,5,0);shade_=np.repeat(.42+.18*rng.random(n),5)[:,None]*[1,1,1];base=len(S.p)
S.p=np.r_[S.p,HV];S.f=np.r_[S.f,HI+base];S.lab=np.r_[S.lab,np.full(len(HV),'locks',object)];S.rgb=np.r_[S.rgb,shade_];S.uv=np.r_[S.uv,HU];S.chart=np.r_[S.chart,np.full(len(HV),1)];S.src=np.r_[S.src,np.full(len(HV),-1)]
cv2.imwrite('ward-tex.png',(np.clip(tex,0,1)[:,:,::-1]*255).astype(np.uint8))
BD=np.full(len(S.p),-1)
if bind:BD[np.isin(S.lab.astype(str),['equipment','plate'])]=np.concatenate(bind)
pickle.dump(dict(bind=BD,p=S.p,f=S.f,lab=S.lab.astype(str),rgb=S.rgb,uv=S.uv,chart=S.chart,src=S.src,pose=np.zeros_like(B['pose']) if voss else B['pose'],pairs=S.pairs,J=W,fc=fc,C=Hd['C']),open('ward-mesh.pkl','wb'))
print(len(S.p),len(S.f))
o=[textured(S,tex,fc[v],512,512) for v in(0,1,2,3)]+[textured(S,tex,cz['torso0'],543,724)[:512],textured(S,tex,cz['torso1'],543,724)[:512],textured(S,tex,cz['torso2'],543,724)[:512]]
o=[cv2.resize(x,(int(x.shape[1]*512/x.shape[0]),512)) for x in o]
cv2.imwrite('wb.jpg',(np.concatenate([np.concatenate(o[:4],1),np.pad(np.concatenate(o[4:],1),((0,0),(0,2048-sum(x.shape[1] for x in o[4:])),(0,0)))],0)[:,:,::-1]*255).astype(np.uint8))
