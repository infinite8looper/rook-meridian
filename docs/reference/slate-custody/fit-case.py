"""Measure Slate's two close-ups. Run with uv run --with scipy python fit-case.py."""
import numpy as np
from scipy.optimize import least_squares

# Front and rear rim tangents meet at virtual corners behind the rolled edge.
# One model unit = 20 mm. Pixel coordinates start at the top left.
size = np.array([1671., 941.])
first = np.array([[433, 232], [1443, 365], [1241, 734], [176, 555], [1243, 875],
                  [175, 692], [573, 228], [1338, 329], [1050, 297], [703, 645]])
weight = np.array([1, 1, 1, 1, .56, .56, .22, .22, .16, .5])


def camera(yaw, pitch, distance, roll, target):
    forward = np.array([-np.sin(yaw)*np.cos(pitch), -np.sin(pitch), np.cos(yaw)*np.cos(pitch)])
    right = np.array([np.cos(yaw), 0, np.sin(yaw)])
    up = np.cross(forward, right)
    rows = np.array([right*np.cos(roll)+up*np.sin(roll), up*np.cos(roll)-right*np.sin(roll), forward])
    return rows, target-forward*distance


def project(cam, focal, points):
    rows, eye = cam
    q = (points-eye)@rows.T
    return q[:, :2]/q[:, 2, None]*focal*[1, -1]+size/2


def rim_error(x):
    a, e, d, r, focal, y, z, l, b = x
    points = [[-5, 0, l], [5, 0, l], [5, 0, -l], [-5, 0, -l], [5, -b, -l], [-5, -b, -l],
              [-3.8, .19, l], [3.8, .19, l], [1.1, .1, l], [0, 0, -l]]
    xy = project(camera(a, e, d, r, [0, y, z]), focal, points)
    return ((xy-first)*weight[:, None]).ravel()


fit = least_squares(rim_error, [.25, .54, 30, 0, 3000, 0, 0, 3, 1.5]).x
print("Opening yaw, elevation, distance, roll, focal length, aim Y/Z, half depth and height", fit)
print("Opening weighted RMS in pixels", np.mean(rim_error(fit)**2)**.5)
a, e, d, r, focal, y, z, *_ = fit
matrix, origin = camera(a, e, d, r, [0, y, z])


def landmark(u, v, normal, plane):
    ray = np.array([(u-size[0]/2)/focal, (size[1]/2-v)/focal, 1])@matrix
    return origin+ray*(plane-origin@normal)/(ray@normal)


# Left/right bezel screws, pilot lamp, shaft end, tooth tip, ferrule, stamped
# ring, bore centre, bow edge, knurled latch and the two inner hinge screws.
measured = [[557, 125], [549, 181], [1413, 231], [1365, 255], [504, 431], [566, 510],
            [885, 476], [978, 471], [1079, 484], [1166, 493], [696, 702], [788, 264], [1107, 306]]
target = [[495, 85], [487, 150], [1490, 207], [1434, 232], [437, 433], [516, 528],
          [902, 484], [1005, 478], [1125, 495], [1227, 500], [663, 769], [764, 239], [1131, 295]]
lid = [([0, -.47, 1], 3.05)]*4
key = [([0, 1, 0], .1)]*6
hardware = [([0, 0, 1], -3.57), ([0, 1, 0], .19), ([0, 1, 0], .19)]
points = np.array([landmark(*p, *surface) for p, surface in zip(measured, lid+key+hardware)])


def end_error(values):
    yaw, pitch, distance, roll, x, h = values
    end = camera(yaw, pitch, distance, roll, [x, h, z])
    return (project(end, focal, points)-target).ravel()


end = least_squares(end_error, [a+.045, e, d-10, r, 0, y]).x
print("Deposit yaw, elevation, distance, roll, aim X/Y", end)
print("Deposit RMS in pixels", np.mean(end_error(end)**2)**.5)
print("Measured points and deposit reprojection residuals (pixels)")
print(np.column_stack((measured, end_error(end).reshape(-1, 2))).round(1))
