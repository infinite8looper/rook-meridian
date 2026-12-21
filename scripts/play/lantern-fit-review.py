"""Independent face registration of the painted, shipped and fitted frames."""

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
guide = json.loads(Path("docs/reference/lantern-fit/faces.json").read_text())
pose = json.loads((out / "marks.json").read_text())
shutil.copyfile("assets/art/lantern-workshop.webp", out / "reference.webp")
report = {}
take = hashlib.sha256()
ids = [1, 4, 6, 9, 13, 152, 468, 473]
roles = [("rook", 90, 430), ("kade", 475, 465), ("mair", 1155, 445)]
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
            raise ValueError("Expected 1672×941 frame in " + name)
        take.update(frame.tobytes())
        if label == "guide":
            reference = frame.copy()
        report[label] = {"rgb": round(float(cv2.absdiff(frame, reference).mean()), 2)}
        for role, x, w in roles:
            if label == "live":
                x = dict(rook=90, kade=423, mair=994)[role]
            points = None
            for d in [0, 40, 80, 120] if label != "live" else [140, 120, 80, 40, 0]:
                try:
                    y1 = w if label == "guide" else w + d // 2
                    points = detector["landmarks"](
                        tracker, frame[d:y1, x + d : x + w]
                    ) + [x + d, d]
                    break
                except ValueError:
                    points = None
            if points is None:
                if label == "guide":
                    raise ValueError("Missing guide face")
                report[label][role] = None
                continue
            if label == "guide":
                if not np.allclose(points[ids], guide[role], atol=0.75, rtol=0):
                    raise ValueError("Check the painted landmarks of " + role)
                report[label][role] = points
                continue
            distance = np.linalg.norm(points - report["guide"][role], axis=1)
            other = np.delete(distance, ids)
            report[label][role] = dict(
                crop=[x + d, d, x + w, w + d // 2],
                center=points[1].round(1).tolist(),
                anchors=round(float(distance[ids].mean()), 2),
                other=round(float(other.mean()), 2),
                p95=round(float(np.percentile(other, 95)), 2),
            )
del report["guide"]
report["take"] = take.hexdigest()[:12]
for key, rec in pose["actors"].items():
    if report["fit"][key]:
        report["fit"][key]["jointMean"] = round(rec["mean"], 2)
print(json.dumps(report))
(out / "errors.json").write_text(json.dumps(report, indent=2) + "\n")
html = Path(__file__).with_name("lantern-fit-review.html.in").read_text()
(out / "index.html").write_text(html.replace("__REPORT__", json.dumps(report)))
