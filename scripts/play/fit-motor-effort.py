"""Fit one shared motion clock from a reference sweep and a KTH giver trace.

The bench supports the key. Its weight affects sliding resistance.
See MOTOR-KEYFRAMES for the source, simplifications and assumed loads.
"""
import hashlib
import json
import sys
import zipfile
from pathlib import Path
from runpy import run_path

import numpy as np
from scipy.interpolate import CubicSpline, make_interp_spline
from scipy.optimize import least_squares
from scipy.ndimage import gaussian_filter1d

FPS = 60
# Character design limits for screening this scene in Nm. These represent
# the combined action of the muscles at a joint, in proximal-to-distal order.
BUDGET = np.array([20., 12., 3.])
FRAMES = np.arange(160)
# Authored times in frames. Hold the glance, plate midpoint, reach and push.
KNOTS = [63.6, 78, 91, 104, 115.2, 124, 132, 141, 151, 159]
FREE = [1, 2, 3, 5, 7, 8]
POINTS = ['RUArm', 'RFArm', 'RHand', 'chest', 'head', 'contact']


def derivative(v):
    return np.gradient(v, axis=0) * FPS


def norm(v):
    return np.linalg.norm(v, axis=-1)


def effort(poses, mass=64., guard=.43, key=.16):
    """Net external moments in Nm. Two masses per link reproduce its
    centre and transverse inertia. No assumption about individual muscles.
    """
    shoulder, elbow, wrist, _, _, pad = poses.transpose(1, 0, 2)
    # Sliding friction with a soft transition to rest. 0.7 N downward
    # fingertip pressure, opposed by the worktop through the tag.
    v = derivative(pad)
    drag = (.26 * (key * 9.81 + .7)) * v / np.sqrt((v*v).sum(1, keepdims=True) + .008**2)
    load = key * derivative(v) + drag - [0., .7, 0.]
    moments = np.array([np.cross(pad - q, load) for q in [shoulder, elbow, wrist]])

    def add(center, kg, joints):
        f = kg * (derivative(derivative(center)) + [0., 9.81, 0.])
        for i, q in enumerate([shoulder, elbow, wrist][:joints]):
            moments[i] += np.cross(center - q, f)

    for a, b, fraction, com, radius, count in [
        (shoulder, elbow, .029, .5754, .278, 1),
        (elbow, wrist, .0157, .4559, .261, 2),
    ]:
        for r in [com - radius, com + radius]:
            add(a + r*(b-a), mass*fraction/2, count)
    add(wrist + .4*(pad-wrist), mass*.005, 3)
    add(shoulder + .2*(elbow-shoulder), guard, 1)
    add(elbow + .64*(wrist-elbow), .18, 2)
    return moments


def clock(free):
    offsets = np.zeros(len(KNOTS))
    offsets[FREE] = free
    return make_interp_spline(KNOTS, offsets, k=5, bc_type=([(1, 0.), (2, 0.)],)*2)


def samples(folder):
    rows = json.loads((folder/'sweep.json').read_text())
    if len(rows) != len(FRAMES) or not np.allclose([r['age'] for r in rows], FRAMES/FPS):
        raise ValueError('Expected 160 samples at 60 Hz')
    return np.array([[row['reachMarkers'][name] for name in POINTS] for row in rows])


def report(poses):
    m = effort(poses)
    peaks = norm(m).max(axis=1)
    if not np.isfinite(peaks).all() or np.any(peaks > BUDGET):
        raise ValueError(f"Review reach or load. Peak moments {peaks} exceed {BUDGET}")
    speed = norm(derivative(poses))
    print('peak Nm shoulder/elbow/wrist', peaks.round(3))
    for k, name in enumerate(POINTS[:5]):
        s = speed[65:, k]
        print(name, 'peak frame', 65+s.argmax(), 'peak and late peak m/s',
              round(s.max(), 4), round(s[77:].max(), 4))


def fit(base, archive):
    digest = "946c2909adce0e86cb1a12d91182a921544a902c770805d97af043bce74c929f"
    if hashlib.sha256(archive.read_bytes()).hexdigest() != digest:
        raise ValueError("Use the documented Handovers@RPL archive")
    read = run_path(str(Path(__file__).with_name('measure-handover.py')))['measure']
    t = FRAMES[70:]
    targets = []
    with zipfile.ZipFile(archive) as source:
        for marker in ['RShoulder','RFArm','RHand','chest']:
            trace = read(source, marker)
            v = gaussian_filter1d(norm(derivative(trace)), 8)
            targets.append(np.interp(t, np.linspace(70, 159, len(v)), v/v.mean()))
    reference = np.array(targets).T
    path = CubicSpline(FRAMES, base)
    control = np.clip(FRAMES, KNOTS[0], KNOTS[-1])

    def residual(x):
        dt = clock(x)(control)
        pose = path(FRAMES + dt)
        speeds = norm(derivative(pose))[70:, :4]
        # The loaded arm should brake without a second full-strength push.
        shape = speeds / speeds.mean(axis=0)
        moments = effort(pose)
        budget = BUDGET[:, None, None]
        delta = np.diff(moments / budget, axis=1)*FPS
        # Compare speed shapes independent of reach distance. Penalize
        # rapid effort changes, renewed acceleration during braking and
        # large clock corrections. The authored wrist target at frame
        # 109 is 0.27 m/s for a 19 cm supported slide.
        return np.r_[((shape-reference)*[.55, 1., .85, .28]).ravel(),
                     (delta*.85).ravel(), np.maximum(norm(moments/budget)-1, 0).ravel()*80,
                     np.maximum(shape[60:, 1]-.67*shape[43, 1], 0)*4,
                     np.maximum(shape[70:, 0]-.70*shape[35, 0], 0)*3,
                     np.maximum(np.diff(shape[40:, 2]), 0)*32,
                     np.maximum(np.diff(shape[47:, 1]), 0)*15,
                     np.maximum(0, np.abs(np.diff(dt)[115:126])-.18)*20,
                     np.maximum(np.abs(np.diff(dt))-.42, 0)*20,
                     np.diff(dt, 3)*48, x/6, (speeds[39,2]-.27)*96]

    fit = least_squares(residual, np.zeros(len(FREE)), bounds=(-6,6))
    if not fit.success:
        raise ValueError(fit.message)
    print('Frame offsets', fit.x)
    print('Before')
    report(base)
    curve = clock(fit.x)
    print('Predicted')
    report(path(FRAMES + curve(control)))
    # Quintic Hermite controls for each interval. Include both derivatives
    # at shared knots so the JS renderer also works between samples.
    print(json.dumps(np.array([KNOTS, curve(KNOTS), curve(KNOTS, 1),
                               curve(KNOTS, 2)]).T.round(9).tolist()))


def check_moments():
    """An extra kilogram on the upper arm loads only the shoulder."""
    p = np.zeros((5, len(POINTS), 3))
    p[:, 1:, 0] = .30
    p[:, 2, 0] = .55
    p[:, 5, 0] = .67
    delta = effort(p, guard=1.) - effort(p, guard=0.)
    np.testing.assert_allclose(delta[0, :, 2], 9.81*.2*.30)
    np.testing.assert_allclose(delta[1:], 0., atol=1e-10)
    # A supported stationary key adds no torque. Under acceleration its
    # inertia loads the wrist even at zero instantaneous sliding speed.
    np.testing.assert_allclose(effort(p, key=1.), effort(p, key=0.))
    p[:, :, 2] = (.5*(np.arange(-2, 3)/FPS)**2)[:, None]
    moving = effort(p, key=1.) - effort(p, key=0.)
    np.testing.assert_allclose(moving[:, 2, 1], -np.array([.67, .37, .12]))


if __name__ == '__main__':
    check_moments()
    poses = samples(Path(sys.argv[1]))
    if len(sys.argv) == 3:
        fit(poses, Path(sys.argv[2]))
    else:
        report(poses)
