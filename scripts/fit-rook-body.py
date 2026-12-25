"""Place the continuous CC0 MPFB mesh in Rook's neutral stance.

Input is a table of triangulated joints on stdin. Clothing is deliberately
absent. Coordinates are mm, up +Y, facing +Z, subject's right +X.
"""
import gzip
import hashlib
import json
from pathlib import Path
import sys
import numpy as np


def source(folder, name, digest):
    raw=(folder/name).read_bytes()
    if hashlib.sha256(raw).hexdigest()!=digest:
        raise ValueError(f'Wrong MakeHuman input {name}')
    return raw


def load(folder, build='male'):
    raw=source(folder,'base.obj','8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c')
    shape,digest={
        'male':('male-young','ffe69537e53148edff2776204ba48cf3bf1f3cbc72966592c8a562ab80b07333'),
        'female':('female-young','e9d6212373ac5f1e2c596fa145e363385f4d169c3c6c88ede3bab93b681af041'),
        'child':('female-child','ad1ce6b7955e4d610b75648ebdcc456cc8aa7e9e46af399f65265164ea39c844')
    }[build]
    morph=source(folder,'caucasian-'+shape+'.target.gz',digest)
    weights=source(folder,'weights.game_engine.json','9f4a773e74ce5ba08415b4f30070338e9f75bae5971b5075b10cd6b9caa58473')
    positions,groups=[],{}
    for line in raw.decode().splitlines():
        f=line.split()
        if not f:
            continue
        if f[0]=='v':
            positions.append(list(map(float,f[1:4])))
        elif f[0]=='g':
            faces=groups.setdefault(f[1],[])
        elif f[0]=='f':
            faces.append([int(z.split('/')[0])-1 for z in f[1:]])
    p=np.array(positions)
    for line in gzip.decompress(morph).decode().splitlines():
        i,*v=line.split()
        p[int(i)]+=np.array(v,float)
    ids=np.unique(groups['body'])
    assert np.array_equal(ids,np.arange(13380))
    p[:,1]-=p[ids,1].min()
    p*=1743/p[ids,1].max()
    p[:,0]*=-1
    tri=[[f[0],f[k+1],f[k]] for f in groups['body'] for k in (1,2)]
    joints={k[6:]:p[np.unique(v)].mean(0) for k,v in groups.items() if k.startswith('joint-')}
    return p[ids],tri,joints,json.loads(weights)['weights']


def unit(x):
    return x/np.linalg.norm(x)


def frame(u,v):
    n=unit(u)
    b=unit(np.cross(n,v))
    return np.array([n,np.cross(b,n),b])


def segment(a,b,c,d,radial=1):
    # Shortest swing maps the long axis without adding a twist.
    u,v=unit(b-a),unit(d-c)
    x,y,z=np.cross(u,v)
    r=np.array([[0,-z,y],[z,0,-x],[-y,x,0]])
    rot=np.eye(3)+r+r@r/(1+np.dot(u,v))
    length=np.linalg.norm(d-c)/np.linalg.norm(b-a)
    basis=rot@(np.eye(3)*radial+(length-radial)*np.outer(u,u))
    return lambda pts:c+(pts-a)@basis.T


def hand_size(j,targets):
    # Joint detectors place the base of the fingers on visible knuckles.
    # Use both hands and omit the thumb when estimating palm length.
    palm=[]
    for side in ('right','left'):
        s=side[0]
        wrist=targets[side+'-wrist']
        for i in range(2,6):
            bone=j[f'{s}-finger-{i}-1']-j[s+'-hand']
            observed=targets[f'{side}-hand-{4*i-3}']-wrist
            palm.append(np.linalg.norm(observed)/np.linalg.norm(bone))
    lengths={}
    for i in range(5):
        for k in range(1,4):
            def span(side):
                a=f'{side}-hand-'
                return np.linalg.norm(targets[a+str(4*i+k+1)]-targets[a+str(4*i+k)])
            a=f'r-finger-{i+1}-'
            source=np.linalg.norm(j[a+str(k+1)]-j[a+str(k)])
            observed=.5*(span('left')+span('right'))
            lengths[i,k]=np.clip(.25*source+.75*observed,.74*source,1.23*source)
    return np.clip(np.median(palm),.81,1.12),lengths


def portrait(p, targets, eye_origin=None):
    # Correspondences on the pinned hm08 topology. Interpolate symmetric
    # offsets over the connected mesh. The hairline and cheek silhouette
    # are not stable point correspondences. Do not constrain them here.
    centre=-5.
    def face(i):
        return targets['face-'+str(i)]
    # Centre the entire head on a single sagittal plane inferred from
    # midline points. Fade the translation through the neck.
    mid=np.median([face(i)[0] for i in [1,4,5,6,168,9,151,0,13,17,152,175,199]])
    anchors=[]
    for v,i in [(294,1),(291,4),(164,5),(135,6),(136,168),(237,151),
                (455,0),(468,13),(496,17),(732,152),(5211,175),(5162,199)]:
        anchors.append((p[v],np.array([centre,*face(i)[1:]])))
    if eye_origin is None:
        eye_origin=np.array([25.8,1608.,98.])
    for a,b,source in [(61,291,p[578]),(468,473,eye_origin)]:
        q=(face(a)+face(b))/2
        q[0]=centre+(face(a)[0]-face(b)[0])/2
        anchors.append((source,q))
        anchors.append(([2*centre-source[0],*source[1:]],[2*centre-q[0],*q[1:]]))
    src,dst=np.array(anchors).transpose(1,0,2)
    def kernel(points):
        z=(points[:,None,:]-src[None,:,:])/[32,25,29]
        return np.exp(-.5*np.sum(z*z,axis=2))
    # Regularize close landmarks. Translate sockets, eyelids and ocular
    # inserts together inside the orbit to preserve the fit of the lids.
    weights=np.linalg.solve(kernel(src)+.32*np.eye(len(src)),dst-src)
    eyes=src[-2:]+kernel(src[-2:])@weights
    region=(p[:,1]>1400)&(p[:,2]>-60)
    points=p[region]
    shift=kernel(points)@weights
    for origin,eye in zip(src[-2:],eyes):
        d=np.linalg.norm(points-origin,axis=1)
        t=np.clip((33-d)/16,0,1)[:,None]
        t=t*t*(3-2*t)
        shift+=t*(eye-origin-shift)
    p[region]+=shift
    t=np.clip((p[:,1]-1420)/75,0,1)
    p[:,0]+=(mid-centre)*t*t*(3-2*t)
    eyes[:,0]+=mid-centre
    return eyes.round(3).tolist()


def fit(folder,marks,build=None,frame_mode=None):
    p,tri,j,w=load(folder,build or 'male')
    targets={k:np.array(v['xyz']) for k,v in marks.items()}
    # Paired observations regularize joint width and height. Keep the
    # measured forearm depth and wrist angles independent on each side.
    def pair(key):
        a,b=targets['right-'+key],targets['left-'+key]
        return np.array([(a[0]-b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2])
    hip=pair('hip')
    shoulder=pair('shoulder')
    # Pose hip keypoints mark the outer hip crease, below the femoral
    # head. Keep the pelvis centred on the donor's standing proportions.
    hip[1]=.35*hip[1]+.65*j['pelvis'][1]
    hip[2]*=.25
    def spine(v):
        t=np.clip((v[:,1]-j['pelvis'][1])/(j['r-shoulder'][1]-j['pelvis'][1]),0,1)[:,None]
        return v*[.96,.972,.94]+(1-t)*[0,hip[1]-.972*j['pelvis'][1],-10]+t*[0,shoulder[1]-.972*j['r-shoulder'][1],-27]
    # Preserve the historical Rook study. New morphs have different
    # orbital heights, depths and jaw lengths even at the same stature.
    # Register the skull at the actual eye centres before local fitting.
    orbit=j['r-eye']
    offset=np.array([0.,*orbit[1:]])
    horizontal=np.clip(30./orbit[0],.86,1.045)
    chin=99./(orbit[1]-p[732,1])
    crown=109./(1743.-orbit[1])
    # Calibrated studies measure the anatomical eye centres in the same
    # standing frame as the limbs. Set the whole skull here so the local
    # landmark solve does not have to pull the face away from its cranium.
    origin=np.array([-5.,1608.,95.])
    if frame_mode=='measured':
        origin[1:]=(targets['face-468'][1:]+targets['face-473'][1:])/2
    elif frame_mode is not None:
        raise ValueError('Unknown portrait frame')
    def head(v):
        if build:
            q=(v-offset)*[horizontal,1.,.95]
            q[...,1]*=np.where(q[...,1]<0,chin,crown)
            return q+origin
        return (v-[0,1635,130])*[1.055,1.01,1.01]+[-5,1608,98]
    transform={key:spine for key in w}
    transform['head']=head
    transform['neck_01']=lambda v:(spine(v)+head(v))*.5
    regions={}
    size,lengths=hand_size(j,targets)
    digits={}
    for side,sign in [('right',1),('left',-1)]:
        s=side[0]
        mask=np.array([sign,1,1])
        joint=lambda k:j[s+'-'+k]
        target=lambda k:targets[side+'-'+k]
        S=shoulder*mask
        E=target('elbow')
        W=target('wrist')
        A=pair('ankle')*mask
        K=pair('knee')*mask
        H=hip*mask
        transform['clavicle_'+s]=segment(joint('clavicle'),joint('shoulder'),spine(joint('clavicle')[None])[0],S)
        transform['upperarm_'+s]=segment(joint('shoulder'),joint('elbow'),S,E)
        transform['lowerarm_'+s]=segment(joint('elbow'),joint('hand'),E,W)
        transform['thigh_'+s]=segment(joint('upper-leg'),joint('knee'),H,K)
        transform['calf_'+s]=segment(joint('knee'),joint('ankle'),K,A)
        # Index-to-little direction controls roll. Keep a single transform
        # across each palm and use the observed digit axes below it.
        old=frame(joint('finger-3-1')-joint('hand'),joint('finger-5-1')-joint('finger-2-1'))
        new=frame(target('hand-9')-W,target('hand-17')-target('hand-5'))
        def palm(v,B=old.T@np.diag([size,.97,1])@new,origin=joint('hand'),dest=W):
            return dest+(v-origin)@B
        transform['hand_'+s]=palm
        for i,name in enumerate(['thumb','index','middle','ring','pinky']):
            base=joint(f'finger-{i+1}-1')
            root=palm(base)
            if name=='thumb':
                # The thumb metacarpal can oppose across the palm.
                # Blend its measured base with the donor attachment.
                root+=.15*(target('hand-1')-root)
            chain=[root.tolist()]
            for k in range(1,4):
                tip=joint(f'finger-{i+1}-{k+1}')
                # Use a shared length and let each side keep its bend.
                direction=target('hand-'+str(i*4+k+1))-target('hand-'+str(i*4+k))
                end=root+lengths[i,k]*unit(direction)
                transform[f'{name}_0{k}_{s}']=segment(base,tip,root,end)
                chain.append(end.tolist())
                base,root=tip,end
            digits[side+'-'+name]=chain
        sole=A.copy()
        sole[1]=92
        def foot(v,origin=joint('ankle'),dest=sole,sgn=sign):
            return dest+(v-origin)@np.array([[.97,0,-.08*sgn],[0,1,0],[.08*sgn,0,.91]])
        transform['ball_'+s]=transform['foot_'+s]=foot
    total=np.zeros(len(p))
    out=np.zeros_like(p)
    for name,weights in w.items():
        if not weights:
            continue
        idx,value=np.array(weights).T
        keep=idx<len(p)
        idx=idx[keep].astype(int)
        value=value[keep]
        out[idx]+=transform[name](p[idx])*value[:,None]
        total[idx]+=value
        group='core'
        if name.endswith(('_r','_l')):
            group=name[-1]+('leg' if name.split('_')[0] in ('ball','foot','calf','thigh') else 'arm')
        regions.setdefault(group,np.zeros(len(p)))[idx]+=value
    if total.min()<.8:
        raise ValueError('Missing body weights')
    out/=total[:,None]
    labels=np.array(list(regions))[np.argmax(list(regions.values()),axis=0)]
    eyes=portrait(out,targets,head(orbit) if build else None)
    return dict(name='Flight base layer',kind='body',eyes=eyes,digits=digits,vertices=out.round(3).tolist(),
                triangles=tri,areas=labels.tolist())


if __name__=='__main__':
    json.dump(fit(Path(sys.argv[1]),json.load(sys.stdin),*sys.argv[2:]),sys.stdout,separators=(',',':'))
