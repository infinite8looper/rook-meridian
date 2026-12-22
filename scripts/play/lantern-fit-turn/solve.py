"""Measure a loaded stroke against the opening pose in the same camera."""

from pathlib import Path
import json
import runpy
import sys

import cv2
import mediapipe as mp
import numpy as np
from scipy.optimize import least_squares

source, models = map(Path, sys.argv[1:3])
ref = Path("docs/reference/lantern-fit/turn")
detector = runpy.run_path("scripts/play/compare-motor-portraits.py")
fit = json.loads((ref.parent / "press.json").read_text())
base = json.loads((source / "marks.json").read_text())
ids = [1, 4, 6, 9, 13, 152, 468, 473]
with mp.tasks.vision.FaceLandmarker.create_from_options(
    detector["face_options"](models)
) as tracker:

    def detect(p):
        frame = cv2.imread(str(p))
        assert frame.shape == (941, 1672, 3)
        return detector["landmarks"](tracker, frame[:445, 1155:1600]) + [1155, 0]

    start = detect(source / "study.png")
    end = detect(ref / "loaded.png")
    print("eyes and nose", end[ids], file=sys.stderr)


def basis(y, p=0, r=0):
    sy, sp, sr = np.sin([y, p, r])
    cy, cp, cr = np.cos([y, p, r])
    right = np.array([cy, 0, -sy])
    up = np.array([-sy * sp, cp, -cy * sp])
    return np.array(
        [cr * right + sr * up, -sr * right + cr * up, [sy * cp, sp, cy * cp]]
    )


def project(p):
    camera = base["camera"]
    q = (p - camera["eye"]) @ np.array(camera["basis"]).T
    return [836, 470.5] + q[..., :2] * [1, -1] * 470.5 / np.tan(camera["fov"] / 2) / q[
        ..., 2, None
    ]


mair = fit["mair"]
with open(Path(sys.argv[3]) / "index.html") as page:
    record = next(line.split("joints}=", 1)[1] for line in page if "joints}=" in line)
joints = json.loads(record.rstrip().rstrip(";"))["joints"]
face = np.array([joints[f"face-{i}"]["xyz"] for i in ids]) * 0.001
pivot = np.array([face[4, 0], face[4, 1] - 0.052, 0.01])
basepoint = mair["belt"] + (pivot - [0, 0.93, 0]) @ basis(*mair["chest"])


def skull(x):
    return project(basepoint + x[3:] + (face - pivot) @ basis(*x[:3]))


x0 = np.array(mair["head"] + mair["neck"])
target = skull(x0) + end[ids] - start[ids]


def loss(x):
    return np.r_[
        ((skull(x) - target) / 5).ravel(),
        (x - x0) / [0.45, 0.58, 0.3, 0.009, 0.009, 0.009],
    ]


solution = least_squares(
    loss,
    x0,
    bounds=(
        x0 - [0.85, 0.93, 0.4, 0.015, 0.015, 0.015],
        x0 + [0.36, 0.3, 0.4, 0.015, 0.015, 0.015],
    ),
).x

# Measure the change in fist centre along the arc of the rigid tool.
# The game drives a coarse screw 1.2 mm per loaded 54-degree stroke.
centre = np.array([-0.54, 1.033, 0.067])


def grip(t):
    a = fit["camera"]["lever"] + t
    return project(
        centre
        + [0, -0.0012 * t / (0.3 * np.pi), 0]
        + np.array([0.221, 0.051, 0]) @ basis(a)
    )


move = np.array([1240, 482]) - [1175, 482]
angle = least_squares(
    lambda x: grip(x[0]) - grip(0) - move, [0.3], bounds=(0, 0.30 * np.pi)
).x[0]


def error(d):
    return np.mean(np.linalg.norm(d, axis=1))


print(
    "face difference px",
    error(skull(solution) - target),
    "fist",
    grip(0),
    grip(angle),
    "angle",
    angle,
    file=sys.stderr,
)
print(
    json.dumps(
        dict(
            head=solution[:3].tolist(),
            neck=solution[3:].tolist(),
            tracking=dict(before=start[ids].tolist(), after=end[ids].tolist()),
            stroke=angle,
            elbow=[1116, 391],
            fist=[[1175, 482], [1240, 482]],
        ),
        indent=1,
    )
)
