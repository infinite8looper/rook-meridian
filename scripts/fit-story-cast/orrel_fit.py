"""Orrel off duty: a long plain wool overcoat over a black jumper. usage: orrel_fit.py (in the work folder)"""
import pickle
from scipy.interpolate import CubicSpline,PchipInterpolator
from wear import *
W={'right-shoulder':[172,1385,-28],'right-elbow':[215,1120,-24],'right-wrist':[223,862,38],'left-shoulder':[-172,1385,-28],'left-elbow':[-215,1120,-24],'left-wrist':[-223,862,38],
 'right-hip':[92,900,0],'right-knee':[106,500,-8],'right-ankle':[116,120,-46],'left-hip':[-92,900,0],'left-knee':[-106,500,-8],'left-ankle':[-116,120,-46]}
w=Wardrobe('orrel',W);rk=w.source('rook',17);HEM=486
w.take(rk,['hand'],w.arm((1.12,1.08,1.14)),'hand')
w.take(rk,['trousers'],w.leg(1.08),'trousers',keep=lambda p:p[:,1]<HEM+80);w.take(rk,['boots'],w.leg(.98),'boots')
w.forearm(980,1.16);w.gather();w.ground()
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
body=[(HEM,214,182,174,2.3),(650,206,178,170,2.3),(800,190,176,165,2.35),(900,180,174,160,2.35),(1000,174,170,158,2.4),(1100,166,166,157,2.4),(1200,166,162,157,2.4),(1250,170,150,158,2.4),(1300,176,136,158,2.4),(1350,184,106,152,2.4),(1385,188,80,142,2.35),(1405,186,72,132,2.3),(1425,172,62,120,2.2),(1440,150,56,111,2.1),(1455,118,52,102,2.),(1470,90,54,92,2.),(1484,72,56,82,2.)]
def face(x,y):
    ax,zf,_,e=table(body,np.clip(y,HEM,1484));return zf*np.maximum(0,1-np.minimum(np.abs(x)/ax,.995)**e)**(1/e)
ys=np.r_[HEM,np.arange(HEM+9,1150,9.),np.arange(1150,1485,4.)];t=table(body,ys)
V=np.concatenate([ring(HEM+32,*[q[0]-(8 if i<3 else 0) for i,q in enumerate(t)])]+[ring(y,*[q[i] for q in t]) for i,y in enumerate(ys)])
# The coat opens in a long V from its button. The jumper lies back inside it and
# the lapels stand off the breast, with a notch under the collar.
x,y=np.abs(V[:,0]),V[:,1];front=ss((V[:,2]-10)/20);edge=np.interp(y,[1190,1260,1360,1440,1490],[0,14,34,52,60]);outer=np.interp(y,[1196,1290,1392,1396,1420],[4,84,138,112,118])
V[:,2]-=15*front*ss((edge-x)/9)*ss((y-1196)/40)
V[:,2]+=8*front*ss((x-edge)/7)*ss((outer-x)/7)*ss((y-1190)/30)*ss((1424-y)/10)
# One edge laps the other down to the hem.
V[:,2]+=4*front*ss((V[:,0]+22)/6)*ss((70-V[:,0])/50)*ss((1196-y)/30)
V[:,1]=np.minimum(V[:,1],1462+26*ss((4-V[:,2])/24)-10*ss((np.abs(V[:,0])-34)/14)*ss((V[:,2]-20)/14));put(V,n,'jacket',True)
arm=[(800,217,46,52,53),(830,219,46,48,55),(900,224,47,17,64),(1000,222,50,-13,74),(1100,215,50,-34,81),(1200,208,49,-40,88),(1300,202,45,-40,88),(1350,195,44,-38,86),(1372,187,42,-36,79),(1392,177,37,-34,68),(1408,164,27,-32,50),(1420,152,11,-32,25),(1425,146,1,-32,2)]
for sg in(1,-1):
    y=np.r_[824,np.arange(832,1400,8.),np.arange(1400,1424,4.),1425];x,rx,z,rz=table(arm,y);rows=[]
    for hy,o in((850,-9),(826,-8),(819,-6),(816,-2),(818,1)):a,b,d,e=[float(q[0]) for q in table(arm,np.array([hy]))];rows.append((hy,a,b+o,d,e+o))
    rows+=list(zip(y,x,rx,z,rz))
    # Heavy wool breaks in a few soft folds inside the elbow.
    V=np.concatenate([np.c_[sg*(a+b*c),np.full(n,h),d+e*s+2.6*np.exp(-((h-1110)/90)**2)*np.sin(h*.11+2*th)*(s>0)] for h,a,b,d,e in rows]);put(V,n,'sleeve',sg>0)
A=np.radians([0,45,90,128,152]);top=np.array([[0,1527,-60],[50,1523,-48],[64,1507,-6],[60,1476,34],[60,1444,50]],float);tip=np.array([[0,1490,-98],[84,1484,-76],[118,1462,-12],[132,1430,0],[118,1408,0]],float);low=np.array([[0,1470,-78],[56,1466,-60],[70,1452,-10],[60,1430,36],[46,1410,60]],float)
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
# The jumper's ribbed neckband, over the seam between his neck and its cut edge.
up=1478-np.where(s>0,37,17)*s;V=np.concatenate([np.c_[(57+o)*c,up+dy,np.where(s>0,58+o,72+o)*s] for dy,o in((-17,-3),(-14,2),(-8,5),(0,6),(7,5),(11,3),(12,0),(8,-4))]);put(V,n,'band',True)
w.p,w.f,w.lab,w.srcs=map(np.concatenate,(P,F,L,S))
pickle.dump(dict(p=w.p,f=w.f,lab=w.lab,src=w.srcs,W=w.W,fingers=w.fingers),open('orrel-body.pkl','wb'));print(len(w.p),len(w.f))
