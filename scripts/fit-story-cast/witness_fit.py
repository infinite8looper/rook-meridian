"""The equipment clerk who finds Rook on the service stairs. usage: witness_fit.py (in the work folder)"""
from wear import *
W={'right-shoulder':[168,1392,-22],'right-elbow':[226,1118,-6],'right-wrist':[240,884,52],'left-shoulder':[-168,1392,-22],'left-elbow':[-226,1118,-6],'left-wrist':[-240,884,52],
 'right-hip':[96,905,0],'right-knee':[112,535,-8],'right-ankle':[128,178,-50],'left-hip':[-96,905,0],'left-knee':[-112,535,-8],'left-ankle':[-128,178,-50]}
w=Wardrobe('witness',W);sn=w.source('senet',latest('senet'))
def torso(p,J):
    q=p.copy();y=p[:,1];q[:,0]*=np.interp(y,[850,1000,1100,1250,1400,1480],[1.0,1.0,1.04,1.08,1.10,1.06]);q[:,1]+=np.interp(y,[850,1100,1370,1480],[6,10,22,24]);q[:,2]*=1.04;return q
w.take(sn,['coat'],torso,'jacket',keep=lambda p:p[:,1]>948)
sleeve=w.arm((1.08,1.06,1.0));w.take(sn,['sleeve'],lambda p,J:w.shorten(sleeve(p,J),1070,1290,1.16),'sleeve')
w.take(sn,['hand','nail'],w.arm((1.,1.,1.02)),'hand')
w.take(sn,['trousers','left-leg','right-leg'],w.leg(1.03),'trousers');w.take(sn,['boots'],w.leg(1.03),'boots')
w.forearm(1104,1.24)
w.gather();w.fit(hold=('hand','arm'),lo=940,hi=1470)
w.ground()
i=[k for k,q in enumerate(w.parts) if set(q['lab'])=={'sleeve'}][0]
w.parts=[dict(p=w.p[w.lab=='sleeve'],lab=w.lab[w.lab=='sleeve'],idx=w.part(['sleeve'])[1],src=w.srcs[w.lab=='sleeve'])];keep=(w.p.copy(),w.f.copy(),w.lab.copy(),w.srcs.copy());w.roll(1066);n=len(keep[0])
for q in w.parts[1:]:keep=(np.r_[keep[0],q['p']],np.r_[keep[1],q['idx']+len(keep[0])],np.r_[keep[2],q['lab']],np.r_[keep[3],q['src']])
w.p,w.f,w.lab,w.srcs=keep
pickle_=__import__('pickle');pickle_.dump(dict(p=w.p,f=w.f,lab=w.lab,src=w.srcs,W=w.W,fingers=w.fingers),open('witness-body.pkl','wb'));print(len(w.p),len(w.f))
