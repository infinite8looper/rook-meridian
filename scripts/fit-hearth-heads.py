"""Fit the Hearth actors to the pinned CC0 MPFB head. Run from the repo root.

python3.11 scripts/fit-hearth-heads.py /path/to/base.obj
Dependencies: numpy, scipy and Pillow with WebP support.
"""
import argparse
import hashlib
import math
from collections import Counter
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import binary_closing, distance_transform_edt, label, map_coordinates


def head_coordinates(raw):
    xyz = raw.copy()
    xyz[:,0] *= .124
    xyz[:,1] = np.interp(raw[:,1], [5.18,5.87,6.20,6.47,6.56,6.909,7.284,7.46,7.70,8.4967],
                         [1.264,1.335,1.414,1.439,1.450,1.498,1.536,1.555,1.582,1.681])
    xyz[:,2] = .123*raw[:,2]-.069
    # Ease the lower, flared edge of the neck into the existing uniform collar.
    xyz[:,2] += .031*np.clip((6.22-raw[:,1])/.35, 0, 1)
    return xyz


def read_head(path,shape=None):
    if hashlib.sha256(path.read_bytes()).hexdigest() != "8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c":
        raise ValueError("Use the MPFB source pinned in docs/HUMAN-ANIMATION-RESEARCH.md")
    vertices, texcoords, polygons = [], [], []
    group = ""
    for line in path.read_text().splitlines():
        fields = line.split()
        if not fields:
            continue
        if fields[0] == "v":
            vertices.append(list(map(float, fields[1:4])))
        elif fields[0] == "vt":
            texcoords.append(list(map(float, fields[1:3])))
        elif fields[0] == "g":
            group = fields[1]
        elif fields[0] == "f" and group in ("body", "helper-r-eye", "helper-l-eye"):
            face = [tuple(int(k)-1 for k in token.split("/")[:2]) for token in fields[1:]]
            # Carry the actual sternomastoid and nape below the shirt opening.
            # The shoulder blades and chest outside the collar belong to the coat.
            if all(vertices[i][1] >= 5.87 or
                   (vertices[i][1] >= 5.18 and abs(vertices[i][0]) <= .98)
                   for i, _ in face):
                polygons.append(face)
    # Preserve the original eyelid, orbital socket, nostril, inner lip and
    # ear charts. Islands are classified by their original texture location.
    def island(uv):
        u, v = uv
        if v > .90 and u > .70:
            return "eyes"
        if v > .82:
            return "neck"
        if u < .2:
            return "orbit"
        if v < .146:
            return "mouth"
        return "skin"

    points, coords = np.array(vertices), np.array(texcoords)
    keys, groups, triangles = {}, [], []
    for face in polygons:
        chart = island(coords[face[0][1]])
        corners = []
        for v, uv in face:
            key = (v, uv, chart)
            if key not in keys:
                keys[key] = len(keys)
                groups.append(chart)
            corners.append(keys[key])
        for j in range(1, len(corners)-1):
            triangles.append([corners[0], corners[j], corners[j+1]])
    ids = np.array([v for v, _, _ in keys])
    if shape:
        shapes=Path(__file__).with_name("cast-shapes")
        for name,weight in shape.items():
            deltas=np.loadtxt(shapes/(name+".target.gz"))
            points[deltas[:,0].astype(int)] += weight*deltas[:,1:]
    raw = points[ids]
    uv = coords[[u for _, u, _ in keys]].copy()
    charts = np.array(groups)
    for name, box in dict(skin=(.01,.01,.804,.99), neck=(.82,.02,.99,.26),
                          orbit=(.82,.28,.99,.48), eyes=(.82,.51,.99,.70),
                          mouth=(.82,.73,.99,.90)).items():
        selected = charts == name
        q = uv[selected]
        u, v = ((q-q.min(axis=0))/np.ptp(q, axis=0)).T
        uv[selected] = np.column_stack((box[0]+(box[2]-box[0])*u, box[1]+(box[3]-box[1])*(1-v)))
    xyz = head_coordinates(raw)
    faces = np.array(triangles)
    a,b,c = xyz[faces].transpose(1,0,2)
    normals = np.zeros_like(points)
    face_normals = np.cross(b-a,c-a)
    for corner in range(3):
        np.add.at(normals, ids[faces[:,corner]], face_normals)
    normals = normals[ids]
    normals /= np.maximum(np.linalg.norm(normals, axis=1)[:,None], 1.e-12)
    return raw, xyz, normals, uv, faces, charts


def write_geometry(xyz, normals, uv, faces):
    # The only open boundary left by removing the body is the base of the
    # neck. Follow its real edges, joining across the UV seam by position.
    key=[tuple(point) for point in xyz]
    index={point:i for i,point in enumerate(key)}
    edges=Counter(tuple(sorted((key[a],key[b]))) for tri in faces for a,b in zip(tri,np.roll(tri,-1)))
    boundary={}
    for (a,b),count in edges.items():
        if count==1:
            boundary.setdefault(a,[]).append(b)
            boundary.setdefault(b,[]).append(a)
    hem=[next(iter(boundary))]
    while True:
        neighbors=boundary[hem[-1]]
        other=next((p for p in neighbors if len(hem)==1 or p!=hem[-2]),None)
        if other==hem[0]:
            break
        if other is None or other in hem:
            raise ValueError("Incomplete neck seam")
        hem.append(other)
    if len(hem)!=len(boundary):
        raise ValueError("Unexpected boundary on the head")
    # Horizontal sections of the scalp guide overlapping hair locks. Use the
    # outer crossing on every bearing, including the rounded occiput.
    scalp = []
    triangles = xyz[faces]
    sections = np.linspace(1.455, 1.679, 41)
    for height in sections:
        selected = triangles[(triangles[:,:,1].min(axis=1)<=height)&(triangles[:,:,1].max(axis=1)>height)]
        segments = []
        for triangle in selected:
            cut = []
            for a,b in zip(triangle,np.roll(triangle,-1,axis=0)):
                if (a[1]>height)!=(b[1]>height):
                    cut.append((a+(b-a)*(height-a[1])/(b[1]-a[1]))[[0,2]])
            if len(cut)==2:
                segments.append(cut)
        a,b=np.array(segments).transpose(1,0,2)
        edge=b-a
        for i in range(80):
            angle=i*math.tau/80
            dx,dz=math.sin(angle),math.cos(angle)
            det=dx*edge[:,1]-dz*edge[:,0]
            det=np.where(np.abs(det)<1.e-9,1.e-9,det)
            t=(a[:,0]*edge[:,1]-a[:,1]*edge[:,0])/det
            u=(a[:,0]*dz-a[:,1]*dx)/det
            radii=t[(u>=0)&(u<=1)&(t>0)]
            scalp.append(round(10000*max(radii,default=.002)))
    xyz = xyz.copy()
    xyz[:,1] -= 1.392
    rows = np.column_stack((np.rint(xyz*10000), np.rint(normals*1000), np.rint(uv*10000))).astype(int)
    with Path("src/hearth-head-anatomy.js").open("w") as out:
        out.write("// Generated by scripts/fit-hearth-heads.py from MakeHuman Community's CC0 hm08.\n")
        out.write("// xyz in tenths of a millimetre, unit normals x1000, atlas coordinates x10000.\n")
        for label, data in (("hearthHeadVertices", rows), ("hearthHeadFaces", faces), ("hearthNeckHem",np.array([index[p] for p in hem])), ("hearthScalp",np.array(scalp))):
            out.write("const "+label+"=[\n")
            values = data.flatten().tolist()
            for i in range(0,len(values),24):
                out.write(" "+",".join(map(str,values[i:i+24]))+",\n")
            out.write("];\n")


def write_aged_face(path, rest):
    # Work from the pinned, authored vertex targets on the same donor. They
    # alter cheeks, temples, ears and the tissue below the eyes independently.
    targets={"head-age-incr":.93,"nose-scale-depth-incr":.34}
    for side in ["l-","r-"]:
        targets[side+"cheek-bones-incr"]=.52
        targets[side+"ear-scale-incr"]=.28
        targets[side+"eye-bag-incr"]=.54
    _,posed,normals,*_=read_head(path,targets)
    xyz=rest[1]
    # Preserve the physical split at the lips for the measured speech pose.
    # The rim of the collar is also the binding seam for the neck.
    lip=1-smooth((.033-np.abs(xyz[:,1]-1.445))/.024)*smooth((xyz[:,2]-.049)/.025)
    w=lip*smooth((xyz[:,1]-1.352)/.034)
    delta=np.rint((posed-xyz)*w[:,None]*10000).astype(int)
    normal=np.rint((normals-rest[2])*w[:,None]*1000).astype(int)
    ids=np.flatnonzero(np.any(delta,axis=1)|np.any(normal,axis=1))
    with Path("src/crew-aged-face.js").open("w") as out:
        out.write("// Generated by scripts/fit-hearth-heads.py from the pinned CC0 MPFB targets.\n")
        out.write("const crewAgedFace=new Int16Array("+str(len(xyz)*6)+");\n{const patches=[\n")
        for i in ids:
            out.write(" "+",".join(map(str,[i,*delta[i],*normal[i]]))+",\n")
        out.write("];for(let i=0;i<patches.length;i+=7)crewAgedFace.set(patches.slice(i+1,i+7),patches[i]*6)}\n")


def write_speech_shape(path, rest):
    # MPFB's open-mouth target separates the two actual lip loops and
    # rotates the mandible. Keep ordinary speech well below a full gape.
    _, posed, normals, *_ = read_head(path, {"mouth-open": .38})
    delta = np.rint((posed - rest[1]) * 10000).astype(int)
    normal = np.rint((normals - rest[2]) * 1000).astype(int)
    use = np.flatnonzero(np.any(delta, axis=1) | np.any(normal, axis=1))
    with Path("src/crew-speech-shape.js").open("w") as out:
        out.write("// Generated from MPFB's CC0 mouth-open target by scripts/fit-hearth-heads.py.\n")
        out.write(f"const crewSpeechShape=new Int16Array({len(delta)*6});\n{{const edits=[\n")
        for i in use:
            out.write(" "+",".join(map(str,[i,*delta[i],*normal[i]]))+",\n")
        out.write("];for(let i=0;i<edits.length;i+=7)crewSpeechShape.set(edits.slice(i+1,i+7),edits[i]*6)}\n")


def write_mouth(path, teeth_obj, teeth_fit):
    """Use teeth/teeth_base from the April 2024 CC0 MakeHuman system assets.

    https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip
    """
    for source, sha in [
        (path, "8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c"),
        (teeth_obj, "f55198069e55d360c4b4cc7ecb1cc292b2c7665753ab8b65eabf46a8783f2875"),
        (teeth_fit, "9edc3deff3bb97a95c791878064dd069a74a38f95ea6d9707a9ba68d888b3b5c"),
    ]:
        if hashlib.sha256(source.read_bytes()).hexdigest() != sha:
            raise ValueError(f"Unexpected MakeHuman source: {source}")

    def face_ids(line):
        return [int(token.split("/")[0])-1 for token in line.split()[1:]]

    helpers = {name: [] for name in ("helper-upper-teeth", "helper-lower-teeth", "helper-tongue")}
    body, group = [], ""
    for line in path.read_text().splitlines():
        if line.startswith("v "):
            body.append(line.split()[1:4])
        elif line.startswith("g "):
            group = line.split()[1]
        elif line.startswith("f ") and group in helpers:
            helpers[group].append(face_ids(line))
    body = np.asarray(body, float)
    jaw = np.zeros_like(body)
    target = np.loadtxt(Path(__file__).with_name("cast-shapes")/"mouth-open.target.gz")
    jaw[target[:,0].astype(int)] = .38*target[:,1:]
    lower = np.unique(helpers["helper-lower-teeth"])
    upper = np.unique(helpers["helper-upper-teeth"])

    # The offsets in the proxy were authored on a differently proportioned hm08.
    # Apply the per-axis scaling declared in its binding file before articulation.
    lines = teeth_fit.read_text().splitlines()
    scales = []
    for axis, letter in enumerate("xyz"):
        a, b, span = next(line.split()[1:] for line in lines if line.startswith(letter+"_scale "))
        scales.append(abs(body[int(a),axis]-body[int(b),axis])/float(span))
    fit = np.loadtxt(lines[lines.index("verts 0")+1:])
    anchors, weights = fit[:,:3].astype(int), fit[:,3:6]
    if not np.isin(anchors, np.r_[upper,lower]).all():
        raise ValueError("Dental mesh includes unexpected helpers")
    tooth_rest = np.einsum("ij,ijk->ik", weights, body[anchors])+fit[:,6:9]*scales
    tooth_delta = np.einsum("ij,ijk->ik", weights, jaw[anchors])
    # Rotate each offset about its three cage anchors as the mandible opens.
    closed, opened = body[lower], body[lower]+jaw[lower]
    left, _, right = np.linalg.svd((closed-closed.mean(0)).T@(opened-opened.mean(0)))
    rotation = left@right
    on_jaw = np.isin(anchors, lower).all(axis=1)
    offsets = fit[on_jaw,6:9]*scales
    tooth_delta[on_jaw] += offsets@rotation-offsets

    # The donor has a connected gum and palate plus 32 separate crown islands.
    # Keep crowns through the second premolars, the extent visible through the lips.
    tooth_faces = [face_ids(line) for line in teeth_obj.read_text().splitlines() if line.startswith("f ")]
    adjacency = {i:set() for i in range(len(fit))}
    for face in tooth_faces:
        for i in face:
            adjacency[i].update(face)
    crowns = set()
    while adjacency:
        stack, island = [next(iter(adjacency))], set()
        while stack:
            i = stack.pop()
            if i in adjacency:
                island.add(i)
                stack.extend(adjacency.pop(i))
        ids = list(island)
        single_arch = on_jaw[ids].all() or np.isin(anchors[ids],upper).all()
        if single_arch and tooth_rest[ids,2].mean()>1.26:
            crowns.update(island)
    selected = sorted(crowns)
    order = {v:i for i,v in enumerate(selected)}
    faces = [[order[i] for i in f] for f in tooth_faces if f[0] in order]
    materials = on_jaw[selected].astype(int)
    # Seat both arches against the fitted lips. The source crowns overlap at
    # closure; the upper front edge extends below the relaxed upper lip.
    tooth_rest[:,1] -= np.where(on_jaw,.041,.029)
    tooth_rest[:,2] -= np.where(on_jaw,.024,.012)

    # The tongue rests on the moving floor of the mouth. Carry the dorsum with
    # the jaw and fade its translation toward the pharynx, retaining the donor's
    # own small deformations of the tongue surface.
    tongue_ids = np.unique(helpers["helper-tongue"])
    tongue = body[tongue_ids].copy()
    # In this neutral speech pose the tip rests inside the lower incisors.
    settle = smooth((tongue[:,2]-.94)/.40)
    tongue[:,1] -= .052*settle
    tongue[:,2] -= .037*settle
    follow = smooth((tongue[:,2]-.71)/.56)
    jaw_tongue = (tongue-closed.mean(0))@rotation+opened.mean(0)-tongue
    tongue_delta = follow[:,None]*jaw_tongue+jaw[tongue_ids]
    order = {v:len(selected)+i for i,v in enumerate(tongue_ids)}
    faces.extend([order[i] for i in f] for f in helpers["helper-tongue"])
    materials = np.r_[materials,np.full(len(tongue),2)]
    triangles = np.array([[f[0],f[i],f[i+1]] for f in faces for i in range(1,len(f)-1)])
    raw = np.vstack((tooth_rest[selected],tongue))
    rest = head_coordinates(raw)
    posed = head_coordinates(raw+np.vstack((tooth_delta[selected],tongue_delta)))

    def normals(points):
        a,b,c = points[triangles].transpose(1,0,2)
        area = np.cross(b-a,c-a)
        result = np.zeros_like(points)
        for i in range(3):
            np.add.at(result, triangles[:,i], area)
        return result/np.maximum(1e-12,np.linalg.norm(result,axis=1)[:,None])

    n = normals(rest)
    rows = np.column_stack(((rest-[0,1.392,0])*10000,n*1000,(posed-rest)*10000,
                            (normals(posed)-n)*1000,materials))
    with Path("src/crew-mouth-anatomy.js").open("w") as out:
        out.write("// Pinned CC0 MakeHuman Teeth_Base and hm08 tongue, fitted by scripts/fit-hearth-heads.py --dentition.\n")
        for name, data in (("crewMouthVertices",rows),("crewMouthFaces",triangles)):
            out.write("const "+name+"=[\n")
            for row in np.array_split(np.rint(data).astype(int).flatten(),
                                      np.arange(26,data.size,26)):
                out.write(" "+",".join(map(str,row))+",\n")
            out.write("];\n")


def smooth(x):
    t = np.clip(x,0,1)
    return t*t*(3-2*t)

def portrait_without_backdrop(tile):
    # Extend colour from the subject past its silhouette. At a three-quarter
    # angle the neutral source head is a few millimetres wider than either
    # photographed actor. Projecting studio grey into that strip paints a
    # hard grey patch on the moving cheek and leaves a bald spot at the crown.
    rgb=tile.astype(float)
    h,w=rgb.shape[:2]
    u=np.linspace(0,1,w)[None,:,None]
    left=np.median(rgb[:,3:12],axis=1)[:,None,:]
    right=np.median(rgb[:,-12:-3],axis=1)[:,None,:]
    wrong=np.linalg.norm(rgb-(left*(1-u)+right*u),axis=2)<27
    groups,_=label(binary_closing(~wrong,iterations=2))
    inside=groups==groups[h//2,w//2]
    # Separate the neutral backdrop under the mandible from the collar.
    inside &= ~wrong
    nearest=distance_transform_edt(~inside,return_distances=False,return_indices=True)
    return rgb[nearest[0],nearest[1]]


def visible_from(points, faces, samples, horizontal, depth_axis):
    """Orthographic depth test before projecting a portrait onto the skin."""
    axes=[horizontal,1]
    corner=points[:,axes].min(axis=0)-.02
    scale=160
    xy=(points[:,axes]-corner)*scale
    w,h=np.ceil(xy.max(axis=0)).astype(int)+2
    depth=np.full((h,w),-20.)
    for face in faces:
        a,b,c=xy[face]
        lx,ly=np.floor(np.minimum.reduce([a,b,c])).astype(int)
        hx,hy=np.ceil(np.maximum.reduce([a,b,c])).astype(int)
        yy,xx=np.mgrid[ly:hy+1,lx:hx+1]
        det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
        if abs(det)<1e-9:
            continue
        u=((xx-a[0])*(c[1]-a[1])-(yy-a[1])*(c[0]-a[0]))/det
        v=((b[0]-a[0])*(yy-a[1])-(b[1]-a[1])*(xx-a[0]))/det
        keep=(u>=0)&(v>=0)&(u+v<=1)
        z=points[face,depth_axis]
        layer=z[0]+u*(z[1]-z[0])+v*(z[2]-z[0])
        patch=depth[ly:hy+1,lx:hx+1]
        np.maximum(patch,np.where(keep,layer,-20.),out=patch)
    screen=((samples[:,axes]-corner)*scale).T[::-1]
    front=map_coordinates(depth,screen,order=0,mode="nearest")
    sample_depth=samples[:,depth_axis]
    if depth_axis==0:
        sample_depth=np.abs(sample_depth)
    return 1-smooth((front-sample_depth-.024)/.066)


def portrait_coordinates(raw, uv, faces, charts, size):
    # Reproject light-independent colour onto the actual facial topology.
    # Every texel inherits the anatomical position of its original UV triangle.
    position=np.zeros((size,size,3))
    chart=np.full((size,size), "", dtype="U6")
    for face in faces:
        a,b,c=uv[face]*(size-1)
        xmin,ymin=np.floor(np.minimum.reduce([a,b,c])).astype(int)
        xmax,ymax=np.ceil(np.maximum.reduce([a,b,c])).astype(int)
        yy,xx=np.mgrid[ymin:ymax+1,xmin:xmax+1]
        det=np.cross(np.r_[b-a,0],np.r_[c-a,0])[2]
        if abs(det)<1.e-8:
            continue
        u=((xx-a[0])*(c[1]-a[1])-(yy-a[1])*(c[0]-a[0]))/det
        v=((b[0]-a[0])*(yy-a[1])-(b[1]-a[1])*(xx-a[0]))/det
        keep=(u>=0)&(v>=0)&(u+v<=1)
        p,q,r=raw[face]
        position[yy[keep],xx[keep]]=p+u[keep,None]*(q-p)+v[keep,None]*(r-p)
        chart[yy[keep],xx[keep]]=charts[face[0]]
    valid=chart!=""
    x,y,z=position[valid].T
    names=chart[valid]
    frontal_visibility=visible_from(raw,faces,position[valid],0,2)
    side_visibility=visible_from(raw,faces,position[valid],2,0)
    nearest=distance_transform_edt(~valid,return_distances=False,return_indices=True)
    return valid,x,y,z,names,frontal_visibility,side_visibility,nearest


def bake(raw, uv, faces, charts, only=None):
    coordinates={}
    # Portrait-space canal, pupil and nasal tip measured separately in profile.
    # A single affine scale misplaced the profile eye on the cheek in side view.
    profiles={"rook":(.45,.731,.851),"doctor":(.467,.750,.867),"kade":(.463,.723,.825),
              "bartender":(.450,.738,.858),"tobin":(.413,.746,.838),"senet":(.524,.762,.849),
              "mair":(.496,.783,.879),"lookout":(.454,.738,.838),"van-esch":(.467,.746,.850)}
    # Photographic landmarks in each camera: chin, lip line, nose tip, pupils,
    # brow and crown. Screen-left is anatomical right in the frontal portrait.
    heights=[6.17,6.611,6.909,7.284,7.46,8.4967]
    # Measured pupil centres in the frontal wardrobe tiles. Map them onto the
    # actual eye helper centres at ±0.308 donor units before blending profiles.
    eyes={"rook":(.434,.606),"doctor":(.420,.600),"kade":(.431,.622),
          "bartender":(.420,.605),"senet":(.466,.645),"tobin":(.417,.617),
          "lookout":(.426,.613),"mair":(.428,.612),"van-esch":(.426,.612)}
    for source,i,role,front_marks,profile_marks in [
        ("hearth-bar-cast",0,"kade",[.701,.603,.523,.405,.347,.027],[.689,.585,.501,.383,.328,.024]),
        ("hearth-bar-cast",1,"bartender",[.698,.560,.487,.362,.308,.025],[.700,.568,.490,.368,.313,.025]),
        ("arrival-faces",0,"rook",[.688,.543,.471,.345,.294,.024],[.678,.550,.467,.344,.300,.027]),
        ("arrival-faces",1,"doctor",[.687,.545,.465,.346,.296,.031],[.682,.549,.472,.348,.300,.025]),
        ("senet-fieldwork",0,"senet",[.727,.621,.534,.420,.374,.067],[.658,.559,.475,.376,.334,.062]),
        ("greyhaven-shipwright",0,"tobin",[.755,.624,.549,.405,.348,.013],[.734,.610,.540,.392,.346,.016]),
        ("lantern-lookout",0,"lookout",[.707,.577,.504,.380,.321,.010],[.659,.544,.473,.361,.316,.015]),
        ("lantern-fitter",0,"mair",[.701,.584,.492,.388,.335,.014],[.681,.569,.466,.367,.321,.019]),
        ("beckford-researcher",0,"van-esch",[.719,.606,.530,.410,.362,.012],[.698,.585,.505,.389,.351,.012])]:
        if only and only != role:
            continue
        size=2048 if role=="senet" else 1024
        if size not in coordinates:
            coordinates[size]=portrait_coordinates(raw,uv,faces,charts,size)
        valid,x,y,z,names,frontal_visibility,side_visibility,nearest=coordinates[size]
        portrait=np.array(Image.open("assets/art/"+source+".webp").convert("RGB"))
        mid=portrait.shape[0]//2
        front=portrait[:mid,i*mid:(i+1)*mid]
        profile=portrait[mid:,i*mid:(i+1)*mid]
        eye_left,eye_right=eyes[role]
        if role=="senet":
            # The close-up has its own front plate. Register it independently
            # of the wardrobe profile so the eyes sit on their moving helpers.
            front=np.asarray(Image.open("scripts/art/senet-front.webp").convert("RGB"))
            eye_left,eye_right=592/1253,805/1253
            front_marks=np.array([903,776,678,534,482,83])/1253
        def sample(tile,u,v):
            height,width=tile.shape[:2]
            xy=np.vstack((v*(height-1),u*(width-1)))
            return np.stack([map_coordinates(tile[:,:,k].astype(float),xy,order=1,mode="nearest") for k in range(3)],axis=1)
        f_center=(eye_right+eye_left)*.5
        f_u=f_center-((eye_right-eye_left)/.616)*x
        neck=smooth((6.34-y)/.22)
        f_u=f_center+(f_u-f_center)*(1-.58*neck)
        front_v=np.interp(y,heights,front_marks)+.053*np.clip((6.2-y)/.28,0,1)
        side_v=np.interp(y,heights,profile_marks)+.054*np.clip((6.2-y)/.28,0,1)
        ear,eye,nose=profiles[role]
        rear=ear-(eye-ear)*.87/.92
        side_u=np.interp(z,[-.4,.47,1.39,1.681],[rear,ear,eye,nose])
        # The underside of the chin occludes the far cheek in profile.
        # Below it, sample the photographed neck between collar and jaw.
        side_u=side_u*(1-neck)+(.490+.057*z)*neck
        profile_weight=smooth((np.abs(x)-.43)/.32)
        profile_weight=np.maximum(profile_weight,1-smooth((z-.26)/.56))
        front_score=(1-profile_weight)*frontal_visibility
        side_score=profile_weight*side_visibility
        total=front_score+side_score
        profile_weight=np.divide(side_score,total,out=profile_weight.copy(),where=total>.001)
        profile_weight=np.where((names=="eyes")|(names=="orbit"),0,profile_weight)
        f=sample(portrait_without_backdrop(front),f_u,front_v)
        s=sample(portrait_without_backdrop(profile),side_u,side_v)
        # The head narrows from cheekbone to jaw. The frontal camera can see
        # shirt or backing there while the profile still sees the whole cheek.
        jaw_side=smooth((np.abs(x)-.22)/.15)*smooth((1.47-z)/.27)*(1-smooth((y-7.10)/.18))
        missing_skin=1-smooth((f[:,0]-f[:,2]-10)/22)
        profile_weight=np.maximum(profile_weight,jaw_side*missing_skin)
        rgb=f+(s-f)*profile_weight[:,None]
        # From below, the front camera sees the underside of the jaw.
        # The profile camera sees the shirt collar in that same projection.
        # Keep the photographed skin across the jaw hinge and onto the neck.
        neck_skin=sample(front,.516+.074*np.clip(x/.69,-1,1),
                         front_marks[0]+.033+.026*np.clip((6.25-y)/.32,0,1))
        if role=="senet":
            # Register the real neck below the jaw. A single frontal patch
            # concealed the tendon that runs from the ear into the collar.
            down=np.clip((6.24-y)/.66,0,1)
            front_neck=sample(front,.553-.133*np.clip(x/.64,-1,1),.752+.096*down)
            side_neck=sample(profile,.495+.120*np.clip((z-.45)/.65,-1,1),.684+.128*down)
            flank=smooth((np.abs(x)-.27)/.29)
            neck_skin=front_neck+(side_neck-front_neck)*flank[:,None]
        under=smooth((6.53-y)/.34)*smooth((1.36-z)/.44)
        rgb+=under[:,None]*(neck_skin-rgb)
        if role=="senet":
            # A photograph sees only the exposed part of the globe. Projecting
            # the entire portrait here made the upper lashes and the red lower
            # lid turn with the pupil. The fitted eyelid has its own UV island.
            globe=names=="eyes"
            dx=(.308*np.sign(x[globe])-x[globe])/.055
            dy=(7.284-y[globe])/.055
            radius=np.hypot(dx,dy)
            cx=np.where(x[globe]>0,592,805)
            cy=np.where(x[globe]>0,533,530)
            # Complete the limbus behind the upper lid from the clear lower
            # half of the same iris. Keep the original catchlight at the pupil.
            iris_y=np.where((dy<-.38)&(radius>.62),-dy,dy)
            iris=sample(front,(cx+19*dx)/1253,(cy+17*iris_y)/1253)
            # Sample the strip of sclera beside the photographed iris. The
            # fitted globe exposes more of it when the actor glances sideways.
            side=np.where(dx<0,-1,1)
            sclera=sample(front,(cx+side*(24+3*np.minimum(abs(dx),2)))/1253,
                          (cy+5+4*np.clip(dy,-1,1))/1253)
            sclera=.68*sclera+.32*np.array([145.,128.,115.])
            visible_iris=(1-smooth((radius-.91)/.12))*(z[globe]>1.28)
            rgb[globe]=sclera+visible_iris[:,None]*(iris-sclera)
        rgb[names=="mouth"]=[70,41,40]
        img=np.zeros((size,size,3),dtype=np.uint8)
        img[valid]=np.clip(np.rint(rgb),0,255)
        img=img[nearest[0],nearest[1]]
        # Take fibres wholly above the forehead. Suppress the portrait's baked
        # highlights here because separate moving locks receive light in-game.
        height,width=front.shape[:2]
        hair=Image.fromarray(front).crop((int(width*.36),int(height*.087),int(width*.53),int(height*.143)))
        ratio=size//1024
        fibre=np.array(hair.resize((174*ratio,76*ratio),Image.Resampling.LANCZOS)).astype(float)
        middle=np.median(fibre,axis=(0,1))
        img[936*ratio:1012*ratio,840*ratio:1014*ratio]=np.clip(middle+.58*(fibre-middle),0,255).astype(np.uint8)
        if role=="senet":
            # Store the shadow under the lids at their unshifted UVs. During
            # a glance the iris slides beneath this fixed, curved shadow.
            lid=-.78+.15*np.minimum(dx*dx,4)
            shade=.43+.57*smooth((dy-lid+.20)/1.22)
            shade*=1-.16*smooth((dy-.58+.055*np.minimum(dx*dx,4))/.40)
            alpha=np.full(valid.shape,255,dtype=np.uint8)
            alpha[np.nonzero(valid)[0][globe],np.nonzero(valid)[1][globe]]=np.rint(255*shade)
            img=np.dstack((img,alpha[nearest[0],nearest[1]]))
        Image.fromarray(img).save("assets/art/"+role+"-skin.webp",quality=93,method=6)


def bake_warrant_screen():
    """Transfer the two cast portraits onto the lab receiver's cold phosphor."""
    size=224
    yy,xx=np.mgrid[0:size,0:size]
    screen=Image.new("RGB",(2*size,size))
    for index,source in enumerate(["arrival-faces","hearth-bar-cast"]):
        with Image.open("assets/art/"+source+".webp") as actor:
            mid=actor.height//2
            face=actor.crop((int(.13*mid),int(.03*mid),int(.87*mid),int(.88*mid)))
            signal=np.asarray(face.convert("L").resize((size,size),Image.Resampling.LANCZOS))/255.
        beam=np.where(yy%3==0,.76,1.)
        vignette=np.maximum(.65,1-.16*((2*xx/size-1)**2+(2*yy/size-1)**2))
        signal=(.048+.74*signal**.86)*beam*vignette
        phosphor=np.clip(255*(signal[:,:,None]*np.array([.88,.94,1.03])+[.025,.030,.027]),0,255)
        screen.paste(Image.fromarray(phosphor.astype(np.uint8)),(index*size,0))
    screen.save("assets/art/beckford-warrant-screen.webp",quality=94,method=6)


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("obj",type=Path)
    parser.add_argument("--dentition",nargs=2,type=Path,metavar=("TEETH_OBJ","TEETH_MHCLO"),
                        help="Fit the CC0 MakeHuman system assets teeth_base.obj and teeth_base.mhclo")
    parser.add_argument("--role",choices=["rook","doctor","bartender","kade","van-esch","mair","lookout","tobin","senet"])
    args=parser.parse_args()
    if args.dentition:
        write_mouth(args.obj,*args.dentition)
        raise SystemExit(0)
    raw,xyz,normals,uv,faces,charts=read_head(args.obj)
    if not args.role or args.role=="tobin":
        write_aged_face(args.obj,(raw,xyz,normals,uv,faces,charts))
    if not args.role:
        write_speech_shape(args.obj,(raw,xyz,normals,uv,faces,charts))
        write_geometry(xyz,normals,uv,faces)
        bake_warrant_screen()
    bake(raw,uv,faces,charts,args.role)
    print(f"Fitted {len(faces)} triangles across {len(xyz)} skin and eye vertices per actor.")
