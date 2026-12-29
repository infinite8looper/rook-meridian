"""Shared steps for a story character: pose source garments on the sheet's joints,
pull them to the painted outlines and paint them from the registered panels."""
from build import *
_mask=mask
def mask(im):
    # gray cloth can match the backdrop, which leaves holes inside a figure
    m=_mask(im).astype(bool);b=30;q=np.pad(m,((b,0),(b,b)));q=np.pad(q,((0,b),(0,0)),mode='edge');q=ndimage.binary_closing(q,iterations=12);return m|ndimage.binary_fill_holes(q)[b:-b,b:-b]
class Wardrobe:
    def __init__(s,who,W,views=(0,1,2,3)):
        s.who=who;s.W={k:np.array(v,float) for k,v in W.items()};s.parts=[];s.cz=np.load(who+'-cams.npz');s.src={}
        s.TP,s.BP,s.FP=panels(REF+'torso.png',4,1),panels(REF+'body.png',6,1),panels(REF+'face.png',3,2)
    def source(s,role,rev):
        if role not in s.src:c=read(A+f'{role}-{rev}.bin');s.src[role]=(c,joints(c['meta']))
        return s.src[role]
    def take(s,src,labels,fn,name=None,keep=None):
        c,J=src;k=np.isin(c['labels'],labels)
        if keep is not None:k&=keep(c['p'])
        re=-np.ones(len(k),int);re[k]=np.arange(k.sum());f=re[c['idx'][k[c['idx']].all(1)]]
        lab=c['labels'][k].astype(object) if name is None else np.full(k.sum(),name,object);s.parts.append(dict(p=fn(c['p'][k],J),idx=f,lab=lab,src=np.where(k)[0]))
        if 'hand' in labels:
            # finger joints follow the hand, so the game can close it round a rail or a sheet of paper
            s.fingers={sd:fn(np.array([J[f'{sd}-hand-{i}'] for i in range(21)]),J) for sd in('left','right')}
    def add(s,p,f,lab):s.parts.append(dict(p=np.asarray(p,float),idx=np.asarray(f,int),lab=np.full(len(p),lab,object),src=np.full(len(p),-1)))
    def arm(s,scale,width=(60,40)):
        def f(p,J):
            r=np.empty_like(p)
            for g,sd in((1,'right'),(-1,'left')):m=(p[:,0]>=0)==(g>0);r[m]=limb(p[m],J,s.W,sd,('shoulder','elbow','wrist'),width,scale)
            return r
        return f
    def leg(s,scale,hip=(800,120)):
        def f(p,J):
            r=np.empty_like(p)
            for g,sd in((1,'right'),(-1,'left')):m=(p[:,0]>=0)==(g>0);r[m]=limb(p[m],J,s.W,sd,('hip','knee','ankle'),(80,50),scale)
            t=ss((p[:,1]-hip[0])/hip[1])[:,None];dy=s.W['right-hip'][1]-J['right-hip'][1];c=p.copy();c[:,[0,2]]*=scale;c[:,1]+=dy
            mid=ss(1-np.abs(p[:,0])/60)[:,None]*ss((p[:,1]-640)/120)[:,None];t=np.maximum(t,mid);return r*(1-t)+c*t
        return f
    def axis(s,sd,y):
        ks=[s.W[f'{sd}-{k}'] for k in('wrist','elbow','shoulder')];d=ks[0]-ks[1]
        if True:ks=[ks[0]+d]+ks
        return np.stack([np.interp(y,[k[1] for k in ks],[k[i] for k in ks]) for i in(0,2)],1)
    def shorten(s,p,cuff,keep,flare=1.):
        """Push a sleeve up the arm so it ends at cuff; its cross-section follows the arm there."""
        q=p.copy()
        for g,sd in((1,'right'),(-1,'left')):
            m=(p[:,0]>=0)==(g>0);y=p[m,1];lo=y.min();n=np.where(y<keep,keep-(keep-y)*(keep-cuff)/(keep-lo),y);r=p[m][:,[0,2]]-s.axis(sd,y);t=ss((keep-n)/(keep-cuff))[:,None]
            r=r*(1+(flare-1)*t);a=s.axis(sd,n);q[m,0]=a[:,0]+r[:,0];q[m,2]=a[:,1]+r[:,1];q[m,1]=n
        return q
    def forearm(s,upper,grow=1.3,rings=14,n=36):
        """A bare forearm lofted from the top of the hand model to under the cuff."""
        i=[k for k,q in enumerate(s.parts) if 'hand' in set(q['lab'])][0];h=s.parts[i]['p']
        for g,sd in((1,'right'),(-1,'left')):
            hand_top=h[h[:,0]*g>0][:,1].max()-12;m=(h[:,0]*g>0)&(np.abs(h[:,1]-hand_top)<9);b=h[m][:,[0,2]];c=(b.min(0)+b.max(0))/2;a=np.arctan2(b[:,1]-c[1],b[:,0]-c[0]);r=np.hypot(*(b-c).T);th=np.linspace(-np.pi,np.pi,n,endpoint=False)
            R=np.array([r[np.abs((a-t+np.pi)%(2*np.pi)-np.pi)<.22].mean() if (np.abs((a-t+np.pi)%(2*np.pi)-np.pi)<.22).any() else np.nan for t in th]);ok=np.isfinite(R);R=np.interp(th,th[ok],R[ok],period=2*np.pi);R=ndimage.gaussian_filter1d(R,1.5,mode='wrap')
            ys=np.linspace(hand_top-6,upper,rings);ax=s.axis(sd,ys)-s.axis(sd,np.array([hand_top-6.]));V=[];F=[]
            for j,y in enumerate(ys):
                t=j/(rings-1);k=(1+(grow-1)*ss(t*1.1))*(1-.22*ss((t-.72)/.28));rr=R*k*(1-t)+R.mean()*k*t;V.append(np.c_[c[0]+ax[j,0]+rr*np.cos(th),np.full(n,y),c[1]+ax[j,1]+rr*np.sin(th)])
            for j in range(rings-1):
                for q in range(n):a0=j*n+q;a1=j*n+(q+1)%n;F+=[[a0,a0+n,a1],[a1,a0+n,a1+n]]
            s.add(np.concatenate(V),F,'arm')
    def roll(s,cuff,height=52,thick=5.,n=48):
        """A turned-back cuff: a closed band round the sleeve end."""
        i=[k for k,q in enumerate(s.parts) if 'sleeve' in set(q['lab'])][0];h=s.parts[i]['p']
        for g,sd in((1,'right'),(-1,'left')):
            V=[];F=[];prof=[(-2,-7),(-3,0),(0,thick),(height*.5,thick+2),(height-4,thick),(height,0),(height-3,-4)];th=np.linspace(-np.pi,np.pi,n,endpoint=False);rad=[]
            low=max(cuff,h[h[:,0]*g>0][:,1].min()+6)
            for y in np.linspace(low,max(low,cuff+height),4):
                m=(h[:,0]*g>0)&(np.abs(h[:,1]-y)<10);c=s.axis(sd,np.array([y]))[0];b=h[m][:,[0,2]]-c;a=np.arctan2(b[:,1],b[:,0]);r=np.hypot(*b.T);R=np.array([np.percentile(r[np.abs((a-t+np.pi)%(2*np.pi)-np.pi)<.2],85) if (np.abs((a-t+np.pi)%(2*np.pi)-np.pi)<.2).any() else np.nan for t in th]);ok=np.isfinite(R);rad.append(ndimage.gaussian_filter1d(np.interp(th,th[ok],R[ok],period=2*np.pi),2,mode='wrap'))
            R=np.mean(rad,0)
            for dy,o in prof:
                c=s.axis(sd,np.array([cuff+dy]))[0];V.append(np.c_[c[0]+(R+o)*np.cos(th),np.full(n,cuff+dy),c[1]+(R+o)*np.sin(th)])
            for j in range(len(prof)-1):
                for q in range(n):a0=j*n+q;a1=j*n+(q+1)%n;F+=[[a0,a0+n,a1],[a1,a0+n,a1+n]]
            s.add(np.concatenate(V),F,'sleeve')
    def gather(s):
        n=0;P,F,L,S=[],[],[],[]
        for q in s.parts:P.append(q['p']);F.append(q['idx']+n);L.append(q['lab']);S.append(q['src']);n+=len(q['p'])
        s.p,s.f,s.lab,s.srcs=map(np.concatenate,(P,F,L,S))
    def fit(s,hold=('hand',),lo=905,hi=1455,iters=14,sig=(70,26),smooth=30,body=(0,2,3,4),low=(760,640),face=None):
        p,L=s.p,s.lab;side=np.where(p[:,0]>0,1,2);G=np.where(np.isin(L,['sleeve','hand','arm']),side,np.where(np.isin(L,['trousers','boots']),np.where(p[:,1]>760,3,3+side),0));G[np.isin(L,hold)]=-1
        masks,cams,lim={},{},{}
        for i in range(4):cm=s.cz[f'torso{i}'];masks[f't{i}']=mask(s.TP[i]);cams[f't{i}']=cm;lim[f't{i}']=lambda c,cm=cm,lo=(face or lo) if i in(0,2) else lo:(c[:,1]>cm[5]-cm[3]*hi)&(c[:,1]<cm[5]-cm[3]*lo)
        for b in body:cm=s.cz[f'body{b}'];masks[f'b{b}']=mask(s.BP[b]);cams[f'b{b}']=cm;lim[f'b{b}']=lambda c,cm=cm,b=b:c[:,1]>cm[5]-cm[3]*low[0 if b in(0,3) else 1]
        s.masks,s.cams,s.group=masks,cams,G;s.sheet('0');q,rep=grouped(p,s.f,G,cams,masks,lim,iters,sig);print('outline residual px',rep);s.p=relax(p,q,s.f,np.zeros(len(p)),smooth);s.sheet('1')
    def sheet(s,name):
        o=[]
        for k,cam in s.cams.items():
            im=(s.TP[int(k[1])] if k[0]=='t' else s.BP[int(k[1])]).astype(float)/255;h,w=im.shape[:2];u,vv,z,(d,f,b)=cam_view(s.p,s.f,cam,w,h);m=f>=0;t=s.f[f[m]][:,0];nn=normals(s.p,s.f)@H.euler(*cam[:3]).T;r=np.full((h,w,3),.45);col=np.array([[.6,.7,1],[1,.8,.7],[.7,1,.7],[1,1,.6],[.8,.7,.6],[.7,.8,.6],[.9,.6,.5]])[s.group[t]];r[m]=col*(.2+.75*np.abs(nn[t,2]))[:,None]
            e=ndimage.binary_dilation(m)&~m;im[e]=[0,1,0];o.append(np.concatenate([im,r],0))
        tall=max(len(q) for q in o);o=[np.pad(q,((0,tall-len(q)),(0,0),(0,0))) for q in o]
        cv2.imwrite(f'{s.who}-body{name}.jpg',(np.concatenate(o,1)[:,:,::-1]*255).astype(np.uint8))
    def ground(s,top=860):
        """Stand the sheet's soles on the floor; the boots keep their height."""
        legs=np.isin(s.lab,['trousers','boots']);sole=s.p[s.lab=='boots'][:,1].min();g=lambda y:np.where(y<top,top-(top-y)*top/(top-sole),y);s.p[legs,1]=g(s.p[legs,1])
        for k in s.W:
            if 'knee' in k or 'ankle' in k:s.W[k][1]=g(np.array([s.W[k][1]]))[0]
        s.sole=sole;s.top=top
    def part(s,labels,sel=None):
        k=np.isin(s.lab,labels)
        if sel is not None:k&=sel(s.p)
        re=-np.ones(len(k),int);re[k]=np.arange(k.sum());return k,re[s.f[k[s.f].all(1)]]
def charts_of(s,hc):
    W=s.W
    def arm(sd):ks=[W[f'{sd}-{k}'] for k in('wrist','elbow','shoulder')];return lambda P:np.stack([np.interp(P[:,1],[k[1] for k in ks],[k[i] for k in ks]) for i in(0,2)])
    def leg(sd):ks=[W[f'{sd}-{k}'] for k in('ankle','knee','hip')];return lambda P:np.stack([np.interp(P[:,1],[k[1] for k in ks],[k[i] for k in ks]) for i in(0,2)])
    wr=lambda sd,o:lambda P:np.array([W[sd+'-wrist'][0]+o,P[:,2].mean()])
    return {1:(0,0,1024,900,lambda P:hc,1370,1775),2:(0,900,1024,700,lambda P:np.array([0,-8.]),880,1545),3:(0,1600,1024,256,lambda P:np.array([0,-5.]),735,1005),
     4:(1024,0,512,900,arm('right'),850,1500),5:(1536,0,512,900,arm('left'),850,1500),6:(1024,900,512,384,wr('right',-8),670,1140),7:(1536,900,512,384,wr('left',8),670,1140),
     8:(1024,1284,512,764,leg('right'),0,785),9:(1536,1284,512,764,leg('left'),0,785)}
def split_legs(s,S,GR,cut=770):
    k,ff=s.part(['trousers','boots']);pp=s.p[k];c0=np.where(pp[:,1]>cut,3,np.where(pp[:,0]>0,8,9));q=[pp];nf=ff.copy();cc=[c0];lab=s.lab[k];ll=[lab];n=len(pp);dup={}
    for t in range(len(ff)):
        c=c0[ff[t]]
        if (c==c[0]).all():continue
        g=np.bincount(c).argmax()
        for a in range(3):
            if c[a]!=g:
                key=(ff[t,a],g)
                if key not in dup:dup[key]=n;n+=1;q.append(pp[ff[t,a]][None]);cc.append(np.array([g]));ll.append(np.array([lab[ff[t,a]]],object))
                nf[t,a]=dup[key]
    S.add(np.concatenate(q),nf,np.concatenate(ll),np.full(3,GR),np.concatenate(cc))
lum=lambda c:c@np.array([.3,.55,.15]);sat=lambda c:c.max(1)-c.min(1)
def preview(S,tex,cams,name,size=(512,512),extra=()):
    o=[textured(S,tex,c,*size) for c in cams]+[cv2.resize(textured(S,tex,c,w,h),(int(w*size[1]/h),size[1])) for c,w,h in extra]
    cv2.imwrite(name,(np.concatenate(o,1)[:,:,::-1]*255).astype(np.uint8))
