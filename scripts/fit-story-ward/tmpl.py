import sys,numpy as np,cv2
from cast import *;from lm import *
W=REPO+'assets/cast/'
VIEWS=[0,40,90,180,-90,-40]
def template(role,rev,out):
    c=read(W+f'{role}-{rev}.bin');L=c['labels'];keep=np.isin(L,['head','neck','eye','ear','hair','locks','wisps','skin','eyes','brows','cap','body','shirt','liner'])
    f=c['idx'][keep[c['idx']].all(1)];d=detector();sc=2.1;S=1024;J=joints(c['meta']);cy=J['face-13'][1]+25
    pts={}
    for yaw in(0,25,-25,40,-40,60,-60):
        img,(dep,fa,b)=shade(c['p'],f,c['rgb'],yaw,sc,(S/2,S/2+cy*sc),S,S)
        im=(img*255).astype(np.uint8);r=detect(d,im);cv2.imwrite(f'{out}-{yaw}.png',im[:,:,::-1])
        if r is None:print(yaw,'none');continue
        # lift pixels to the surface, only where the point faces the camera
        nfree=0
        for k,(x,y,_) in enumerate(r):
            xi,yi=int(round(x)),int(round(y))
            if not(0<=xi<S and 0<=yi<S) or fa[yi,xi]<0:continue
            t=f[fa[yi,xi]];B,C=b[yi,xi];P=c['p'][t[0]]*(1-B-C)+c['p'][t[1]]*B+c['p'][t[2]]*C
            nn=np.cross(c['p'][t[1]]-c['p'][t[0]],c['p'][t[2]]-c['p'][t[0]]);nn/=np.linalg.norm(nn)+1e-9
            w=abs((rot(yaw)@nn)[2])
            if w>.35:pts.setdefault(k,[]).append((w**2,P));nfree+=1
        print(yaw,nfree)
    lm=np.full((478,3),np.nan)
    for k,v in pts.items():
        w=np.array([a for a,_ in v]);P=np.array([q for _,q in v]);m=np.median(P,0);ok=np.linalg.norm(P-m,axis=1)<8
        lm[k]=(P[ok]*w[ok,None]).sum(0)/w[ok].sum() if ok.any() else m
    np.save(out+'-lm.npy',lm);print(role,np.isfinite(lm[:,0]).sum(),lm[[1,13,152,33,263,10]].round(1).tolist(),[J[k].tolist() for k in('face-1','face-13','face-152','face-33','face-263') if k in J])
template('rook',17,'rook');template('kade',19,'kade')
