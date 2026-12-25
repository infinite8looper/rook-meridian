"""Extract an open hand for supported gestures from the pinned MPFB CC0 body.

python3.11 scripts/fit-crew-hands.py base.obj
Add --standing scripts/play/rook-hand-rest.mjs to export only neutral hand depths.
Requires numpy. The game mirrors this mesh for the other hand.
"""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np


def unit(a):
    return a/np.linalg.norm(a)


def pack_mesh(xyz, faces):
    normals=np.zeros_like(xyz)
    a,b,c=xyz[faces].transpose(1,0,2)
    face_n=np.cross(b-a,c-a)
    for k in range(3):
        np.add.at(normals,faces[:,k],face_n)
    normals/=np.maximum(np.linalg.norm(normals,axis=1)[:,None],1.e-12)
    return np.column_stack((np.rint(xyz*10000),np.rint(normals*1000))).astype(int)


def writing_pose(vertices, chains):
    # Centrelines in metres for an opposed thumb and index on an 8 mm pencil.
    # Preserve each phalanx's donor length. The middle finger supports the
    # shaft from below, and the two remaining fingertips rest on the page.
    targets=[[-.040,-.037,.117],[-.022,-.035,.119],[-.016,-.050,.116],
             [.020,-.061,.095],[.041,-.059,.088]]
    bends=[[-.054,-.035,.093],[-.026,.007,.136],[.004,-.008,.138],
           [.025,-.011,.123],[.043,-.012,.111]]
    poses=[]; weights=[]
    for joints,target,bend in zip(chains,targets,bends):
        lengths=np.linalg.norm(np.diff(joints,axis=0),axis=1)
        q=joints.copy();q[1]=bend
        for _ in range(32):
            q[-1]=target
            for i in range(2,-1,-1):
                q[i]=q[i+1]+lengths[i]*unit(q[i]-q[i+1])
            q[0]=joints[0]
            for i in range(3):
                q[i+1]=q[i]+lengths[i]*unit(q[i+1]-q[i])
        for i in range(3):
            a,b=joints[i:i+2];u=unit(b-a);v=unit(q[i+1]-q[i])
            angle=np.cross(u,v);x,y,z=angle
            skew=np.array([[0,-z,y],[z,0,-x],[-y,x,0]])
            rotation=np.eye(3)+skew+skew@skew/(1+np.dot(u,v))
            poses.append((vertices-a)@rotation.T+q[i])
            along=np.clip((vertices-a)@u,0,lengths[i])
            distance=np.linalg.norm(vertices-a-along[:,None]*u,axis=1)
            weights.append(np.exp(-.5*(distance/.008)**2))
    influence=np.asarray(weights)
    wrist=np.clip((.089-vertices[:,2])/.051,0,1)
    # A soft palm anchor supports the roots while leaving each distal
    # chain free to turn. Normalize only across joints near that vertex.
    weights=np.vstack([influence,.001+.70*wrist**2])
    return np.einsum("ij,ijk->jk",weights/weights.sum(axis=0),np.stack([*poses,vertices]))


def cup_pose(vertices, chains):
    # Work in mm in the mug frame. Each point gives height above the
    # table, depth toward the camera and distance from the cup axis.
    wrist=np.array([30.,24.,214.])
    targets=np.array([
        [[77,12,177],[100,-4,162],[123,-7,116],[127,-4,83]],
        [[99,30,117],[99,23,93],[98,2,83],[99,-17,97]],
        [[75,34,122],[75,22,92],[75,0,82],[75,-17,100]],
        [[54,35,123],[54,23,95],[54,1,82],[54,-17,99]],
        [[35,33,120],[35,23,98],[35,8,88],[35,-10,88]]
    ],dtype=float)
    poses=[];weights=[]
    for finger,(joints,dest) in enumerate(zip(chains,targets)):
        q=(dest-wrist)*[-.001,.001,-.001]
        for j in range(3):
            a,b=joints[j:j+2]
            u=unit(b-a)
            v=unit(q[j+1]-q[j])
            # Carry each donor segment into the grasp, preserving the
            # axis of the nail across a bent joint.
            def basis(direction):
                across=np.array([1.,0.,0.])
                if finger==0: across=np.array([0.,1.,0.])
                normal=unit(np.cross(direction,across))
                return np.stack([np.cross(normal,direction),normal,direction])
            local=(vertices-a)@basis(u).T
            gap=local[:,2]-np.clip(local[:,2],0,np.linalg.norm(b-a))
            distance2=np.sum(local[:,:2]**2,axis=1)+gap**2
            weights.append(np.exp(-.5*distance2/.006**2))
            local[:,2]*=np.linalg.norm(q[j+1]-q[j])/np.linalg.norm(b-a)
            local[:,:2]*=1.13
            poses.append(local@basis(v)+q[j])
    # The heel rests on its ulnar edge while the back of the hand rises
    # to meet the knuckles. The thumb pad follows the first metacarpal.
    palm=vertices.copy()
    t=np.clip((palm[:,2]-.005)/.087,0,1)
    palm[:,0]=palm[:,0]*1.12-.041*t
    palm[:,1]=palm[:,1]*1.28+.009*t
    palm[:,2]*=.97
    weights=np.vstack([*weights,.00001+1.1*(1-t)**2])
    result=np.einsum("ij,ijk->jk",weights/weights.sum(axis=0),np.stack([*poses,palm]))
    # The fingers close against one another on the exposed side of
    # the strap. Broaden the soft pads about each proximal joint.
    # Taper to zero inside the loop and at the thumb and wrist.
    height=.030-result[:,0]
    depth=.024+result[:,1]
    rise=np.clip(np.minimum(height-.023,.111-height)/.011,0,1)
    front=np.clip((depth-.014)/.015,0,1)
    across=np.clip((result[:,2]-.042)/.043,0,1)
    joints=np.array([.023,.035,.0445,.054,.0645,.075,.087,.099,.111])
    phase=np.interp(height,joints,np.arange(len(joints)))
    result[:,0]+=.0026*np.sin(phase*np.pi)*front*rise*across
    # Spread the heel against the table and ease the hard hollow
    # beneath the little finger without shifting the wrist joint.
    pad=np.clip((.050-height)/.027,0,1)*np.exp(-((result[:,2]-.048)/.026)**2)
    result[:,0]+=np.minimum(np.maximum(height-.0006,0)*.76,.007)*pad
    result[:,1]+=.003*pad
    # Sculpt only the exposed skin. Preserve the palm and the contact
    # patches inside the handle as the last two joints curl around it.
    u,v,w=.030-result[:,0],.024+result[:,1],.214-result[:,2]
    def ease(t):
        t=np.clip(t,0,1)
        return t*t*(3-2*t)
    def bump(x,centre,width):
        return np.exp(-((x-centre)/width)**2)
    outer=ease((v-.020)/.015)*ease((u-.003)/.024)
    # The metacarpals fan out from the wrist toward the four knuckles.
    # Let a tendon rise under the skin on each line. The middle finger
    # leads, the little finger sits deeper in the grasp.
    relief=np.zeros_like(u)
    for h,z,rise in [(.099,.117,.0052),(.075,.122,.0065),
                     (.054,.123,.0048),(.035,.120,.0032)]:
        along=ease((.212-w)/(.212-z))
        centre=.039+(h-.039)*(.44+.56*along)
        relief+=rise*bump(u,h,.010)*bump(w,z,.012)
        relief+=.0022*bump(u,centre,.005)*bump(w,.154,.035)
        relief+=.0028*bump(u,h,.008)*bump(w,z-.024,.008)
    # Fill the hollow on the thumb side and round out the ulnar pad.
    relief+=.006*bump(w,.192,.039)*bump(u,.046,.039)
    relief+=.004*bump(w,.151,.032)*bump(u,.030,.019)
    result[:,1]+=outer*relief
    result[:,0]-=.009*bump(w,.194,.038)*ease((u-.035)/.025)
    result[:,0]+=.009*bump(w,.138,.035)*bump(u,.028,.019)*outer
    result[:,0]+=.005*bump(w,.103,.023)*bump(u,.039,.021)*outer
    # Spread the outer knuckles toward the gaps, preserving the pads
    # inside the handle. Use a smooth monotone height map so adjacent
    # skin surfaces approach without crossing.
    level=.030-result[:,0]
    h=np.array([.002,.023,.035,.046,.054,.065,.075,.087,.099,.109,.124])
    fill=np.array([.001,.012,.030,.044,.055,.066,.077,.089,.102,.113,.124])
    pressed=ease((v-.010)/.014)*ease((.180-w)/.067)
    result[:,0]-=(np.interp(level,h,fill)-level)*pressed*ease((.13-level)/.008)
    result[:,1]+=.005*pressed*bump(level,.071,.058)
    # The backs of the fingers turn into the handle rather than ending
    # in a straight vertical line of identical cylinders.
    result[:,2]+=.005*pressed*bump(w,.099,.034)*bump(level,.075,.040)
    # Roll the weight of the closed hand onto the little-finger side.
    # Keep the inner pads against the strap. Only the exposed skin
    # below and in front of the grip can spread onto the oak.
    u,v,w=.030-result[:,0],.024+result[:,1],.214-result[:,2]
    outside=ease((v-.017)/.016)*ease((.20-w)/.050)
    low=bump(w,.120,.050)*ease((.064-u)/.038)
    result[:,0]+=outside*low*.009*np.tanh(np.maximum(u-.0006,0)/.010)
    result[:,1]+=.002*outside*bump(u,.039,.020)
    # The phalanges wrap farther round the silhouette than the pads
    # inside the strap. Leave the roots anchored at the knuckles.
    roll=ease((.098-w)/.020)*ease((u-.039)/.025)*(1-ease((u-.108)/.009))
    result[:,2]+=.006*roll*ease((v-.001)/.013)+.005*outside*bump(w,.096,.025)*ease((u-.048)/.024)
    # Flatten the index pad against the side of the thumb. Keep the
    # lifted edge in front of the steel, outside its ten mm half-width.
    result[:,0]-=.004*ease((u-.091)/.018)*ease((v-.012)/.014)*bump(w,.096,.038)
    # Distribute pressure through the side of the palm. A smooth stop
    # rounds the pad into a small contact patch without folding the mesh.
    height=.030-result[:,0]
    contact=.00035+.0014*np.logaddexp(0,(height-.005)/.0014)
    result[:,0]+=outside*(height-contact)*ease((.024-height)/.009)
    # Oppose the thumb over the returned top of the strap.
    thumb=ease((u-.109)/.010)*ease((.155-w)/.042)*(1-ease((v-.005)/.013))
    result[:,2]+=.008*thumb
    result[:,0]-=.0025*thumb*ease((.126-u)/.006)
    result[:,1]+=.003*thumb*ease((v+.005)/.009)
    # Tuck the cut edge inside the band. Blend out before the thumb
    # saddle so the projected knuckles and the handle contact stay put.
    join=ease((.027-result[:,2])/.064)
    result[:,0]*=1.-.28*join
    result[:,1]=result[:,1]*(1.-.57*join)+.005*join
    return result


def crossed_pose(vertices, chains, upper):
    # Kade rests her left hand across the right. Bend the digits in
    # their own frames, preserve individual segment lengths and bring
    # the fingers together rather than flattening the whole hand.
    poses, weights = [], []
    x, y, z = vertices.T
    cuff = np.clip((.10-z)/.085, 0, 1)
    palm = vertices.copy()
    palm[:, 0] *= 1.08 + .28*cuff
    palm[:, 1] *= 1.22 + .35*cuff
    palm[:, 1] += .007*np.exp(-((z-.082)/.052)**2)
    if upper:
        # The back of the wrist rises into the cuff. Maintain contact
        # below the palm as the extensor tendons approach the knuckles.
        palm[:, 1] += .014*np.exp(-((z-.018)/.054)**2)*np.clip((y+.005)/.017,0,1)
        # Carry the dorsal contour back through the tilted cuff. The
        # underside stays planted against the supporting hand.
        back = np.clip((y+.002)/.015, 0, 1)*np.exp(-((z-.008)/.033)**2)
        palm[:, 1] += .009*back
        palm[:, 0] *= 1+.12*back
    palm[:, 1] -= (.001 if upper else .008)*np.exp(-((z-.04)/.041)**2)
    # Flexion of the three segments relative to the plane of the palm.
    # The lower hand is supported by the table. The last joint needs
    # only a little more flexion than the middle one. Set the pad near
    # the plane before compression so the nail retains a rounded end.
    pitch = ([[12, 23, 32], [26, 44, 59], [32, 52, 61],
              [39, 56, 63], [45, 61, 68]] if upper else
             [[9, 11, 14], [12, 27, 41], [9, 25, 40],
              [8, 27, 41], [8, 28, 41]])
    for f, joints in enumerate(chains):
        root = joints[0].copy()
        root[0] *= 1.08
        # Cup the palm along the transverse metacarpal arch. The
        # outer two rays move most while the thumb stays supported.
        root[1] += [.007,-.006,.0036,-.0004,-.012][f] if upper else .002
        if upper:
            root[2] += [0,.003,0,0,.005][f]
        yaw = np.radians(([-33, -7, 1, 2, 2] if upper else [-33, -5, 1, 2, 5])[f])
        for j, angle in enumerate(np.radians(pitch[f])):
            a, b = joints[j:j+2]
            u = unit(b-a)
            v = np.array([np.sin(yaw)*np.cos(angle), -np.sin(angle),
                          np.cos(yaw)*np.cos(angle)])
            axis = np.cross(u, v)
            i, k, l = axis
            skew = np.array([[0, -l, k], [l, 0, -i], [-k, i, 0]])
            rotation = np.eye(3)+skew+skew@skew/(1+np.dot(u, v))
            length = np.linalg.norm(b-a)
            along = np.clip((vertices-a)@u, 0, length)
            radial = vertices-a-along[:, None]*u
            # Round out the knuckle and taper towards the nail.
            radius = (.32-.047*j)+.085*np.exp(-(along/.005)**2)
            poses.append(root+(vertices-a+radius[:, None]*radial)@rotation.T)
            weights.append(np.exp(-.5*np.sum(radial**2, axis=1)/.0064**2))
            root = root+length*v
    anchor = np.clip((.102-z)/.042, 0, 1)
    weights = np.vstack([weights, .00002 + .42*anchor**2])
    result = np.einsum("ij,ijk->jk", weights/weights.sum(axis=0), np.stack([*poses, palm]))
    if not upper:
        # The soft pad bears on the wood at the underside of the palm.
        result[:, 1] -= .005*np.clip((.006-result[:, 1])/.018,0,1)*np.clip((.089-z)/.034,0,1)
        # Roll weight onto the hypothenar pad and the outside of the
        # little finger. Apply a continuous change to the whole surface
        # so neighbouring digits keep their clearance as the flesh yields.
        across, high, reach = result.T
        side = np.clip((across+.009)/.049,0,1)
        side = side*side*(3-2*side)
        heel = np.exp(-((reach-.093)/.049)**2)
        result[:, 1] -= side*heel*(.003+.011*np.clip((.012-high)/.024,0,1))
        result[:, 1] += .002*np.exp(-((reach-.101)/.022)**2)*np.clip(high/.014,0,1)
        result[:, 1] = -.029 + .003*np.logaddexp(0, (result[:, 1]+.029)/.003)
    else:
        # Promote the four extensor ridges on the visible back, keeping
        # the contact side and pads seated against the opposite hand.
        across, high, reach = result.T
        back = np.clip((high-.002)/.016,0,1)*np.exp(-((reach-.060)/.047)**2)
        result[:, 1] += back*(.004+.0016*np.cos(298*across))
        # Distribute the bend from the cuff through the heel of the hand.
        # At the metacarpals the whole grip turns about the palm centre,
        # keeping all the pads in place as the forearm settles on the oak.
        blend = np.clip((reach+.007)/.054, 0, 1)
        # Let the supporting palm compress the underside of the wrist.
        blend = np.maximum(blend, np.clip((.006-high)/.021, 0, 1))
        bend = UPPER_FLEXION * blend*blend*(3-2*blend)
        c, s = np.cos(bend), np.sin(bend)
        result[:, 1], result[:, 2] = c*high-s*(reach-.085), .085+s*high+c*(reach-.085)
    return result


# Palm centres relative to the bench mark and rotations in radians. The
# hands move together. Export these same transforms for the runtime IK,
# so the baked contact lighting cannot drift away from the supported pose.
UPPER_FLEXION = .105
KADE_PALMS = {
    1: dict(offset=[-.477, .809, -.0545], yaw=-2.869, pitch=0),
    -1: dict(offset=[-.531, .852, .065], yaw=-.279, pitch=-.335+UPPER_FLEXION),
}


def nail_beds(neutral, chains):
    """Bind the nail and its pale edge in the distal phalanx frame."""
    mask=np.zeros((len(neutral),2))
    for i, chain in enumerate(chains):
        tip=chain[-1]
        axis=unit(tip-chain[-2])
        # The opposed thumb presents its outer side, not the palm side.
        dorsal=[-1., 0., 0.] if i==0 else [0., 1., 0.]
        across=unit(np.cross(dorsal,axis))
        back=np.cross(axis,across)
        x,y,z=((neutral-tip)*1000 @ np.stack([across,back,axis]).T).T
        width=[5.6,4.3,4.6,4.3,3.5][i]
        length=[12.,10.,11.,10.,8.][i]
        radius=(np.abs(x/width)**3+np.abs((z+length*.60)/(length*.5))**3)**(1/3)
        bed=np.clip((1.25-radius)/.47,0,1)*np.clip((y-1.6)/1.6,0,1)
        edge=bed*np.clip((z+length*.33)/(length*.15),0,1)
        mask=np.maximum(mask,np.column_stack([bed,edge]))
    return np.rint(mask*255).astype(int)


def skin_area(xyz, faces):
    x, y, z = xyz[faces].transpose(1, 0, 2)
    area = np.linalg.norm(np.cross(y-x, z-x), axis=1)/2
    return np.bincount(faces.ravel(), np.repeat(area/3, 3))


def palm_light(hands, faces):
    """Integrate the solid angle of nearby skin across both palms."""
    points, normals, areas = [], [], []
    for side, hand in hands.items():
        pose = KADE_PALMS[side]
        yaw, pitch = pose["yaw"], pose["pitch"]
        s, c = np.sin(yaw), np.cos(yaw)
        a, b = np.sin(pitch), np.cos(pitch)
        basis = np.array([[side*c, 0, -side*s], [-s*a, b, -c*a], [s*b, a, c*b]])
        local = hand[:, :3]*.0001
        xyz = pose["offset"] + (local-[0, 0, .085]) @ basis * .984
        points.append(xyz)
        normals.append(hand[:, 3:]*.001 @ basis)
        areas.append(skin_area(xyz, faces))

    light=skin_light(np.vstack(points), np.vstack(normals), np.concatenate(areas))
    return np.split(light, 2)


def grip_light(hand, faces):
    """Amount of light that reaches each vertex when the grip closes."""
    points=hand[:, :3]*.0001
    return skin_light(points, hand[:, 3:]*.001, skin_area(points, faces))


def skin_light(p, n, area):
    light = np.ones(len(p))
    for i, point in enumerate(p):
        delta = p-point
        d2 = np.einsum("ij,ij->i", delta, delta)
        # Approximate the surface at each neighbour by a facing disc.
        # Fall off over 35 mm, leaving room for bounce off the table.
        visible = (d2 < .035**2) & (d2 > .0005**2)
        ray, r2 = delta[visible], d2[visible]
        facing = np.maximum(0, ray @ n[i])
        other = np.maximum(0, -np.einsum("ij,ij->i", ray, n[visible]))
        solid = area[visible]/(np.pi*r2 + area[visible])
        shade = np.sum(facing*other/r2 * solid * (1-r2/.035**2)**2)
        light[i] = .42+.58*np.exp(-2.2*shade)
    return np.rint(255*light).astype(int)


def build(path, standing=None):
    if hashlib.sha256(path.read_bytes()).hexdigest()!="8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c":
        raise ValueError("Use the hm08 body revision in docs/HUMAN-ANIMATION-RESEARCH.md")
    vertices, groups = [], {}
    for line in path.read_text().splitlines():
        s=line.split()
        if not s:
            continue
        if s[0]=="v":
            vertices.append(list(map(float,s[1:4])))
        elif s[0]=="g":
            faces=groups.setdefault(s[1],[])
        elif s[0]=="f":
            faces.append([int(t.split("/")[0])-1 for t in s[1:]])
    pts=np.array(vertices)
    def joint(name):
        return pts[np.unique(groups["joint-r-"+name])].mean(axis=0)
    wrist=joint("hand")
    along=unit(joint("finger-3-1")-wrist)
    across=joint("finger-5-1")-joint("finger-2-1")
    across=unit(across-along*(along@across))
    up=-np.cross(along,across)
    xyz=(pts-wrist)@np.vstack([across,up,along]).T*.10
    joint_space=np.vstack([across,up,along]).T*.10
    chains=np.array([[(joint(f"finger-{finger}-{link}")-wrist)@joint_space
                      for link in range(1,5)] for finger in range(1,6)])
    # Keep the natural topology and silhouette of individual nails, knuckles
    # and thumb web. The forearm continues under the cuff for a short overlap.
    mask=(xyz[:,2]>-.047)&(xyz[:,2]<.21)&(np.abs(xyz[:,0])<.091)&(np.abs(xyz[:,1])<.078)
    polygons=[p for p in groups["body"] if np.all(mask[p])]
    # Pronation relaxes the tendons and spreads the thumb pad against the oak.
    # Compress only the lowermost soft tissue touched by the supporting plane.
    neutral=xyz.copy()
    xyz[:,1]+= .007*np.exp(-((xyz[:,2]-.095)/.035)**2)
    xyz[:,1]=-.025+.003*np.logaddexp(0,(xyz[:,1]+.025)/.003)
    faces=np.array([[p[0],p[j+1],p[j]] for p in polygons for j in range(1,len(p)-1)])
    unique,remap=np.unique(faces.flatten(),return_inverse=True)
    faces=remap.reshape(faces.shape)
    xyz=xyz[unique]
    # The wrist cut is inside the sleeve. Close and flatten that opening so
    # the complete hand can also be viewed independently in either renderer.
    from collections import Counter
    edges=Counter(tuple(sorted((a,b))) for face in faces for a,b in zip(face,np.roll(face,-1)))
    rim=set(q for edge,n in edges.items() if n==1 for q in edge)
    if any(xyz[i,2]>0 for i in rim):
        raise ValueError("Cut intersects visible skin")
    center=len(xyz)
    xyz=np.vstack([xyz,np.mean(xyz[list(rim)],axis=0)])
    end=[]
    for face in faces:
        for a,b in zip(face,np.roll(face,-1)):
            if edges[tuple(sorted((a,b)))]==1:
                end.append([b,a,center])
    faces=np.vstack([faces,end])
    neutral=neutral[unique]
    neutral=np.vstack([neutral,np.mean(neutral[sorted(rim)],axis=0)])
    rows=pack_mesh(xyz,faces)
    if standing:
        # X/Z, winding and vertex order are shared with the table pose.
        # Refuse to mix revisions even if their triangle counts match.
        source = Path("src/crew-hand-anatomy.js").read_text()
        for name, data in [("crewHandVertices", rows), ("crewHandFaces", faces)]:
            arr = source.split("const "+name+"=[", 1)[1].split("];", 1)[0]
            if not np.array_equal(np.fromstring(arr.strip().rstrip(","), sep=","), data.ravel()):
                raise ValueError("Hand topology or pose changed in "+name)
        depths = np.rint(neutral[:,1]*10000).astype(int)
        with standing.open("w") as out:
            out.write("// Generated by scripts/fit-crew-hands.py --standing from MakeHuman CC0 hm08.\n")
            out.write("// Palm depths in 0.1 mm, indexed as crewHandVertices.\nexport const depths=new Int16Array([\n")
            for i in range(0,len(depths),24):
                out.write(" "+",".join(map(str,depths[i:i+24]))+",\n")
            out.write("]);\n")
            out.write("// Thumb through little finger, base to tip, in millimetres.\n")
            out.write("export const joints="+json.dumps(np.round(chains*1000,2).tolist())+";\n")
        return
    writing=pack_mesh(writing_pose(neutral,chains),faces)
    lower = pack_mesh(crossed_pose(neutral, chains, False), faces)
    upper = pack_mesh(crossed_pose(neutral, chains, True), faces)
    grip = pack_mesh(cup_pose(neutral,chains),faces)
    lower_light, upper_light = palm_light({1: lower, -1: upper}, faces)
    with Path("src/crew-hand-anatomy.js").open("w") as out:
        out.write("// Generated by scripts/fit-crew-hands.py from MakeHuman Community's CC0 hm08.\n")
        for name,values in [("crewHandVertices",rows),("crewHandFaces",faces),("crewWritingHand",writing),("crewCupHand",grip),("crewGripLight",grip_light(grip, faces)),
                            ("crewNails",nail_beds(neutral, chains)),
                            ("kadeLowerHand",lower),("kadeUpperHand",upper),
                            ("kadeLowerLight",lower_light),("kadeUpperLight",upper_light)]:
            out.write("const "+name+"=[\n")
            flat=values.ravel().tolist()
            for i in range(0,len(flat),24):
                out.write(" "+",".join(map(str,flat[i:i+24]))+",\n")
            out.write("];\n")
        out.write("const kadePalms="+json.dumps(KADE_PALMS)+";\n")
    print(len(xyz),"hand vertices,",len(faces),"triangles")


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("obj",type=Path)
    parser.add_argument("--standing",type=Path)
    args=parser.parse_args()
    build(args.obj, args.standing)
