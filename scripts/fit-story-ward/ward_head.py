from fithead import *
who='ward';Z=np.load('ward-head.npz');X,C,T=Z['X'],Z['C'],Z['T'];cams={int(k[3:]):Z[k].copy() for k in Z.files if k.startswith('cam')}
c=read(REPO+'assets/cast/rook-17.bin');L=c['labels']
part=np.isin(L,['head','neck','eye','mouth','mouth-upper','mouth-lower','mouth-tongue'])
use=np.where(part)[0];re=-np.ones(len(L),int);re[use]=np.arange(len(use));F=c['idx'][part[c['idx']].all(1)];F=re[F];p=c['p'][use].copy();lab=L[use]
# landmark warp; iris and far lateral points are left out
ids=[i for i in range(468) if np.isfinite(T[i,0])];d=(X-(T-C))[ids]
med=np.median(np.linalg.norm(d,axis=1));keep=np.linalg.norm(d,axis=1)<30;ids=np.array(ids)[keep];src=T[ids];dst=(X+C)[ids]
rbf=RBFInterpolator(src,dst-src,kernel='thin_plate_spline',smoothing=60,neighbors=None)
aff=np.linalg.lstsq(np.c_[src,np.ones(len(src))],dst-src,rcond=None)[0]
near,_=cKDTree(src).query(p);t=np.exp(-(np.maximum(near-12,0)/30)**2)[:,None]
sim=(dst.mean(0)-src.mean(0));p0=p.copy();p=p+t*rbf(p)+(1-t)*sim*0
eyes=[]
for s in(1,-1):
    m=(lab=='eye')&(p0[:,0]*s>0);ce=p0[m].mean(0);n=RBFInterpolator(src,dst-src,kernel='thin_plate_spline',smoothing=60)(ce[None])[0];p[m]=p0[m]+n
M=np.array([p-C])[0] # work about C
masks={i:mask(im) for i,im in enumerate(panels(REF+'face.png',3,2))}
s=np.mean([cams[0][3],cams[1][3],cams[5][3]])
def place(v,yaw):
    cam=np.array([np.radians(yaw),0,0,s,256.,cams[0][5]]);cc,_=contour(masks[v]);y=cams[0][5]-s*X[1][1];b=cc[np.abs(cc[:,1]-y)<14]
    tip=b[:,0].max() if yaw<0 else b[:,0].min();q=X[1]@H.euler(*cam[:3]).T;cam[4]=tip+s*q[0];return cam
cams[2]=place(2,-90);cams[4]=place(4,90);cams[3]=np.array([np.pi,0,0,s,512-cams[0][4]+10,cams[0][5]])
chin=cams[0][5]-s*X[152][1]
lim={0:lambda c:c[:,1]<chin-6,1:lambda c:c[:,1]<chin-6,5:lambda c:c[:,1]<chin-6,3:lambda c:c[:,1]<chin-35,2:lambda c:(c[:,1]<chin-20)|((c[:,1]<chin+20)&(c[:,0]>330)),4:lambda c:(c[:,1]<chin-20)|((c[:,1]<chin+20)&(c[:,0]<180))}
mv=np.ones(len(p));mv[lab=='eye']=0;mv[np.char.startswith(lab.astype(str),'mouth')]=0
neckfade=np.clip((M[:,1]-(X[152][1]-60))/45,0,1);mv*=neckfade
Q,rep=silhouettes(M,F,mv,cams,masks,lim,iters=16,free=(2,3,4))
print('residual px',rep);[print(v,np.degrees(cams[v][:3]).round(1),cams[v][3:].round(1)) for v in sorted(cams)]
from fitbody import relax
lid=np.isin(lab,['eye'])|np.char.startswith(lab.astype(str),'mouth')
gd,_=cKDTree(X[[33,133,159,145,263,362,386,374,13,14,61,291,1,98,327]]).query(M);hold=np.where(lid,1,np.clip((26-gd)/12,0,1))
Q=relax(p0-C,Q,F,hold,60)
np.savez('ward-fit-head.npz',p=Q+C,idx=F,lab=lab,src=use,C=C,**{f'cam{v}':cams[v] for v in cams})
ims=panels(REF+'face.png',3,2);o=[]
for v in range(6):
    u,vv,z,(dep,f,b)=cam_view(Q,F,cams[v],512,512);g=ims[v].copy().astype(float)/255;n=normals(Q,F)@H.euler(*cams[v][:3]).T;m=f>=0;t=F[f[m]];col=.25+.7*np.abs(n[t[:,0],2]);r=np.full((512,512,3),.45);r[m]=col[:,None]*[1,.9,.8]
    e=ndimage.binary_dilation(m)&~m;g[e]=[0,1,0];o.append(np.concatenate([g,r],0))
cv2.imwrite('fh.jpg',(np.concatenate(o,1)[:,:,::-1]*255).astype(np.uint8))
