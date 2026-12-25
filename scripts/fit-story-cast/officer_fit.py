"""The Concord patrol officer in field armour. usage: officer_fit.py (in the work folder)"""
import pickle
from wear import *
W={'right-shoulder':[180,1400,-24],'right-elbow':[246,1096,-20],'right-wrist':[264,866,44],'left-shoulder':[-180,1400,-24],'left-elbow':[-246,1096,-20],'left-wrist':[-264,866,44],
 'right-hip':[98,900,0],'right-knee':[122,500,-8],'right-ankle':[140,110,-46],'left-hip':[-98,900,0],'left-knee':[-122,500,-8],'left-ankle':[-140,110,-46]}
w=Wardrobe('officer',W);rk,kd=w.source('rook',17),w.source('kade',19)
def torso(p,J):
    q=p.copy();y=p[:,1];q[:,0]*=np.interp(y,[940,1100,1250,1400,1470,1525],[1.02,1.12,1.16,1.12,1.04,1.02]);q[:,2]*=np.interp(y,[940,1150,1300,1480,1525],[1.08,1.12,1.06,1.05,1.04]);q[:,1]+=np.interp(y,[940,1200,1524],[20,14,4]);return q
w.take(kd,['jacket'],torso,'jacket')
w.take(kd,['sleeve'],w.arm((1.20,1.18,1.16)),'sleeve')
w.take(rk,['hand'],w.arm((1.,1.06,1.10)),'hand')
w.take(rk,['arm'],w.arm((1.,1.12,1.14)),'hand',keep=lambda p:(p[:,1]<965)&(np.abs(p[:,0])>150))
w.take(rk,['trousers'],w.leg(1.04),'trousers');w.take(rk,['boots'],w.leg(1.02),'boots')
w.gather();w.fit(hold=('hand',),lo=905,hi=1480);w.ground()
# Hard pieces stand off the cloth where the sheet draws them.
p=w.p;N=normals(p,w.f);j=w.lab=='jacket';x,y,z=p.T
def raised(c,half,soft):return np.clip((half-np.abs(c))/soft+.5,0,1)
lift=np.zeros(len(p));ang=np.degrees(np.arctan2(x,np.abs(z)+1e-6))
for lo,hi in((-60,-41),(-38,-22),(-10,10),(22,38),(41,60)):lift=np.maximum(lift,30*raised(ang-(lo+hi)/2,(hi-lo)/2,1.6)*raised(y-1084,52,5))
lift=np.maximum(lift,7*raised(y-1008,16,4))
for c in(1328,1262,1202):lift=np.maximum(lift,6*raised(y-c,20,4)*raised(x,112,5))
out=np.c_[x,np.zeros(len(p)),z];out/=np.linalg.norm(out,axis=1,keepdims=True)+1e-9;front=(N*out).sum(1)>.2;p[j]+=out[j]*(lift*front)[j,None]
s=w.lab=='sleeve'
for g,sd in((1,'right'),(-1,'left')):
    a=p[:,[0,2]]-w.axis(sd,y);r=np.linalg.norm(a,axis=1,keepdims=True)+1e-9;d=a/r;k=s&(x*g>0);grow=np.maximum(8*raised(y-952,62,5),np.maximum(9*raised(y-1372,62,5)*raised(d[:,1],.72,.12)*(d[:,0]*g>0),0));p[k,0]+=(d[:,0]*grow)[k];p[k,2]+=(d[:,1]*grow)[k]
w.p=p;w.sheet('2')
pickle.dump(dict(p=w.p,f=w.f,lab=w.lab,src=w.srcs,W=w.W,fingers=w.fingers),open('officer-body.pkl','wb'));print(len(w.p),len(w.f))
