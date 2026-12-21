"""Fit opening landmarks in pixels to the shipped pilot skeletons.

Run at the repository root. The origin is [93, 0, 3] m before the whole bench moves down the bay.
The first eight variables specify camera position, yaw relative to -X,
pitch, focal length in pixels, and the x/z centre of the ignition key.
The following 21 per pilot describe torso angles, belt position, head
angles and the left and right elbow/wrist targets in that order.
The runtime IK solver reconstructs the actual, constant-length arms.
"""

import json
import subprocess
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares

A = json.loads(Path("docs/reference/motor-pool/targets.json").read_text())
model = json.loads(
    subprocess.check_output(["node", "scripts/play/motor-blocking.mjs", "--measure"])
)
M = {k: np.asarray(v) - [93, 0, 3] for k, v in model["marks"].items()}
rests = model["skeletons"]


def lens(c):
    x, y, z, yaw, pitch, f = c
    F = np.array(
        [-np.cos(yaw) * np.cos(pitch), np.sin(pitch), np.sin(yaw) * np.cos(pitch)]
    )
    R = np.array([np.sin(yaw), 0, np.cos(yaw)])
    return np.array(c[:3]), np.array([R, np.cross(R, F), F]), f


def project(c, v):
    eye, B, f = lens(c)
    r = (v - eye) @ B.T
    return [836, 470.5] + r[..., :2] * f / r[..., 2, None]


def fit(x, dump=False):
    c = x[:6]
    off = {"rook": x[6:9], "kade": x[9:12], "plate": x[12:15]}
    res = list((x - seed) / width)
    for k, (u, v, w) in A.items():
        if k not in M:
            continue
        p = M[k] + off.get(k[:4], off.get(k, 0))
        if k == "bench":
            p[2] = c[2] - 0.03
        P = project(c, p)
        if k in ("nose", "hook", "ladder"):
            res.append((P[1] - v) / w)
        elif k.startswith(("kade", "rook", "plate", "bench")):
            res.extend((P - [u, v]) / w)
        if dump:
            print(k, *np.rint(P).astype(int), ":", *np.rint(P - [u, v]).astype(int))
    return res


def basis(y, p=0, r=0):
    sy, sp, sr = np.sin([y, p, r])
    cy, cp, cr = np.cos([y, p, r])
    x = np.array([cy, 0, -sy])
    u = np.array([-sy * sp, cp, -cy * sp])
    return np.column_stack([x * cr + u * sr, -x * sr + u * cr, [sy * cp, sp, cy * cp]])


# camera, tag and feet. torso and neck orientations in room axes, belt and elbows/wrists
seed = np.array(
    [
        2.05,
        1.28,
        0.18,
        0,
        -0.032,
        1390,
        0.98,
        0.215,
        0.405,
        -0.64,
        -0.17,
        0.484,
        0.872,
        -0.21,
        0.30,
        -0.055,
        0.05,
        0.855,
        1.05,
        0.006,
        0.837,
        1.03,
        -0.192,
        0.984,
        1.051,
        -0.526,
        1.069,
        1.041,
        -0.305,
        1.96,
        -0.75,
        -0.014,
        0.47,
        0.866,
        0.667,
        2.654,
        0.04,
        -0.046,
        0.757,
        1.049,
        0.816,
        0.76,
        1.018,
        0.571,
        0.69,
        1.061,
        0.473,
        0.847,
        1.049,
        0.321,
    ]
)

width = np.array(
    [0.18, 0.07, 0.12, 0.08, 0.072, 130, 0.07, 0.07]
    + [
        0.27,
        0.144,
        0.13,
        0.074,
        0.025,
        0.089,
        0.12,
        0.087,
        0.105,
        0.082,
        0.017,
        0.086,
        0.08,
        0.002,
        0.08,
        0.092,
        0.017,
        0.075,
        0.09,
        0.002,
        0.084,
    ]
    * 2
)
norm = np.linalg.norm


def rig(x):
    c = x[:6]
    res = list((x - seed) / width)
    res.append((c[4] + 0.028) / 0.011)
    q = M.copy()
    q["plate"] = np.array([x[6], 0.98, x[7]])
    q["bench"] = np.array([0.705, 0.9785, c[2]])
    for i, role in enumerate(["rook", "kade"]):
        m = rests[role]
        a = x[8 + 21 * i : 29 + 21 * i]
        torso = basis(*a[:3])
        belt = a[3:6]
        head = basis(*a[6:9])
        neck = np.array(m["neck"])
        pivot = [0, 0.93, 0]
        base = belt + torso @ (neck - pivot)
        for k in ["nose", "eyeL", "eyeR", "lip", "hair"]:
            q[role + k] = base + head @ (m[k] - neck)
        for j, arm in enumerate(["L", "R"]):
            b = m["bones"][j]
            s, e, w = [np.array(b[k]) for k in "sew"]
            elbow, wr = a[9 + j * 6 : 15 + j * 6].reshape(2, 3)
            shoulder = belt + torso @ (s - pivot)
            q[role + arm + "shoulder"] = shoulder
            q[role + arm + "elbow"] = elbow
            q[role + arm + "wrist"] = wr
            res.extend(
                [
                    (norm(shoulder - elbow) - norm(s - e)) * 3000,
                    (norm(elbow - wr) - norm(w - e)) * 3000,
                ]
            )
            if i and j:
                res.extend(
                    [
                        max(0, elbow[0] - wr[0] + 0.062) * 160,
                        max(0, wr[2] - elbow[2] + 0.12) * 125,
                    ]
                )
            if not i:
                res.extend(
                    [
                        (wr[0] - [0.794, 1.025][j]) / 0.022,
                        (elbow[0] - [0.796, 0.891][j]) / 0.024,
                    ]
                )
            if i:
                res.append((elbow[0] - [0.81, 0.795][j]) / 0.033)
            res.append((elbow[1] - [[1.07, 1.04], [1.055, 1.058]][i][j]) / 0.0024)
            res.append(max(0, 0.158 - (shoulder[1] - elbow[1])) * 120)

            if i and j:
                res.extend((wr - q["plate"] - [-0.135, 0.069, 0.055]) / 0.0003)
            res.append(max(0, 0.725 - elbow[0]) * (18 if j or i else 6))
            res.append(max(0, elbow[0] - 0.72) * max(0, 1.046 - elbow[1]) * 2400)
        depth = (q[role + "lip"] - lens(c)[0]) @ lens(c)[1][2]
        res.append((c[5] / depth - [1480, 1240][i]) / 55)
        # The pilot's hips and abdomen must stay behind the steel lip.
        res.append(max(0, belt[0] - 0.515) * 420)
        res.append(max(0, belt[1] - 0.92) * 500)
        res.append((a[6] - [0.212, 2.795][i]) / 0.038)
        res.append((a[7] - [-0.087, 0.014][i]) / 0.046)
        res.append((a[2] - [0.116, 0.025][i]) / 0.067)
        res.append((a[0] - [0.578, 2.16][i]) / 0.15)
        res.append(max(0, abs(a[6] - a[0]) - 0.94) * 25)
        res.append(max(0, abs(a[7] - a[1]) - 0.8) * 80)
    for k, (u, v, w) in A.items():
        if k not in q:  # Rigid props register against the solved lens afterwards.
            continue
        P = project(c, q[k])
        if k in ("nose", "hook", "ladder"):
            res.append((P[1] - v) / (w * 3))
        elif k.startswith(("kade", "rook", "plate", "bench")):
            if k.endswith("hair"):
                res.append((P[1] - v) / 18)
            else:
                res.extend((P - [u, v]) / w)
    return res


r = least_squares(rig, seed, max_nfev=130)

if not r.success:
    raise RuntimeError(r.message)


# Keep scene calibration separate from the gameplay and the source art.
def unpack(x):
    return {
        "chest": x[:3],
        "belt": x[3:6],
        "head": x[6:9],
        "left": {"elbow": x[9:12], "wrist": x[12:15]},
        "right": {"elbow": x[15:18], "wrist": x[18:21]},
    }


# The new image supplies a displacement, not a replacement rest head.
# Measure the change through the same lens. Holding the belt and sternum
# fixed keeps the contact chain out of a glance toward the counter.
attention = json.loads(Path("docs/reference/motor-pool/attention.json").read_text())


def follow(role, pose, hint):
    skel = rests[role]
    neck = np.array(skel["neck"])
    base = pose["belt"] + basis(*pose["chest"]) @ (neck - [0, 0.93, 0])
    angle = np.array(pose["head"])

    def pixel(rot, landmark):
        return project(p[:6], base + basis(*rot) @ (skel[landmark] - neck))

    def cost(rotation):
        res = list((rotation - angle - hint) / [0.15, 0.10, 0.125])
        for point in ("eyeR", "eyeL", "nose", "lip"):
            key = role + point
            movement = np.array(attention[key]) - A[key][:2]
            res.extend((pixel(rotation, point) - pixel(angle, point) - movement) / 8)
        return res

    lo = pose["chest"][0] - 0.98
    best = least_squares(
        cost, angle + hint, bounds=([lo, -0.85, -0.36], [lo + 1.96, 0.22, 0.36])
    )
    if not best.success:
        raise RuntimeError(best.message)
    return best.x.round(6).tolist()


p = r.x.round(6).tolist()
pose = {
    "camera": {"eye": p[:3], "yaw": p[3], "pitch": p[4], "focal": p[5]},
    "plate": [p[6], 0.98, p[7]],
    "rook": unpack(p[8:29]),
    "kade": unpack(p[29:]),
}
pose["attention"] = {
    "seconds": attention["seconds"],
    "rook": follow("rook", pose["rook"], np.array([0.14, -0.28, 0.02])),
    "kade": follow("kade", pose["kade"], np.array([-0.37, -0.41, 0.03])),
}
print(json.dumps(pose, indent=2))
