"""Run a separate image-space measurement after solving and rasterising the booth."""

import hashlib
import json
import runpy
import shutil
import sys
from pathlib import Path
import cv2
import mediapipe as mp
import numpy as np

out, models = map(Path, sys.argv[1:3])
detector = runpy.run_path(str(Path(__file__).with_name("compare-motor-portraits.py")))
guide = json.loads(Path("docs/reference/hearth-booth/guide.json").read_text())
pose = json.loads((out / "pose.json").read_text())
for key in ("basis", "eye", "fov"):
    if not np.allclose(guide["camera"][key], pose["camera"][key], atol=1e-8, rtol=0):
        raise ValueError("The booth camera changed. Refit the seated guide first.")
shutil.copyfile("assets/art/hearth-bar.webp", out / "reference.webp")
report = {}
take = hashlib.sha256()
with mp.tasks.vision.FaceLandmarker.create_from_options(
    detector["face_options"](models)
) as tracker:
    for label, name in [
        ("guide", "reference.webp"),
        ("live", "game.png"),
        ("fit", "study.png"),
    ]:
        frame = cv2.imread(str(out / name))
        if frame is None or frame.shape != (941, 1672, 3):
            raise ValueError(f"Expected native 1672 × 941 pixels in {name}")
        take.update(frame.tobytes())
        if label == "guide":
            reference = frame.copy()
        delta = cv2.absdiff(frame, reference)
        report[label] = {
            "rgb": round(float(delta.mean()), 2),
            "windowClipped": int((frame[:475, :190, 2] == 255).sum()),
        }
        for role, x in [("rook", 212), ("kade", 935)]:
            points = detector["landmarks"](tracker, frame[:555, x : x + 556]) + [x, 0]
            anchors = points[guide["faceIds"]]
            if label == "guide":
                if not np.allclose(anchors, guide["faces"][role], atol=0.75, rtol=0):
                    raise ValueError(f"Recheck the painting registration for {role}")
                report[label][role] = points
                continue
            distance = np.linalg.norm(points - report["guide"][role], axis=1)
            unseen = np.delete(distance, guide["faceIds"])
            report[label][role] = {
                "span": np.ptp(points, axis=0).round(1).tolist(),
                "guideSpan": np.ptp(report["guide"][role], axis=0).round(1).tolist(),
                "anchors": round(float(distance[guide["faceIds"]].mean()), 2),
                "other": round(float(unseen.mean()), 2),
                "p95": round(float(np.percentile(unseen, 95)), 2),
            }
del report["guide"]
report["take"] = take.hexdigest()[:12]
for key, rec in pose["records"].items():
    clearance = min(min(row["low"].values()) for row in rec["clearance"])
    report["fit"][key].update(
        clearance=round(clearance, 2),
        crossings=rec["touch"]["crossings"],
        reach=rec["touch"]["reach"],
    )
print(json.dumps(report, indent=2))
(out / "errors.json").write_text(json.dumps(report, indent=2) + "\n")
html = Path(__file__).with_name("bar-review.html.in").read_text()
(out / "index.html").write_text(html.replace("__REPORT__", json.dumps(report)))
