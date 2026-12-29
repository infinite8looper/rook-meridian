"""Bind a fitted person to the shared joints and write the shipped cast file."""
import sys,pickle,gzip,json,struct,hashlib
from fitbody import *
from scipy import sparse
def ease(v,a,b):return ss((v-a)/(b-a))
def rd(role,n,t):
    a=np.fromfile(f'dump/{role}-{n}.bin',t);return a.reshape(-1,3) if n in('xyz','expression','rest','end') else a
def corners(p,f,lip,*fields):
    """Close the lips smoothly. Where one triangle joins skin that follows the jaw to skin that does not, spread the change over the nearest 6 mm."""
    q=p*1000-lip;_,at=np.unique(np.round(p*1e5),axis=0,return_inverse=True);at=at.ravel();n=at.max()+1;c=q[f].mean(1);x=np.abs(c[:,0])
    near=f[(x>14)&(x<32)&(np.abs(c[:,1])<14)&(c[:,2]>-30)];jaw=fields[0][near];hard=near[np.ptp(jaw,axis=1)>.35]
    if not len(hard):return
    P=np.zeros((n,3));P[at]=q;d,_=cKDTree(P[at[hard]].reshape(-1,3)).query(P,distance_upper_bound=6)
    a=at[near];e=np.unique(np.sort(np.r_[a[:,:2],a[:,1:],a[:,::2]],1),axis=0);e=e[e[:,0]!=e[:,1]];free=np.zeros(n,bool);free[e]=True;free&=d<6
    G=sparse.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr();deg=np.maximum(np.asarray(G.sum(1)).ravel(),1);mix=(1-ss((d[free]-2.5)/3.5))
    for v in fields:
        for k in range(v.shape[1] if v.ndim>1 else 1):
            col=v[:,k] if v.ndim>1 else v;V=np.zeros(n);V[at]=col;O=V[free].copy()
            for _ in range(400):V[free]=O+mix*((G@V)[free]/deg[free]-O)
            m=free[at];col[m]=V[at][m]
def export(who,M,out,atlas,face='rook',digits=None):
    p=M['p']/1000.;f=M['f'];lab=np.asarray(M['lab'],str);src=M['src'];n=len(p);J={k:np.array(v)/1000. for k,v in M['J'].items()}
    x,y,z=p.T;u=np.abs(x);R=x>0;b=np.where(R,8,2);pick=lambda a,k:np.where(R,J['right-'+a][k],J['left-'+a][k])
    first=np.zeros(n,int);second=np.zeros(n,int);w=np.zeros(n);blink=np.zeros(n);mouth=np.zeros(n);tongue=np.zeros(n);ex=np.zeros((n,3))
    isin=lambda *a:np.isin(lab,a)
    sy,ey,ez,wy=pick('shoulder',1),pick('elbow',1),pick('elbow',2),pick('wrist',1)
    top=1-ease(y,sy-.10,sy+.095)
    # upper limb
    sl=isin('sleeve','band')|isin('arm')&(y>=wy+.03);width=.067+.08*ease(z-ez,-.02,.057);up=sl&(y>ey+width);lo=sl&~up
    second[up]=b[up];w[up]=top[up];first[lo]=b[lo];second[lo]=b[lo]+1;w[lo]=(1-ease(y,ey-width,ey+width))[lo]
    h=isin('hand')|isin('arm')&(y<wy+.03);first[h]=b[h]+1;second[h]=b[h]+2;w[h]=(1-ease(y,wy-.035,wy+.024))[h]
    # the coat's armhole travels with the sleeve; its breast and back stay with the ribs
    j=isin(*M.get('coat',('jacket',)));cl=ease(y,1.31,1.42);lat=ease(u,.150-.058*cl,.215-.035*cl);second[j]=b[j];w[j]=(ease(y,1.12,1.29)*lat*top)[j]
    leg=isin('trousers','boots');ky,ay=pick('knee',1),pick('ankle',1)
    a=leg&(y>ky+.081);second[a]=b[a]+3;w[a]=((1-ease(y,.79,1.02))*(1-ease(y,.612,.701)*(1-ease(u,0,.083))))[a]
    a=leg&(y<=ky+.081)&(y>ay+.046);first[a]=b[a]+3;second[a]=b[a]+4;w[a]=(1-ease(y,ky-.081,ky+.081))[a]
    a=leg&(y<=ay+.046);first[a]=b[a]+4;second[a]=b[a]+5;w[a]=(1-ease(y,ay-.025,ay+.046))[a]
    m=isin('watch','strap');first[m]=b[m]+1;second[m]=b[m]+1;w[m]=1;WM=m
    if 'bind' in M:
        # hardware takes one row set per cross section from the cloth beneath its centre line
        g=M['bind']>=0;c=np.where(j)[0];cen=np.zeros((M['bind'].max()+1,3));cnt=np.bincount(M['bind'][g]);
        for k in range(3):cen[:,k]=np.bincount(M['bind'][g],p[g,k])/np.maximum(cnt,1)
        _,i=cKDTree(p[c]).query(cen,k=12);W=w[c][i].mean(1);second[g]=b[g];w[g]=W[M['bind'][g]]
    seg=16*ease(y,.89,1.26);spine=49+np.round(seg).astype(int)
    z0=(first==0)&((second==0)|(w==0));first[z0]=49+np.floor(seg[z0]).astype(int);second[z0]=49+np.ceil(seg[z0]).astype(int);w[z0]=seg[z0]%1
    m=first==0;first[m]=spine[m];m=second==0;second[m]=spine[m]
    m=(first==3)|(first==9);first[m]=np.where(first[m]==3,100,133)
    for bb,start in((2,68),(8,101)):
        m=second==bb+1;t=ease((ey-y)/(ey-wy),.08,.87)*32
        q=m&(first==bb)&(w==1);first[q]=start+np.floor(t[q]).astype(int);second[q]=start+np.ceil(t[q]).astype(int);w[q]=t[q]%1
        q=m&~q;second[q]=start+np.round(t[q]).astype(int)
    hd=isin('head','neck','eye','mouth','mouth-upper','mouth-lower','mouth-tongue');s=src[hd]
    first[hd]=rd(face,'first',np.uint8)[s];second[hd]=rd(face,'second',np.uint8)[s];w[hd]=rd(face,'weight',np.float32)[s]
    blink[hd]=rd(face,'blink',np.float32)[s];mouth[hd]=rd(face,'mouth',np.float32)[s];tongue[hd]=rd(face,'tongue',np.float32)[s];ex[hd]=rd(face,'expression',np.float32)[s]
    if face=='nell':corners(p,f[isin('head')[f].all(1)],M['lip'],mouth,ex)
    m=isin('locks','hair','cap','spectacles');first[m]=second[m]=1;w[m]=1
    m=WM;first[m]=np.where(R[m],133,100);second[m]=first[m];w[m]=0
    rest=p.copy();hand=isin('hand');rest[hand]+=M['pose'][src[hand]]/1000.
    fin=np.zeros(n,int);fin[isin('locks','hair')]=1;fin[isin('head','neck','hand','arm')]=2;fin[isin('eye','plate','watch','spectacles')]=3;fin[isin('equipment','boots','leather')]=4
    e=np.where((M['uv']>=0).all(1),-1.,0.);uv=np.where(M['uv']>=0,M['uv']/2048.,0.)
    # keep neighbours close in the index so every batch stays within sixteen bits
    used,at=np.unique(f.ravel(),return_index=True);order=used[np.argsort(at)];new=-np.ones(n,int);new[order]=np.arange(len(order));f=new[f];T=lambda a:a[order]
    batches=[];st=0;lo=f[0].min();hi=f[0].max()
    for t in range(len(f)):
        l,g=min(lo,f[t].min()),max(hi,f[t].max())
        if g-l>=65536:batches.append([int(lo),3*(t-st)]);st=t;lo,hi=f[t].min(),f[t].max()
        else:lo,hi=l,g
    batches.append([int(lo),3*(len(f)-st)]);shorts=np.concatenate([(f.ravel()[a:a+c]-bs) for (bs,c),a in zip(batches,np.r_[0,np.cumsum([c for _,c in batches])[:-1]])])
    p,rest,lab,first,second,w=map(T,(p,rest,lab,first,second,w));N=len(p)
    # coincident pigment islands share a normal; a hard steel edge does not
    key={};seam=[];soft=~np.isin(lab,['plate','equipment','locks','eye','watch','strap','spectacles'])
    for i in np.where(soft)[0]:
        k=(*(p[i]*2e4).round().astype(int),lab[i] if lab[i] not in('neck','head') else 'skin')
        if k in key:seam+=[key[k]*3,i*3]
        else:key[k]=i
    hp=np.where(lab=='hand')[0]*3;cand=np.where(np.isin(lab,['sleeve','arm'])&(p[:,1]>.79)&(p[:,1]<1.235))[0];_,i=np.unique((p[cand]/.006).astype(int),axis=0,return_index=True);sh=np.r_[hp,cand[i]*3]
    F=[('rest',np.int32,rest,1e6),('first',np.uint8,first,1),('second',np.uint8,second,1),('finish',np.uint8,T(fin),1),('weight',np.int32,w,1e6),('blink',np.int32,T(blink),1e6),('mouth',np.int32,T(mouth),1e6),('tongue',np.int32,T(tongue),1e6),('expression',np.int32,T(ex),1e6),('seam',np.uint32,np.array(seam),1),('shadowPoints',np.uint32,sh,1),('handPoints',np.uint32,hp,1),('albedo',np.uint16,T(np.clip(M['rgb'],0,2)),8192),('uv',np.int32,T(uv),65536),('e',np.int16,T(e),8192),('castShorts',np.uint16,shorts,1)]
    fields=[];body=b''
    names={np.int32:'Int32Array',np.uint8:'Uint8Array',np.uint32:'Uint32Array',np.uint16:'Uint16Array',np.int16:'Int16Array'}
    for k,t,a,sc in F:
        a=np.asarray(a).ravel();q=(a*sc).round().astype(t) if sc!=1 else a.astype(t);fields.append([k,names[t],len(q),int(sc)]);body+=q.view(np.uint8).reshape(-1,t().nbytes).T.tobytes()
    orb=[]
    eye=p[lab=='eye']
    for sgn in(1,-1):
        q=eye[(eye[:,0]>0)==(sgn>0)];orb.append(dict(center=((q.min(0)+q.max(0))/2).round(7).tolist(),radius=((q.max(0)-q.min(0))/2).round(7).tolist()))
    bones=[dict(side=sd,**{k:J[f"{'right' if sd>0 else 'left'}-{n}"].round(6).tolist() for k,n in(('s','shoulder'),('e','elbow'),('w','wrist'),('h','hip'),('k','knee'),('a','ankle'))}) for sd in(-1,1)]
    mt=dict(vertices=N,study=hashlib.sha256(body).hexdigest(),batches=batches,joints={'face-13':(M['lip']/1000).round(6).tolist()},revision=1);mt.update(M.get('meta',{}))
    hdr=dict(version=1,face=face,atlas=atlas,cast={who:dict(meta=mt,orbits=orb,bones=bones,side=1,fields=fields)})
    hb=json.dumps(hdr,separators=(',',':')).encode();raw=struct.pack('<I',len(hb))+hb+body
    with open(out,'wb') as g:
        with gzip.GzipFile(filename='',mode='wb',fileobj=g,compresslevel=9,mtime=0) as gz:gz.write(raw)
    import os;print(who,N,len(f),'batches',batches,'seam',len(seam)//2,os.path.getsize(out),'orbits',orb)
if __name__=='__main__':
    who=sys.argv[1];M=pickle.load(open(who+'-mesh.pkl','rb'));rk=read(A+'rook-17.bin');M['lip']=joints(rk['meta'])['face-13']
    W=REPO+'assets/';export(who,M,W+f'cast/{who}-1.bin',f'art/story-{who}-1.webp')
    im=cv2.imread(who+'-tex.png');cv2.imwrite(W+f'art/story-{who}-1.webp',im,[cv2.IMWRITE_WEBP_QUALITY,90])
