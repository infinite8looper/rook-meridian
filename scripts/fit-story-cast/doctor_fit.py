"""Sima Ilyan, the receiving doctor. usage: doctor_fit.py (in the work folder)"""
import pickle
from wear import *
W={'right-shoulder':[140,1396,-20],'right-elbow':[182,1134,-8],'right-wrist':[196,902,46],'left-shoulder':[-140,1396,-20],'left-elbow':[-182,1134,-8],'left-wrist':[-196,902,46],
 'right-hip':[88,912,8],'right-knee':[98,560,0],'right-ankle':[104,262,-40],'left-hip':[-88,912,8],'left-knee':[-98,560,0],'left-ankle':[-104,262,-40]}
w=Wardrobe('doctor',W);md=w.source('medic',latest('medic'));sn=w.source('senet',latest('senet'))
def torso(p,J):
    q=p.copy();y=p[:,1];q[:,1]=np.interp(y,[975,1100,1387,1500,1540],[996,1112,1396,1500,1512]);q[:,0]*=np.interp(y,[975,1200,1450,1540],[.90,.93,.97,.84]);q[:,2]*=.92;return q
w.take(md,['coat'],torso,'jacket')
sleeve=w.arm((.96,.86,.88));w.take(md,['sleeve'],lambda p,J:w.shorten(sleeve(p,J),924,1080,1.04),'sleeve')
w.take(sn,['hand','nail'],w.arm((.94,.94,.96)),'hand')
legs=w.leg(.90)
def waist(p,J):
    q=legs(p,J);q[:,1]+=46*ss((q[:,1]-880)/90);return q # the waistband runs up under the jacket
w.take(md,['trousers','left-leg','right-leg'],waist,'trousers');w.take(md,['boots'],w.leg(.90),'boots')
w.gather();w.fit(hold=('hand',),lo=925,hi=1500,low=(760,640))
cap=(w.lab=='sleeve')&(w.p[:,1]>1424);up=w.p[cap,1]-1424;w.p[cap,0]-=np.sign(w.p[cap,0])*up*.9;w.p[cap,1]-=up*.25 # the sleeve head lies down over the shoulder seam
w.ground()
pickle.dump(dict(p=w.p,f=w.f,lab=w.lab,src=w.srcs,W=w.W,fingers=w.fingers),open('doctor-body.pkl','wb'));print(len(w.p),len(w.f))
