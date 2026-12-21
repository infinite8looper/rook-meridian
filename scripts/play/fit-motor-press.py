"""Fit Kade's loaded wrist to three paintings, then audit the rendered pose.

Pass press-samples.json from --measure-press to solve. For the final
projection, pass the --check-press sample file and --check.
"""
import json
from pathlib import Path
import sys

import numpy as np
from scipy.optimize import least_squares
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree

data = json.loads(Path(sys.argv[1]).read_text())
marks = json.loads(Path("docs/reference/motor-pool/press-marks.json").read_text())
rest, end, faces = (np.asarray(data[k]) for k in ("rest", "end", "tri"))
fingers = [np.asarray(g) for g in data["fingers"]]
middle = fingers[2]
names = ("thumb", "index", "middle", "ring", "pinky")

# Geodesic bands stay on their own finger as the thumb approaches the palm.
edges = np.vstack([faces[:, [k, (k+1) % 3]] for k in range(3)])
i, j = np.unique(np.sort(edges, axis=1), axis=0).T
graph = coo_matrix((np.linalg.norm(rest[i]-rest[j], axis=1), (i, j)),
                   shape=(len(rest), len(rest)))
tips = [g[rest[g, 1].argmin()] for g in fingers]
dist = dijkstra(graph, directed=False, indices=tips)
nearest = dist.argmin(axis=0)
bands = [np.flatnonzero((abs(dist[k]-length) < 4) & (nearest == k))
         for k in range(5) for length in (8, 32, 57)]
bands.append(np.flatnonzero(abs(rest[:, 1]-873) < 3))
if not all(len(g) for g in bands):
    raise ValueError("Re-register the right hand before fitting")
guides = [marks[k] for k in ("opening", "reach", "slide")]
targets = np.array([[pt for name in names for pt in guide[name]] + [guide["wrist"]]
                    for guide in guides])
axes, view, base, posed = (np.array([frame[k] for frame in data["frames"]])
                           for k in ("axes", "project", "base", "posed"))


def errors(points):
    h = points @ view + base[:, None, :]
    return h[:, :, :2] / h[:, :, 2:] - targets


actual = np.stack([posed[:, g].mean(1) for g in bands], axis=1)
distance = np.linalg.norm(errors(actual), axis=2)
print("Mean projected error (pixels)", round(distance.mean(), 2),
      "by frame", distance.mean(1).round(2), file=sys.stderr)
if "--check" in sys.argv:
    print(json.dumps(distance.round(2).tolist()))
    sys.exit(0)


def basis(pitch, roll, yaw):
    sy, cy = np.sin(yaw), np.cos(yaw)
    sp, cp, sr, cr = np.sin(pitch), np.cos(pitch), np.sin(roll), np.cos(roll)
    right = np.array([cy, 0, -sy])
    up = np.array([-sy*sp, cp, -cy*sp])
    return np.array([up*cr-right*sr, [-sy*cp, -sp, -cy*cp], -(right*cr+up*sr)])


# Sample the hardware only for the fit. The exact crossing test in
# motor-blocking remains necessary between and at the painted frames.
tag = np.asarray(data["plate"]).reshape(-1, 3, 3)
parts = tag[tag[:, :, 1].max(1) > 9.15]
samples = np.vstack([parts, (parts+np.roll(parts, 1, axis=1))/2,
                     parts.mean(1)[:, None, :].repeat(3, axis=1)])
hardware = cKDTree(samples.reshape(-1, 3))
pads = np.concatenate(fingers)
below = rest[:, 1] < 820
wrist = np.array(data["wrist"])
old = (wrist-end[data["index"]]) @ axes + [-19.6, 8.95, 7.6]
reference = basis(-.18, -.13, 0).T
cx, cy, _ = data["knuckle"]
u = np.clip((790-rest[middle, 1])/18, 0, 1)
weight = u*u*(3-2*u)


def flex(points, radians):
    c, s = np.cos(radians*weight), np.sin(radians*weight)
    x, y = points[middle, 0]-cx, points[middle, 1]-cy
    points[middle, 0] = cx+c*x+s*y
    points[middle, 1] = cy+c*y-s*x


# Undo the calibration flexion before solving against the new wrist.
flex(end, -data["angle"])


def loss(x):
    pitch, roll, yaw, dx, dz, bend = x
    rotation = basis(pitch, roll, yaw) @ reference @ axes
    up = rotation[0, :, 1]
    points = end.copy()
    flex(points, bend)
    anchor = points[fingers[1][(points[fingers[1]] @ up).argmin()]]
    contact = np.array([dx, 8.95, dz])
    centres = np.array([points[g].mean(0) for g in bands])
    pos = (points[pads]-anchor) @ rotation + contact
    gaps = hardware.query(pos.reshape(-1, 3))[0]
    return np.concatenate([
        (x-[-.18, -.13, 0, -19.6, 7.6, .067])/[.10, .10, .14, 22, 22, .09],
        (((wrist-anchor) @ rotation + contact-old)/[13, 8, 18]).ravel(),
        [((points[middle] @ up).min()-anchor @ up)/.04],
        errors((centres-anchor) @ rotation + contact).ravel()/14,
        np.minimum(gaps-2, 0)*1.5,
        np.minimum((points[below]-anchor) @ up, 0)*.32,
    ])


fit = min((least_squares(loss, [-.18, -.13, 0, -19.6, z, .067],
                         bounds=([-.42, -.28, -.22, -32, 0, .001],
                                 [-.09, .04, .23, 0, 31, .16]),
                         diff_step=.0001, max_nfev=33)
           for z in (8, 22, 31)), key=lambda result: result.cost)
# fitGrip solves middle-pad contact exactly again in JS after rounding.
print(json.dumps(dict(tilt=fit.x[:2].round(4).tolist(), heading=round(fit.x[2], 4),
                      indexMM=fit.x[3:5].round(3).tolist())))
