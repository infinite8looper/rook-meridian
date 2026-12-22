"""Register the same key at Hearth and Slate. Use uv run --with scipy python fit-issue.py."""
from pathlib import Path
import runpy

import numpy as np
from scipy.optimize import least_squares

# Keep the same rigid parts and lens. Columns use the two left screws, upper
# right screw, status lamp, stem, first tooth, ferrule, stamping, bore, bow,
# latch and inner hinges. Surveyed on the half-resolution Hearth keyframe.
slate = runpy.run_path(str(Path(__file__).parents[1] / 'slate-custody' / 'fit-case.py'))
issue = np.array([[298, 54], [294, 79], [669, 130], [648, 139], [260, 197], [278, 239],
                  [433, 235], [476, 239], [521, 250], [559, 257], [329, 353],
                  [399, 128], [524, 153]]) * 2


def difference(x):
    yaw, pitch, distance, roll, y, z = x
    cam = slate['camera'](yaw, pitch, distance, roll, [0, y, z])
    return (slate['project'](cam, slate['focal'], slate['points']) - issue).ravel()


params = least_squares(difference, [.42, .55, 88, 0, -.13, 0]).x
print('Hearth yaw, pitch, distance, roll, y and z', params)
print('Hearth per-coordinate RMS in pixels', np.mean(difference(params)**2)**.5)
print(difference(params).reshape(-1, 2).round(1))
