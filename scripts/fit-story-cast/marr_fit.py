"""Olin Marr, the bartender: waistcoat, rolled shirt sleeves and a half apron. usage: marr_fit.py (in the work folder)"""
import pickle
from scipy.interpolate import CubicSpline,PchipInterpolator
from wear import *
W={'right-shoulder':[164,1392,-10],'right-elbow':[214,1108,-10],'right-wrist':[218,902,44],'left-shoulder':[-164,1392,-10],'left-elbow':[-214,1108,-10],'left-wrist':[-218,902,44],
 'right-hip':[92,900,0],'right-knee':[108,500,-8],'right-ankle':[116,120,-46],'left-hip':[-92,900,0],'left-knee':[-108,500,-8],'left-ankle':[-116,120,-46]}
w=Wardrobe('marr',W);rk=w.source('rook',17);HEM=538
w.take(rk,['hand'],w.arm((1.13,1.08,1.18)),'hand')
w.take(rk,['trousers'],w.leg(1.02),'trousers',keep=lambda p:p[:,1]<HEM+80);w.take(rk,['boots'],w.leg(.98),'boots')
w.forearm(1082,1.52);w.gather();w.ground()
P,F,L,S=[w.p],[w.f],[w.lab],[w.srcs]
def put(V,n,lab,flip=False,closed=True):
    m=len(V)//n;f=[]
    for i in range(m-1):
        for q in range(n if closed else n-1):a=i*n+q;b=i*n+(q+1)%n;f+=[[a,b,a+n],[b,b+n,a+n]]
    f=np.array(f);P.append(V);F.append((f[:,::-1] if flip else f)+sum(map(len,P[:-1])));L.append(np.full(len(V),lab,object));S.append(np.full(len(V),-1))
def table(rows,y):
    r=np.array(sorted(rows),float);return [PchipInterpolator(r[:,0],r[:,i])(y) for i in range(1,r.shape[1])]
n=128;th=np.linspace(-np.pi,np.pi,n,endpoint=False);c,s=np.cos(th),np.sin(th)
def ring(y,ax,zf,zb,e,x0=0,z0=0):
    z=np.where(s>0,zf,zb);r=(np.abs(c/ax)**e+np.abs(s/z)**e)**(-1/e);return np.c_[x0+r*c,np.full(n,y),z0+r*s]
# Height, half width, depth in front and behind, all read off the sheets.
body=[(HEM,190,146,122,2.3),(700,186,148,118,2.3),(800,178,148,116,2.3),(900,168,147,114,2.3),(975,155,144,102,2.35),(990,151,142,97,2.35),(1010,150,150,97,2.4),(1050,142,150,84,2.4),(1100,132,147,80,2.4),(1200,144,140,106,2.4),(1300,154,132,120,2.4),(1350,160,116,119,2.4),(1385,162,98,113,2.35),(1405,158,84,108,2.3),(1425,148,63,100,2.2),(1440,134,42,95,2.1),(1455,112,32,90,2.),(1470,88,34,84,2.),(1484,72,30,78,2.)]
ys=np.r_[HEM,np.arange(HEM+8,1370,9.),np.arange(1370,1485,4.)];t=table(body,ys)
V=np.concatenate([ring(HEM+32,*[q[0]-(8 if i<3 else 0) for i,q in enumerate(t)])]+[ring(y,*[q[i] for q in t]) for i,y in enumerate(ys)])
V[:,2]-=16*ss((30-np.abs(V[:,0]))/10)*ss((V[:,1]-1418)/8)*(V[:,2]>0)
V[:,1]=np.minimum(V[:,1],1450+36*ss((4-V[:,2])/24));put(V,n,'jacket',True) # the open neck of the shirt; its front ends under the collar
# The sleeves: a round shoulder cap, a full upper arm and a cuff turned back twice above the elbow.
arm=[(1050,214,51,-10,60),(1100,214,51,-10,61),(1150,210,51,-15,64),(1200,202,52,-20,68),(1250,194,50,-15,76),(1300,186,48,-9,84),(1350,176,45,-6,82),(1380,164,43,-6,74),(1402,152,34,-7,64),(1420,144,22,-8,48),(1432,139,9,-9,24)]
for sg in(1,-1):
    y=np.r_[1112,np.arange(1118,1400,8.),np.arange(1400,1433,5.),1432];x,rx,z,rz=table(arm,y);rows=[]
    # The first ring closes the opening round the forearm.
    for hy,o in((1078,-46),(1072,-24),(1067,-9),(1064,-8),(1061,-2),(1063,4),(1069,6),(1088,7),(1108,6),(1115,4),(1116,0)):a,b,d,e=[float(q[0]) for q in table(arm,np.array([hy]))];rows.append((hy,a,b+o,d,e+o))
    rows+=list(zip(y[1:],x[1:],rx[1:],z[1:],rz[1:]))
    V=np.concatenate([np.c_[sg*(a+b*c),np.full(n,h)+(0 if h<1130 else 1.6*np.sin(5*th+h*.05)),d+e*s+0*c] for h,a,b,d,e in rows]);put(V,n,'sleeve',sg>0)
# A soft shirt collar: a stand round the neck and a leaf folded over it, open to the second button.
A=np.radians([0,45,90,128,152]);top=np.array([[0,1505,-73],[48,1504,-58],[67,1496,-12],[55,1470,36],[31,1440,68]],float);tip=np.array([[0,1474,-88],[56,1470,-72],[82,1453,-14],[68,1430,46],[45,1412,82]],float);low=np.array([[0,1462,-80],[56,1460,-62],[74,1448,-12],[60,1424,40],[24,1412,74]],float)
g=np.linspace(-A[-1],A[-1],97)
def around(K):K=np.r_[(K[1:]*[-1,1,1])[::-1],K];return CubicSpline(np.r_[-A[1:][::-1],A],K)(g)
T,B,Lo=map(around,(top,tip,low));out=B-T;out[:,1]=0;out/=np.linalg.norm(out,axis=1,keepdims=True)
# The stand bows away from the neck, which swells when he turns his head.
T=T+out*6;Lo=Lo+out*2
stand=[Lo+(T-Lo)*u+out*6*np.sin(np.pi*u) for u in np.linspace(0,1,8)];put(np.concatenate(stand+[T+[0,1.5,0]+out*1.5]),len(g),'stand',False,False)
rows=[T+[0,1.5,0]+out*1.5]+[T+(B-T)*u+out*(3+7*np.sin(np.pi*u)*(1-.5*u)) for u in np.linspace(.06,1,11)]+[B+out*1.0-[0,.8,0],B-out*1.5+[0,3,0]]
put(np.concatenate(rows),len(g),'collar',False,False)
w.p,w.f,w.lab,w.srcs=map(np.concatenate,(P,F,L,S))
pickle.dump(dict(p=w.p,f=w.f,lab=w.lab,src=w.srcs,W=w.W,fingers=w.fingers),open('marr-body.pkl','wb'));print(len(w.p),len(w.f))
