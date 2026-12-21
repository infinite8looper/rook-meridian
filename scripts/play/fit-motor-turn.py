"""Propose a continuous head turn from an actual tailored Hearth capture.

Run from the same checkout as the take. Fit only the closing portion of
Kade's shot. Leave the independently painted midpoint out of the solver.
This prints candidates and never overwrites the artwork or calibration.
"""

import argparse
import json
import runpy
import subprocess
import tempfile
from pathlib import Path

import cv2
import mediapipe as mp
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial import ConvexHull

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("take", type=Path)
parser.add_argument("models", type=Path)
args = parser.parse_args()
take = args.take
art = Path("docs/reference/motor-pool")


def read(p):
    return json.loads(p.read_text())


# Use the camera, skeleton and measured head position of this take.
rest = json.loads(
    subprocess.check_output(["node", "scripts/play/motor-blocking.mjs", "--measure", "--heads"])
)["skeletons"]
pose = read(art / "registered-portraits.json")


cam = read(art / "fit.json")["camera"]
eye = np.array(cam["eye"])
f = cam["focal"]


def turns(g):
    y, p, r = g.T
    sy, sp, sr = np.sin([y, p, r])
    cy, cp, cr = np.cos([y, p, r])
    x = np.stack([cy, 0 * cy, -sy])
    v = np.stack([-sy * sp, cp, -cy * sp])
    return np.stack([x * cr + v * sr, -x * sr + v * cr, [sy * cp, sp, cy * cp]]).T


def basis(y, p, r=0):
    return turns(np.array([y, p, r]))


sensor = basis(cam["yaw"] - np.pi / 2, cam["pitch"])
sensor[:, 1] *= -1
center = np.array([836, 470.5])


def project(world):
    p = (world - eye) @ sensor
    return center + p[..., :2] * f / p[..., 2, None]


def unproject(xy, depth):
    return eye + np.column_stack(((xy - center) / f, np.ones(len(xy)))) @ sensor.T * depth[:, None]


sweep = read(take / "sweep.json")
if len(sweep) != 160 or not np.allclose([r["age"] for r in sweep], np.arange(160) / 60):
    raise ValueError("Expected the full 60 Hz tailored sweep")
angles = np.array([r["motion"][3:6] for r in sweep])
rest_head = rest["kade"]
neck = np.array(rest_head["neck"])
skull = np.array([0, 1.57, 0]) - neck
# Remove the room origin from the marker and undo the exact skull rotation.
h = np.array([f["reachMarkers"]["head"] for f in sweep]) - [98.82, 0, 3]
origins = h - turns(angles) @ skull


def progress_along_path(track):
    direction = track[-1] - track[0]
    return (track - track[0]) @ direction / (direction @ direction)


# Aim for the skull to pass halfway one or two samples after the wrist.
wrist = np.array([r["reachMarkers"]["RHand"] for r in sweep[60:]])
half = int(np.argmax(progress_along_path(wrist) >= 0.5))
if half == 0 or half + 2 >= len(wrist):
    raise ValueError("Invalid wrist motion in sweep")


def norm(a):
    return np.linalg.norm(a, axis=-1)


tools = runpy.run_path(str(Path(__file__).with_name("compare-motor-portraits.py")))
anchors = tools["UPPER_FACE"]
mouth = tools["LIP_LOOPS"].ravel()
# Clockwise face oval from forehead to chin and back.
shell = np.array(
    [
        [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288],
        [397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136],
        [172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109],
    ]
).ravel()
keys = {64: "attention", 132: "reach", 159: "slide"}


def pins(i):
    marks = read(take / keys[i] / "marks.json")
    s = marks["surfaces"]
    arr = (
        [s["kadeLids" + side] for side in ["R", "L"]]
        + [marks["measured"]["kade" + name] for name in ["nose", "lip"]]
        + [s["kadeEar"], s["kadeStud"], s["kadeChin"]]
    )
    aim = np.array([a["target"] for a in arr])
    actual = np.array([a["actual"] for a in arr])
    depths = (
        origins[i]
        + (
            np.array(
                [
                    rest_head["eyeR"],
                    rest_head["eyeL"],
                    rest_head["nose"],
                    rest_head["lip"],
                    rest_head["ear"],
                    rest_head["ear"],
                    rest_head["lip"],
                ]
            )
            - neck
        )
        @ basis(*angles[i]).T
        - eye
    ) @ sensor[:, 2]
    return (unproject(actual, depths) - origins[i]) @ basis(*angles[i]), aim, actual - aim


# Get both envelopes from the same head space as the renderer. Only
# points on the convex hull can define an extreme in perspective here.
extract = """
import {makeFringe} from './scripts/play/motor-fringe.mjs';
import {headLean} from './scripts/play/motor-reach.mjs';
import {writeFileSync} from 'node:fs';
const {xyz,volume}=makeFringe('kade');
writeFileSync(process.argv[1]+'/xyz',xyz);
writeFileSync(process.argv[1]+'/vol',volume);
console.log(JSON.stringify(Array.from({length:160},(_,i)=>headLean(i/60))));
"""
with tempfile.TemporaryDirectory() as tmp:
    leans = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", extract, tmp]))
    pts = np.fromfile(Path(tmp) / "xyz", np.float32).reshape(-1, 3)
    volume = np.fromfile(Path(tmp) / "vol", np.uint8)
    hair = [p[ConvexHull(p).vertices] - neck for p in (pts, pts[volume == 1])]
current = np.array([row["angles"] + row["offset"] for row in leans])
T = np.arange(160)
U = np.clip((T - 68) / 91, 0, 1)
W = np.clip((T - 96) / 63, 0, 1)
base = np.array([pose["kade"]["attention"], pose["kade"]["reach"], read(art / "push-head.json")])


# The two quintics in motor-reach.mjs, evaluated in frame units.
# Verify the starting rotation against all samples before optimization.
def travel(controls):
    start, mid, end = controls
    left = 36.6
    right = 27
    speed = 1.6 * (end - start) / (left + right)
    accel = (
        2
        * np.array([2.7] * 3 + [3.5] * 3)
        * ((end - mid) / right - (mid - start) / left)
        / (left + right)
    )
    rising = (mid[:3] > start[:3]) & (end[:3] > mid[:3])
    bound = 20 * (start - mid + 0.4 * left * speed)[:3] / left**2
    accel[:3] = np.where(rising, np.maximum(accel[:3], bound), accel[:3])
    d = np.where(T < 132, left, -right)[:, None]
    u = np.clip(1 + (T - 132)[:, None] / d, 0, 1)
    rest = np.where(T[:, None] < 132, start, end)
    near = mid - 0.2 * d * speed
    far = 2 * near - mid + accel * d * d / 20
    return rest + u**3 * (
        10 * (1 - u) ** 2 * (far - rest) + 5 * u * (1 - u) * (near - rest) + u * u * (mid - rest)
    )


# Two free translation controls and one angular counter-rotation.
spline = (35 * (U * (1 - U)) ** 3)[:, None] * np.column_stack((1 - U, U))
turn_weight = (4 * W * (1 - W)) ** 3
starting = np.r_[
    current[:, :3].T @ turn_weight / (turn_weight @ turn_weight),
    np.linalg.lstsq(spline, current[:, 3:], rcond=None)[0].ravel(),
]


def lean(x):
    controls = starting + x / 1000
    return np.column_stack(
        (turn_weight[:, None] * controls[:3], spline @ controls[3:].reshape(2, 3))
    )


c0 = travel(base) + current
if not np.allclose(c0[60:, :3], angles[60:], rtol=0, atol=1e-7) or not np.allclose(
    lean(np.zeros(9)), current
):
    raise ValueError("Use the same turn controls and 160-frame take")
guides = {
    103: ("vowel", "vowel-apex"),
    132: ("reach/reference", "reach/render"),
    155: ("rounded-guide", "vowel-rounded"),
    159: ("slide/reference", "slide/render"),
}
taps = list(guides)


def landmarks(name):
    image = cv2.imread(str(take / (name + ".png")))
    if image is None:
        raise ValueError("Missing frame " + name)
    crop = cv2.resize(image, (1672, 941))[:520, 980:1536]
    return tools["landmarks"](tracker, crop, depth=True) + [980, 0, 0]


# Anchor depth to the rendered nose. Only use the painting in 2D.
cloud, refs = [], []
with mp.tasks.vision.FaceLandmarker.create_from_options(
    tools["face_options"](args.models)
) as tracker:
    for i, (reference, image) in guides.items():
        refs.append(landmarks(reference)[:, :2])
        det = landmarks(image)
        rot = basis(*angles[i])
        nose = origins[i] + rot @ (rest_head["nose"] - neck)
        depth = (nose - eye) @ sensor[:, 2]
        xyz = unproject(det[:, :2], depth * (1 + (det[:, 2] - det[1, 2]) / f))
        cloud.append((xyz - origins[i]) @ rot)
cloud, refs = map(np.stack, (cloud, refs))
pin_xyz, targets, observed = [np.stack(rows) for rows in zip(pins(132), pins(159))]
glance = pins(64)[2][:4]
rim = np.array(
    [read(take / keys[i] / "marks.json")["surfaces"]["kadeCrown"]["target"][:3] for i in (132, 159)]
)


def diff(a, n):
    return np.diff(np.vstack([a[60:], a[-1], a[-1]]), n=n, axis=0)


def residuals(x, report=False):
    controls = base.copy()
    controls[1:] += x[:12].reshape(2, 6) / 1000
    arc = lean(x[12:])
    traj = travel(controls) + arc
    shift = traj - c0
    orientation = angles + shift[:, :3]
    r = turns(orientation)
    pivots = origins + shift[:, 3:]
    head = 1000 * (pivots + r @ skull)
    axis = head[-1] - head[60]
    progress = progress_along_path(head[60:])
    step = norm(diff(head, 1))
    acc = norm(diff(head, 2))
    jerk = norm(diff(head, 3))
    speeds = diff(orientation, 1) * 1000
    rot = norm(speeds)
    spin = norm(diff(orientation, 2)) * 1000
    dip = (15 * head[132, 1] + 12 * head[159, 1]) / 27 - head[144, 1]

    def proj(ii, points):
        return project(pivots[ii, None] + points @ r[ii].transpose(0, 2, 1))

    delta = proj(taps, cloud) - refs

    marked = proj([132, 159], pin_xyz) - targets
    if not np.any(x):
        np.testing.assert_allclose(marked, observed, atol=1e-7)
    marks = norm(marked)
    # A good absolute position can still give the wrong travel. Compare
    # signed changes in lid, nose and lip positions from the fixed glance.
    drift = norm(marked[1, :4] - glance)

    def extent(points):
        a = proj([132, 159], points)
        return np.column_stack([a.min(1), a[:, :, 0].max(1)]) - rim

    tips, locks = map(extent, hair)

    def pos(x):
        return np.maximum(0, x).ravel()

    if report:
        return dict(
            reach=controls[1].round(6).tolist(),
            push=controls[2].round(6).tolist(),
            lean=(starting + x[12:] / 1000).round(6).reshape(3, 3).tolist(),
            mean_px=dict(zip(taps, norm(delta).mean(1).round(2).tolist())),
            push_travel_error_px=drift.round(2).tolist(),
            wrist_midpoint=half + 60,
            skull_midpoint=int(np.argmax(progress >= 0.5)) + 60,
            peak_angle_step_mrad=round(float(rot.max()), 2),
        )
    # Minimize projected error with extra weight on stable anchors, lip
    # shape and silhouette. Constrain ear, piercing and hair separately.
    return np.concatenate(
        [
            (delta[:, ::6, :] / 4.7).ravel(),
            (delta[:, anchors, :] / 4).ravel(),
            (delta[:, mouth, :] / 4.2).ravel(),
            (delta[:, shell, :] / 4.5).ravel(),
            (marked / np.array([3, 3, 2, 3, 2, 2, 5])[None, :, None]).ravel(),
            pos(marks - [[9, 10, 10, 13, 7.1, 5, 12], [8, 8, 8, 13, 5.95, 7, 16]]) * 4,
            pos(drift - 9.9) * 9,
            pos(marks[0, :4].sum() - 22) * 7,
            pos(abs(tips) - 16.6) * 5,
            pos(abs(locks) - [8.8, 5.9, 8.9]) * 5,
            # Regularize pose changes in milliradians and millimetres.
            x[:12] / ([28, 24, 24, 8, 6, 7] * 2),
            x[12:] / [20, 18, 18, 10, 10, 10, 10, 10, 10],
            pos(norm(arc[:, 3:]) * 1000 - 19.6) * 4,
            pos(norm(traj[:, 3:]) * 1000 - 37.8),
            # Prevent downward buckling, reversal and a pause near the reach.
            pos(abs(dip) - 1.21) * 10,
            pos(-np.diff(progress)) * 12000,
            pos(norm(axis) - 34.5) * 8,
            pos(25.4 - norm(axis)) * 8,
            np.r_[(progress[half + 1] - 0.5) * 130],
            pos(0.502 - progress[half + 2]) * 1290,
            pos(0.5 - step[66:76]) * 35,
            pos(step - 1.05) * 11,
            pos(jerk - 0.032) * 600,
            pos(rot - 18.1) * 2,
            pos(spin - 1.9) * 4,
            pos(-speeds[36:]) * 2,
            jerk * 42,
            acc * 1.1,
            step * 0.22,
            spin * 0.17,
        ]
    )


zero = np.zeros(21)
result = least_squares(residuals, zero, max_nfev=450, ftol=2e-6)
if not result.success:
    raise RuntimeError(result.message)
print(json.dumps(dict(before=residuals(zero, True), proposal=residuals(result.x, True)), indent=2))
