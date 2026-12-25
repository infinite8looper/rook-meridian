from figure import *
rng=np.random.default_rng(23);w=Figure('strider','rook',17);hx=float(w.C[0])
w.head(x=((1380,1440,1510),(52,58,72)),z=((1380,1430,1470,1510),(48,50,56,82)),lo=1400,at=(1505,34),eyes=(1.05,.72,.46))
w.front(['jacket'],x=72,y=(1310,1500),inset=6,opening=(34,86),chart=2,label='jacket')
w.clothes()
for lab,ch,tone in(('collar',10,GR),('lining',0,(.052,.050,.070)),('piping',0,(.36,.225,.105)),('braid',0,(.60,.41,.20)),('board',0,(.092,.088,.120))):
    k,ff=w.w.part([lab]);w.S.add(w.p[k],ff,'jacket',np.full(3,tone) if ch else np.array(tone),ch)
w.done()
c=charts_of(w.w,np.array([hx,8.]));a=list(c[2]);a[5]=470;c[2]=tuple(a);b=list(c[3]);b[5]=470;c[3]=tuple(b)
for k in(4,5):a=list(c[k]);a[5]=828;c[k]=tuple(a)
c[10]=(0,1860,1024,184,lambda P:np.array([0,-8.]),1370,1556)
skin=lambda P,N,c:ss((c[:,0]-c[:,2]-.09)/.07)*ss((lum(c)-.10)/.06)+1e-6
hem=[lambda s,b=b:(s.w.BP[b].astype(np.float32)/255,mask(s.w.BP[b]),s.w.cz[f'body{b}'],.15,[2],lambda P,N,c:ss((690-P[:,1])/40),float(b in(0,3))) for b in(0,2,3,4)]
wool=lambda P,N,c:ss((.17-sat(c))/.06)*ss((.30-lum(c))/.08)+1e-6
hem+=[lambda s,i=i:(s.w.TP[i].astype(np.float32)/255,mask(s.w.TP[i]),s.w.cz[f'torso{i}'],1.,[10],wool,1.) for i in range(4)]
hem+=[lambda s,i=i:(s.w.FP[i].astype(np.float32)/255,mask(s.w.FP[i]),s.fc[i],2.,[10],wool,1.) for i in range(6)]
plain=lambda P,N,c:np.where(P[:,1]>1376,wool(P,N,c),1)
tex=w.paint(skin,cloth=plain,charts=c,extra=hem,bare=1398,over=.4);S=w.S
# Cloth or backdrop caught behind a finger or a sleeve edge takes the nearest clean paint.
def clean(x,y,wd,h,good):
    t=tex[y:y+h,x:x+wd];g=good(t.reshape(-1,3)).reshape(h,wd)&w.on[y:y+h,x:x+wd];g=ndimage.binary_erosion(g,iterations=2);near=ndimage.distance_transform_edt(~g,return_distances=False,return_indices=True);q=t[near[0],near[1]];soft=ndimage.gaussian_filter(q,(4,4,0));t[~g]=soft[~g]
clean(1024,900,1024,384,lambda c:(c[:,0]-c[:,2]>.10)&(lum(c)>.10))
for x,y,wd,h in((0,900,1024,700),(1024,0,1024,900),(0,1860,1024,184)):clean(x,y,wd,h,lambda c:~((lum(c)>.27)&(sat(c)<.10)))
# The hands hung in front of the skirt and the cuffs. Leave the front piping alone.
for x,y,wd,h in((0,1356,430,244),(600,1356,424,244),(1024,856,1024,44)):clean(x,y,wd,h,lambda c:sat(c)<.10)
# The arms hid both sides of the coat, and the backdrop shows between the legs.
clean(1024,1590,1024,300,lambda c:~((lum(c)>.17)&(sat(c)<.12)))
wool=tex[1240:1570,84:216];wool=np.concatenate([wool,wool[:,::-1]],1);wool=np.concatenate([wool,wool[::-1]],0)
side=np.zeros(tex.shape[:2],np.float32)
for x,y,wd,h in((218,948,126,530),(300,1356,56,110),(680,948,122,530),(642,1356,60,110)):side[y:y+h,x:x+wd]=1
side=ndimage.gaussian_filter(side,5)[...,None];yy,xx=np.mgrid[:tex.shape[0],:tex.shape[1]];tex[:]=tex*(1-side)+wool[yy%wool.shape[0],xx%wool.shape[1]]*side
# Tight gray curls, each a short coil standing a few millimetres off the scalp.
V=S.p[:w.NH];F=w.HF;U=S.uv[:w.NH];cen=V[F].mean(1);col=sample(tex,U[F].mean(1))
hair=(cen[:,1]>1545)&(sat(col)<.105)&(lum(col)>.10)&((cen[:,2]<62)|(cen[:,1]>1685));hair&=~((np.abs(cen[:,0]-hx)>60)&(cen[:,1]<1625)&(cen[:,2]>-22))
n=7200;R,N,Q=surface(V,F,U,hair.astype(float),n,rng);good=(sat(sample(tex,Q))<.12);R,N,Q=R[good],N[good],Q[good];n=len(Q);m=9;t=np.linspace(0,1,m)
A=np.cross(N,rng.normal(0,1,N.shape));A/=np.linalg.norm(A,axis=1,keepdims=True)+1e-9;B=np.cross(N,A);turn=rng.choice([-1,1],(n,1))*(1.1+.7*rng.random((n,1)))*2*np.pi;ph=rng.random((n,1))*6.28;rad=1.5+1.3*rng.random((n,1));rise=1.2+5.2*rng.random((n,1))**1.4
C=R[:,None]+N[:,None]*(rise*t**.8)[:,:,None]+A[:,None]*(rad*(np.cos(turn*t+ph)-np.cos(ph)))[:,:,None]+B[:,None]*(rad*(np.sin(turn*t+ph)-np.sin(ph)))[:,:,None]
P,Fr=ribbons(C,.55,.5);tone=np.repeat((.42+.62*rng.random(n)**1.5)[:,None]*np.linspace(.72,1.12,m)[None],2,1).reshape(-1,1)*[1,1,1]
w.strands(P,Fr,np.repeat(Q,2*m,0),tone);w.save()
