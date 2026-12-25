"""Fit the actual draped sleeves in the close-up rehearsal with Node 22 and SciPy."""

import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

import numpy as np
from scipy.optimize import least_squares

base = Path("docs/reference/motor-pool")
guides = json.loads((base / "sleeves.json").read_text())
opening = json.loads((base / "targets.json").read_text())
slide = json.loads((base / "slide.json").read_text())
reach = json.loads((base / "reach.json").read_text())
duration = slide["seconds"]
profiles = json.loads((base / "profiles.json").read_text())


def solve(worker, role):
    pushing = role == "kadeR"
    fixed = role.endswith("L")
    # Clavicle yaw, elevation and elbow swivel. For the supported wrists,
    # allow a small change to the location on the bench and wrist angles.
    scale = np.array([0.20, 0.16, 0.14, 0.038, 0.042, 0.15, 0.23, 0.18])
    lower = np.array([-0.24, -0.19, -0.45, -0.054, -0.065, -0.18, -0.34, -0.27])
    upper = np.array([0.4, 0.36, 0.45, 0.052, 0.069, 0.28, 0.34, 0.27])
    if fixed:
        upper[3] = 0.19
        lower[2] = -1.65
        upper[7] = 0.58
        lower[4] = -0.11
        scale[3] = 0.10
    if role == "kadeL":
        upper[5] = 0.06
    if role == "rookL":
        lower[5] = -0.43
        lower[7] = -0.45
        upper[3] = 0.004
        upper[2] = 0.75
    if role == "rookR":
        lower[4] = -0.032
        upper[4] = 0.026
    if pushing:
        upper[2] = 1.65
        # The working wrist pivots around the same pad on the enamel.
        scale = np.r_[scale[:3], 0.17]
        lower = np.r_[lower[:3], -0.21]
        upper = np.r_[upper[:3], 0.44]
    dates = [0] if role.startswith("rook") else [0, reach["seconds"], duration]
    if pushing:
        scale = np.tile(scale, 2)
        lower = np.tile(lower, 2)
        upper = np.tile(upper, 2)
        # A local correction to the moving shoulder and wrist. Its first
        # two derivatives vanish at both ends of the slide.
        scale = np.r_[scale, [0.11, 0.1, 0.14, 0.11]]
        limits = np.array([0.16, 0.19, 0.24, 0.20])
        lower = np.r_[lower, -limits]
        upper = np.r_[upper, limits]
        dates = [0, 1.65, 1.83, 2.06, reach["seconds"], 2.28, 2.4, 2.46, duration]

    def at(q, t):
        if not pushing:
            return q.tolist()
        a = np.clip((t - 1.29) / (duration - 1.29), 0, 1)
        u = a**3 * (10 - 15 * a + 6 * a * a)
        mid = reach["seconds"]
        x = np.clip(
            (t - 1.29) / (mid - 1.29)
            if t <= mid
            else (duration - t) / (duration - mid),
            0,
            1,
        )
        w = x**3 * (10 - 15 * x + 6 * x * x)
        return (q[:4] + u * (q[4:8] - q[:4]) + w * q[8:]).tolist()

    def evaluate(params):
        req = [[role, t, at(q, t)] for q in params for t in dates]
        worker.stdin.write(json.dumps(req) + "\n")
        worker.stdin.flush()
        line = worker.stdout.readline()
        if not line:
            raise RuntimeError("Motor cast solver exited")
        measurements = json.loads(line)
        rows = []
        for i, q in enumerate(params):
            loss = list(q / scale)
            if pushing:
                loss.extend((q[4:8] - q[:4]) / [0.14, 0.12, 0.19, 0.13])
            for j, t in enumerate(dates):
                values = measurements[i * len(dates) + j]
                loss.extend(
                    [
                        max(0, (1.6 if pushing else 0.8) - values["low"])
                        * (14 if pushing else 5),
                        max(0, 4 - values["coat"]) * 0.8,
                        max(0, 68 - values["cup"]) * 0.8,
                        max(0, 10 - values["spare"]) * 2,
                        max(0, abs(values["deviation"]) - 0.30) * 18,
                    ]
                )
                if t not in (0, reach["seconds"], duration):
                    continue
                intermediate = t == reach["seconds"]
                guide = guides[
                    "reachR"
                    if intermediate and pushing
                    else (role if not t else "slide" + role[-1])
                ]
                for group, target in guide.items():
                    for value, goal in zip(values[group], target):
                        if goal is not None:
                            loss.append((value - goal) / (16 if group == "cap" else 23))
                for key, point in [
                    ("bend", "elbow"),
                    ("shoulder", "shoulder"),
                    ("wrist", "wrist"),
                ]:
                    ref = (reach if intermediate else slide if t else opening)[
                        role + point
                    ][:2]
                    delta = np.array(values[key]) - ref
                    loss.extend(delta / ([6, 6] if pushing else [9, 9]))
                    if role == "kadeL":
                        loss.append(max(0, np.linalg.norm(delta) - 39) * 0.75)
                    if pushing and t:
                        limit = {
                            "bend": 11 if intermediate else 30,
                            "wrist": 25 if intermediate else 31,
                            "shoulder": 36 if intermediate else 39,
                        }[key]
                        loss.append(max(0, np.linalg.norm(delta) - limit) * 3)
                    # Do not buy a better wrist position by pulling
                    # the shoulder out of the painted silhouette.
                    loss.append(max(0, np.linalg.norm(delta) - 30) / 3)
                if role == "rookR":
                    loss.append(max(0, 22 - values["keyGap"]) * 3)
                    loss.extend(
                        (np.array(values["rim"]) - profiles["hand"])
                        / [8, 10, 12, 12, 13]
                    )
                if role == "rookL":
                    loss.extend((np.array(values["heel"]) - profiles["heel"]) / 7)
                if fixed:
                    loss.append(
                        max(0, values["handLow"] - 1) * (6 if role == "rookL" else 1.1)
                    )
            rows.append(loss)
        return np.array(rows)

    def error(q):
        return evaluate([q])[0]

    def jacobian(q):
        # The renderer stores articulated vertices at single precision.
        # Use millimetre-scale differences to avoid measuring float noise.
        step = scale * 0.003
        dx = np.diag(step)
        return ((evaluate(q + dx) - evaluate(q - dx)) / (2 * step[:, None])).T

    start = np.zeros_like(scale)
    if role == "rookL":
        start = np.array([-0.11, 0.21, -0.08, -0.009, 0.03, -0.32, 0, -0.26])
    if role == "kadeL":
        start = np.array([0, 0.21, -0.25, 0.132, -0.06, -0.08, -0.1, 0.02])
    initial = np.linalg.norm(error(start))
    # Seed the fold on both sides of the elbow guide. The swivel
    # rotates the bend plane about the shoulder-to-wrist axis.
    if pushing:
        seeds = [
            np.array(
                [0.19, 0.08, 0.43, 0.09, 0.18, 0.22, -0.15, 0.21, 0.03, 0.08, -0.06, 0]
            ),
            np.array(
                [
                    -0.07,
                    0.16,
                    0.33,
                    0.05,
                    0.14,
                    0.26,
                    -0.06,
                    0.16,
                    -0.03,
                    0.08,
                    -0.13,
                    -0.02,
                ]
            ),
        ]
    elif role == "kadeL":
        seeds = [
            np.array([-0.145, 0.1, angle, x, -0.067, -0.14, -0.12, 0.27])
            for angle, x in [(-1.12, 0.072), (-1.38, 0.106), (-1.54, 0.132)]
        ]
        seeds.append(np.array([-0.112, 0.16, -1.4, 0.07, -0.06, -0.07, -0.09, 0.31]))
    else:
        seed = start.copy()
        seed[:3] = [-0.16, 0.19, 0.08]
        seed[3] = min(upper[3], 0.03)
        seeds = [start, seed]
        if role == "rookL":
            seeds.extend(
                [
                    np.array([-0.12, 0.21, -0.08, -0.01, 0.06, -0.19, -0.3, -0.27]),
                    np.array([-0.12, 0.21, -0.08, -0.01, 0.023, -0.34, 0, -0.27]),
                    np.array([-0.07, 0.21, 0.38, -0.01, 0.012, -0.21, -0.1, -0.24]),
                ]
            )
        else:
            seeds.append(np.array([-0.1, 0.17, 0.05, 0.03, -0.01, 0.06, -0.1, -0.21]))
    result = min(
        (
            least_squares(
                error,
                seed,
                jac=jacobian,
                bounds=(lower, upper),
                max_nfev=44,
                ftol=0.0001,
            )
            for seed in seeds
        ),
        key=lambda fit: fit.cost,
    )
    if not np.isfinite(result.x).all() or np.linalg.norm(result.fun) > initial:
        raise ValueError(role + " fit regressed")
    print(
        role,
        round(initial, 2),
        round(np.linalg.norm(result.fun), 2),
        result.nfev,
        file=sys.stderr,
    )
    fit = {"start": at(result.x.round(6), 0)}
    if pushing:
        fit["end"] = result.x[4:8].round(6).tolist()
        fit["reach"] = result.x[8:].round(6).tolist()
    return fit


if __name__ == "__main__":
    with TemporaryDirectory() as out:
        with subprocess.Popen(
            ["node", "scripts/play/motor-blocking.mjs", out, sys.argv[1], "--fit-arms"],
            stdout=subprocess.PIPE,
            stdin=subprocess.PIPE,
            text=True,
        ) as worker:
            try:
                solution = {
                    k: solve(worker, k) for k in ["rookR", "rookL", "kadeL", "kadeR"]
                }
            finally:
                worker.stdin.close()
            if worker.wait():
                raise RuntimeError("Rig probe failed")
    print(json.dumps(solution, indent=2))
