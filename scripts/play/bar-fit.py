"""Fit seated body, face and arm landmarks to the quiet Hearth booth painting.
Print the candidate controls to stdout. The checked-in contact corrections
are specific to the baked shirt, sleeves, cup handle and camera on this take.
"""

import json
import sys
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares

data = Path("docs/reference/hearth-booth")
guide = json.loads((data / "guide.json").read_text())
c = guide["camera"]
seats = guide["initial"]
ids = guide["faceIds"]


def joints(file, role):
    with open(file, "rb") as raw:
        raw.seek(4)
        n = int.from_bytes(raw.read(4), "little")
        model = json.loads(raw.read(n))
    if model["role"] != role or not model["fine"]:
        raise ValueError(f"Expected closeup revision of {role}")
    return {k: np.array(v) * 0.001 for k, v in model["joints"].items()}


def proj(q):
    p = (q - c["eye"]) @ np.array(c["basis"]).T
    return [836, 470.5] + p[..., :2] * [1, -1] * 470.5 / np.tan(c["fov"] / 2) / p[
        ..., 2, None
    ]


def basis(y, p=0, r=0):
    sy, sp, sr = np.sin([y, p, r])
    cy, cp, cr = np.cos([y, p, r])
    right = np.array([cy, 0, -sy])
    up = np.array([-sy * sp, cp, -cy * sp])
    return np.array(
        [cr * right + sr * up, -sr * right + cr * up, [sy * cp, sp, cy * cp]]
    )


for role, rev in [("rook", 17), ("kade", 19)]:
    rook = role == "rook"
    s = seats[role]
    q = joints(Path(sys.argv[1]) / f"{role}-{rev}.bin", role)
    lip = q["face-13"]
    neck = np.array([lip[0], lip[1] - 0.052, 0.01])

    face = np.array([q["face-" + str(i)] for i in ids])
    target = np.array(guide["faces"][role])
    arms = [s["left"], s["right"]]
    shoulders = np.array(
        [[667, 435], [293, 434]] if rook else [[1450, 467], [1060, 460]]
    )
    elbows = np.array([[755, 666], [154, 672]] if rook else [[1558, 664], [1057, 660]])
    piv = np.array([0, 0.93, 0])
    wrist = np.array(
        [[-14.047, 0.84775, 20.588], [-14.247, 0.83048, 20.644]]
        if rook
        else [[-14.18, 0.912, 19.792], [-14.172, 0.802, 19.768]]
    )
    head0 = np.array([-2.628, -0.11, -0.183] if rook else [-0.917, -0.29, 0.209])
    initial = np.r_[
        s["belt"],
        s["chest"],
        head0,
        s["neck"],
        arms[0][0],
        arms[1][0],
        wrist[0, [0, 2]],
        wrist[1, [0, 2]],
        arms[0][5:7],
        arms[1][5:7],
    ]
    scale = np.r_[
        0.12,
        0.035,
        0.17,
        0.22,
        0.18,
        0.10,
        0.085,
        0.058,
        0.08,
        0.012,
        0.012,
        0.012,
        [0.17] * 6,
        0.047,
        0.038,
        0.009,
        0.008,
        [0.125] * 4,
    ]

    def err(x, final=False):
        belt = x[:3]
        chest = basis(*x[3:6])
        head = basis(*x[6:9])
        offset = x[9:12]
        el = x[12:18].reshape(2, 3)
        centre = belt + (neck - piv) @ chest + offset
        eyes = proj(centre + (face - neck) @ head)
        res = [(x - initial) / scale, ((eyes - target) / 5).ravel()]
        for i, part in enumerate(["left", "right"]):
            b = {
                k: q[part + "-" + full]
                for k, full in zip("sew", ["shoulder", "elbow", "wrist"])
            }
            b["side"] = 2 * i - 1
            side = b["side"]
            sh = np.array(b["s"])
            pivot = np.array([side * 0.021, sh[1] - 0.022, sh[2] + 0.072])
            f, lift = x[22 + 2 * i : 24 + 2 * i]
            start = (
                belt
                + (pivot - piv + (sh - pivot) @ basis(-side * f, 0, side * lift))
                @ chest
            )
            hand = wrist[i].copy()
            hand[[0, 2]] = x[18 + 2 * i : 20 + 2 * i]
            res.extend(
                [
                    (proj(start) - shoulders[i]) / 26,
                    (proj(el[i]) - elbows[i]) / 19,
                    [
                        (np.linalg.norm(start - el[i]) - np.linalg.norm(sh - b["e"]))
                        / 0.0008,
                        (
                            np.linalg.norm(el[i] - hand)
                            - np.linalg.norm(np.array(b["e"]) - b["w"])
                        )
                        / 0.0008,
                        (el[i, 1] - (0.858 if rook else 0.847)) / 0.011,
                    ],
                ]
            )
            if final:
                arms[i][0] = el[i].tolist()
                arms[i][1] = hand.tolist()
                arms[i][5:] = [f, lift, 0]

        if final:
            for k, y in zip(["belt", "chest", "head", "neck"], x[:12].reshape(4, 3)):
                s[k] = y.tolist()
            print(
                role,
                "seed mean error in pixels",
                np.mean(np.linalg.norm(eyes - target, axis=1)),
                file=sys.stderr,
            )
        return np.concatenate(res)

    bounds = np.ones(len(initial)) * 10
    bounds[6:12] = 1.45
    bounds[1] = 0.96
    bounds[22:] = 2.35
    fit = least_squares(
        err, initial, bounds=(initial - scale * bounds, initial + scale * bounds)
    )
    err(fit.x, True)


def rounded(a):
    if isinstance(a, list):
        return [rounded(b) for b in a]
    if isinstance(a, dict):
        return {k: rounded(v) for k, v in a.items()}
    return a if isinstance(a, bool) else round(float(a), 6)


# Small corrections after the direct projection fit, measured on the
# dressed mesh. The rigid shoulder and elbow solver preserves bone lengths.
seats = rounded(seats)
r, k = seats["rook"], seats["kade"]
r["chest"][1] += 0.024
r["left"][0][0] += 0.14
r["left"][1][0] += 0.016
# Keep the camera exactly fixed. Lean in along the sightlines to
# recover face size without scaling the skull or lengthening the neck.
r["belt"] = (np.array(r["belt"]) + [-0.061, -0.001, -0.013]).tolist()
k["belt"] = (np.array(k["belt"]) + [-0.118, 0.004, 0.003]).tolist()
r["left"][7] = 0.148
# These wrist marks place the handle between the palm and curled pads.
# bar-grip.mjs computes the last few mm on the actual curved strap.
r["grip"] = True
r["shift"] = [-0.082, -0.014]
r["right"][1:5] = [[-14.20649, 0.82047, 20.61866], -2.7599, -0.0986, -1.6118]
r["right"][7] = 0.105
# Match the crossed forearms in the same support plane. The upper
# hand retains part of the original finger curl over the lower arm.
for side in ["left", "right"]:
    k[side][0][0] -= 0.118
k["right"][3] = -0.065
k["right"][1][1] = 0.818
k["right"][1][0] -= 0.153
k["right"][1][2] += 0.038
k["right"][7] = 0.076
k["left"][1:5] = [[-14.3561, 0.917, 19.765], -0.69, -1.012, 0.77]
k["left"][7] = -0.166
k["support"] = 0.015
k["curl"] = 0.61
print(json.dumps(rounded(seats), indent=1))
