"""Bake sections of the two adult CC0 MPFB meshes for the clothed crew.

Run python3 scripts/fit-crew-bodies.py <source-directory> from the repo root.
Place base.obj and the two young adult target.gz files there. See SCENE-DETAIL.
The runtime ships millimetre sections. No third-party software is required.
"""
from pathlib import Path
from statistics import mean
import gzip
import hashlib
import json
import math
import sys


def checked(name, digest):
    data = (Path(sys.argv[1]) / name).read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f"Unexpected MPFB source revision for {name}")
    return data


source = checked("base.obj", "8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c")
points, groups = [], {}
for line in source.decode().splitlines():
    row = line.split()
    if not row:
        continue
    if row[0] == "v":
        points.append(tuple(map(float, row[1:4])))
    if row[0] == "g":
        group = groups.setdefault(row[1], [])
    if row[0] == "f":
        group.append(tuple(int(v.split("/")[0])-1 for v in row[1:]))


def model(sex, digest):
    data = checked("caucasian-" + sex + "-young.target.gz", digest)
    shape = points.copy()
    for line in gzip.decompress(data).decode().splitlines():
        i, *delta = line.split()
        shape[int(i)] = tuple(x + float(d) for x, d in zip(points[int(i)], delta))
    return shape


def joint(shape, name):
    ids = set(sum(groups["joint-" + name], ()))
    return tuple(map(mean, zip(*(shape[i] for i in ids))))


def sub(a, b):
    return tuple(x-y for x, y in zip(a, b))


def dot(a, b):
    return sum(x*y for x, y in zip(a, b))


def unit(a):
    length = math.sqrt(dot(a, a))
    return tuple(x / length for x in a)


def cross(a, b):
    return tuple(a[i-2]*b[i-1] - a[i-1]*b[i-2] for i in range(3))


def sections(shape, start, finish, fractions, count, scale, torso=False):
    # Section actual triangles orthogonally to the bone. The nearest
    # outward crossing avoids confusing an arm with the adjacent ribs.
    span = sub(finish, start)
    length = math.sqrt(dot(span, span))
    up = unit(span)
    outer = unit(sub((-1, 0, 0), tuple(-up[0]*a for a in up)))
    front = unit(cross(outer, up))
    if front[2] < 0:
        front = tuple(-a for a in front)
    points = [(dot(d, outer), dot(d, front), dot(d, up)/length)
              for d in (sub(p, start) for p in shape)]
    triangles = [tuple(points[i] for i in (face[0], face[j-1], face[j]))
                 for face in groups["body"] for j in range(2, len(face))]
    rows = []
    for h in fractions:
        lines = []
        for a, b, c in triangles:
            if min(a[2], b[2], c[2]) > h or max(a[2], b[2], c[2]) <= h:
                continue
            seq = []
            for u, v in ((a,b), (b,c), (c,a)):
                if (u[2] <= h) != (v[2] <= h):
                    f = (h-u[2])/(v[2]-u[2])
                    seq.append((u[0]+f*(v[0]-u[0]), u[1]+f*(v[1]-u[1])))
            lines.append(seq)
        if torso:
            # Recentre each rib section between the back and sternum.
            # The pelvis and the thoracic spine lie on different axes.
            hits = [z-x*(v-z)/(u-x) for (x,z),(u,v) in lines if (x<=0) != (u<=0)]
            middle = (min(hits) + max(hits)) / 2
            lines = [[(x,z-middle) for x,z in pair] for pair in lines]
        row = []
        for i in range(count):
            a = math.tau*i/count
            x, z = math.cos(a), math.sin(a)
            best = math.inf
            for ((px,pz), (qx,qz)) in lines:
                dx, dz = qx-px, qz-pz
                det = x*dz-z*dx
                if abs(det) < 1e-10:
                    continue
                t, u = (px*dz-pz*dx)/det, (px*z-pz*x)/det
                if 0 < t < best and -1e-8 <= u <= 1.00000001:
                    best = t
            if not math.isfinite(best):
                raise ValueError((start, h, i))
            row.append(round(scale*best))
        rows.append(row)
    return rows


def head_fit(shape):
    # Re-use the exact vertex order of fit-hearth-heads.py including seams.
    # Register at both eye centres, then constrain motion near the incisor
    # line, the collar hem, and the fitted hair roots.
    ids = {}
    uv = []
    take = False
    for line in source.decode().splitlines():
        row = line.split()
        if not row:
            continue
        if row[0] == "vt":
            uv.append(tuple(map(float, row[1:3])))
        elif row[0] == "g":
            take = row[1] in ("body", "helper-r-eye", "helper-l-eye")
        elif row[0] == "f" and take:
            face = [tuple(int(x)-1 for x in word.split("/")[:2]) for word in row[1:]]
            if not all(points[i][1] >= 5.87 or (points[i][1] >= 5.18 and abs(points[i][0]) <= .98)
                       for i, _ in face):
                continue
            u, v = uv[face[0][1]]
            chart = 0 if v>.90 and u>.70 else 1 if v>.82 else 2 if u<.2 else 3 if v<.146 else 4
            for i, j in face:
                ids[(i,j,chart)] = i
    def ramp(a,b,x):
        t = max(0,min(1,(x-a)/(b-a)))
        return t*t*(3-2*t)
    shift = sub(joint(shape, "r-eye"), joint(points, "r-eye"))
    result = []
    for i in ids.values():
        x,y,z = points[i]
        eyes = 1-ramp(.15,.31,math.hypot(abs(x)-.30, y-7.284))
        mouth = 1-ramp(.25,.42,math.hypot(x, y-6.56))
        amount = .72*ramp(5.95,6.28,y)*(1-ramp(7.58,8.1,y))*ramp(.03,.60,z)
        amount *= 1-max(eyes,mouth)
        delta = sub(shape[i],points[i])
        result.extend(round(1000*amount*(v-d)) for v,d in zip(delta,(0,shift[1],shift[2])))
    return [result[i:i+72] for i in range(0,len(result),72)]


def bake(shape, height):
    skin = {i for face in groups["body"] for i in face}
    ys = [shape[i][1] for i in skin]
    scale = height/(max(ys)-min(ys))
    hip = joint(shape, "pelvis")[1]
    shoulder = joint(shape, "r-shoulder")[1]
    result = {"torso": sections(shape, (0,hip,0), (0,shoulder,0),
                                [i/32 for i in range(36)], 48, scale, torso=True)}
    for part, start, finish in (("sleeve","shoulder","elbow"), ("forearm","elbow","hand"),
                                ("thigh","upper-leg","knee"), ("shin","knee","ankle")):
        result[part] = sections(shape, joint(shape,"r-"+start), joint(shape,"r-"+finish),
                                [i/20 for i in range(4,19)], 24, scale)
    result["face"] = head_fit(shape)
    return result


bodies = {
    "male": bake(model("male", "ffe69537e53148edff2776204ba48cf3bf1f3cbc72966592c8a562ab80b07333"), 1780),
    "female": bake(model("female", "e9d6212373ac5f1e2c596fa145e363385f4d169c3c6c88ede3bab93b681af041"), 1690)
}
with Path("src/crew-body-anatomy.js").open("w") as out:
    out.write("// MakeHuman Community CC0. Generated by scripts/fit-crew-bodies.py. Radii in mm.\n")
    out.write("const crewBodies={\n")
    for name, model in bodies.items():
        out.write(" "+name+":{\n")
        for part, rows in model.items():
            out.write("  "+part+":[\n")
            for row in rows:
                out.write("   "+json.dumps(row, separators=(",",":"))+",\n")
            out.write("  ]"+(".flat()" if part=="face" else "")+",\n")
        out.write(" },\n")
    out.write("};\n")
