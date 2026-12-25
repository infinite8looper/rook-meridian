"""Assemble head, clothes, hair and small hardware, then paint one 2048 atlas."""
import pickle
from wear import *
GR=.502
class Figure:
    def __init__(s,who,srcname,rev):
        s.who=who;s.H=np.load(who+'-fit-head.npz',allow_pickle=True);B=pickle.load(open(who+'-body.pkl','rb'));s.p,s.f,s.lab,s.srcs,s.W=B['p'],B['f'],B['lab'],B['src'],B['W'];s.fingers=B['fingers'];s.w=Wardrobe(who,s.W);s.w.p,s.w.f,s.w.lab,s.w.srcs=s.p,s.f,s.lab,s.srcs
        s.rgb=read(A+f'{srcname}-{rev}.bin')['rgb'][s.H['src']];s.C=s.H['C'];s.S=Person()
    def head(s,x=((1400,1440,1500),(60,66,74)),z=((1380,1420,1460,1500),(62,58,56,80)),back=((1400,1500),(-70,-86)),lo=1372,at=(1500,40),eyes=None,skull=None):
        """The throat stays inside the collar; only the shirt front shows below it."""
        H,S=s.H,s.S;hp,hf,hl=H['p'].copy(),H['idx'],H['lab'];y=hp[:,1];t=ss((at[0]-y)/at[1]);X=np.sign(hp[:,0])*np.minimum(np.abs(hp[:,0]),np.interp(y,*x));Z=np.maximum(np.minimum(hp[:,2],np.interp(y,*z)),np.interp(y,*back));hp[:,0]+=(X-hp[:,0])*t;hp[:,2]+=(Z-hp[:,2])*t
        if skull is not None:hp=skull(hp,hl)
        k=np.isin(hl,['head','neck']);re=-np.ones(len(hl),int);re[k]=np.arange(k.sum());ff=re[hf[k[hf].all(1)]];ff=ff[hp[k][ff][:,:,1].min(1)>lo];S.add(hp[k],ff,hl[k],np.full(3,GR),1,src=H['src'][k]);s.HF=ff;s.NH=int(k.sum())
        # the teeth stay just behind the corners when a smile pulls the lips back
        k=np.isin(hl,['mouth-upper','mouth-lower','mouth-tongue']);u=hp[k,0]-s.C[0];hp[k,0]=s.C[0]+u*(1-.06*ss((np.abs(u)-10)/16))
        # a dark lining closes the head behind them
        g=np.linspace(-34,34,25);v=np.linspace(-20,17,12);a=np.abs(g);d=np.where(a<27,-52+28*(a/27)**2,-24-(a-27)*1.3);V=np.array([H['lip']+[x,y,z] for y in v for x,z in zip(g,d)]);n=len(g);F=np.array([t for i in range(len(v)-1) for j in range(n-1) for q in [i*n+j] for t in ([q,q+1,q+n],[q+1,q+n+1,q+n])])
        S.add(V,F,'mouth',np.array([.030,.012,.012]),0,src=np.full(len(V),H['src'][np.where(hl=='mouth')[0][0]]))
        for lab in('eye','mouth','mouth-upper','mouth-lower','mouth-tongue'):
            k=hl==lab;re=-np.ones(len(hl),int);re[k]=np.arange(k.sum());c=s.rgb[k].copy()
            if lab=='eye' and eyes is not None:l=c.mean(1);iris=(c[:,0]-c[:,2]>.06)&(l>.12)&(l<.62)&(hp[k][:,2]>hp[k][:,2].max()-9);c[iris]=l[iris,None]*np.array(eyes)
            c=c*(.84 if lab=='eye' else 1);S.add(hp[k],re[hf[k[hf].all(1)]],hl[k],c,0,src=H['src'][k])
    def front(s,labels,x=78,y=(1372,1482),inset=7,opening=(18,62),chart=1,label='shirt'):
        """The shirt and chest seen through an open collar, laid just inside the coat."""
        c=s.p[np.isin(s.lab,labels)];ys=np.arange(y[0],y[1]+1,5.);xs=np.linspace(-x,x,33);zc=[]
        for v in ys:
            k=(np.abs(c[:,1]-v)<9)&(np.abs(c[:,0])>opening[0])&(np.abs(c[:,0])<opening[1])&(c[:,2]>0);zc.append(np.percentile(c[k,2],60) if k.sum()>4 else np.nan)
        zc=np.array(zc);ok=np.isfinite(zc);zc=ndimage.gaussian_filter1d(np.interp(ys,ys[ok],zc[ok]),2.5)-inset;hx=float(s.C[0]);V=np.array([[hx+a,v,z-a*a*.0042] for v,z in zip(ys,zc) for a in xs]);n=len(xs);F=[]
        for i in range(len(ys)-1):
            for j in range(n-1):a=i*n+j;F+=[[a,a+1,a+n],[a+1,a+n+1,a+n]]
        F=np.array(F);nz=np.cross(V[F[0,1]]-V[F[0,0]],V[F[0,2]]-V[F[0,0]])[2];s.S.add(V,F if nz>0 else F[:,::-1],label,np.full(3,GR),chart)
    def clothes(s):
        S=s.S;k,ff=s.w.part(['jacket']);S.add(s.p[k],ff,'jacket',np.full(3,GR),2)
        for g in(1,-1):
            for lab,ch in((['sleeve'],4),(['hand','arm'],6)):
                k,ff=s.w.part(lab,lambda p:p[:,0]*g>0);S.add(s.p[k],ff,s.lab[k],np.full(3,GR),ch+(g<0),src=np.where(k)[0])
        split_legs(s.w,S,GR)
    def band(s,sd,y,half,thick,tone,label='strap'):
        g=1 if sd=='right' else -1;ak=np.isin(s.lab,['arm','hand','sleeve'])&(s.p[:,0]*g>0)&(np.abs(s.p[:,1]-y)<9);aw=s.p[ak];c=(aw.min(0)+aw.max(0))/2;r=(aw.max(0)-aw.min(0))/2+1.2;a=np.linspace(0,2*np.pi,49)[:-1];prof=[(-half+1,0),(-half,thick*.6),(-half+1.5,thick),(half-1.5,thick),(half,thick*.6),(half-1,0)];V=[np.c_[c[0]+(r[0]+o)*np.cos(a),np.full(48,y+d),c[2]+(r[2]+o)*np.sin(a)] for d,o in prof];F=[]
        for i in range(5):
            for t in range(48):q0=i*48+t;q1=i*48+(t+1)%48;F+=[[q0,q0+48,q1],[q1,q0+48,q1+48]]
        s.S.add(np.concatenate(V),np.array(F),label,np.array(tone),0);return c,r
    def watch(s,sd,y):
        c,r=s.band(sd,y,10,2.8,[.055,.055,.06]);g=np.linspace(0,2*np.pi,49)[:-1];d=1 if sd=='right' else -1;rows=[(0,19),(6,19.5),(8,18),(8.1,16),(7,15.6),(7,0.)];V=[np.c_[np.full(48,c[0]+d*(r[0]-1+o)),y+q*np.sin(g),c[2]+q*np.cos(g)] for o,q in rows];F=[];tone=[[.40,.38,.33]]*4+[[.03,.032,.035]]*2
        for i in range(5):
            for t in range(48):q0=i*48+t;q1=i*48+(t+1)%48;q=[[q0,q1,q0+48],[q1,q1+48,q0+48]];F+=q if d<0 else [x[::-1] for x in q]
        s.S.add(np.concatenate(V),np.array(F),'watch',np.repeat(np.array(tone),48,0),0)
    def done(s):s.S.done();s.S.p=s.S.p.astype(float)
    def paint(s,skin,cloth=None,hands=None,extra=(),charts=None,clear=None,bare=1425,over=.3,collars=None,gaps=False,hips=None,face=None):
        S,cz=s.S,s.w.cz;unwrap(S,charts or charts_of(s.w,np.array([s.C[0],8.])),over=over);fl=lambda ps:[x.astype(np.float32)/255 for x in ps];fc={v:s.H[f'cam{v}'].copy() for v in range(6)}
        for v in fc:q=H.euler(*fc[v][:3])@s.C;fc[v][4]+=fc[v][3]*q[0];fc[v][5]+=fc[v][3]*q[1]
        s.fc=fc;V=[]
        def shown(im):
            # cloth unlike the backdrop: the gap between a hand and the coat is not part of him
            m=mask(im)
            if gaps:q=im.astype(float);bg=np.median(q[:40,:40].reshape(-1,3),0);m=m&~ndimage.binary_opening(np.abs(q-bg).max(2)<22,iterations=3)
            return m
        for i,im in enumerate(fl(s.w.FP)):
            m=shown(s.w.FP[i]);V.append((im,m,fc[i],{0:3.,3:1.}.get(i,1.),[1],face and (lambda P,N,c,i=i:face(i,P,N,c)),1.));V.append((im,m,fc[i],1.4 if i in(0,2,3,4) else .0,[2],lambda P,N,c:ss((P[:,1]-1405)/40)*(1 if collars is None else collars(P,N,c)),0.))
        for i,im in enumerate(fl(s.w.TP)):
            m=shown(s.w.TP[i]);cm=cz[f'torso{i}'];sd={1:1,3:-1}.get(i,0);own=float(i in(0,2));collar=lambda P,c:np.where(P[:,1]>bare,ss((.20-sat(c))/.07)+1e-5,1);half=lambda P,N,c,sd=sd:(np.where(P[:,0]*sd>-60,1,0) if sd else 1)*collar(P,c);seat=(lambda P,N,c,half=half:half(P,N,c)*hips(P,N,c)) if hips else half;V+=[(im,m,cm,1.,[3],seat,own),(im,m,cm,1.,[2],half,own),(im,m,cm,9. if sd else 1.,[4,5],cloth,.2 if sd else .1),(im,m,cm,1.,[6,7],hands or skin,.5),(im,m,cm,.02,[1],lambda P,N,c:ss((1470-P[:,1])/20),0.)]
        for b in(0,2,3,4):V.append((fl(s.w.BP)[b],shown(s.w.BP[b]),cz[f'body{b}'],.15,[3,8,9],None,float(b in(0,3))))
        s.tex,s.on=bake(S,V+[e(s) for e in extra],2048,4.,clear=clear or (lambda P,ch:np.zeros(len(P),bool)));return s.tex
    def strands(s,V,F,U,shade):
        S=s.S;b=len(S.p);S.p=np.r_[S.p,V];S.f=np.r_[S.f,F+b];S.lab=np.r_[S.lab,np.full(len(V),'locks',object)];S.rgb=np.r_[S.rgb,shade];S.uv=np.r_[S.uv,U];S.chart=np.r_[S.chart,np.full(len(V),1)];S.src=np.r_[S.src,np.full(len(V),-1)]
    def save(s,**meta):
        cv2.imwrite(s.who+'-tex.png',(np.clip(s.tex,0,1)[:,:,::-1]*255).astype(np.uint8));S=s.S
        pickle.dump(dict(p=S.p,f=S.f,lab=S.lab.astype(str),rgb=S.rgb,uv=S.uv,chart=S.chart,src=S.src,pose=s.p*0,pairs=S.pairs,J=s.W,fc=s.fc,C=s.C,lip=s.H['lip'],**{'meta':{'hands':{k:(v/1000).round(5).tolist() for k,v in s.fingers.items()}}},**meta),open(s.who+'-mesh.pkl','wb'));cz=s.w.cz
        preview(S,s.tex,[s.fc[v] for v in(0,1,2,3)],s.who+'-face.jpg');h,w=s.w.TP[0].shape[:2];cv2.imwrite(s.who+'-dress.jpg',(np.concatenate([np.concatenate([textured(S,s.tex,cz[f'torso{i}'],w,h) for i in range(4)],1),np.concatenate([x.astype(float)/255 for x in s.w.TP],1)],0)[:,:,::-1]*255).astype(np.uint8));print(len(S.p),len(S.f))
def surface(V,F,U,score,n,rng):
    ar=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1)*score;i=rng.choice(len(F),n,p=ar/ar.sum());ab=rng.random((n,2));o=ab.sum(1)>1;ab[o]=1-ab[o];a,b,c=[V[F[i,k]] for k in range(3)];ua,ub,uc=[U[F[i,k]] for k in range(3)]
    N=normals(V,F)[F[i]].mean(1);N/=np.linalg.norm(N,axis=1,keepdims=True);return a+(b-a)*ab[:,:1]+(c-a)*ab[:,1:],N,ua+(ub-ua)*ab[:,:1]+(uc-ua)*ab[:,1:]
def ribbons(C,width,taper=.25):
    """Closed-topology-free strips along n centre lines C (n,m,3); no strand shares a vertex with another."""
    n,m=C.shape[:2];T=np.gradient(C,axis=1);T/=np.linalg.norm(T,axis=2,keepdims=True)+1e-9;mid=C.mean(1,keepdims=True);O=C-mid;X=np.cross(T,O);X/=np.linalg.norm(X,axis=2,keepdims=True)+1e-9;w=width*(1-(1-taper)*np.linspace(0,1,m)**2)[None,:,None]
    V=np.stack([C-X*w,C+X*w],2).reshape(-1,3);q=np.arange(m-1)[:,None]*2;f=np.concatenate([q+[0,1,2],q+[1,3,2]]);return V,(np.arange(n)[:,None,None]*2*m+f[None]).reshape(-1,3)
