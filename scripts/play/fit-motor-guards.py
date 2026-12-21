"""Fit padded shoulder mounts to painted details, outlines and moving sleeves."""

import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

import numpy as np
from scipy.optimize import least_squares
from scipy.spatial import ConvexHull, cKDTree
from scipy.spatial.transform import Rotation

angles = np.arange(16) * np.pi / 8
directions = np.vstack((np.cos(angles), np.sin(angles)))


def fit(samples, guides, marks, sign):
    center = np.array([sign * 165, 1400, -25])
    pivot = np.array([sign * 136, 1433, -16]) - center
    points = np.array(samples["shell"]) - center
    shell = points[ConvexHull(points).vertices]
    poses = samples["poses"]
    details = points[samples["detailIndices"]]
    views = []
    for i, pose in enumerate(poses):
        ref = guides.get(str(pose["frame"]))
        if ref:
            rim = np.array(marks[str(pose["frame"])])
            views.append((i, np.array(pose["map"]), (ref @ directions).max(0), rim))
    # Use the same smooth reach phase as the rig, including intermediate
    # poses with no painting. Never interpolate the matrix entries.
    times = np.array([p["rock"] for p in poses])

    def motion(x):
        start = Rotation.from_rotvec(x[:3]).as_matrix()
        rot = start @ Rotation.from_rotvec(times[:, None] * x[6:9]).as_matrix()
        offset = x[3:6] + times[:, None] * x[9:] + (start - rot) @ pivot
        return rot, offset

    def residual(x, rot, offset, report=False):
        error = list(
            x / [0.58, 0.58, 0.58, 19, 20, 22, 0.09, 0.09, 0.09, 2.55, 2.55, 2.55]
        )
        for i, projection, target, rim in views:
            m = rot[i].T @ projection[:3]
            t = (center + offset[i]) @ projection[:3] + projection[3]
            lip = details @ m + t
            delta_lip = lip[:, :2] / lip[:, 2:] - rim
            error.extend((delta_lip / 9).ravel())
            uv = shell @ m + t
            px = uv[:, :2] / uv[:, 2:]
            delta = (px @ directions).max(0) - target
            error.extend(delta / 10)
            if report:
                print(
                    "mean contour, feature distance",
                    round(abs(delta).mean(), 2),
                    round(np.linalg.norm(delta_lip, axis=1).mean(), 2),
                    file=sys.stderr,
                )
        return error

    cloth = np.array([p["cloth"] for p in poses]) - center
    # Start outside the shoulder. Each pass limits the motion of nearby
    # garment vertices along the separation normal. A 7 mm gap leaves
    # room for the turned edge. Refresh the pairs as the plate rolls.
    best = np.r_[
        [0.12, 0.22, 0.06, 14, 37, -13]
        if sign > 0
        else [-0.28, 0.2, -0.16, -25, 73, 43],
        np.zeros(6),
    ]
    tree = cKDTree(points)
    trust = np.array([0.06] * 3 + [4] * 3 + [0.035] * 3 + [2] * 3)
    for _ in range(32):
        rot, offset = motion(best)
        q = (cloth - offset[:, None, :]) @ rot
        gap, idx = tree.query(q, distance_upper_bound=14)
        near = gap < 14
        patch = points[idx[near]]
        away = (q[near] - patch) / np.maximum(gap[near, None], 1e-6)
        witnesses = cloth[near]
        which = np.nonzero(near)[0]

        def constrained(x):
            rot, offset = motion(x)
            delta = (
                np.einsum("ij,ijk->ik", witnesses - offset[which], rot[which]) - patch
            )
            margin = np.sum(delta * away, axis=1)
            return np.r_[
                residual(x, rot, offset),
                2 * np.minimum(margin - 7, 0),
                (x - best) / trust,
            ]

        best = least_squares(
            constrained, best, bounds=(best - trust, best + trust), max_nfev=10
        ).x
    if np.linalg.norm(best[6:9]) > 0.2 or np.linalg.norm(best[9:]) > 25:
        raise ValueError("Review the shoulder mount before allowing more travel")
    residual(best, *motion(best), True)
    rot = Rotation.from_rotvec(best[:3]).as_matrix()
    return dict(
        mount=np.column_stack((rot, center - rot @ center + best[3:6]))
        .round(8)
        .tolist(),
        pivot=(center + pivot).tolist(),
        turn=best[6:9].round(8).tolist(),
        travel=best[9:].round(8).tolist(),
    )


def main():
    details = json.loads(
        Path("docs/reference/motor-pool/guard-details.json").read_text()
    )
    refs = json.loads(Path("docs/reference/motor-pool/guard-contours.json").read_text())
    with TemporaryDirectory() as tmp:
        subprocess.run(
            [
                "node",
                "scripts/play/motor-blocking.mjs",
                tmp,
                sys.argv[1],
                "--measure-guards",
            ],
            check=True,
        )
        samples = json.loads((Path(tmp) / "samples.json").read_text())
    print(
        json.dumps(
            {
                key: fit(samples[key], refs[key], details[key], sign)
                for key, sign in (("kadeR", 1), ("kadeL", -1))
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
