"""Fit opening landmarks in pixels to the shipped pilot skeletons.

Run at the repository root. The origin is [93, 0, 3] m before the whole bench moves down the bay.
The first eight variables specify camera position, yaw relative to -X,
pitch, focal length in pixels, and the x/z centre of the ignition key.
The following 21 per pilot describe torso angles, belt position, head
angles and the left and right elbow/wrist targets in that order.
The runtime IK solver reconstructs the actual, constant-length arms.
"""

import json
import subprocess
import sys
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial import ConvexHull

A = json.loads(Path("docs/reference/motor-pool/targets.json").read_text())
measurement = ["node", "scripts/play/motor-blocking.mjs", "--measure"]
if sys.argv[1:] in (["--portraits"], ["--groom"]):
    measurement.append("--heads")
model = json.loads(subprocess.check_output(measurement))
M = {k: np.asarray(v) - [93, 0, 3] for k, v in model["marks"].items()}
rests = model["skeletons"]


def lens(c):
    x, y, z, yaw, pitch, f = c
    F = np.array(
        [-np.cos(yaw) * np.cos(pitch), np.sin(pitch), np.sin(yaw) * np.cos(pitch)]
    )
    R = np.array([np.sin(yaw), 0, np.cos(yaw)])
    return np.array(c[:3]), np.array([R, np.cross(R, F), F]), f


def project(c, v):
    eye, B, f = lens(c)
    r = (v - eye) @ B.T
    return [836, 470.5] + r[..., :2] * f / r[..., 2, None]


# Use the same skull, hair and outer ear in all views. Each fitted
# outline is a support function of the projected surface. The vertex
# forming the contour can change as a head turns.
profiles = json.loads(Path("docs/reference/motor-pool/profiles.json").read_text())


def skull(m):
    data = Path(m["file"]).read_bytes()
    offset = 8 + int.from_bytes(data[4:8], "little")
    header = json.loads(data[8:offset])
    records = np.frombuffer(
        data,
        dtype=[("xyz", "<i2", 3), ("rgb", "u1", 3), ("material", "u1")],
        offset=offset,
        count=header["vertices"],
    )
    keep = [i for i, name in enumerate(header["labels"]) if name in ("hair", "locks")]
    surface = records["xyz"][np.isin(records["material"], keep)] * 0.0001
    surface = surface[surface[:, 1] > m["lip"][1] + 0.012]
    return surface[ConvexHull(surface).vertices]


crowns = {role: skull(m) for role, m in rests.items()}


def outline(c, role, base, rot, key):
    m = rests[role]
    ref = profiles[key][role]
    origin = base - rot @ np.array(m["neck"])
    uv = project(c, origin + crowns[role] @ rot.T)
    u, v = uv.T
    rim = np.array([u.min(), v.min(), u.max(), (u + v).min(), (u - v).max()])
    residual = list((rim - ref["rim"]) / [22, 11, 22, 28, 28])
    for k, scale in [("chin", 14), ("ear", 18)]:
        residual.extend((project(c, origin + rot @ m[k]) - ref[k]) / scale)
    return residual


def basis(y, p=0, r=0):
    sy, sp, sr = np.sin([y, p, r])
    cy, cp, cr = np.cos([y, p, r])
    x = np.array([cy, 0, -sy])
    u = np.array([-sy * sp, cp, -cy * sp])
    return np.column_stack([x * cr + u * sr, -x * sr + u * cr, [sy * cp, sp, cy * cp]])


def portraits():
    """Fit visible lids and the neck arc with the chest and hands locked."""
    path = Path("docs/reference/motor-pool")
    pose = json.loads((path / "fit.json").read_text())
    camera = pose["camera"]
    c = [*camera["eye"], camera["yaw"], camera["pitch"], camera["focal"]]
    targets = [
        A,
        *[
            json.loads((path / (k + ".json")).read_text())
            for k in ["attention", "reach", "slide"]
        ],
    ]
    answer = {}
    for role in ["kade", "rook"]:
        actor = pose[role]
        moving = role == "kade"
        final = pose["slide"][role] if moving else actor
        m = rests[role]
        neck = np.array(m["neck"])
        # Eye pins on the painting refer to the visible openings.
        # The globe centers lie behind them, especially in a profile view.
        lids = np.array([m["eyeR"], m["eyeL"]]) + [0, -0.001, 0.015]
        keys = ["opening", "attention", "reach", "slide"]
        glance = np.array(pose["attention"][role])
        finish = np.array(final["head"] if moving else pose["slide"][role])
        initial = np.array(
            [
                actor["head"],
                glance,
                glance + (0.40 if moving else 0.10) * (finish - glance),
                finish,
            ]
        )
        start_base, reaching_base, end_base = np.asarray(m["pivots"])
        bases = [start_base, start_base, reaching_base, end_base]

        def cost(params):
            trial = params.reshape(len(keys), 6)
            res = []
            for i, (q, key, ref) in enumerate(zip(trial, keys, targets)):
                rot = basis(*q[:3])
                base = bases[i] + q[3:]
                origin = base - rot @ neck
                res.extend((q[:3] - initial[i]) / [0.18, 0.13, 0.18])
                res.extend(q[3:] / [0.014, 0.014, 0.014])
                if i:
                    res.extend((q[3:] - trial[i - 1, 3:]) / 0.013)
                res.extend(outline(c, role, base, rot, key))
                # A small separation of the head and torso is possible,
                # but the partner or plate still has to be in reach of
                # the gaze. Penalise turning the whole face away and
                # silently saturating the eye rig at its rotation stop.
                partner = "rook" if moving else "kade"
                focus = np.array(
                    [
                        answer[partner]["eyes"]
                        if partner in answer
                        else [0.88, 1.44, -0.07],
                        pose["plate"],
                        np.array(pose["plate"])
                        + 0.79 * (np.array(pose["slide"]["plate"]) - pose["plate"]),
                        pose["slide"]["plate"],
                    ][i]
                )
                eyeballs = np.array([m["eyeR"], m["eyeL"]])
                forward = (focus - origin) @ rot - eyeballs.mean(axis=0)
                h = np.arctan2(forward[0], forward[2])
                v = np.arctan2(forward[1], np.hypot(forward[0], forward[2]))
                res.extend(
                    [
                        max(0, abs(h) - 0.40) / 0.17,
                        max(0, -v - 0.46) / 0.15,
                        max(0, v - 0.21) / 0.11,
                    ]
                )
                # Follow the closing aperture when their gaze drops.
                aperture = lids - [0, 0.003 if i else 0, 0]
                eye = project(c, origin + aperture @ rot.T)
                eyes_inside = project(c, origin + eyeballs @ rot.T)
                goal = np.array([ref[role + k][:2] for k in ["eyeR", "eyeL"]])
                res.extend(((eye - goal) / [5, 5]).ravel())
                res.extend(((eyes_inside - goal) / [16, 16]).ravel())
                res.append(((eye[1] - eye[0]) - (goal[1] - goal[0]))[1] / 5)
                for name in ["nose", "lip"]:
                    res.extend(
                        (project(c, origin + rot @ m[name]) - ref[role + name][:2])
                        / [5 if name == "nose" and not moving else 6, 5]
                    )
            return res

        start = np.column_stack((initial, np.zeros_like(initial)))
        limits = np.array([0.27, 0.24, 0.28, 0.024, 0.018, 0.022])
        result = least_squares(
            cost,
            start.ravel(),
            bounds=((start - limits).ravel(), (start + limits).ravel()),
        )
        if not result.success:
            raise RuntimeError(result.message)
        answer[role] = dict(zip(keys, result.x.reshape(len(keys), 6).round(6).tolist()))
        q = result.x.reshape(len(keys), 6)[0]
        centre = np.mean([m["eyeR"], m["eyeL"]], axis=0)
        answer[role]["eyes"] = (
            (bases[0] + q[3:] + basis(*q[:3]) @ (centre - neck)).round(6).tolist()
        )
    return answer


if sys.argv[1:] == ["--portraits"]:
    print(json.dumps(portraits(), indent=2))
    sys.exit()


def fit_groom():
    """One outer volume per pilot, fitted to all the keyframes together."""
    path = Path("docs/reference/motor-pool")
    camera = json.loads((path / "fit.json").read_text())["camera"]
    c = [*camera["eye"], camera["yaw"], camera["pitch"], camera["focal"]]
    poses = json.loads((path / "portraits.json").read_text())
    result = {}
    for role, m in rests.items():
        start, reach, end = np.array(m["pivots"])
        views = []
        for key, base in zip(
            ["opening", "attention", "reach", "slide"], [start, start, reach, end]
        ):
            q = np.array(poses[role][key])
            rot = basis(*q[:3])
            origin = base + q[3:] - rot @ m["neck"]
            views.append((origin, rot, profiles[key][role]["rim"]))

        # Blend out at the nape and inside the mass of the hair. Only
        # displace the outside of the locks. Keep the skull fixed.
        surface = crowns[role]
        x, y, z = surface.T
        height = y - 1.61

        def ramp(t):
            t = np.clip(t, 0, 1)
            return t * t * (3 - 2 * t)

        r = np.sqrt((x / 0.095) ** 2 + (height / 0.13) ** 2 + (z / 0.115) ** 2)
        fall = ramp((y - 1.535) / 0.085) * ramp((r - 0.64) / 0.40)
        weight = (
            np.column_stack((x / 0.107, np.maximum(height, 0) / 0.135, z / 0.119))
            * fall[:, None]
        )

        def cost(p):
            lifted = surface + weight * np.column_stack(
                (
                    np.where(x < 0, p[0], p[1]),
                    np.full_like(x, p[2]),
                    np.where(z < 0, p[3], p[4]),
                )
            )
            error = list(p / 0.015)
            for origin, rot, goal in views:
                u, v = project(c, origin + lifted @ rot.T).T
                rim = np.array(
                    [u.min(), v.min(), u.max(), (u + v).min(), (u - v).max()]
                )
                error.extend((rim - goal) / [6, 6, 6, 10, 10])
            return error

        fit = least_squares(cost, np.zeros(5), bounds=(0, 0.024))
        if not fit.success:
            raise RuntimeError(fit.message)
        result[role] = fit.x.round(6).tolist()
    return result


if sys.argv[1:] == ["--groom"]:
    print(json.dumps(fit_groom(), indent=2))
    sys.exit()


# camera, tag and feet. torso and neck orientations in room axes, belt and elbows/wrists
seed = np.array(
    [
        2.05,
        1.28,
        0.18,
        0,
        -0.032,
        1390,
        0.98,
        0.215,
        0.405,
        -0.64,
        -0.17,
        0.484,
        0.872,
        -0.21,
        0.30,
        -0.055,
        0.05,
        0.855,
        1.05,
        0.006,
        0.837,
        1.03,
        -0.192,
        0.984,
        1.051,
        -0.526,
        1.069,
        1.041,
        -0.305,
        1.96,
        -0.75,
        -0.014,
        0.47,
        0.866,
        0.667,
        2.654,
        0.04,
        -0.046,
        0.757,
        1.049,
        0.816,
        0.76,
        1.018,
        0.571,
        0.69,
        1.061,
        0.473,
        0.847,
        1.049,
        0.321,
    ]
)

width = np.array(
    [0.18, 0.07, 0.12, 0.08, 0.072, 130, 0.07, 0.07]
    + [
        0.27,
        0.144,
        0.13,
        0.074,
        0.025,
        0.089,
        0.12,
        0.087,
        0.105,
        0.082,
        0.017,
        0.086,
        0.08,
        0.002,
        0.08,
        0.092,
        0.017,
        0.075,
        0.09,
        0.002,
        0.084,
    ]
    * 2
)
norm = np.linalg.norm


def pushing_wrist(tag, aim):
    grip = rests["kade"]["grasp"]
    hand = basis(aim, *profiles["press"])[:, [1, 2, 0]] * [1, -1, -1]
    sweep = 2.57 - aim
    offset = np.array([-0.017, 0, -0.004])
    pivot = offset - basis(-sweep) @ offset
    relative = np.array(profiles["contact"]) + pivot - hand @ grip["index"]
    relative[1] = grip["height"]
    return tag + relative


def rig(x):
    c = x[:6]
    res = list((x - seed) / width)
    res.append((c[4] + 0.028) / 0.011)
    q = M.copy()
    q["plate"] = np.array([x[6], 0.98, x[7]])
    q["bench"] = np.array([0.705, 0.9785, c[2]])
    for i, role in enumerate(["rook", "kade"]):
        m = rests[role]
        a = x[8 + 21 * i : 29 + 21 * i]
        torso = basis(*a[:3])
        belt = a[3:6]
        head = basis(*a[6:9])
        neck = np.array(m["neck"])
        pivot = [0, 0.93, 0]
        base = belt + torso @ (neck - pivot)
        res.extend(outline(c, role, base, head, "opening"))
        for k in ["nose", "eyeL", "eyeR", "lip", "hair"]:
            q[role + k] = base + head @ (m[k] - neck)
        for j, arm in enumerate(["L", "R"]):
            b = m["bones"][j]
            s, e, w = [np.array(b[k]) for k in "sew"]
            elbow, wr = a[9 + j * 6 : 15 + j * 6].reshape(2, 3)
            shoulder = belt + torso @ (s - pivot)
            q[role + arm + "shoulder"] = shoulder
            q[role + arm + "elbow"] = elbow
            q[role + arm + "wrist"] = wr
            res.extend(
                [
                    (norm(shoulder - elbow) - norm(s - e)) * 3000,
                    (norm(elbow - wr) - norm(w - e)) * 3000,
                ]
            )
            if i and j:
                res.extend(
                    [
                        max(0, elbow[0] - wr[0] + 0.062) * 160,
                        max(0, wr[2] - elbow[2] + 0.12) * 125,
                    ]
                )
            if not i:
                res.extend(
                    [
                        (wr[0] - [0.794, 1.025][j]) / 0.022,
                        (elbow[0] - [0.796, 0.891][j]) / 0.024,
                    ]
                )
            if i:
                res.append((elbow[0] - [0.81, 0.795][j]) / 0.033)
            res.append((elbow[1] - [[1.07, 1.056], [1.055, 1.058]][i][j]) / 0.003)
            res.append(max(0, 0.158 - (shoulder[1] - elbow[1])) * 120)

            if i and j:
                res.extend((wr - pushing_wrist(q["plate"], 2.2)) / 0.0003)
            res.append(max(0, 0.725 - elbow[0]) * (18 if j or i else 6))
            res.append(max(0, elbow[0] - 0.72) * max(0, 1.046 - elbow[1]) * 2400)
        depth = (q[role + "lip"] - lens(c)[0]) @ lens(c)[1][2]
        res.append((c[5] / depth - [1480, 1240][i]) / 55)
        # The pilot's hips and abdomen must stay behind the steel lip.
        res.append(max(0, belt[0] - 0.515) * 420)
        res.append(max(0, belt[1] - 0.92) * 500)
        res.append((a[6] - [0.212, 2.795][i]) / 0.038)
        res.append((a[7] - [-0.087, 0.014][i]) / 0.046)
        res.append((a[2] - [0.116, 0.025][i]) / 0.067)
        res.append((a[0] - [0.578, 2.16][i]) / 0.15)
        res.append(max(0, abs(a[6] - a[0]) - 0.94) * 25)
        res.append(max(0, abs(a[7] - a[1]) - 0.8) * 80)
    for k, (u, v, w) in A.items():
        if k not in q:  # Verify the two light emitters separately.
            continue
        P = project(c, q[k])
        if k in ("nose", "hook", "ladder"):
            res.append((P[1] - v) / (w * 3))
        elif k in ("cup", "bearing", "torch", "case"):
            res.extend((P - [u, v]) / 7)
        else:
            if k.endswith("hair"):
                res.append((P[1] - v) / 18)
            else:
                res.extend(
                    (P - [u, v]) / (w * (0.73 if k.endswith(("nose", "lip")) else 1))
                )
    return res


r = least_squares(rig, seed, max_nfev=130)

if not r.success:
    raise RuntimeError(r.message)


# Keep scene calibration separate from the gameplay and the source art.
def unpack(x):
    return {
        "chest": x[:3],
        "belt": x[3:6],
        "head": x[6:9],
        "left": {"elbow": x[9:12], "wrist": x[12:15]},
        "right": {"elbow": x[15:18], "wrist": x[18:21]},
    }


# The new image supplies a displacement, not a replacement rest head.
# Measure the change through the same lens. Holding the belt and sternum
# fixed keeps the contact chain out of a glance toward the counter.
attention = json.loads(Path("docs/reference/motor-pool/attention.json").read_text())


def follow(role, pose, hint, frame=attention):
    skel = rests[role]
    neck = np.array(skel["neck"])
    base = pose["belt"] + basis(*pose["chest"]) @ (neck - [0, 0.93, 0])
    angle = np.array(pose["head"])

    def pixel(rot, landmark):
        return project(p[:6], base + basis(*rot) @ (skel[landmark] - neck))

    def cost(rotation):
        res = list((rotation - angle - hint) / [0.15, 0.10, 0.125])
        res.extend(
            outline(
                p[:6],
                role,
                base,
                basis(*rotation),
                "attention" if frame is attention else "slide",
            )
        )
        for point in ("eyeR", "eyeL", "nose", "lip"):
            key = role + point
            res.extend((pixel(rotation, point) - frame[key]) / 9)
            movement = np.array(frame[key]) - A[key][:2]
            res.extend((pixel(rotation, point) - pixel(angle, point) - movement) / 8)
        return res

    lo = pose["chest"][0] - 0.98
    best = least_squares(
        cost, angle + hint, bounds=([lo, -0.85, -0.36], [lo + 1.96, 0.22, 0.36])
    )
    if not best.success:
        raise RuntimeError(best.message)
    return best.x.round(6).tolist()


p = r.x.round(6).tolist()
pose = {
    "camera": {"eye": p[:3], "yaw": p[3], "pitch": p[4], "focal": p[5]},
    "plate": [p[6], 0.98, p[7]],
    "rook": unpack(p[8:29]),
    "kade": unpack(p[29:]),
}
pose["attention"] = {
    "seconds": attention["seconds"],
    "rook": follow("rook", pose["rook"], np.array([0.14, -0.28, 0.02])),
    "kade": follow("kade", pose["kade"], np.array([-0.37, -0.41, 0.03])),
}
# Fit the push to the new frame with the opening lens, fixed feet and a
# planted left hand. The plate can only move on the bench plane. Its loop
# is part of the same mesh. Use the measured index pad to drive the wrist.
slide = json.loads(Path("docs/reference/motor-pool/slide.json").read_text())


def slide_pose():
    m = rests["kade"]
    ref = pose["kade"]
    neck = np.array(m["neck"])
    still = ref["left"]["wrist"]
    camera = p[:6]
    eye, axes, focal = lens(camera)
    ray = np.r_[(np.array(slide["plate"]) - [836, 470.5]) / focal, 1] @ axes
    tag = eye + ray * ((0.98 - eye[1]) / ray[1])
    seed = np.r_[
        ref["chest"],
        ref["belt"],
        [2.64, -0.34, 0.04],
        ref["left"]["elbow"],
        [0.78, 1.064, 0.266],
        2.46,
    ]
    width = np.array(
        [
            0.16,
            0.12,
            0.08,
            0.035,
            0.018,
            0.048,
            0.12,
            0.10,
            0.12,
            0.046,
            0.009,
            0.045,
            0.064,
            0.007,
            0.07,
            0.12,
        ]
    )

    def cost(v):
        torso = basis(*v[:3])
        belt = v[3:6]
        face = basis(*v[6:9])
        res = list((v - seed) / width)
        base = belt + torso @ (neck - [0, 0.93, 0])
        res.extend(outline(camera, "kade", base, face, "slide"))
        for k in ("eyeR", "eyeL", "nose", "lip", "hair"):
            err = project(camera, base + face @ (m[k] - neck)) - slide["kade" + k]
            res.extend(err / ([88, 25] if k == "hair" else 13))
        for j, arm in enumerate("LR"):
            b = m["bones"][j]
            s, e, w = (np.array(b[k]) for k in "sew")
            shoulder = belt + torso @ (s - [0, 0.93, 0])
            elbow = v[9 + 3 * j : 12 + 3 * j]
            wrist = pushing_wrist(tag, v[-1]) if j else np.array(still)
            res.extend(
                [
                    (norm(shoulder - elbow) - norm(s - e)) * 5000,
                    (norm(wrist - elbow) - norm(w - e)) * 5000,
                    max(0, norm(shoulder - wrist) - norm(s - e) - norm(w - e) + 0.014)
                    * 500,
                    max(0, 1.057 - elbow[1]) * 420,
                ]
            )
            if j:
                # A closer wrist pin is a poor trade for a sideways kink.
                dx, _, dz = wrist - elbow
                res.append((v[-1] - np.arctan2(dx, dz) - 0.23) / 0.102)
            for k, point, wgt in (
                ("shoulder", shoulder, 33),
                ("elbow", elbow, 30),
                ("wrist", wrist, 21),
            ):
                res.extend((project(camera, point) - slide["kade" + arm + k]) / wgt)
        res.extend(
            [
                max(0, belt[0] - 0.516) * 600,
                max(0, belt[1] - 0.92) * 600,
                max(0, abs(v[6] - v[0]) - 0.96) * 40,
            ]
        )
        return res

    result = least_squares(cost, seed, max_nfev=250)
    if not result.success:
        raise RuntimeError(result.message)
    v = result.x.round(6).tolist()
    return {
        "seconds": slide["seconds"],
        "plate": tag.round(6).tolist(),
        "aim": v[-1],
        "rook": follow("rook", pose["rook"], np.array([0.27, -0.33, -0.08]), slide),
        "kade": unpack(
            v[:12] + still + v[12:15] + pushing_wrist(tag, v[-1]).round(6).tolist()
        ),
    }


pose["slide"] = slide_pose()


# The rolled study has a separate wrist patch. Solve it after camera and
# shoulder calibration so it cannot drag the face out of register.
def listening_hand(file):
    data = Path(file).read_bytes()
    offset = 8 + int.from_bytes(data[4:8], "little")
    header = json.loads(data[8:offset])
    support = header["support"]
    if not support.get("fist"):
        raise ValueError("Supply the listening-fist variant of Rook")
    start = (
        offset
        + header["vertices"] * 10
        + header["triangles"] * 6
        + support["count"] * 8
    )
    patch = np.frombuffer(
        data, dtype="<i2", count=support["working"] * 4, offset=start
    ).reshape(-1, 4)
    m = rests["rook"]
    b = m["bones"][1]
    s, e, w = (np.asarray(b[k]) for k in "sew")
    points = patch[:, 1:] * 0.0001 - w
    points = points[points[:, 1] < 0.004]
    points = points[ConvexHull(points).vertices]
    base = pose["rook"]
    shoulder = base["belt"] + basis(*base["chest"]) @ (s - [0, 0.93, 0])
    arm = base["right"]
    initial = np.r_[arm["elbow"], arm["wrist"][::2], 0.38, -0.37, -0.88]

    def place(q):
        hand = basis(*q[5:])[:, [1, 2, 0]] * [1, -1, -1]
        surface = points @ hand.T
        wrist = np.array([q[3], 0.9793 - surface[:, 1].min(), q[4]])
        return wrist, surface + wrist

    def residual(q):
        wr, surface = place(q)
        elbow = q[:3]
        dx, _, dz = wr - elbow
        u, v = project(p[:6], surface).T
        # Reference knuckles, pinky edge, two oblique outer tangents,
        # and centre of the hospital bracelet. Ignore the occluded heel.
        rim = [u.max(), v.min(), v.max(), (u - v).max(), (u + v).max()]
        res = list((np.array(rim) - profiles["hand"]) / [11, 12, 9, 16, 16])
        res.extend((project(p[:6], wr) - [376, 716]) / 17)
        res.extend((project(p[:6], elbow) - A["rookRelbow"][:2]) / 18)
        res.extend(
            (q - initial) / [0.054, 0.029, 0.063, 0.049, 0.057, 0.24, 0.19, 0.32]
        )
        res.extend(
            [
                (norm(shoulder - elbow) - norm(s - e)) * 5000,
                (norm(wr - elbow) - norm(e - w)) * 5000,
                (q[5] - np.arctan2(dx, dz)) / 0.24,
                max(0, 1.045 - elbow[1]) * 900,
                max(0, surface[:, 2].max() - pose["slide"]["plate"][2] + 0.093) * 1800,
            ]
        )
        return res

    result = least_squares(
        residual,
        initial,
        bounds=(
            [0.78, 1.04, -0.55, 0.95, -0.23, -0.05, -0.64, -1.4],
            [1.03, 1.11, -0.33, 1.1, -0.12, 0.75, -0.14, -0.66],
        ),
    )
    if not result.success:
        raise RuntimeError(result.message)
    q = result.x
    return {
        "elbow": q[:3].round(6).tolist(),
        "wrist": place(q)[0].round(6).tolist(),
        "rotation": q[5:].round(6).tolist(),
    }


if len(sys.argv) > 1:
    print(json.dumps(listening_hand(sys.argv[1]), indent=2))
else:
    print(json.dumps(pose, indent=2))
