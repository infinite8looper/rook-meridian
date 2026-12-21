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
knuckles = json.loads((base / "profiles.json").read_text())["hand"]


def solve(worker, role):
    pushing = role == "kadeR"
    fixed = role.endswith("L")
    # Clavicle yaw, elevation and elbow swivel. For the supported wrists,
    # allow a small change to the location on the bench and wrist angles.
    scale = np.array([0.20, 0.16, 0.14, 0.038, 0.042, 0.15, 0.23, 0.18])
    lower = np.array([-0.24, -0.19, -0.45, -0.054, -0.065, -0.18, -0.34, -0.27])
    upper = np.array([0.4, 0.36, 0.45, 0.052, 0.069, 0.28, 0.34, 0.27])
    if role == "rookR":
        lower[4] = -0.015
        upper[4] = 0.015
    if pushing:
        # The working wrist pivots around the same pad on the enamel.
        scale = np.r_[scale[:3], 0.17]
        lower = np.r_[lower[:3], -0.21]
        upper = np.r_[upper[:3], 0.31]
    dates = [0] if role.startswith("rook") else [0, duration]
    if pushing:
        scale = np.tile(scale, 2)
        lower = np.tile(lower, 2)
        upper = np.tile(upper, 2)
        # A local correction to the moving shoulder and wrist. Its first
        # two derivatives vanish at both ends of the slide.
        scale = np.r_[scale, [0.11, 0.1, 0.14, 0.11]]
        limits = np.array([0.13, 0.12, 0.19, 0.14])
        lower = np.r_[lower, -limits]
        upper = np.r_[upper, limits]
        dates = [0, 1.65, 1.83, 2.06, reach["seconds"], 2.28, 2.46, duration]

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
                        max(0, (1.6 if pushing else 0.8) - values["low"]) * 5,
                        max(0, 10 - values["spare"]) * 2,
                        max(0, abs(values["deviation"]) - 0.30) * 18,
                    ]
                )
                if t not in (0, reach["seconds"], duration):
                    continue
                intermediate = t == reach["seconds"]
                guide = guides[
                    "reachR"
                    if intermediate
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
                    loss.extend(delta / [15, 14])
                    if pushing:
                        # Do not buy a better wrist position by pulling
                        # the shoulder out of the painted silhouette.
                        loss.append(max(0, np.linalg.norm(delta) - 32) / 4)
                if role == "rookR":
                    loss.append(max(0, 22 - values["keyGap"]) * 3)
                    loss.extend(
                        (np.array(values["rim"]) - knuckles) / [15, 16, 12, 21, 21]
                    )
                if fixed:
                    loss.append(max(0, values["handLow"] - 1) * 1.1)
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
    initial = np.linalg.norm(error(start))
    # A folded elbow can settle on either side of the initial pole.
    # Try a shrugged shoulder as well as a flat one, with a forearm
    # pointing inward. Keep both trials subject to the same constraints.
    seeds = [start]
    if pushing:
        # Also start from an elbow-out reach with the wrist turned
        # toward Rook. Neither seed depends on a previous solve.
        seeds.append(
            np.array(
                [
                    -0.04,
                    -0.08,
                    0.12,
                    0.08,
                    0.16,
                    0.21,
                    -0.13,
                    0.16,
                    -0.02,
                    0.08,
                    -0.11,
                    0.0,
                ]
            )
        )
    else:
        seed = start.copy()
        seed[:3] = [-0.16, 0.19, 0.08]
        seed[3] = -0.03 if role == "rookL" else 0.03
        seeds.append(seed)
    result = min(
        (
            least_squares(
                error,
                seed,
                jac=jacobian,
                bounds=(lower, upper),
                max_nfev=40,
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
