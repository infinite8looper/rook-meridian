from fitbody import *
rk,kd=read(A+'rook-17.bin'),read(A+'kade-19.bin');JR,JK=joints(rk['meta']),joints(kd['meta'])
Z=np.load('ward-fit-head.npz');cz=np.load('ward-cams.npz')
W={'right-shoulder':[182,1376,-30],'right-elbow':[244,1122,-24],'right-wrist':[258,868,60],'left-shoulder':[-190,1376,-31],'left-elbow':[-254,1122,-14],'left-wrist':[-262,872,68],
 'right-hip':[100,890,5],'right-knee':[106,505,-12],'right-ankle':[158,128,-40],'left-hip':[-105,890,5],'left-knee':[-104,505,-12],'left-ankle':[-160,128,-40]}
W={k:np.array(v,float) for k,v in W.items()}
parts=[]
def take(c,J,labels,fn,name=None):
    k=np.isin(c['labels'],labels);re=-np.ones(len(k),int);re[k]=np.arange(k.sum());f=re[c['idx'][k[c['idx']].all(1)]]
    parts.append(dict(p=fn(c['p'][k],c['labels'][k]),idx=f,lab=c['labels'][k],src=np.where(k)[0],rgb=c['rgb'][k],who=name))
def armfn(J,scale):
    def f(p,l,at=None):
        r=np.empty_like(p)
        for s,sd in((1,'right'),(-1,'left')):
            m=(p if at is None else at)[:,0]*s>0;r[m]=limb(p[m],J,W,sd,('shoulder','elbow','wrist'),(60,40),scale,None if at is None else at[m])
        return r
    return f
def legfn(p,l):
    r=np.empty_like(p)
    for s,sd in((1,'right'),(-1,'left')):
        m=p[:,0]*s>0;q=limb(p[m],JR,W,sd,('hip','knee','ankle'),(80,50),1.08);r[m]=q
    t=ss((p[:,1]-800)/120)[:,None];c=p.copy();c[:,0]*=1.12;c[:,1]+=16;c[:,2]=c[:,2]*1.12
    mid=ss(1-np.abs(p[:,0])/60)[:,None]*ss((p[:,1]-640)/120)[:,None];t=np.maximum(t,mid);return r*(1-t)+c*t
def torso(p,l):
    # shoulder line, chest and hem, then the outlines take over
    q=p.copy();y=p[:,1];q[:,0]*=np.interp(y,[900,1100,1250,1400,1480],[1.30,1.30,1.22,1.17,1.10]);q[:,2]=(p[:,2]+5)*np.interp(y,[900,1150,1300,1450],[1.28,1.22,1.12,1.1])-5;q[:,1]+=np.interp(y,[880,1000,1200,1400,1500],[24,12,0,-22,-18]);return q
take(kd,JK,['jacket'],torso,'k');take(kd,JK,['sleeve'],armfn(JK,(1.42,1.36,1.16)),'k')
take(rk,JR,['hand','arm'],armfn(JR,(1.0,1.0,1.03)),'r');take(rk,JR,['trousers'],legfn,'r');take(rk,JR,['boots'],legfn,'r')
for q in parts:q['pose']=q['p']*0
q=parts[2];hk=q['src'];rest=np.fromfile('dump/rook-rest.bin',np.float32).reshape(-1,3)[hk]*1000.;b=rk['p'][hk];q['pose']=armfn(JR,(1.,1.,1.03))(rest,None,b)-q['p'];print('pose',np.abs(q['pose']).max(0))
n=0;P,F,L,G=[],[],[],[]
for q in parts:
    P.append(q['p']);F.append(q['idx']+n);L.append(q['lab']);n+=len(q['p'])
P,F,L=map(np.concatenate,(P,F,L));side=np.where(P[:,0]>0,1,2)
G=np.where(np.isin(L,['sleeve','hand','arm']),side,np.where(np.isin(L,['trousers','boots']),np.where(P[:,1]>760,3,3+side),0));G=G.astype(int)
hands=np.isin(L,['hand'])
TP=panels(REF+'torso.png',4,1);BP=panels(REF+'body.png',6,1);views={}
masks,cams,lim={},{},{}
for i in range(4):
    masks[f't{i}']=mask(TP[i]);cams[f't{i}']=cz[f'torso{i}']
    yb=lambda c,i=i:(c[:,1]>cz[f'torso{i}'][5]-cz[f'torso{i}'][3]*1455)&(c[:,1]<cz[f'torso{i}'][5]-cz[f'torso{i}'][3]*905);lim[f't{i}']=yb
for j,b in enumerate((0,2,3,4)):
    masks[f'b{j}']=mask(BP[b]);cams[f'b{j}']=cz[f'body{b}'];lim[f'b{j}']=lambda c,b=b:c[:,1]>cz[f'body{b}'][5]-cz[f'body{b}'][3]*(760 if b in(0,3) else 640)
def sheet(p,name):
    o=[]
    for i in range(4):
        im=TP[i].astype(float)/255;h,w=im.shape[:2];cam=cams[f't{i}'];u,vv,z,(d,f,b)=cam_view(p,F,cam,w,h);m=f>=0;nn=normals(p,F)@H.euler(*cam[:3]).T;r=np.full((h,w,3),.45);col=np.array([[.6,.7,1],[1,.8,.7],[.7,1,.7],[1,1,.6],[.8,.7,.6],[.7,.8,.6]])[np.clip(G[F[f[m]][:,0]],0,5)];r[m]=col*(.2+.75*np.abs(nn[F[f[m]][:,0],2]))[:,None]
        e=ndimage.binary_dilation(m)&~m;im[e]=[0,1,0];o.append(np.concatenate([im,r],0))
    for j,b in enumerate((0,2,3,4)):
        im=BP[b].astype(float)/255;h,w=im.shape[:2];u,vv,z,(d,f,bb)=cam_view(p,F,cams[f'b{j}'],w,h);m=f>=0;e=ndimage.binary_dilation(m)&~m;im[e]=[0,1,0];o.append(np.concatenate([im,np.zeros_like(im)],0))
    cv2.imwrite(name,(np.concatenate(o,1)[:,:,::-1]*255).astype(np.uint8))
print("nan",[(l,int((~np.isfinite(P[L==l])).sum())) for l in np.unique(L)])
sheet(P,"b0.jpg")
Q,rep=grouped(P,F,np.where(hands,-1,G),cams,masks,lim,14,(70,26));print(rep)
Q=relax(P,Q,F,np.zeros(len(P)),30)
sheet(Q,'b1.jpg')
np.savez('ward-fit-body.npz',pose=np.concatenate([q['pose'] for q in parts]),p=Q,idx=F,lab=L,group=G,rgb=np.concatenate([q['rgb'] for q in parts]),src=np.concatenate([q['src'] for q in parts]),who=np.concatenate([[q['who']]*len(q['p']) for q in parts]),J=json.dumps({k:v.tolist() for k,v in W.items()}))
