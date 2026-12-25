"""Assemble a fitted person, unwrap the parts and bake pigment from the registered sheets."""
from fitbody import *
@njit(cache=True)
def uvraster(uv,idx,w,h,rad):
    top=np.full((h,w),-1e18);face=np.full((h,w),-1,np.int64);bar=np.zeros((h,w,2),np.float32)
    for t in range(len(idx)):
        a,b,c=idx[t];x0,y0=uv[a];x1,y1=uv[b];x2,y2=uv[c];d=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(d)<1e-9:continue
        l=max(0,int(np.floor(min(x0,x1,x2)-.6)));r=min(w-1,int(np.ceil(max(x0,x1,x2)+.6)));lo=max(0,int(np.floor(min(y0,y1,y2)-.6)));hi=min(h-1,int(np.ceil(max(y0,y1,y2)+.6)))
        e=.7/max(1.,np.sqrt(abs(d)))
        for y in range(lo,hi+1):
            for x in range(l,r+1):
                B=((x+.5-x0)*(y2-y0)-(x2-x0)*(y+.5-y0))/d;C=((x1-x0)*(y+.5-y0)-(x+.5-x0)*(y1-y0))/d
                inside=B>=0 and C>=0 and B+C<=1
                r0=rad[a]*(1-B-C)+rad[b]*B+rad[c]*C if inside else -1e17
                if (inside and r0>top[y,x]) or(face[y,x]<0 and B>-e and C>-e and B+C<1+e):top[y,x]=r0;face[y,x]=t;bar[y,x,0]=B;bar[y,x,1]=C
    return face,bar
class Person:
    def __init__(s):s.P=[];s.F=[];s.L=[];s.C=[];s.K=[];s.U=[];s.O=[];s.n=0
    def add(s,p,f,lab,rgb,chart,uv=None,src=None):
        s.O.append(np.full(len(p),-1) if src is None else src);s.P.append(p);s.F.append(f+s.n);s.L.append(np.broadcast_to(np.asarray(lab,object),len(p)));s.C.append(np.broadcast_to(rgb,(len(p),3)));s.K.append(np.broadcast_to(chart,len(p)).astype(int));s.U.append(np.full((len(p),2),-1.) if uv is None else uv);s.n+=len(p)
    def done(s):
        s.p,s.f,s.lab,s.rgb,s.chart,s.uv=[np.concatenate(x) for x in(s.P,s.F,s.L,s.C,s.K,s.U)];s.src=np.concatenate(s.O);s.pairs=np.zeros((0,2),int);return s
def unwrap(s,charts,size=2048,over=.3):
    """charts: id -> (x,y,w,h,axis(p)->(cx,cz),ylo,yhi). Duplicates the few vertices either side of the rear meridian."""
    tri=s.chart[s.f];newP=[];extra=[];n=len(s.p);f=s.f.copy();ang=np.zeros(n);s.rad=np.zeros(n);s.dir=np.zeros((n,3));uv=s.uv.copy()
    for k,(x,y,w,h,axis,lo,hi) in charts.items():
        m=s.chart==k
        if not m.any():continue
        c=axis(s.p[m]);a=np.arctan2(s.p[m,0]-c[0],s.p[m,2]-c[1]);ang[m]=a;s.rad[m]=np.hypot(s.p[m,0]-c[0],s.p[m,2]-c[1]);s.dir[m,0]=np.sin(a);s.dir[m,2]=np.cos(a)
        uv[m]=np.c_[x+w*(.5+a/(2*(np.pi+over))),y+h*(1-(s.p[m,1]-lo)/(hi-lo))]
    src=[];dup={}
    for t in np.where(np.isin(tri[:,0],list(charts)))[0]:
        a=ang[f[t]]
        if a.max()-a.min()<=np.pi:continue
        # carry whichever side is shorter round the back
        up=(a<0).sum()<=1
        for j in range(3):
            if (a[j]<0)==up:
                key=(f[t,j],up)
                if key not in dup:dup[key]=n+len(src);src.append((f[t,j],up))
                f[t,j]=dup[key]
    if src:
        i=np.array([q[0] for q in src]);sg=np.array([1 if q[1] else -1 for q in src]);W=np.array([charts[k][2] for k in s.chart[i]])
        u2=uv[i].copy();u2[:,0]+=sg*W*(2*np.pi)/(2*(np.pi+over))
        s.pairs=np.c_[i,n+np.arange(len(i))];s.p=np.r_[s.p,s.p[i]];s.lab=np.r_[s.lab,s.lab[i]];s.src=np.r_[s.src,s.src[i]];s.rgb=np.r_[s.rgb,s.rgb[i]];s.chart=np.r_[s.chart,s.chart[i]];s.rad=np.r_[s.rad,s.rad[i]];s.dir=np.r_[s.dir,s.dir[i]];uv=np.r_[uv,u2]
    s.f=f;s.uv=uv;return s
def bake(s,views,size=2048,power=3.,solid=None,clear=None):
    """views: list of (image float rgb, mask, cam, prior, chartset or None, filter fn(P)->weight)."""
    use=(s.uv[s.f]>=0).all((1,2));F=s.f[use];face,b=uvraster(s.uv,F,size,size,s.rad);on=face>=0;t=F[face[on]];B=b[on];W=np.stack([1-B.sum(1),B[:,0],B[:,1]],1)[:,:,None]
    P=(s.p[t]*W).sum(1);n0=normals(s.p,s.f)
    if len(s.pairs):a,c=s.pairs.T;m=n0[a]+n0[c];n0[a]=n0[c]=m/np.maximum(np.linalg.norm(m,axis=1,keepdims=True),1e-9)
    N=(n0[t]*W).sum(1);N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9);ch=s.chart[t[:,0]]
    # a turned lining bakes with the outer cloth it backs
    o=(N*s.dir[t[:,0]]).sum(1);N[np.isin(ch,[2,3,4,5,8,9])&(o<-.1)]*=-1
    acc=np.zeros((len(P),3));tot=np.zeros(len(P));back=np.zeros((len(P),3));bt=np.zeros(len(P))
    for im,m,cam,prior,charts,flt,fb in views:
        h,w=m.shape;m2=ndimage.binary_erosion(m,iterations=2);sf=s.f if solid is None else s.f[solid[s.f].all(1)]
        # hold the edge colour outside the outline so nothing samples the backdrop
        ind=ndimage.distance_transform_edt(~m2,return_distances=False,return_indices=True);img=im[ind[0],ind[1]]
        u,v,z,(dep,_,_)=cam_view(s.p,sf,cam,w,h);q=P@H.euler(*cam[:3]).T;x=cam[4]-cam[3]*q[:,0];y=cam[5]-cam[3]*q[:,1];nz=N@H.euler(*cam[:3])[2]
        ok=(x>1)&(y>1)&(x<w-2)&(y<h-2);xi=np.clip(x.round().astype(int),0,w-1);yi=np.clip(y.round().astype(int),0,h-1)
        near=ndimage.maximum_filter(np.where(dep<-1e17,-1e18,dep),3)[yi,xi]/cam[3];vis=q[:,2]>near-np.where(np.isin(ch,[2,4,5]),20,7)
        c=np.stack([ndimage.map_coordinates(img[...,k],[y,x],order=1,mode='nearest') for k in range(3)],1)
        g=ok&(np.isin(ch,list(charts)) if charts else True);wt=g*vis*np.clip(nz,0,1)**power*prior
        if flt is not None:wt=wt*flt(P,N,c)
        acc+=c*wt[:,None];tot+=wt;w2=g*np.clip(nz+1.02,0,None)**2*1e-3*(.02+vis)*fb*(1 if flt is None else np.clip(flt(P,N,c),1e-4,1));back+=c*w2[:,None];bt+=w2
    col=(acc+back*1e-3)/np.maximum(tot+bt*1e-3,1e-12)[:,None]
    got=(tot+bt)>np.where(np.isin(ch,[2,4,5,6,7]),1e-5,1e-9)
    if clear is not None:got&=~clear(P,ch);out=np.zeros((size,size,3),np.float32);out[on]=col;on=on.copy();q=np.argwhere(on);on[q[~got][:,0],q[~got][:,1]]=False;ind=ndimage.distance_transform_edt(~on,return_distances=False,return_indices=True);out=out[ind[0],ind[1]]
    return out,on
def sample(tex,uv):
    x,y=np.clip(uv[:,0]-.5,0,tex.shape[1]-1.01),np.clip(uv[:,1]-.5,0,tex.shape[0]-1.01);return np.stack([ndimage.map_coordinates(tex[...,k],[y,x],order=1) for k in range(3)],1)
def textured(s,tex,cam,w,h,light=True,bg=.45):
    u,v,z,(d,f,b)=cam_view(s.p,s.f,cam,w,h);m=f>=0;t=s.f[f[m]];B=b[m];W=np.stack([1-B.sum(1),B[:,0],B[:,1]],1)[:,:,None]
    uv=(s.uv[t]*W).sum(1);c=(s.rgb[t]*W).sum(1);has=(s.uv[t]>=0).all((1,2));c[has]=sample(tex,uv[has])*c[has]/.502
    if light:
        n=normals(s.p,s.f)@H.euler(*cam[:3]).T;nn=(n[t]*W).sum(1);nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9);c=c*(.55+.6*np.clip(nn@np.array([.4,.45,.8]),0,1))[:,None]
    r=np.full((h,w,3),bg);r[m]=np.clip(c,0,1);return r
