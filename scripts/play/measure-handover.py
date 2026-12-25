"""Measure one KTH Handovers@RPL sample without extracting or executing archive files."""

import csv
import hashlib
import json
from io import TextIOWrapper
from pathlib import Path
import sys
import zipfile

import numpy as np


def along(xyz):
    """Project each marker on its own net motion. Preserve overshoot."""
    direction = xyz[-1] - xyz[0]
    distance = np.linalg.norm(direction)
    if not np.isfinite(distance) or distance < 1e-6:
        raise ValueError("Stationary or invalid marker")
    return (xyz - xyz[0]) @ direction / distance**2


def traveled(xyz):
    """Cumulative path length, including side motion and reversals."""
    steps = np.linalg.norm(np.diff(xyz, axis=0), axis=1)
    length = np.r_[0., steps.cumsum()]
    if not np.isfinite(length[-1]) or length[-1] < 1e-6:
        raise ValueError("Stationary or invalid marker")
    return length / length[-1]


def measure(archive, part):
    name = f"one_saved_handover_New/handover_sample/giver_{part}_pose_saved.csv"
    with archive.open(name) as raw:
        rows = list(csv.DictReader(TextIOWrapper(raw, encoding="utf8")))
    xyz = np.array([[float(row[k]) for k in "xyz"] for row in rows])
    if xyz.shape != (801, 3) or not np.isfinite(xyz).all():
        raise ValueError(part)
    # Outbound pass, inclusive. Average over 75 ms centred on each
    # sample, then project onto that marker's own axis of travel.
    trace = np.array([xyz[i - 4 : i + 5].mean(0) for i in range(231, 445)])
    progress = along(trace)
    frames = [int(np.flatnonzero(progress >= t)[0]) for t in (0.05, 0.5, 0.95)]
    print(part, "5%, 50%, 95% frames from onset", frames)
    return trace


def review(folder, captured):
    """Align at the first wrist midpoint without changing either clock."""
    frames = json.loads((folder / "sweep.json").read_text())
    if len(frames) != 160 or any(abs(f["age"] - i/60) > 1e-6 for i, f in enumerate(frames)):
        raise ValueError("Expected 160 frames at 60 Hz")
    tracks = ("RHand", "RFArm", "head")
    posed = {k: np.array([f["reachMarkers"][k] for f in frames[60:]])
             for k in tracks}

    def series(positions, hz, measure_path):
        markers = {k: measure_path(positions[k]) for k in tracks}
        mid = [int(np.flatnonzero(markers[k] >= .5)[0]) for k in tracks]
        return dict(hz=hz, mid=mid, paths=[markers[k].round(6).tolist() for k in tracks])

    data = [[series(posed, 60, fn), series(captured, 120, fn)]
            for fn in (along, traveled)]
    page = Path(__file__).with_name("motor-traces.html.in").read_text()
    licence = Path(__file__).resolve().parents[2] / "docs/reference/motor-pool/HANDOVERS-LICENSE.txt"
    page = page.replace("/*TRACKS*/", json.dumps(data, allow_nan=False))
    (folder / "motion.html").write_text(page.replace("<!--LICENSE-->", licence.read_text()))


if __name__ == "__main__":
    path = Path(sys.argv[1])
    digest = "946c2909adce0e86cb1a12d91182a921544a902c770805d97af043bce74c929f"
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError("Expected the documented one_saved_handover_New.zip sample")
    with zipfile.ZipFile(path) as archive:
        captured = {}
        for joint in ("head", "RHand", "RFArm", "RShoulder", "chest"):
            captured[joint] = measure(archive, joint)
            if joint == "RHand":
                hand = along(captured[joint])
                fraction = np.flatnonzero(hand >= .5)[0] / (len(hand) - 1)
                print("Hand midpoint fraction", round(fraction, 6))
    if len(sys.argv) == 4 and sys.argv[2] == "--review":
        review(Path(sys.argv[3]), captured)
