"""Kez Marr in his patched lift coat. usage: kez_fit.py (in the work folder)"""
import pickle
from wear import *
W={'right-shoulder':[152,1392,-28],'right-elbow':[226,1106,-10],'right-wrist':[250,816,56],'left-shoulder':[-152,1392,-28],'left-elbow':[-226,1106,-10],'left-wrist':[-250,816,56],
 'right-hip':[96,890,0],'right-knee':[116,500,-6],'right-ankle':[126,128,-46],'left-hip':[-96,890,0],'left-knee':[-116,500,-6],'left-ankle':[-126,128,-46]}
w=Wardrobe('kez',W);rk=w.source('rook',17);HEM=602;WAIST=1090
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
sleeve=w.arm((1.10,1.10,1.0));w.take(rk,['sleeve'],lambda p,J:w.shorten(sleeve(p,J),822,1060,1.10),'sleeve')
w.take(rk,['hand'],w.arm((1.,1.04,1.08)),'hand')
w.take(rk,['trousers'],w.leg(1.05),'trousers',keep=lambda p:p[:,1]<HEM+70);w.take(rk,['boots'],w.leg(1.0),'boots')
w.forearm(880,1.08)
w.gather();w.fit(hold=('hand','arm'),lo=640,face=880,hi=1470,low=(640,640));w.ground()
pickle.dump(dict(p=w.p,f=w.f,lab=w.lab,src=w.srcs,W=w.W,fingers=w.fingers),open('kez-body.pkl','wb'));print(len(w.p),len(w.f))
