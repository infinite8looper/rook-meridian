"""Measure one KTH Handovers@RPL sample without extracting or executing archive files."""

import csv
import hashlib
from io import TextIOWrapper
from pathlib import Path
import sys
import zipfile

import numpy as np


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
    direction = trace[-1] - trace[0]
    progress = (trace - trace[0]) @ direction / (direction @ direction)
    frames = [int(np.flatnonzero(progress >= t)[0]) for t in (0.05, 0.5, 0.95)]
    print(part, "5%, 50%, 95% frames from onset", frames)
    return frames[1] / (len(trace) - 1)


if __name__ == "__main__":
    path = Path(sys.argv[1])
    digest = "946c2909adce0e86cb1a12d91182a921544a902c770805d97af043bce74c929f"
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError("Expected the documented one_saved_handover_New.zip sample")
    with zipfile.ZipFile(path) as archive:
        for joint in ("head", "RHand", "RFArm", "RShoulder", "chest"):
            fraction = measure(archive, joint)
            if joint == "RHand":
                print("Hand midpoint fraction", round(fraction, 6))
