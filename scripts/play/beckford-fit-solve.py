"""Fit the three measured skulls and retain the cast's actual body dimensions."""
import json
from pathlib import Path
import sys
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation

def orient(a):
    return Rotation.from_euler('YXZ',np.array(a)*[1,-1,1]).as_matrix()

def solve(joints,guide):
    eye=np.array(guide['camera']['eye'])
    focal=guide['camera']['focal']
    poses={}
    for role in ['rook','kade','van']:
        g=guide[role]
        j=joints[role]
        neck=np.array(j['face-13'])
        neck[1]-=.052
        neck[2]=.01
        obs=np.array(list(g['anchors'].values()))
        rest=np.array([j['face-'+k] for k in g['anchors']])
        def residual(q):
            points=(rest-neck)@orient(q[:3]).T+q[3:]-eye
            projected=points[:,:2]*focal/points[:,2:]+[836,470.5]
            return np.r_[((projected-obs)/6).ravel(),
                         (q[:3]-g['head'])/[.19,.17,.17],
                         (q[3:]-g['origin'])/[.08,.10,.097]]
        result=least_squares(residual,g['head']+g['origin'],loss='soft_l1')
        if not result.success:
            raise RuntimeError(result.message)
        q=result.x
        pivot=np.array([0,.93,0])
        belt=q[3:]-orient(g['chest'])@(neck-pivot)
        err=np.linalg.norm(residual(q)[:obs.size].reshape(-1,2)*6,axis=1)
        shoulders=[]
        for i,side in enumerate(['left','right']):
            s=j[side+'-shoulder'] if role=='van' else j['bones'][i]['s']
            shoulders.append((q[3:]+orient(g['chest'])@(s-neck)).tolist())
        poses[role]=dict(head=q[:3].tolist(),origin=q[3:].tolist(),neck=neck.tolist(),
          belt=belt.tolist(),chest=g['chest'],shoulders=shoulders,errors=err.tolist())
        print(role,np.round(q,3),np.round(belt,3),np.round(err,1),np.round(shoulders,3))
    for side in ["left","right"]:
        poses["van"][side]=guide["van"][side]
    return poses

if __name__=='__main__':
    marks=json.loads(Path('docs/reference/beckford-fit/guide.json').read_text())
    poses=solve(json.loads(Path(sys.argv[1]).read_text()),marks)
    Path(sys.argv[2]).write_text(json.dumps(poses,indent=2)+'\n')
