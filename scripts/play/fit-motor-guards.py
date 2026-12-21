"""Fit one rigid mount per guard to the solved sleeve motion and painted outlines."""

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


def contact(q, sign):
    # Approximate Kade's cut-back ceramic surface (kade-equipment.mjs)
    # by an ellipsoid, tapered to zero influence past the rolled rim.
    # Unit radius is ceramic. The padded lining occupies the next few mm.
    x = (q[..., 0] * sign - 133) / 97
    y = (q[..., 1] - 1335) / 147
    z = (q[..., 2] + 25) / 112
    phi = np.abs(np.arctan2(z, x))
    theta = np.arctan2(np.hypot(x, z), y)
    end = 1.565 - 0.74 * np.clip((phi - 0.51) / 1.39, 0, 1) ** 1.1
    fade = np.clip((end + 0.14 - theta) / 0.14, 0, 1) * np.clip(
        (2.045 - phi) / 0.14, 0, 1
    )
    return (np.sqrt(x * x + y * y + z * z) * fade).max(axis=1)


def fit(samples, guides, sign):
    center = np.array([sign * 165, 1400, -25])
    points = np.array(samples["shell"]) - center
    shell = points[ConvexHull(points).vertices]
    poses = samples["poses"]
    cloth = np.array([p["cloth"] for p in poses]) - center
    views = []
    for pose in poses:
        ref = guides.get(str(pose["frame"]))
        if ref:
            views.append((np.array(pose["map"]), (ref @ directions).max(0)))

    def residual(x, report=False):
        rot = Rotation.from_rotvec(x[:3]).as_matrix()
        q = np.column_stack((shell @ rot.T + center + x[3:], np.ones(len(shell))))
        error = list(x / [0.48, 0.48, 0.48, 10, 13, 14])
        for projection, target in views:
            uv = q @ projection
            px = uv[:, :2] / uv[:, 2:]
            delta = (px @ directions).max(0) - target
            error.extend(delta / 15)
            if report:
                print(
                    "mean contour distance",
                    round(abs(delta).mean(), 2),
                    file=sys.stderr,
                )
        clearance = contact((cloud - x[3:]) @ rot + center, sign)
        error.extend(
            65 * np.maximum(clearance - 0.91, 0) + 14 * np.minimum(clearance - 0.85, 0)
        )
        if report:
            print("support radii", clearance.round(3), file=sys.stderr)
        return error

    limit = np.array([1, 1, 1, 34, 37, 43])
    seeds = [
        [0] * 6,
        [0, 0, 0, sign * 19, 14, 27],
        [-0.4, 0.5 * sign, 0, 0, 0, 0],
        [0.55, -0.5 * sign, 0, 0, 0, 0],
        [-0.5, 0.3, -0.15, sign * 27, 26, 31],
        [-0.6, 0.1, 0, sign * 15, -10, -18],
    ]
    # Solve first against a decimated point cloud, then include all
    # samples closest to the shell on each frame for the final pass.
    cloud = cloth[:, ::19]
    best = min(
        (
            least_squares(residual, x, bounds=(-limit, limit), max_nfev=100)
            for x in seeds
        ),
        key=lambda r: r.cost,
    ).x
    for stride in [5, 1]:
        cloud = cloth[:, ::stride]
        best = least_squares(residual, best, bounds=(-limit, limit), max_nfev=35).x
    # The export includes a shoulder slope correction. The simplified
    # ellipsoid alone can miss collisions near the crown and rolled edge.
    # Collect close surface pairs and move the mount as a whole along
    # outward radial directions until the padded liner has room.
    rot = Rotation.from_rotvec(best[:3]).as_matrix()
    ceramic = points @ rot.T
    outward = (points + center - [sign * 122, 1340, -18]) @ rot.T
    outward /= np.linalg.norm(outward, axis=1)[:, None]
    tree = cKDTree(ceramic)
    initial = best[3:].copy()
    fabric = cloth.reshape(-1, 3)
    # Coarse AABB rejection. Include the intended radius of travel.
    fabric = fabric[
        np.all(np.abs(fabric - initial) < np.abs(ceramic).max(axis=0) + 40, axis=1)
    ]
    for _ in range(12):
        gap, idx = tree.query(fabric - best[3:], distance_upper_bound=6)
        near = np.isfinite(gap)
        if not near.any():
            break
        n = outward[idx[near]]
        delta = fabric[near] - ceramic[idx[near]] - best[3:]
        depth = 7 + (n * delta).sum(axis=1)

        def lift(t):
            return np.r_[t, 4 * np.maximum(depth - n @ t, 0)]

        best[3:] += least_squares(lift, np.zeros(3)).x
        if np.linalg.norm(best[3:] - initial) > 36:
            raise ValueError("Review the sleeve fit before moving this mount further")
    # Bring each side back down onto the pad without letting the shell
    # intersect any of the solved fabric samples. Recompute the nearest
    # point pairs after each small step. Closest-point normals bound the
    # permissible change in translation and rotation for the next step.
    tree = cKDTree(points)
    cloud = cloth[:, ::19]
    for _ in range(6):
        q = (fabric - best[3:]) @ Rotation.from_rotvec(best[:3]).as_matrix()
        gap, idx = tree.query(q, distance_upper_bound=13)
        near = gap < 13
        patch = points[idx[near]]
        away = (q[near] - patch) / np.maximum(gap[near, None], 1e-6)
        witnesses = fabric[near]

        def constrained(x):
            delta = (witnesses - x[3:]) @ Rotation.from_rotvec(
                x[:3]
            ).as_matrix() - patch
            margin = np.sum(delta * away, axis=1)
            return np.r_[
                residual(x),
                2 * np.minimum(margin - 6, 0),
                (x - best) / [0.07, 0.07, 0.07, 5, 5, 5],
            ]

        best = least_squares(
            constrained,
            best,
            bounds=(
                best - [0.075, 0.075, 0.075, 4, 4, 4],
                best + [0.075, 0.075, 0.075, 4, 4, 4],
            ),
            max_nfev=12,
        ).x
    cloud = cloth

    residual(np.zeros(6), True)
    residual(best, True)
    rot = Rotation.from_rotvec(best[:3]).as_matrix()
    return np.column_stack((rot, center - rot @ center + best[3:])).round(8).tolist()


def main():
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
                key: fit(samples[key], refs[key], sign)
                for key, sign in (("kadeR", 1), ("kadeL", -1))
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
