"""Validate every dressed frame, measure both keys, and package a silent review."""

import hashlib
import json
import runpy
import shutil
import subprocess
import sys
from pathlib import Path
import cv2
import mediapipe as mp
import numpy as np

source, out, models = map(Path, sys.argv[1:4])
if (out / "reference.webp").exists() or (out / "study.png").exists():
    raise ValueError("Choose a new directory and keep the seated comparison intact")
data = Path("docs/reference/hearth-booth")
guide = json.loads((data / "guide.json").read_text())
listen = json.loads((data / "listen.json").read_text())
helper = runpy.run_path(str(Path(__file__).with_name("compare-motor-portraits.py")))
roles = ["rook", "kade"]
ids = guide["faceIds"]
analysis = {}
summary = {}
poses = []
rows = []
rendered = []
path = hashlib.sha256()
for i in range(25):
    stem = source / f"frame-{i:02}"
    img = stem.with_suffix(".png")
    image = cv2.imread(str(img))
    if image is None or image.shape != (941, 1672, 3):
        raise ValueError(f"Invalid frame {i}")
    path.update(img.read_bytes())
    rendered.append(image)
    pose = json.loads(stem.with_suffix(".json").read_text())
    for key in ("eye", "basis", "fov"):
        if not np.allclose(
            pose["camera"][key], guide["camera"][key], rtol=0, atol=1e-8
        ):
            raise ValueError(f"Camera drift on frame {i}")
    row = {}
    for role in roles:
        rec = pose["records"][role]
        reach = rec["touch"]["reach"]
        low = min(min(r["low"].values()) for r in rec["clearance"])
        edge = max(r["low"]["sleeve"] for r in rec["clearance"])
        if low < 0 or edge > 1 or rec["touch"]["crossings"] or reach["near"] < 10:
            raise ValueError(f"Lost support or collision for {role} at {i}")
        if role == "rook" and reach["through"] < 100:
            raise ValueError(f"Rook lost the handle on frame {i}")
        if not -0.5 < rec["lipGap"] < 1.5:
            raise ValueError(f"Check lip margin of {role} on frame {i}")
        row[role] = dict(
            lipGapMm=round(rec["lipGap"], 3),
            minClearanceMm=round(low, 3),
            maxSleeveMm=round(edge, 3),
            reach=reach,
            crossings=rec["touch"]["crossings"],
        )
    rows.append(row)
    poses.append(pose["records"])

with mp.tasks.vision.FaceLandmarker.create_from_options(
    helper["face_options"](models)
) as tracker:
    for role, x in [("rook", 212), ("kade", 935)]:
        frames = [p[role]["points"] for p in poses]
        fingerprints = [r[role] for r in rows]

        def travel(name):
            return np.array([p[name] for p in frames]) * 1000

        wrists = np.array([travel("Lwrist"), travel("Rwrist")])
        drift = np.linalg.norm(wrists - wrists[:, 0:1], axis=2).max()
        if drift > 0.02:
            raise ValueError(f"Moving wrist on resting arm of {role}")
        peaks = np.linalg.norm(np.diff(travel("nose"), axis=0), axis=1)
        if peaks.max() > 12 or np.count_nonzero(peaks > 0.05) < 10:
            raise ValueError(f"Check head path of {role}")
        summary[role] = dict(
            maxDriftMm=round(float(drift), 4),
            peakNoseStepMm=round(float(peaks.max()), 3),
            lipRangeMm=[f(y["lipGapMm"] for y in fingerprints) for f in (min, max)],
            nearestHandSamples=min(y["reach"]["near"] for y in fingerprints),
            minClearanceMm=min(y["minClearanceMm"] for y in fingerprints),
            maxSleeveMm=max(y["maxSleeveMm"] for y in fingerprints),
        )
        analysis[role] = {}
        for number, art in [
            (0, Path("assets/art/hearth-bar.webp")),
            (24, data / "listen.png"),
        ]:
            source_art = cv2.imread(str(art))
            a, b = [
                helper["landmarks"](tracker, image[:555, x : x + 556]) + [x, 0]
                for image in (source_art, rendered[number])
            ]
            anchors = guide["faces"][role] if number == 0 else listen[role]["anchors"]
            if not np.allclose(a[ids], anchors, atol=0.75, rtol=0):
                raise ValueError(f"Recheck registration on key {number} for {role}")
            d = np.linalg.norm(b - a, axis=1)
            other = np.delete(d, ids)
            analysis[role][number] = dict(
                anchorMeanPx=round(float(d[ids].mean()), 2),
                remainingMeanPx=round(float(other.mean()), 2),
                remainingP95Px=round(float(np.percentile(other, 95)), 2),
            )


# The nod moves the cast shadow across the back of Rook's hand.
# Measure that intensity change separately from drift of the grip.
# Track the fingers on high-pass luminance at the inside of the handle.
def detail(z):
    gray = cv2.cvtColor(z[634:791, 429:569], cv2.COLOR_BGR2GRAY)
    return cv2.addWeighted(gray, 2, cv2.GaussianBlur(gray, (15, 15), 0), -2, 128)


fingers = detail(rendered[0])
corners = cv2.goodFeaturesToTrack(
    fingers, maxCorners=50, qualityLevel=0.04, minDistance=6
)
if corners is None or len(corners) < 8:
    raise ValueError("Missing grip features")
movement = []
for img in rendered[1:]:
    new, status, _ = cv2.calcOpticalFlowPyrLK(
        fingers, detail(img), corners, None, winSize=(17, 17), maxLevel=1
    )
    valid = status.ravel().astype(bool)
    if valid.mean() < 0.85:
        raise ValueError("Lost grip features")
    movement.append(
        float(np.percentile(np.linalg.norm((new - corners)[valid, 0], axis=1), 95))
    )
if max(movement) > 1:
    raise ValueError(
        f"Check the moving hand. 95th percentile reached {max(movement)} px"
    )
fixed = [z[634:791, 381:686] for z in rendered]
grip = max(float(cv2.absdiff(p, fixed[0]).mean()) for p in fixed)
cup = [z[698:777, 580:674] for z in rendered]
if any(not np.array_equal(p, cup[0]) for p in cup):
    raise ValueError("Mug surface moved")
report = dict(
    id=path.hexdigest()[:12],
    summary=summary,
    keys=analysis,
    gripMeanColorChange=round(grip, 4),
    gripP95Px=round(max(movement), 4),
)
print(json.dumps(report, indent=2))

out.mkdir(exist_ok=True, parents=True)
subprocess.run(
    [
        "ffmpeg",
        "-v",
        "error",
        "-y",
        "-framerate",
        "24",
        "-i",
        str(source / "frame-%02d.png"),
        "-frames:v",
        "25",
        "-vf",
        "pad=iw:ih+1:0:0",
        "-an",
        "-c:v",
        "libx264",
        "-crf",
        "13",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        str(out / "listen.mp4"),
    ],
    check=True,
)
shutil.copyfile("assets/art/hearth-bar.webp", out / "opening.webp")
shutil.copyfile(data / "listen.png", out / "closing.png")
for i in (0, 12, 24):
    name = f"frame-{i:02}.png"
    shutil.copyfile(source / name, out / name)
page = Path(__file__).with_name("bar-motion.html.in").read_text()
(out / "index.html").write_text(page.replace("__RESULTS__", json.dumps(report)))
(out / "check.json").write_text(
    json.dumps(dict(**report, frames=rows), indent=2) + "\n"
)
