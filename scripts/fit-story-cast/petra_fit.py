"""Petra Ilan of the border delegation: a long wool coat, open over a draped scarf. usage: petra_fit.py (in the work folder)"""
import pickle
from scipy.interpolate import CubicSpline,PchipInterpolator
from wear import *
W={'right-shoulder':[158,1388,-4],'right-elbow':[188,1120,4],'right-wrist':[198,884,70],'left-shoulder':[-158,1388,-4],'left-elbow':[-188,1120,4],'left-wrist':[-198,884,70],
 'right-hip':[90,900,8],'right-knee':[96,520,-22],'right-ankle':[100,186,-26],'left-hip':[-90,900,8],'left-knee':[-96,520,-22],'left-ankle':[-100,186,-26]}
w=Wardrobe('petra',W);rk=w.source('rook',17);sn=w.source('senet',latest('senet'));HEM=503
w.take(sn,['hand','nail'],w.arm((.98,.98,1.)),'hand')
w.take(rk,['trousers'],w.leg(1.02),'trousers',keep=lambda p:p[:,1]<HEM+80);w.take(rk,['boots'],w.leg(.92),'boots')
w.forearm(935,.98);w.gather();w.ground()
P,F,L,S=[w.p],[w.f],[w.lab],[w.srcs]
def put(V,n,lab,flip=False,closed=True):
    m=len(V)//n;f=[]
    for i in range(m-1):
        for q in range(n if closed else n-1):a=i*n+q;b=i*n+(q+1)%n;f+=[[a,b,a+n],[b,b+n,a+n]]
    f=np.array(f);P.append(V);F.append((f[:,::-1] if flip else f)+sum(map(len,P[:-1])));L.append(np.full(len(V),lab,object));S.append(np.full(len(V),-1))
def table(rows,y):
    r=np.array(sorted(rows),float);return [PchipInterpolator(r[:,0],r[:,i])(y) for i in range(1,r.shape[1])]
n=192;th=np.linspace(-np.pi,np.pi,n,endpoint=False);c,s=np.cos(th),np.sin(th)
def ring(y,ax,zf,zb,e):
    z=np.where(s>0,zf,zb);r=(np.abs(c/ax)**e+np.abs(s/z)**e)**(-1/e);return np.c_[r*c,np.full(n,y),r*s]
# Height, half width, depth in front and behind, all read off the sheets.
body=[(HEM,206,188,147,2.3),(650,200,187,141,2.3),(800,190,186,126,2.3),(900,180,184,115,2.3),(1000,167,181,104,2.3),(1080,148,177,84,2.3),(1160,135,173,73,2.3),(1200,137,172,78,2.3),(1250,144,167,91,2.3),(1300,152,156,104,2.3),(1350,160,136,103,2.35),(1385,163,110,94,2.35),(1405,160,97,88,2.3),(1425,146,84,82,2.2),(1440,126,75,78,2.1),(1455,104,67,72,2.),(1470,84,62,66,2.),(1484,70,60,62,2.)]
def face(x,y):
    ax,zf,_,e=table(body,np.clip(y,HEM,1484));return zf*np.maximum(0,1-np.minimum(np.abs(x)/ax,.995)**e)**(1/e)
ys=np.r_[HEM,np.arange(HEM+9,1150,9.),np.arange(1150,1485,4.)];t=table(body,ys)
V=np.concatenate([ring(HEM+32,*[q[0]-(8 if i<3 else 0) for i,q in enumerate(t)])]+[ring(y,*[q[i] for q in t]) for i,y in enumerate(ys)])
# The coat hangs open to the hem over dark trousers and a belt. Its lapels stand
# off the breast, and the neck dips where the scarf falls in folds.
x,y=np.abs(V[:,0]),V[:,1];front=ss((V[:,2]-10)/20);edge=np.interp(y,[HEM,700,1000,1160,1260,1360,1440,1490],[9,22,33,37,46,56,60,60]);outer=np.interp(y,[1170,1290,1382,1386,1412],[40,112,150,122,126])
V[:,2]-=np.interp(y,[HEM,900,1160,1300,1420],[16,20,24,20,10])*front*ss((edge-x)/8)
V[:,2]+=8*front*ss((x-edge)/7)*ss((outer-x)/7)*ss((y-1170)/30)*ss((1418-y)/10)
V[:,1]=np.minimum(V[:,1],1462+26*ss((4-V[:,2])/24)-10*ss((np.abs(V[:,0])-34)/14)*ss((V[:,2]-20)/14)-54*ss((52-np.abs(V[:,0]))/30)*ss((V[:,2]-20)/18));put(V,n,'jacket',True)
arm=[(890,205,38,68,47),(910,205,37,67,48),(950,203,35,54,49),(1000,201,33,34,52),(1100,190,38,10,57),(1200,185,37,-3,62),(1300,178,39,-5,67),(1350,172,40,-4,65),(1372,166,38,-4,60),(1392,158,34,-4,52),(1408,148,25,-4,40),(1420,138,11,-4,22),(1425,133,1,-4,2)]
for sg in(1,-1):
    y=np.r_[890,np.arange(898,1400,8.),np.arange(1400,1424,4.),1425];x,rx,z,rz=table(arm,y);rows=[]
    for hy,o in((916,-9),(892,-8),(885,-6),(882,-2),(884,1)):a,b,d,e=[float(q[0]) for q in table(arm,np.array([hy]))];rows.append((hy,a,b+o,d,e+o))
    rows+=list(zip(y,x,rx,z,rz))
    # Heavy wool breaks in a few soft folds inside the elbow.
    V=np.concatenate([np.c_[sg*(a+b*c),np.full(n,h),d+e*s+2.6*np.exp(-((h-1110)/90)**2)*np.sin(h*.11+2*th)*(s>0)] for h,a,b,d,e in rows]);put(V,n,'sleeve',sg>0)
A=np.radians([0,45,90,128,152]);top=np.array([[0,1524,-58],[50,1520,-46],[66,1504,-4],[66,1476,36],[64,1446,56]],float);tip=np.array([[0,1466,-88],[82,1462,-78],[124,1438,-10],[140,1412,0],[126,1390,0]],float);low=np.array([[0,1462,-70],[56,1460,-54],[72,1448,-6],[66,1428,40],[52,1408,66]],float)
for k in(3,4):tip[k,2]=face(tip[k,0],tip[k,1])+13
g=np.linspace(-A[-1],A[-1],129)
def around(K):K=np.r_[(K[1:]*[-1,1,1])[::-1],K];return CubicSpline(np.r_[-A[1:][::-1],A],K)(g)
T,B,Lo=map(around,(top,tip,low));out=B-T;out[:,1]=0;out/=np.linalg.norm(out,axis=1,keepdims=True);T=T+out*5;Lo=Lo+out*2
stand=[Lo+(T-Lo)*u+out*5*np.sin(np.pi*u) for u in np.linspace(0,1,8)];put(np.concatenate(stand+[T+[0,2.5,0]+out*2]),len(g),'stand',False,False)
rows=[T-[0,7,0]+out*1.2,T-[0,2,0]+out*.4,T+[0,2.5,0]+out*2]+[T+(B-T)*u+out*(5+9*np.sin(np.pi*u)*(1-.5*u)) for u in np.linspace(.06,1,13)]+[B+out*3-[0,2,0],B-out*1.5-[0,3,0],B-out*6+[0,1,0]]
put(np.concatenate(rows),len(g),'collar',False,False)
# Close the two front ends, where the leaf parts from the stand beneath it.
even=lambda K,m=14:np.stack([np.interp(np.linspace(0,1,m),np.r_[0,np.cumsum(np.linalg.norm(np.diff(K,axis=0),axis=1))]/np.linalg.norm(np.diff(K,axis=0),axis=1).sum(),K[:,k]) for k in range(3)],1)
for i in(0,-1):
    leaf=even(np.array([r[i] for r in rows]));under=even(np.array([r[i] for r in stand[::-1]]));cap=[leaf+(under-leaf)*u for u in np.linspace(0,1,5)]
    put(np.concatenate(cap),14,'collar',i<0,False)
# The scarf hugs her neck and falls in a loose V over the front of the coat's lining.
hang=np.array([(1366,50,100,50),(1395,54,99,52),(1412,57,92,54),(1440,58,79,56),(1470,59,68,57),(1502,61,63,58)],float)
lip=1501-88*np.where(s>0,np.clip(1-np.abs(c)/.92,0,1)**.8,0);rows=[]
for u in np.r_[-.05,0,.03,np.linspace(.07,1,18)]:
    y=lip+(1366-lip)*np.clip(u,0,1)-(7 if u<0 else 0);ax,zf,zb=[np.interp(y,hang[:,0],hang[:,k]) for k in(1,2,3)];fold=2.4*np.sin((y+np.abs(c)*-70)*.21)*(s>0)*np.clip(u*6,0,1)-(5 if u<0 else 0);z=np.where(s>0,zf,zb);rows.append(np.c_[(ax+fold*.4)*c,y,(z+fold)*s])
put(np.concatenate(rows[::-1]),n,'band',True)
w.p,w.f,w.lab,w.srcs=map(np.concatenate,(P,F,L,S))
pickle.dump(dict(p=w.p,f=w.f,lab=w.lab,src=w.srcs,W=w.W,fingers=w.fingers),open('petra-body.pkl','wb'));print(len(w.p),len(w.f))
