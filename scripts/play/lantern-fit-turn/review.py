"""Package one measured turn for the private review server."""

import hashlib
import json
from pathlib import Path
import runpy
import shutil
import subprocess
import sys

import cv2
import mediapipe as mp
import numpy as np

source, folder, models = map(Path, sys.argv[1:4])
folder.mkdir(parents=True, exist_ok=True)
if folder.resolve() == source.resolve():
    raise ValueError("Use separate frame and review folders")
report = json.loads((source / "turn.json").read_text())
for name in ("mair-skeleton.json", "kade-skeleton.json"):
    shutil.copyfile(source / name, folder / name)

results = report["results"]
if [r["i"] for r in results] != list(range(19)):
    raise ValueError("Expected frames 0–18")
guide = Path("docs/reference/lantern-fit/turn/loaded.png")
art = cv2.imread(str(guide))
shutil.copyfile(guide, folder / "loaded.png")
helper = runpy.run_path(
    str(Path(__file__).resolve().parent.parent / "compare-motor-portraits.py")
)
take = hashlib.sha256(art.tobytes())
ids = [1, 4, 6, 9, 13, 152, 468, 473]
with mp.tasks.vision.FaceLandmarker.create_from_options(
    helper["face_options"](models)
) as tracker:

    def detect(frame):
        return helper["landmarks"](tracker, frame[:445, 1155:1600]) + [1155, 0]

    target = detect(art)
    for r in results:
        name = "press-%02d.png" % r["i"]
        image = cv2.imread(str(source / name))
        if image.shape != (941, 1672, 3):
            raise ValueError("Check frame geometry")
        take.update(image.tobytes())
        if r["i"] == 0:
            opening = image.copy()
        if not np.array_equal(opening[:, :960], image[:, :960]):
            raise ValueError("The fixed pair moved")
        d = np.linalg.norm(detect(image) - target, axis=1)
        r["faceToLoaded"] = {
            "anchors": float(d[ids].mean()),
            "other": float(np.delete(d, ids).mean()),
        }
        for part in [r["contact"], r["contact"]["support"]]:
            if part["intersections"] or not 0 < part["nearestMm"] < 2:
                raise ValueError("Check hand contact on frame " + name)
        shutil.copyfile(source / name, folder / name)
report["take"] = take.hexdigest()[:12]
report["fps"] = 24
(folder / "turn.json").write_text(json.dumps(report, indent=1) + "\n")
subprocess.run(
    [
        "ffmpeg",
        "-v",
        "error",
        "-y",
        "-framerate",
        "24",
        "-i",
        str(source / "press-%02d.png"),
        "-frames:v",
        "19",
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "12",
        "-vf",
        "pad=1672:942:0:0",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        "-an",
        str(folder / "turn.mp4"),
    ],
    check=True,
)
html = Path(__file__).with_name("index.html.in").read_text()
summary = dict(
    take=report["take"],
    fps=report["fps"],
    angles=[r["rotation"] for r in results],
    end=results[-1]["faceToLoaded"],
)
(folder / "index.html").write_text(html.replace("__REPORT__", json.dumps(summary)))
print(json.dumps(summary))
