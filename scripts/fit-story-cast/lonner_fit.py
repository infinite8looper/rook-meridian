"""Silas Lonner, out of the ward in a borrowed coat. usage: lonner_fit.py (in the work folder)"""
import pickle
from wear import *
W={'right-shoulder':[146,1376,-28],'right-elbow':[214,1100,-14],'right-wrist':[244,836,52],'left-shoulder':[-146,1376,-28],'left-elbow':[-214,1100,-14],'left-wrist':[-244,836,52],
 'right-hip':[96,880,0],'right-knee':[118,492,-8],'right-ankle':[128,128,-48],'left-hip':[-96,880,0],'left-knee':[-118,492,-8],'left-ankle':[-128,128,-48]}
w=Wardrobe('lonner',W);rk=w.source('rook',17);HEM=560;WAIST=1090
def coat(p,J):
    # the pilot's jacket hangs straight from the ribs instead of closing on the hips
    q=p.copy();y=p[:,1];k=np.interp(y,[955,1100,1250,1400,1500],[1.12,1.08,1.03,1.02,1.0]);q[:,0]*=k;q[:,2]*=np.interp(y,[955,1100,1300,1500],[1.08,1.05,1.0,1.0]);q[:,1]+=np.interp(y,[955,1300,1500],[0,4,2]);return q
w.take(rk,['jacket'],coat,'jacket',keep=lambda p:p[:,1]>WAIST-30)
# the skirt continues the same outline down to the knee
j=w.parts[-1]['p'];n=96;th=np.linspace(-np.pi,np.pi,n,endpoint=False);b=j[np.abs(j[:,1]-WAIST)<16];a=np.arctan2(b[:,2],b[:,0]);r=np.hypot(b[:,0],b[:,2])
R=np.array([np.percentile(r[k],80) if (k:=np.abs((a-t+np.pi)%(2*np.pi)-np.pi)<.12).sum()>3 else np.nan for t in th]);ok=np.isfinite(R);R=ndimage.gaussian_filter1d(np.interp(th,th[ok],R[ok],period=2*np.pi),2.5,mode='wrap')
ys=np.r_[np.arange(WAIST+6,HEM,-9.),HEM,HEM,HEM+30];V=[];F=[]
for i,y in enumerate(ys):
    t=(WAIST-y)/(WAIST-HEM);fold=5*max(t,0)*np.sin(9*th+1.3*np.sin(2*th));rr=R*(1+.10*max(t,0))+fold-(7 if i>len(ys)-3 else 0)-(3 if i==0 else 0);V.append(np.c_[rr*np.cos(th),np.full(n,y),rr*np.sin(th)])
for i in range(len(ys)-1):
    for q in range(n):a0=i*n+q;a1=i*n+(q+1)%n;F+=[[a0,a1,a0+n],[a1,a1+n,a0+n]]
w.add(np.concatenate(V),F,'jacket')
sleeve=w.arm((1.10,1.10,1.0));w.take(rk,['sleeve'],lambda p,J:w.shorten(sleeve(p,J),912,1180,1.12),'sleeve')
w.take(rk,['hand'],w.arm((1.,1.04,1.08)),'hand')
w.take(rk,['trousers'],w.leg(1.05),'trousers',keep=lambda p:p[:,1]<HEM+70);w.take(rk,['boots'],w.leg(.92),'boots')
w.forearm(955,1.12)
w.gather();w.fit(hold=('hand','arm'),lo=620,face=965,hi=1470,low=(600,600));w.ground()
keep=(w.p.copy(),w.f.copy(),w.lab.copy(),w.srcs.copy());w.parts=[dict(p=w.p[w.lab=='sleeve'],lab=w.lab[w.lab=='sleeve'],idx=w.part(['sleeve'])[1],src=w.srcs[w.lab=='sleeve'])];w.roll(908,46,5.)
for q in w.parts[1:]:keep=(np.r_[keep[0],q['p']],np.r_[keep[1],q['idx']+len(keep[0])],np.r_[keep[2],q['lab']],np.r_[keep[3],q['src']])
w.p,w.f,w.lab,w.srcs=keep
pickle.dump(dict(p=w.p,f=w.f,lab=w.lab,src=w.srcs,W=w.W,fingers=w.fingers),open('lonner-body.pkl','wb'));print(len(w.p),len(w.f))
