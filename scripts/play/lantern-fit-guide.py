"""Measure and solve the press workshop's opening composition."""

from pathlib import Path
import runpy
import json
import sys

import cv2
import numpy as np
import mediapipe as mp
from scipy.optimize import least_squares

actors = [("rook", 17, 90, 430), ("kade", 19, 475, 465), ("mair", 8, 1155, 445)]
ids = [1, 4, 6, 9, 13, 152, 468, 473]
directory = Path("docs/reference/lantern-fit")
cast = Path(sys.argv[1])
if "--detect" in sys.argv:
    tool = runpy.run_path("scripts/play/compare-motor-portraits.py")
    frame = cv2.imread("assets/art/lantern-workshop.webp")
    out = {}
    with mp.tasks.vision.FaceLandmarker.create_from_options(
        tool["face_options"](cast.parent / "models")
    ) as tracker:
        for role, _, x, w in actors:
            for d in [0, 40, 80, 120]:
                try:
                    points = tool["landmarks"](tracker, frame[d:w, x + d : x + w]) + [
                        x + d,
                        d,
                    ]
                    print(role, d, file=sys.stderr)
                    break
                except ValueError:
                    points = None
            if points is None:
                continue
            out[role] = np.round(points[ids], 4).tolist()
    print(json.dumps(out, indent=1))
    raise SystemExit

faces = json.loads((directory / "faces.json").read_text())
camera = dict(eye=[0, 1.36, 2.8], aim=[0, 1.105, 0], fov=0.36, lever=0.73)
out = dict(camera=camera)


def basis(y, p=0, r=0):
    sy, sp, sr = np.sin([y, p, r])
    cy, cp, cr = np.cos([y, p, r])
    right = np.array([cy, 0, -sy])
    up = np.array([-sy * sp, cp, -cy * sp])
    return np.array(
        [cr * right + sr * up, -sr * right + cr * up, [sy * cp, sp, cy * cp]]
    )


def proj(p):
    q = (p - camera["eye"]) @ basis(np.pi, np.arctan2(-0.255, 2.8)).T
    return [836, 470.5] + q[..., :2] * [1, -1] * 470.5 / np.tan(camera["fov"] / 2) / q[
        ..., 2, None
    ]


# In the positive-Z camera the models' right arms appear on the left.
# Elbows tucked behind the chair are estimates. Use modest weights there.
controls = {
    "rook": dict(
        belt=[0.923, 0.846, 0.066],
        chest=[-1.21, -0.83, 0.02],
        head=[-1.37, -0.38, -0.08],
        shoulder=[[252, 338], [74, 350]],
        elbow=[[280, 526], [149, 604]],
        wrists=[[0.595, 0.934, -0.078], [0.575, 0.97, 0.145]],
        bends=[[0.671, 1.017, -0.18], [0.708, 0.956, 0.238]],
        hands=[[-0.037, -0.2, 0.13], [-2.74, -0.19, -0.58]],
    ),
    "kade": dict(
        belt=[0.352, 0.853, -0.642],
        chest=[-0.18, -0.75, 0.03],
        head=[-0.72, -0.09, -0.365],
        shoulder=[[777, 347], [504, 346]],
        elbow=[[760, 516], [493, 505]],
        wrists=[[0.09, 0.935, -0.275], [0.270, 1.0875, -0.159]],
        bends=[[0.061, 1.016, -0.517], [0.438, 0.994, -0.405]],
        hands=[[0.1, -0.31, 0.09], [-0.15, -0.187, -0.09]],
    ),
    "mair": dict(
        belt=[-0.878, 0.872, -0.476],
        chest=[0.59, -0.75, 0.03],
        head=[0.99, -0.16, 0.21],
        shoulder=[[1517, 337], [1231, 355]],
        elbow=[[1546, 555], [1102, 410]],
        wrists=[[-0.683, 0.968, 0.202], [-0.415, 1.104, -0.155]],
        bends=[[-0.844, 0.958, -0.068], [-0.364, 1.151, -0.347]],
        hands=[[1.01, -0.17, 0.07], [0.72, -0.10, 0.035]],
    ),
}

for role, rev, _, _ in actors:
    s = controls[role]
    if role == "mair":
        # The standing export fits a taller performer than the measurements
        # on disk. Read the joints embedded in the registered garment page.
        with open(Path(sys.argv[2]) / "index.html") as page:
            record = next(
                line.split("joints}=", 1)[1] for line in page if "joints}=" in line
            )
        joint = json.loads(record.rstrip().rstrip(";"))["joints"]
        q = {k: np.array(v.get("rest", v["xyz"])) * 0.001 for k, v in joint.items()}
    else:
        with open(cast / f"{role}-{rev}.bin", "rb") as raw:
            raw.seek(4)
            model = json.loads(raw.read(int.from_bytes(raw.read(4), "little")))
        q = {k: np.array(v) * 0.001 for k, v in model["joints"].items()}
    lip = q["face-13"]
    neck = np.array([lip[0], lip[1] - 0.052, 0.01])
    face = np.array([q["face-" + str(k)] for k in ids])
    initial = np.r_[
        s["belt"],
        s["chest"],
        s["head"],
        [0] * 3,
        np.ravel(s["bends"]),
        np.ravel(s["wrists"]),
        [0.12, 0.03, 0.12, 0.03],
    ]
    scale = np.r_[
        0.115,
        0.032,
        0.145,
        0.18,
        0.135,
        0.1,
        0.138,
        0.16,
        0.156,
        [0.009] * 3,
        [0.092] * 6,
        [0.021, 0.005, 0.018] * 2,
        [0.101] * 4,
    ]
    if role == "mair":
        initial[24:] = 0
        scale[24:] = 0.0001
    pivot = [0, 0.93, 0]

    def loss(x, save=False):
        belt = x[:3]
        chest = basis(*x[3:6])
        head = basis(*x[6:9])
        centre = belt + (neck - pivot) @ chest + x[9:12]
        projected = proj(centre + (face - neck) @ head)
        res = [(x - initial) / scale, ((projected - faces[role]) / 5).ravel()]
        if save:
            out[role] = {
                k: v.tolist()
                for k, v in zip(
                    ["belt", "chest", "head", "neck"], x[:12].reshape((4, 3))
                )
            }
            out[role]["target"] = dict(shoulder=s["shoulder"], elbow=s["elbow"])
            print(
                role,
                "face mean",
                np.linalg.norm(projected - faces[role], axis=1).mean(),
                file=sys.stderr,
            )
        for i, part in enumerate(["left", "right"]):
            side = 2 * i - 1
            sh, e, w = [q[part + "-" + j] for j in ["shoulder", "elbow", "wrist"]]
            f, lift = x[24 + 2 * i : 26 + 2 * i]
            collar = np.array([side * 0.021, sh[1] - 0.022, sh[2] + 0.072])
            joint = (
                belt
                + (collar - pivot + (sh - collar) @ basis(-side * f, 0, side * lift))
                @ chest
            )
            elbow = x[12 + 3 * i : 15 + 3 * i]
            wrist = x[18 + 3 * i : 21 + 3 * i]
            res.extend(
                [
                    (proj(joint) - s["shoulder"][i]) / 29,
                    (proj(elbow) - s["elbow"][i]) / 27,
                    [
                        (np.linalg.norm(joint - elbow) - np.linalg.norm(sh - e))
                        / 0.00027,
                        (np.linalg.norm(elbow - wrist) - np.linalg.norm(e - w))
                        / 0.00027,
                    ],
                ]
            )
            if save:
                out[role][part] = dict(
                    elbow=elbow.tolist(),
                    wrist=wrist.tolist(),
                    clavicle=[f, lift],
                    angles=s["hands"][i],
                )
        return np.concatenate(res)

    limits = scale * 2.5
    limits[9:12] = 0.017
    limits[1] = 0.035
    fit = least_squares(loss, initial, bounds=(initial - limits, initial + limits))
    loss(fit.x, True)
print(json.dumps(out, indent=1))
