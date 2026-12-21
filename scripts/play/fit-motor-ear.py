"""Refit the ear mounting to all four Hearth paintings.

Pass a directory of close-up frames from motor-blocking.mjs. Use the
original model coordinates and exact posed camera from each marks.json.
The output is a proposed shared translation in metres for motor-drape.
"""

import json
from pathlib import Path
import sys

import numpy as np
from scipy.optimize import least_squares


def measurements(folder):
    rows = []
    for name in ("", "attention", "reach", "slide"):
        marks = json.loads((folder / name / "marks.json").read_text())["surfaces"]
        lens = marks["earFit"]
        anchors = np.array([lens["ear"], lens["stud"]])
        target = np.array([marks[k]["target"] for k in ("kadeEar", "kadeStud")])
        rows.append((anchors, target, lens["origin"], np.array(lens["axes"])))
    return rows


def fit(rows):
    def error(offset):
        # The lateral penalty holds the ear bed against the side of
        # the skull. Keep the forward shift inside the temporal region.
        residual = [offset * [9, 1, 1]]
        for anchors, target, eye, axes in rows:
            camera = (anchors + offset) @ axes + eye
            if np.any(camera[:, 2] <= 0):
                raise ValueError("Ear behind camera")
            residual.append((camera[:, :2] / camera[:, 2, None] - target).ravel())
        return np.concatenate(residual)

    solution = least_squares(error, np.zeros(3), bounds=([-3, -14, -12], [4, 4, 16]))
    if not solution.success:
        raise RuntimeError(solution.message)
    return (solution.x / 1000).round(5).tolist()


if __name__ == "__main__":
    print(json.dumps(fit(measurements(Path(sys.argv[1])))))
