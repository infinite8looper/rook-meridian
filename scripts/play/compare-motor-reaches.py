"""Compare the supported slide with four normal-weight giver sessions from KTH.

Download instructions and attribution are in docs/MOTOR-KEYFRAMES.md. Data files
stay local. Report paired differences, one set of quantiles per giver.
"""

import hashlib
import json
from pathlib import Path
import sys
from zipfile import ZipFile

import numpy as np

DIGESTS = (
    "8dfe275e5a9ede15ec1db47bfe3a83ffb1a8fae378e3c0ecf0f2e7752b95c28e",
    "11d54c6f08f414310079699e21f168b8cf6b218f70127b01db362e1bde1c7a37",
    "899755ac215c4cb8fc567df1b8c961e57dae86bf10a790d220f1eaf0ed1ac1e8",
    "2b846d9fb48c82d71a7fbdccf5a648eb5abaded3eca0608d9aaacecc678dda33",
)
SEGMENTS = ["RHand", "RFArm", "RUArm", "chest", "head"]


def progress(positions, start, end):
    axis = end - start
    length = np.linalg.norm(axis)
    if not length or not np.isfinite(length):
        raise ValueError("Undefined direction of travel")
    along = (positions - start) @ axis / length**2
    crossing = [int(np.argmax(along >= q)) for q in (0.05, 0.5, 0.95)]
    retreat = np.max(np.maximum.accumulate(along) - along)
    return np.array(crossing), length, retreat


def wrist_profile(trace, start, end):
    """Net distance in six equal intervals of the 5–95% movement."""
    axis = end - start
    u = (trace - start) @ axis / (axis @ axis)
    def crossing(target):
        i = np.flatnonzero(u >= target)
        if not len(i) or not i[0]:
            return None
        j = i[0]
        return j - 1 + (target - u[j-1]) / (u[j] - u[j-1])

    a, b = crossing(.05), crossing(.95)
    if a is None or b is None or b <= a:
        return None
    steps = np.linspace(a, b, 7)
    return 100 * np.diff(np.interp(steps, np.arange(len(u)), u)) / .90


def track(archive, member, segment):
    with archive.open(member.replace("RHand", segment)) as f:
        pos = np.loadtxt(f, skiprows=1, usecols=(0, 1, 2), delimiter=",")
    if pos.shape != (801, 3):
        raise ValueError(member)
    return pos


def recorded(archive, member, segment, profiles=None, arc=None, dips=None):
    pos = track(archive, member, segment)
    # Common window about the outbound movement. Using separate endpoints
    # for each part would remove the delays that we want to measure.
    pos = pos[175:426]
    if not np.isfinite(pos).all():
        return None
    trace = np.lib.stride_tricks.sliding_window_view(pos, 9, axis=0).mean(-1)
    marks, length, retreat = progress(trace, trace[:18].mean(0), trace[-18:].mean(0))
    # Omit nearly stationary markers and large reversals. Omit only the
    # affected comparison, keeping other arms of the same reach.
    if length < (0.15 if segment == "RHand" else 0.012) or retreat > 0.22:
        return None
    if profiles is not None:
        profile = wrist_profile(trace, trace[:18].mean(0), trace[-18:].mean(0))
        if profile is not None:
            profiles.append(profile)
            if arc is not None:
                dip = late_dip(archive, member, trace, arc)
                if dip is not None:
                    dips.append(dip)
    return marks


def head_arc(y, step):
    """Downward displacement at 200 ms vs a straight 450 ms segment, in mm."""
    first, middle, last = y[::step][[0, 12, 27]]
    return 1000 * ((15 * first + 12 * last) / 27 - middle)


def late_dip(archive, member, trace, fraction):
    # Match the hand's fraction of the reach, keeping real time for the
    # head. Don't reject a head track just because it reversed direction.
    start = trace[:18].mean(0)
    axis = trace[-18:].mean(0) - start
    u = (trace - start) @ axis / (axis @ axis)
    i = 175 + 4 + np.flatnonzero(u >= fraction)[0]
    # Vertical axis is z in the capture and y in the motor pool.
    y = track(archive, member, "head")[i:i+55, 2]
    if not np.isfinite(y).all():
        return None
    return head_arc(y, 2)


def arc_probe(sweep):
    frames = json.loads(sweep.read_text())
    if len(frames) != 160:
        raise ValueError("Expected a complete 60 Hz motor-pool sweep")
    wrist = np.array([f["reachMarkers"]["RHand"] for f in frames])
    axis = wrist[159] - wrist[60]
    fraction = (wrist[132] - wrist[60]) @ axis / (axis @ axis)
    if not 0.05 < fraction < 0.95:
        raise ValueError("Reach outside the tracked wrist interval")
    head = np.array([f["reachMarkers"]["head"] for f in frames])
    y = head[132:160, 1]
    for name, positions in [
        ("Skull mm", head * 1000),
        ("Angles mrad", np.array([f["motion"][3:6] for f in frames]) * 1000),
    ]:
        # Include the transition into the stationary endpoint.
        late = np.vstack([positions[60:], positions[[-1, -1]]])
        peak = [np.linalg.norm(np.diff(late, n=n, axis=0), axis=1).max()
                for n in (1, 2, 3)]
        print(name, "peak first, second, third difference", np.round(peak, 4))
    print("Kade wrist fraction", round(fraction, 4), "head dip mm", round(head_arc(y, 1), 2))
    return fraction


def sessions(folder, arc=None):
    medians = []
    for pair, digest in enumerate(DIGESTS, 1):
        path = folder / f"P{pair}.zip"
        with path.open("rb") as f:
            if hashlib.file_digest(f, "sha256").hexdigest() != digest:
                raise ValueError(f"Unexpected archive {path}")
        with ZipFile(path) as archive:
            members = [
                s
                for s in archive.namelist()
                if s.endswith("/giver_RHand_pose_saved.csv")
            ]
            values = {s: [] for s in SEGMENTS[1:]}
            profiles = []
            dips = []
            for file in members:
                hand = recorded(archive, file, "RHand", profiles, arc, dips)
                if hand is None or hand[2] <= hand[0]:
                    continue
                for key, rows in values.items():
                    current = recorded(archive, file, key)
                    if current is not None:
                        dt = current[1] - hand[1]
                        rows.append([dt / 120, dt / (hand[2] - hand[0])])
            print(f"Pair {pair}, {len(members)} trials")
            if arc is not None:
                print("Head dip mm", len(dips), "5/25/50/75/95/max",
                      np.round(np.percentile(dips, [5, 25, 50, 75, 95, 100]), 2))
            medians.append(np.median(profiles, axis=0))
            print("Wrist percent per sixth", len(profiles),
                  np.round(np.percentile(profiles, [25, 50, 75], axis=0), 1))
            for key, rows in values.items():
                seconds, fraction = np.percentile(rows, [25, 50, 75], axis=0).T
                print(
                    key,
                    len(rows),
                    "ms",
                    np.round(seconds * 1000, 1),
                    "percent",
                    np.round(fraction * 100, 1),
                )
    return medians


def fit_travel(medians):
    """Fit one travel coordinate for the key, wrist and cuff."""
    from scipy.optimize import minimize
    from scipy.special import comb

    # Equal weight per giver. Fix the target precision for reproducibility.
    target = np.median(np.round(medians, 1), axis=0)
    target = np.round(target * 100 / target.sum(), 2)
    frames = np.arange(60, 160) / 60
    u = np.clip((frames - 1.29) / 1.36, 0, 1)
    half = (115.2 - 77.4) / 81.6
    key = (2.20 - 1.29) / 1.36
    at_key = key**3 * (10 - 15 * key + 6 * key**2)
    # Preserve the old easing as a soft prior, with the halfway mark
    # slightly delayed while respecting the projected halfway window.
    def shape(x):
        return (x * (1 - x))**3 * (key - x)

    t = u + (.5 - half) * shape(u) / shape(half)
    prior = t**3 * (10 + t * (-15 + 6*t))
    j = np.arange(11)

    def basis(x):
        return comb(10, j) * x[:, None]**j * (1-x[:, None])**(10-j)

    table = basis(u)
    pins = basis(np.array([half, key]))

    def points(p):
        return np.r_[np.zeros(3), p, np.ones(3)]

    def loss(p):
        travel = table @ points(p)
        smooth = np.convolve(travel, np.ones(5)/5, mode="valid")
        x = np.arange(len(smooth))
        intervals = np.linspace(*np.interp([.05, .95], smooth, x), 7)
        profile = np.diff(np.interp(intervals, x, smooth)) * 100 / .90
        jerk = np.diff(travel, 3)
        return (((profile-target)**2).mean() + 2e6*(jerk**2).sum()
                + .8*((travel-prior)**2).sum())

    def bounds(p):
        travel = table @ points(p)
        acceleration = np.diff(travel, 2)
        # Accelerate up to the peak region and brake after it. Reject
        # any reversal or second peak independently below.
        return np.r_[12.5-1e5*np.abs(np.diff(travel, 3)),
                     1000*acceleration[17:46], -1000*acceleration[54:],
                     .07-np.abs(travel-prior)]

    result = minimize(loss, np.linspace(.08, .97, 5), method="SLSQP",
                      constraints=[
                          dict(type="eq", fun=lambda p: pins @ points(p) - [.5, at_key]),
                          dict(type="ineq", fun=bounds)],
                      options={"ftol": 1e-10, "maxiter": 100})
    if not result.success:
        raise ValueError(result.message)
    v = np.diff(basis(np.linspace(0, 1, 1001)) @ points(result.x))
    peak = np.argmax(v)
    if np.min(v) < 0 or np.any(np.diff(v)[:peak] <= 0) or np.any(np.diff(v)[peak:] >= 0):
        raise ValueError("Check the fitted speed profile")
    print("Target percent", target)
    print("Interior controls", result.x.round(12).tolist())


def scene(sweep):
    frames = json.loads(sweep.read_text())
    if len(frames) != 160 or any(
        abs(i / 60 - f["age"]) > 1e-7 for i, f in enumerate(frames)
    ):
        raise ValueError("Expected a complete 60 Hz motor-pool sweep")
    # The hand starts at 1.29 s. Include the earlier torso lead-in.
    frames = frames[60:]
    print("Kade, relative to the wrist")
    for key in SEGMENTS:
        q = np.array([f["reachMarkers"][key] for f in frames])
        marks, length, retreat = progress(q, q[0], q[-1])
        if key == "RHand":
            hand = marks
            # Match the 8/120 second span of the recorded smoothing window.
            trace = np.lib.stride_tricks.sliding_window_view(q, 5, axis=0).mean(-1)
            print("Wrist percent per sixth",
                  np.round(wrist_profile(trace, q[0], q[-1]), 1))
        dt = marks[1] - hand[1]
        print(
            key,
            "mm",
            round(length * 1000, 1),
            "frames",
            marks + 60,
            "ms",
            round(1000 * dt / 60, 1),
            "percent",
            round(100 * dt / (hand[2] - hand[0]), 1),
            "reverse fraction",
            round(retreat, 3),
        )


if __name__ == "__main__":
    arc = arc_probe(Path(sys.argv[2])) if "--head-arc" in sys.argv[3:] else None
    medians = sessions(Path(sys.argv[1]), arc)
    if "--fit" in sys.argv[3:]:
        fit_travel(medians)
    scene(Path(sys.argv[2]))
