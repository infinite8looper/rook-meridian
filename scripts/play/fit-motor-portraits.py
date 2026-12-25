"""Register the two rigid heads to all four paintings in a shared camera.

Run from the repo root. Inputs are an unregistered close-up take,
its costume directory, and a folder containing face_landmarker.task.
For --push, supply the earlier registered take instead. The first fit
prints all poses. The second prints only the final six controls for Kade.
Render the result and validate it independently.
"""

import argparse
import json
import runpy
import subprocess
import sys
import tempfile
from pathlib import Path
import cv2
import mediapipe as mp
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial import ConvexHull

detector = runpy.run_path(str(Path(__file__).with_name("compare-motor-portraits.py")))
parser = argparse.ArgumentParser(description=__doc__)
for arg in ("take", "costume", "models"):
    parser.add_argument(arg, type=Path)
parser.add_argument("--push", action="store_true",
                    help="Refine Kade's final pose from the registered rehearsal")
args = parser.parse_args()
blocking = ["node", "scripts/play/motor-blocking.mjs"]


def samples(path, origin):
    frame = cv2.imread(str(path))
    if frame is None:
        raise ValueError(f"Missing frame {path}")
    crop = cv2.resize(frame, (1672, 941))[:520, origin : origin + 556]
    return detector["landmarks"](tracker, crop, depth=True) + [origin, 0, 0]


keys = [
    (0, "opening", ""),
    (64, "attention", "attention"),
    (132, "reach", "reach"),
    (159, "slide", "slide"),
]
src = {}
with mp.tasks.vision.FaceLandmarker.create_from_options(
    detector["face_options"](args.models)
) as tracker:
    for t, _, folder in keys:
        for role, origin in [("rook", 165), ("kade", 980)]:
            if args.push and (role != "kade" or t != 159):
                continue
            src[role + str(t)] = [
                samples(args.take / folder / file, origin)
                for file in ("reference.png", "render.png")
            ]
with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(
        blocking + [tmp, str(args.costume), "--prior-heads", "--sample-heads"],
        check=True,
        stdout=sys.stderr,
    )
    crowns = {
        role: np.fromfile(Path(tmp) / (role + ".f32"), np.float32).reshape(-1, 3)
        for role in ["rook", "kade"]
    }

F = Path("docs/reference/motor-pool")


def read(p):
    return json.loads(p.read_text())


pose = read(F / ("registered-portraits.json" if args.push else "portraits.json"))
rest = json.loads(subprocess.check_output(blocking + ["--measure", "--heads"]))[
    "skeletons"
]
cam = read(F / "fit.json")["camera"]
eye = np.array(cam["eye"])
f = cam["focal"]


def basis(y, p=0, r=0):
    sy, sp, sr = np.sin([y, p, r])
    cy, cp, cr = np.cos([y, p, r])
    x = np.array([cy, 0, -sy])
    u = np.array([-sy * sp, cp, -cy * sp])
    return np.column_stack([x * cr + u * sr, -x * sr + u * cr, [sy * cp, sp, cy * cp]])


sensor = basis(cam["yaw"] - np.pi / 2, cam["pitch"])
sensor[:, 1] *= -1
center = np.array([836, 470.5])


def project(world):
    p = (world - eye) @ sensor
    return center + p[..., :2] * f / p[..., 2, None]


def unproject(xy, depth):
    return (
        eye
        + np.column_stack(((xy - center) / f, np.ones(len(xy))))
        @ sensor.T
        * depth[:, None]
    )


def support(uv):
    x, y = uv.T
    return np.array([x.min(), y.min(), x.max(), (x + y).min(), (x - y).max()])


def face_pins(m, role):
    return [m["surfaces"][role+"Lids"+side] for side in "RL"] + [
        m["measured"][role+key] for key in ("nose", "lip")
    ]


def push_pose(q, points, aim, prior, at, cloud, ref, hair, rim):
    # Keep both earlier glances, Rook, the camera and the neutral face fixed.
    # Penalize a closer endpoint if it reverses the measured eye and mouth
    # motion, moves the piercing or distorts the outline of the hair.
    def error(p):
        delta = at(p, cloud) - ref[:, :2]
        edge = support(at(p, hair)) - rim["target"]
        moves = at(p, points) - aim
        lengths = np.linalg.norm(moves, axis=1)
        travel = np.linalg.norm(moves[:4]-prior, axis=1)
        return np.r_[
            delta.ravel()/16, (p-q)/[.07, .05, .06, .012, .008, .013],
            (moves[:4]/3.4).ravel(), (moves[4:]/3.5).ravel(),
            edge/[7, 4, 7, 16, 16],
            np.maximum(0, lengths-[12, 12, 14, 14, 8, 7])*4,
            max(0, abs(edge[1])-5)*4, max(0, abs(edge[0]-edge[2])-11)*4,
            np.maximum(0, travel-9.5)*6, delta[152]/2,
            max(0, np.linalg.norm(p[3:])-.036)*5000,
        ]

    # Permit slightly more lateral travel over the fixed collar during
    # the final lean. Regularize the total displacement to 36 mm.
    d = np.array([.14, .1, .11, .02, .015, .025])
    lo = np.maximum(q-d, [-10, -10, -10, -.024, -.018, -.034])
    hi = np.minimum(q+d, [10, 10, 10, .024, .018, .022])
    result = least_squares(error, q, bounds=(lo, hi), max_nfev=110)
    if not result.success:
        raise RuntimeError(result.message)
    return result.x.round(6).tolist()


for role in (["kade"] if args.push else ["rook", "kade"]):
    m = rest[role]
    neck = np.array(m["neck"])
    hair = crowns[role]
    hair = hair[ConvexHull(hair).vertices]
    entries = []
    for k, (t, key, folder) in enumerate(keys):
        if args.push and key != "slide":
            continue
        base = np.array(m["pivots"][max(0, k - 1)])
        marks = read(args.take / folder / "marks.json")
        q = np.array(pose[role][key])
        R = basis(*q[:3])
        ref, det = src[role + str(t)]

        def world(p, xyz):
            return base + p[3:] + (xyz - neck) @ basis(*p[:3]).T

        nose = world(q, m["nose"])
        depth = (nose - eye) @ sensor[:, 2]
        # Approximate relative depths from the renderer crop, anchored at
        # the projected nose. Never transfer the painted face's geometry.
        if (
            np.linalg.norm(project(nose) - marks["measured"][role + "nose"]["actual"])
            > 2
        ):
            raise ValueError("Expected a registered baseline" if args.push else
                             "Expected a baseline rendered with --prior-heads")
        z = depth * (1 + (det[:, 2] - det[1, 2]) / f)
        cloud = (unproject(det[:, :2], z) - base - q[3:]) @ R + neck
        rim = marks["surfaces"][role + "Crown"]
        pins = face_pins(marks, role)
        names = ["eyeR", "eyeL", "nose", "lip"]
        if args.push:
            pins.extend(marks["surfaces"]["kade"+key] for key in ("Ear", "Stud"))
            names.extend(["ear", "ear"])
        aim = np.array([a["target"] for a in pins])
        actual = np.array([a["actual"] for a in pins])
        depth_marks = (
            world(q, np.array([m[name] for name in names])) - eye
        ) @ sensor[:, 2]
        face = (unproject(actual, depth_marks) - base - q[3:]) @ R + neck
        if args.push:
            start = face_pins(read(args.take / "attention/marks.json"), role)
            prior = np.array([np.subtract(pin["actual"], pin["target"]) for pin in start])
            proposal = push_pose(q, face, aim, prior, lambda p, xyz: project(world(p, xyz)),
                                 cloud, ref, hair, rim)
            print(json.dumps(proposal))
            sys.exit(0)
        entries.append((key, base, q, ref[:, :2], cloud, face, aim, rim["target"]))
    qs = np.stack([row[2] for row in entries])

    def evaluate(params):
        poses = params.reshape(4, 6)
        errs = []
        dist = []
        allpts = []
        for k, (p, (key, base, q, ref, cloud, face, aim, rim)) in enumerate(
            zip(poses, entries)
        ):
            rot = basis(*p[:3])

            def at(xyz):
                return project(base + p[3:] + (xyz - neck) @ rot.T)

            delta = at(cloud) - ref
            edge = support(at(hair)) - rim
            move = at(face) - aim
            dist.append(move)
            allpts.append(delta)
            # Balance dense image alignment, hand-marked pins, crown extents
            # and small rotations/translations (radians and metres).
            errs.extend(
                [
                    delta.ravel() / (18 if role == "rook" else 13),
                    (p - q) / [0.05, 0.04, 0.05, 0.008, 0.007, 0.009],
                    move.ravel() / 2.1,
                    edge / [6, 3, 6, 14, 14],
                    np.maximum(0, np.linalg.norm(move, axis=1) - 14.5) * 2,
                    np.array(
                        [
                            max(0, abs(edge[1]) - 5.1),
                            max(0, abs(edge[0] - edge[2]) - 11),
                        ]
                    )
                    * 3,
                ]
            )
        # Reach is an intermediate guide. Keep the movement between the
        # three primary keys consistent with the annotated displacements.
        flow = np.diff(np.array(dist)[[0, 1, 3]], axis=0)
        change = np.linalg.norm(flow, axis=2)
        travel = np.linalg.norm(np.diff(allpts, axis=0), axis=2)
        errs.extend(
            [
                flow.ravel() / 2.4,
                np.maximum(0, change - 8.8).ravel() * 3,
                np.maximum(0, change.mean(1) - (3.5 if role == "rook" else 5.9)) * 5,
                travel.ravel() / 55,
                (
                    np.diff(poses - qs, axis=0)
                    / [0.06, 0.06, 0.06, 0.009, 0.008, 0.009]
                ).ravel(),
            ]
        )
        return np.concatenate(errs)

    d = np.array([0.12, 0.085, 0.1, 0.009, 0.009, 0.012])
    lower = np.maximum(qs - d, [-10, -10, -10, -0.024, -0.018, -0.022])
    upper = np.minimum(qs + d, [10, 10, 10, 0.024, 0.018, 0.022])
    result = least_squares(
        evaluate,
        qs.ravel(),
        bounds=(lower.ravel(), upper.ravel()),
        max_nfev=100,
        ftol=1e-6,
    )
    if not result.success:
        raise RuntimeError(f"{role} pose fit failed: {result.message}")
    for k, (p, row) in enumerate(zip(result.x.reshape(4, 6), entries)):
        pose[role][row[0]] = p.round(6).tolist()
        if not k:
            pose[role]["eyes"] = (
                (
                    row[1]
                    + p[3:]
                    + basis(*p[:3]) @ (np.mean([m["eyeR"], m["eyeL"]], axis=0) - neck)
                )
                .round(6)
                .tolist()
            )
print(json.dumps(pose, indent=2))
