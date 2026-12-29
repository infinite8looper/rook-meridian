"""Bend a fitted source head to a person's portrait sheet.
usage: story_head.py WHO SOURCE REVISION [reach px] [covered]"""
import sys
from fithead import *
from fitbody import relax
who,srcname,rev=sys.argv[1:4];reach=float(sys.argv[4]) if len(sys.argv)>4 else 30
Z=np.load(who+'-head.npz');X,C,T=Z['X'],Z['C'],Z['T'];cams={int(k[3:]):Z[k].copy() for k in Z.files if k.startswith('cam')}
mid=np.mean([X[33][0]+X[263][0],X[234][0]+X[454][0]])/2;print('midline moved',round(-mid-C[0],2));C=C.copy();C[0]=-mid # the head sits square over the shoulders
c=read(REPO+f'assets/cast/{srcname}-{rev}.bin');L=c['labels']
part=np.isin(L,['head','neck','skin','eye','eyes','mouth','mouth-upper','mouth-lower','mouth-tongue'])
use=np.where(part)[0];re=-np.ones(len(L),int);re[use]=np.arange(len(use));F=c['idx'][part[c['idx']].all(1)];F=re[F];p=c['p'][use].copy();lab=L[use].astype(object);lab[lab=='eyes']='eye';lab[lab=='skin']='head'
ids=[i for i in range(468) if np.isfinite(T[i,0])];d=(X-(T-C))[ids]
ids=np.array(ids)
if srcname=='nell' and who!='witness':
    # A loose curl over Nell's cheek catches a few template landmarks. Drop any that disagree with their neighbours.
    _,nb=cKDTree(T[ids]).query(T[ids],k=13);off=np.linalg.norm(d-np.median(d[nb[:,1:]],1),axis=1);print('stray landmarks',ids[off>6].tolist());ids=ids[off<=6];d=d[off<=6]
ids=ids[np.linalg.norm(d,axis=1)<30];src=T[ids];dst=(X+C)[ids]
rbf=RBFInterpolator(src,dst-src,kernel='thin_plate_spline',smoothing=60)
near,_=cKDTree(src).query(p);t=np.exp(-(np.maximum(near-12,0)/30)**2)[:,None];p0=p.copy();p=p+t*rbf(p)
for s in(1,-1):
    # A globe follows the lids it sits behind.
    m=(lab=='eye')&(p0[:,0]*s>0);lids=[33,133,159,145] if T[33][0]*s>0 else [263,362,386,374];lids=[i for i in lids if np.isfinite(T[i,0])];p[m]=p0[m]+(X[lids]+C-T[lids]).mean(0)-[0,0,.6]
# Teeth and tongue move as one piece, set just behind the lips they sit in.
m=np.char.startswith(lab.astype(str),'mouth');p[m]=p0[m]+rbf(T[13][None])[0]-[0,0,2.5]
M=p-C;P=panels(REF+'face.png',3,2);masks={i:mask(im) for i,im in enumerate(P)}
s=np.mean([cams[v][3] for v in(0,1,5) if v in cams])
def place(v,yaw):
    cam=np.array([np.radians(yaw),0,0,s,256.,cams[0][5]]);cc,_=contour(masks[v]);y=cams[0][5]-s*X[1][1];b=cc[np.abs(cc[:,1]-y)<14]
    tip=b[:,0].max() if yaw<0 else b[:,0].min();q=X[1]@H.euler(*cam[:3]).T;cam[4]=tip+s*q[0];return cam
cams[2]=place(2,-90);cams[4]=place(4,90);cams[3]=np.array([np.pi,0,0,s,512-cams[0][4]+10,cams[0][5]])
chin=cams[0][5]-s*X[152][1]
lim={0:lambda c:c[:,1]<chin-6,1:lambda c:c[:,1]<chin-6,5:lambda c:c[:,1]<chin-6,3:lambda c:c[:,1]<chin-35,2:lambda c:(c[:,1]<chin-20)|((c[:,1]<chin+20)&(c[:,0]>330)),4:lambda c:(c[:,1]<chin-20)|((c[:,1]<chin+20)&(c[:,0]<180))}
covered=len(sys.argv)>5 # a cap or loose hair, modelled on its own, hides the skull's outline
hold0=(lab=='eye')|np.char.startswith(lab.astype(str),'mouth')
mv=np.where(hold0,0.,1.)*np.clip((M[:,1]-(X[152][1]-60))/45,0,1)
# The landmarks already place the face. Outlines only finish the skull and nape around it.
mv*=np.clip((near-10)/26,0,1)
Q,rep=(M,{}) if covered else silhouettes(M,F,mv,cams,masks,lim,iters=22,maxpx=reach,free=(2,3,4))
print('residual px',{k:round(v,2) for k,v in rep.items()});[print(v,np.degrees(cams[v][:3]).round(1),cams[v][3:].round(1)) for v in sorted(cams)]
gd,_=cKDTree(X[[33,133,159,145,263,362,386,374,13,14,61,291,1,98,327]]).query(M);Q=Q if covered else relax(p0-C,Q,F,np.where(hold0,1,np.clip((26-gd)/12,0,1)),60)
np.savez(who+'-fit-head.npz',p=Q+C,idx=F,lab=lab.astype(str),src=use,C=C,X=X,lip=X[13]+C,**{f'cam{v}':cams[v] for v in cams})
o=[]
for v in range(6):
    u,vv,z,(dep,f,b)=cam_view(Q,F,cams[v],512,512);g=P[v].copy().astype(float)/255;n=normals(Q,F)@H.euler(*cams[v][:3]).T;m=f>=0;t=F[f[m]];col=.25+.7*np.abs(n[t[:,0],2]);r=np.full((512,512,3),.45);r[m]=col[:,None]*[1,.9,.8]
    e=ndimage.binary_dilation(m)&~m;g[e]=[0,1,0];o.append(np.concatenate([g,r],0))
cv2.imwrite(who+'-head.jpg',(np.concatenate(o,1)[:,:,::-1]*255).astype(np.uint8))
