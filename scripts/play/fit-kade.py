"""Solve the neutral fitting in a fresh work directory via solve-kade.mjs.

The C++ depth buffer supplies each visible boundary point. The signed
distance to the painting supplies a residual and an image normal. Alternate
small camera steps with a shared fit to object space. The study's actual
JS renderer, not the solver rasterizer, is authoritative for review scores.
"""

import concurrent.futures as cf
from pathlib import Path
import time
import math
import numpy as np
import cv2
import json
import ctypes as ct
import sys

data = json.load(open("data.json"))
vs = data["views"]
points = np.fromfile("v.bin", np.float32).reshape(-1, 3)
faces = np.fromfile("f.bin", np.int32).reshape(-1, 3)
cams = {
    k: np.array([np.deg2rad(v["camera"][0]), v["center"], v["level"], v["scale"], 0.0])
    for k, v in vs.items()
}
raster = ct.CDLL("./scan.so").raster
raster.argtypes = [
    ct.c_void_p,
    ct.c_int,
    ct.c_void_p,
    ct.c_int,
    ct.c_void_p,
    ct.c_int,
    ct.c_int,
    ct.c_void_p,
    ct.c_void_p,
]
raster.restype = None


def frame(v, camera, p=points, t=faces):
    d = np.zeros((v["height"], v["width"]), np.float32)
    ids = np.zeros_like(d, np.int32)
    p = np.ascontiguousarray(p, np.float32)
    t = np.ascontiguousarray(t, np.int32)
    raster(
        p.ctypes.data,
        len(p),
        t.ctypes.data,
        len(t),
        camera.ctypes.data,
        d.shape[1],
        d.shape[0],
        d.ctypes.data,
        ids.ctypes.data,
    )
    return d, ids


targets = {
    k: np.fromfile(k + ".bin", np.uint8).reshape(v["height"], v["width"])
    for k, v in vs.items()
}


def score(a, b):
    return (a & b).sum() / (a | b).sum()


pool = cf.ThreadPoolExecutor(4)
cv2.setNumThreads(1)


# Target normals and distances, in pixels. Preserve gaps between limbs.
def field(a):
    s = cv2.distanceTransform(a, 2, 5) - cv2.distanceTransform(1 - a, 2, 5)
    s = s - 0.5 * np.sign(s)
    d = cv2.GaussianBlur(s, (5, 5), 1)
    dy, dx = np.gradient(d)
    return np.stack([s, dx, dy], 2)


fields = {k: field(a) for k, a in targets.items()}


# Use the visible triangles from the same depth pass to locate internal
# edges. Labels are disjoint even where the strap passes under a plate.
surface = np.fromfile("surface.bin", np.uint8)
parts = {}
for name, target in targets.items():
    path = Path(name + ".regions")
    if path.exists():
        labels = np.fromfile(path, np.uint8).reshape(target.shape)
        parts[name] = {
            i: field(np.uint8(labels == i)) for i in (1, 2, 3) if np.any(labels == i)
        }


def sample(k, p, t, cam):
    d, ids = frame(vs[k], cam, p, t)
    m = np.uint8(d > 0)
    return score(m, targets[k]), *boundary(m, d, ids, t, cam, fields[k])


def boundary(m, d, ids, t, cam, target_field, adjacent=None):
    m2 = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    # Subpixel boundaries recovered at transitions between pixel centres
    y, x = np.where(m[:, :-1] != m[:, 1:])
    b = m[y, x] == 0
    yy, xx = np.where(m[:-1] != m[1:])
    bb = m[yy, xx] == 0
    row = np.r_[y, yy + bb]
    col = np.r_[x + b, xx]
    u = np.r_[x + 1, xx + 0.5]
    v = np.r_[y + 0.5, yy + 1]
    good = (
        (cv2.erode(m2, np.ones((3, 3), np.uint8))[row, col] == 0)
        & (u > 2)
        & (u < m.shape[1] - 2)
        & (v > 2)
        & (v < m.shape[0] - 2)
    )
    if adjacent is not None:
        good &= adjacent[np.r_[y, yy + 1 - bb], np.r_[x + 1 - b, xx]]
    r, c = row[good], col[good]
    gx = np.r_[x + 1 - b, xx][good]
    gy = np.r_[y, yy + 1 - bb][good]
    fv = 0.5 * (target_field[r, c] + target_field[gy, gx])
    ds, nx, ny = fv.T
    yaw, cx, cy, s, roll = cam
    qx = u[good] - m.shape[1] * 0.5
    qy = v[good] - m.shape[0] * 0.5
    cr, sr = np.cos(roll), np.sin(roll)
    sn, cs = np.sin(yaw), np.cos(yaw)
    du = qx * cr + qy * sr
    dv = qy * cr - qx * sr
    na = nx * cr + ny * sr
    nb = ny * cr - nx * sr
    z = 8000.0 - 1.0 / d[r, c].astype(float)
    g = 8000 / (8000 - z)
    right = (du / g - cx + m.shape[1] * 0.5) / s
    y = cy - dv / g / s
    pos = np.column_stack((sn * z - cs * right, y, cs * z + sn * right))
    fz = (du * na + dv * nb) * g / 8000
    normal = np.column_stack(
        (-s * g * cs * na + fz * sn, -s * g * nb, s * g * sn * na + fz * cs)
    )
    J = np.column_stack(
        (
            na * g * z * s - fz * right,
            na * g,
            nb * s * g,
            na * g * right + nb * g * (cy - y),
            -nx * qy + ny * qx,
        )
    )
    return ds, J, pos, normal, t[ids[r, c], 0]


detect = data["detections"]


def align(k, c):
    if not k.startswith("face-") or k == "face-4":
        return np.empty((0, 5)), np.empty(0)
    marks = detect[k]["face"]
    # Ignore far-side landmarks obscured in profile. Marked pupils
    # in a strict profile can coincide with the eyelid silhouette.
    p = data["anchors"]
    if k in ("face-3", "face-5"):
        p = p[:3]
    v = np.asarray([pt for j, pt in p])
    obs = np.asarray([marks[j] for j, pt in p])

    def q(c):
        a, x, y, s, r = c
        z = v[:, 0] * np.sin(a) + v[:, 2] * np.cos(a)
        u = x - 256 + s * (v[:, 2] * np.sin(a) - v[:, 0] * np.cos(a))
        return (
            np.column_stack((u, (y - v[:, 1]) * s))
            @ np.array([[np.cos(r), np.sin(r)], [-np.sin(r), np.cos(r)]])
            / (1 - z[:, None] / 8000)
            + 256
        )

    m = q(c)
    return np.column_stack(
        [((q(c + e * 0.00001) - m) / 0.00001).ravel() for e in np.eye(5)]
    ), (m - obs).ravel()


def refine(k, p, t, cam, iters=16):
    base = cams[k]
    cam = cam.copy()
    front = k.startswith("face")
    deg = abs(np.rad2deg(base[0]))
    quarter = abs(deg - 40) < 1 or abs(deg - 140) < 1
    size = base[3]
    # Restrict the unobservable twist of the front and back views.
    sigma = np.array(
        [
            np.deg2rad(13 if quarter else 0.85),
            31,
            20,
            size * (0.057 if front and quarter else 0.04),
            np.deg2rad(0.61),
        ]
    )
    penalty = np.diag((1 / sigma) ** 2) * (750 if front else 340)
    best = (0, None)
    for j in range(iters):
        iou, d, J, pos, normal, _ = sample(k, p, t, cam)
        if iou > best[0] or k.startswith("face-"):
            best = iou, cam.copy()
        w = 1 / np.sqrt(1 + (d / max(2, 10 - j)) ** 2)
        L, delta = align(k, cam)
        gain = 560 if front and quarter else 280
        w = np.r_[w, gain / np.sqrt(1 + (delta / 4) ** 2)]
        d = np.r_[d, delta]
        J = np.vstack((J, L))
        A = J.T * w
        shift = np.linalg.solve(A @ J + penalty, -A @ d - penalty @ (cam - base))
        cam = base + np.clip(cam + 0.82 * shift - base, -1.8 * sigma, 1.8 * sigma)
    return k, best


def optimize(p=points, t=faces, cc=cams, iters=16):
    scores = {}
    tuned = {}
    jobs = [pool.submit(refine, k, p, t, cc[k], iters) for k in vs]
    for job in jobs:
        k, (iou, c) = job.result()
        scores[k] = round(iou, 4)
        tuned[k] = c
    return scores, tuned


# Radial fit in working millimetres. Every registered position has a
# symmetric partner. Entries are centre, scale and prior displacement.
anchors = []


def pin(x, y, z, r, h, b, w):
    anchors.append([x, y, z, r, h, b, w])


for y in [1540, 1600, 1660, 1716]:
    for x, z in [(9, -81), (72, -44), (79, 31), (44, 91), (8, 108)]:
        if y < 1610 and z > 75:
            continue
        pin(x, y, z, 44, 49, 53, 6)
for x, z in [(24, -63), (71, -18), (60, 63), (15, 88)]:
    pin(x, 1481, z, 42, 35, 39, 11)
for x, z in [(70, -95), (142, -91), (179, -17), (157, 55), (73, 60)]:
    pin(x, 1419, z, 54, 41, 61, 9)
for y in [1330, 1220, 1100, 981, 866, 774]:
    for x, z in [(61, -94), (129, 14), (70, 100), (216, -26), (209, 42)]:
        if y < 860 and x < 200:
            continue
        pin(x, y, z, 53, 84, 71, 8)
for y in [758, 667, 533, 384, 235, 121, 45]:
    for x, z in [(66, -36), (153, -82), (164, 49)]:
        pin(x, y, z, 61, 89 if y > 176 else 55, 83, 8)
for x, z in [(91, 132), (180, 116), (183, -84)]:
    pin(x, 42, z, 52, 55, 74, 9)
for y in [1508, 1472, 1430, 1374]:
    for x, z in [(62, -48), (58, 42), (32, 82), (22, -83)]:
        pin(x, y, z, 27, 27, 29, 7)
for x, z in [(116, 5), (165, 28), (196, 4), (157, -82)]:
    pin(x, 1443, z, 33, 37, 41, 7)
for y in [1390, 1254, 1166, 1075, 995, 884, 789, 739]:
    pin(208, y, 28, 37, 44, 41, 8)
    pin(224, y, -38, 39, 44, 39, 8)
for y in [719, 557, 410, 262, 179, 75]:
    for x, z in [(51, -11), (193, -43)]:
        pin(x, y, z, 41, 51, 54, 8)
# Only the crown and fringe need left/right control.
for y in [1587, 1644, 1700]:
    for x, z in [(79, -47), (82, 12), (70, 74), (28, -87)]:
        for s in [-1, 1]:
            pin(s * x, y, z, -38, 43, 45, 7)
# Finer controls at inflections where a broad volume cannot track the
# return of a boot, belt, glove or collar without pulling its neighbours.
for y in (954, 912, 855, 807, 753):
    for x, z in [(214, 6), (234, 55), (155, 72), (144, -81)]:
        pin(x, y, z, 26, 32, 34, 6)
for y in (297, 209, 164, 97, 47):
    for x, z in [(187, -40), (87, -46), (140, 48)]:
        pin(x, y, z, 30, 32, 37, 7)
for y in (1450, 1373, 1216, 1109, 999):
    for x, z in [(192, -53), (177, 18), (241, 4)]:
        pin(x, y, z, 31, 37, 36, 6)
for y in (1576, 1632, 1680, 1722):
    for x, z in [(65, -46), (88, 4), (82, 75), (28, 105), (32, -69)]:
        for s in [-1, 1]:
            pin(s * x, y, z, -28, 24, 29, 6)
# Local support under the bridge and on the rolled edges of each cap.
for h in (1380, 1428, 1468):
    for x, z in [(86, 55), (87, -84), (131, 40), (131, -94), (174, -59), (178, 12)]:
        pin(x, h, z, 31, 27, 31, 8)
for x, z in [
    (115, -19),
    (144, -18),
    (187, -15),
    (159, -68),
    (184, -63),
    (171, 34),
    (192, 38),
]:
    pin(x, 1456, z, 29, 25, 34, 10)
centres = np.array(anchors, dtype=float)
grid = centres[:, :3]
sigma = centres[:, 3:6]
reg = centres[:, 6]
Q = len(centres)
hair = np.zeros(len(points), bool)
for name, layer, a, b in data["groups"]:
    if layer == "hair":
        hair[a:b] = True


def basis(p, locks):
    x, y, z = p.T
    fx = np.where(sigma[:, 0] < 0, x[:, None], np.abs(x)[:, None])
    d = (
        np.square((fx - grid[:, 0]) / sigma[:, 0])
        + np.square((y[:, None] - grid[:, 1]) / sigma[:, 1])
        + np.square((z[:, None] - grid[:, 2]) / sigma[:, 2])
    )
    val = np.maximum(0, 1 - d * 0.16) ** 3
    val[np.ix_(~locks, sigma[:, 0] < 0)] = 0
    # Protect midface, eye sockets, lips and nose while fitting hair, ears and neck
    a = (
        np.clip((y - 1486) / 24, 0, 1)
        * np.clip((1655 - y) / 30, 0, 1)
        * np.clip((z - 16) / 50, 0, 1)
        * np.clip((77 - np.abs(x)) / 30, 0, 1)
    )
    val *= ((1 - 0.96 * a) / np.maximum(1, val.sum(axis=1)))[:, None]
    return val, np.column_stack(
        (np.clip(x / 32, -1, 1), np.clip(y / 27, 0, 1), np.ones(len(x)))
    )


def forward(W):
    out = points.copy()
    for start in range(0, len(points), 10000):
        p = points[start : start + 10000]
        B, d = basis(p, hair[start : start + 10000])
        out[start : start + 10000] += B @ W * d
    return out


def transform(k, p, cam, step):
    if k in ["rear-1", "rear-2", "face-6"]:
        return None
    depth, ids = frame(vs[k], cam, p, faces)
    m = np.uint8(depth > 0)
    samples = [(1.0, boundary(m, depth, ids, faces, cam, fields[k]))]
    if k in parts:
        visible = np.where(m, surface[ids], 0)
        for label, target_field in parts[k].items():
            region = np.uint8(visible == label)
            trust = {1: 1.4, 2: 1.15, 3: 0.51}[label]
            samples.append(
                (trust, boundary(region, depth, ids, faces, cam, target_field))
            )
    d, _, pos, normal, ix = [
        np.concatenate(rows) for rows in zip(*(row for _, row in samples))
    ]
    weights = np.concatenate([np.full(len(row[0]), gain) for gain, row in samples])
    weights /= np.sqrt(1 + (d / max(2.5, 10 - step)) ** 2)
    # Evaluate control support on the original triangle, even after a
    # shoulder fitting has moved its silhouette several millimetres.
    B, e = basis(pos - 0.55 * (p[ix] - points[ix]), hair[ix])
    A = np.column_stack([B * (normal * e)[:, j : j + 1] for j in range(3)])
    size = cam[3]
    # Portraits give a denser shoulder contour than the standing
    # captures. Let those pixels constrain the upper profile while the
    # lower sleeves remain anchored by their full-length views.
    if k.startswith("face-"):
        outer = len(samples[0][1][0])
        weights[:outer] *= 1 + 3.8 * np.clip((1510 - pos[:outer, 1]) / 55, 0, 1)
    weights /= size**2
    H = A.T * weights
    return H @ A, -H @ d


def settle_hair(p, cameras):
    """Freeze cameras, anatomy and outfit. Fit one 3D fringe to the three brows."""
    layers = np.zeros(len(p), bool)
    for name, layer, start, end in data["groups"]:
        if name.startswith("Part sweep "):
            layers[start:end] = True
    centres = np.arange(-72, 73, 16)
    subset = hair & (p[:, 1] > 1585) & (p[:, 1] < 1715) & (p[:, 2] > 38)
    x, y, z = p[subset].T
    falloff = (
        np.clip((y - 1585) / 33, 0, 1)
        * np.clip((1715 - y) / 34, 0, 1)
        * np.clip((z - 38) / 41, 0, 1)
    )
    B = np.maximum(0, 1 - ((x[:, None] - centres) / 34) ** 2) ** 3
    B *= (falloff / np.maximum(1, B.sum(axis=1)))[:, None]
    B = np.hstack((B, B * layers[subset, None]))
    index = np.full(len(p), -1)
    index[subset] = np.arange(len(B))
    W = np.zeros(B.shape[1])
    best = (np.inf, W.copy())
    moved = p.copy()

    def edge(mask, cols):
        # Ignore single stray hairs. Match the review's six-of-seven rule.
        rows = np.pad(mask[:, cols], ((1, 0), (0, 0))).cumsum(axis=0)
        found = rows[7:] - rows[:-7] >= 6
        if not np.all(found.any(axis=0)):
            raise ValueError("Missing skin in a brow column")
        return found.argmax(axis=0)

    traces = {}
    for k, (left, right) in data["browColumns"].items():
        cols = np.arange(left, right + 1)
        traces[k] = cols, edge(parts[k][3][:, :, 0] > 0, cols)
    # Penalize differences between adjacent guides to prevent corners.
    D = np.diff(np.eye(len(centres)), axis=0)
    prior = np.kron(np.diag([1.0, 1.4]), 1.4 * np.eye(len(centres)) + 6 * D.T @ D)
    for step in range(14):
        moved[subset, 1] = y + B @ W
        loss = 0
        H = prior.copy()
        g = -prior @ W
        for k, (cols, ref) in traces.items():
            cam = cameras[k]
            depth, ids = frame(vs[k], cam, moved)
            skin = (surface[ids] == 3) & (depth > 0)
            row = edge(skin, cols)
            delta = row - ref
            loss += np.mean(np.abs(delta))
            # Only move hair. An edge on the ear or the coat cannot
            # push the face around or contaminate the strand weights.
            ix = index[faces[ids[row - 1, cols], 0]]
            valid = (ix >= 0) & (depth[row - 1, cols] > 0)
            A = cam[3] * B[ix[valid]]
            r = delta[valid]
            AT = A.T / np.sqrt(1 + (r / 8) ** 2)
            H += AT @ A
            g += AT @ r
        if loss < best[0]:
            best = loss, W.copy()
        W = np.clip(W + 0.66 * np.linalg.solve(H, g), -12, 14)
    return [
        [int(c), round(float(a), 4), round(float(b), 4)]
        for c, (a, b) in zip(centres, best[1].reshape(2, -1).T)
    ]


def solve(n):
    _, cc = optimize()
    W = np.zeros((Q, 3))
    penalty = np.diag(np.tile((1 / reg) ** 2, 3)) * 56
    p = points
    for j in range(n):
        t0 = time.time()
        jobs = [pool.submit(transform, k, p, cc[k], j) for k in vs]
        terms = [a for job in jobs if (a := job.result()) is not None]
        delta = (
            np.linalg.solve(
                sum(a for a, b in terms) + penalty,
                sum(b for a, b in terms) - penalty @ W.T.ravel(),
            )
            .reshape(3, Q)
            .T
        )
        W = np.clip(W + 0.67 * delta, -2.5 * reg[:, None], 2.5 * reg[:, None])
        p = forward(W)
        scores, cc = optimize(p, faces, cc, 3)
        print(
            j,
            np.round(time.time() - t0, 2),
            *[round(s * 100, 1) for s in scores.values()],
            flush=True,
        )

    return dict(
        fringe=settle_hair(p, cc),
        controls=[
            [int(v) for v in p[:6]] + [round(float(w), 4) for w in weights]
            for p, weights in zip(centres, W)
        ],
        cameras={
            k: [
                round(math.degrees(a), 3),
                round(x, 4),
                round(y, 4),
                round(s, 7),
                round(math.degrees(r), 4),
            ]
            for k, (a, x, y, s, r) in cc.items()
        },
    )


def solve_crop():
    """Fit the swept crop as a single smooth 3D field over the actual locks."""
    # Calibrated portraits, including the baked optical roll. Keep the
    # opposite three-quarter portrait out of the outer silhouette solve.
    keys = [f"face-{i}" for i in range(1, 7)]
    for k in keys:
        cams[k][4] = math.radians(vs[k]["camera"][5])
    radius = 48
    # Regular lattice close to the hair. Only move existing hair points.
    original = points[hair].astype(float)
    centres = np.unique(np.rint(original[original[:, 1] > 1565] / 27), axis=0) * 27

    def weights(p):
        x, y, z = p.T
        high = np.clip((y - 1600) / 36, 0, 1)
        front = np.clip((z - 8) / 42, 0, 1)
        gain = np.clip((y - 1565) / 46, 0, 1) * (0.05 + 0.95 * np.maximum(high, front))
        dist = sum((p[:, j, None] - centres[:, j]) ** 2 for j in range(3))
        b = np.maximum(0, 1 - dist / radius**2) ** 3
        return b * (gain / np.maximum(1, b.sum(axis=1)))[:, None]

    # Cache only nonzero weights. Points and normals for the solve are
    # re-sampled from the depth buffer after each change in silhouette.
    spans = []
    for i in range(0, len(original), 4096):
        b = weights(original[i : i + 4096])
        ii, jj = np.nonzero(b)
        spans.append((i + ii, jj, b[ii, jj]))
    index, anchor, influence = [np.concatenate(t) for t in zip(*spans)]
    p = points.copy()

    def observations(k):
        cam = cams[k]
        depth, ids = frame(vs[k], cam, p)
        visible = np.where(depth > 0, surface[ids], 0)
        mask = np.uint8(depth > 0)
        outer = boundary(mask, depth, ids, faces, cam, fields[k])
        samples = [] if k == "face-6" else [(outer, 1.0)]
        # At the internal hairline the depth must come from the lock,
        # rather than the recessed forehead below it.
        if k in ("face-1", "face-2", "face-6"):
            target = -parts[k][3]
            fringe = boundary(
                np.uint8(visible == 4),
                depth,
                ids,
                faces,
                cam,
                target,
                adjacent=visible == 3,
            )
            _, _, pts, _, _ = fringe
            active = (pts[:, 2] > 48) & (pts[:, 1] < 1690) & (abs(fringe[0]) < 19)
            samples.append(
                (tuple(row[active] for row in fringe), 3.25 if k == "face-1" else 2.7)
            )
        rows = []
        for (d, _, xyz, normal, ix), importance in samples:
            good = hair[ix] & (xyz[:, 1] > 1565)
            normal, d, ix, xyz = normal[good], d[good], ix[good], xyz[good]
            basis = weights(xyz - (p[ix] - points[ix]))
            A = np.hstack([basis * nx[:, None] for nx in normal.T])
            w = importance / np.sqrt(1 + (d / 5) ** 2)
            rows.append((A, d, w))
        return score(mask, targets[k]), rows

    c = np.zeros((len(centres), 3))
    penalty = 1.9
    for step in range(10):
        batches = list(pool.map(observations, keys))
        scores = [s for s, _ in batches]
        print(step, *np.round(scores, 4), flush=True)
        A, d, w = [
            np.concatenate(t) for t in zip(*(r for _, batch in batches for r in batch))
        ]
        h = A.T * w
        change = np.linalg.solve(
            h @ A + penalty * np.eye(c.size), -h @ d - penalty * c.T.ravel()
        )
        c = np.clip(c + 0.68 * change.reshape(3, -1).T, -10, 10)
        for j in range(3):
            p[hair, j] = original[:, j] + np.bincount(
                index, influence * c[anchor, j], minlength=len(original)
            )
    return dict(
        radius=radius,
        controls=[
            [*map(int, pos), *np.round(delta, 4)]
            for pos, delta in zip(centres, c)
            if np.linalg.norm(delta) > 0.001
        ],
    )


if __name__ == "__main__":
    with open(sys.argv[1], "x") as out:
        json.dump(
            solve_crop() if data.get("crop") else solve(12), out, separators=(",", ":")
        )
