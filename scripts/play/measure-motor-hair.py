"""Compare temporal detail in two encoded, pose-matched handover takes.

These are luma residuals after approximate motion compensation. Flyaways
and changes in occlusion or lighting can contribute, as can the codec.
Always check the frames at normal speed and in the detail view.
"""
import sys
from pathlib import Path

import cv2
import numpy as np


def crop(folder):
    movie = cv2.VideoCapture(str(folder / "turn.mp4"))
    try:
        if movie.get(cv2.CAP_PROP_FPS) != 60:
            raise ValueError("Expected the 60 Hz take")
        for _ in range(160):
            ok, image = movie.read()
            if not ok or image.shape[:2] != (942, 1672):
                raise ValueError("Expected the 160-frame full shot")
            yield cv2.cvtColor(image[32:312, 1032:1464], cv2.COLOR_BGR2GRAY)
        if movie.read()[0]:
            raise ValueError("Unexpected extra frame")
    finally:
        movie.release()


def residuals(folder):
    # Shared fixed regions. Include some background at the moving edge.
    # Keep the eyes, mouth and shoulder pads outside the samples.
    edge = np.s_[94:189, 46:166]
    crown = np.s_[53:146, 166:333]
    y, x = np.indices((280, 432), dtype=np.float32)
    meas = []
    frames = crop(folder)
    prev, cur = next(frames), next(frames)
    for nxt in frames:
        warped = []
        for adjacent in (prev, nxt):
            flow = cv2.calcOpticalFlowFarneback(cur, adjacent, None, .5, 3, 17, 3, 5, 1.2, 0)
            warped.append(cv2.remap(adjacent, x + flow[:, :, 0], y + flow[:, :, 1], cv2.INTER_CUBIC))
        delta = np.abs(cur - .5 * np.add(*warped, dtype=np.float32))
        meas.append([delta[area].ravel() for area in (edge, crown)])
        prev, cur = cur, nxt
    return meas


def compare(before, after):
    if (before / "sweep.json").read_bytes() != (after / "sweep.json").read_bytes():
        raise ValueError("Compare the same body, camera and articulation first")
    for folder in (before, after):
        print(folder)
        rows = residuals(folder)
        for index, name in enumerate(("edge", "crown")):
            samples = np.stack([row[index] for row in rows])
            for phase, part in [("all", samples), ("turn", samples[118:])]:
                print(name, phase, "mean, p99, percent above 12",
                      np.round([part.mean(), np.percentile(part, 99), 100 * np.mean(part > 12)], 3))


if __name__ == "__main__":
    compare(*map(Path, sys.argv[1:]))
