"""Fit the inspection turn, preserving the pilots and both grips."""
from copy import deepcopy
import json
from pathlib import Path
import sys
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.optimize import least_squares

folder = Path("docs/reference/beckford-fit")
read = lambda name: json.loads((folder / (name + ".json")).read_text())
first, base, turn = read("posture"), read("guide"), read("turn/guide")
joints = json.loads(Path(sys.argv[1]).read_text())["van"]
fit = deepcopy(first)
v = fit["van"]
guide = turn["van"]
eye, lens = turn["camera"]["eye"], turn["camera"]["focal"]
film = np.array([836,470.5])

def basis(angles):
    return Rotation.from_euler("YXZ", np.array(angles)*[1,-1,1]).as_matrix()

def project(points):
    q=points-eye
    return film+lens*q[...,:2]/q[...,2:]

def lift(k):
    z=turn["depth"][k]
    q=eye[:2]+(np.array(turn["props"][k])-film)*(z-eye[2])/lens
    return np.r_[q,z]

# Fit the open mouth around an estimated condyle line. Only the chin
# travels the full arc. The two corners follow the lower lip partway.
marks=guide["anchors"]
obs=np.array(list(marks.values()))
hinge=np.array([-.001,1.593,.006])
def jaw(k):
    p=np.array(joints["face-"+k])
    weight=1 if k=="152" else .36 if k in ("61","291") else 0
    return hinge+Rotation.from_euler("x",turn["jaw"]*weight).apply(p-hinge)

rest=np.array([jaw(k) for k in marks])-v["neck"]
def residual(q):
    hit=project(rest@basis(q[:3]).T+q[3:])
    return np.r_[((hit-obs)/6).ravel(),(q[:3]-guide["head"])/[.17,.11,.14],
                  (q[3:]-guide["origin"])/[.04,.036,.039]]
solution=least_squares(residual,guide["head"]+guide["origin"],loss="soft_l1")
if not solution.success:
    raise RuntimeError(solution.message)
q=solution.x
v["head"]=q[:3].tolist()
v["origin"]=q[3:].tolist()
v["jaw"]=turn["jaw"]
v["right"]["pole"]=[.6,-.071,1.]
v["chest"]=guide["chest"]
v["belt"]=(q[3:]-basis(v["chest"])@(np.array(v["neck"])-[0,.93,0])).tolist()
v["shoulders"]=[(q[3:]+basis(v["chest"])@(np.array(joints[k+"-shoulder"])-v["neck"])).tolist() for k in ["left","right"]]
v["errors"]=np.linalg.norm(residual(q)[:obs.size].reshape(-1,2)*6,axis=1).tolist()

stone0,glass0=np.array([-.132,.982,-.05]),np.array([-.128,1.063,-.131])
s,g=lift("stone"),lift("glass")
composed=Rotation.from_euler("y",turn["yaw"],degrees=True)
def barrel(axis):
    y=axis/np.linalg.norm(axis)
    x=np.cross(y,[0,0,1])
    x/=np.linalg.norm(x)
    return np.stack([x,y,np.cross(x,y)],axis=1)
prop_rotation=barrel(g-s)@barrel(glass0-stone0).T
prop_rotation=Rotation.from_rotvec(np.deg2rad(33)*(g-s)/np.linalg.norm(g-s)).as_matrix()@prop_rotation
fit["turn"]=dict(stone=s.tolist(),glass=g.tolist(),roll=prop_rotation.tolist(),
                 yaw=np.deg2rad(turn["yaw"]),guide=turn["props"])
# Move each palm with the object. Keep the grip rigid and recompute
# elbows using the same upper and lower lengths as the first gesture.
for side,target,source,rot in [
    ("left",s,stone0,composed.as_matrix()),("right",g,glass0,prop_rotation)]:
    hand=v[side]
    hand["wrist"]=(target+rot@(hand["wrist"]-source)).tolist()
    for k in ["aim","thumb"]:
        hand[k]=(rot@hand[k]).tolist()
# The crouched grip is a local adjustment fitted to the barrel.
v["right"]=turn["grip"]
print("head",q.round(3),"rms",np.sqrt(np.mean(np.square(v["errors"]))))
for side,shoulder in zip(["left","right"],v["shoulders"]):
    wrist=np.array(v[side]["wrist"])
    print(side,np.round(shoulder,3),wrist.round(3),np.linalg.norm(wrist-shoulder))
Path(sys.argv[2]).write_text(json.dumps(fit,indent=2)+"\n")
