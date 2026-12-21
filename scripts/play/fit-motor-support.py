"""Fit a bracing hand. Coordinates are millimetres in the worktop frame."""
import json
import sys

import numpy as np
from scipy import sparse
from scipy.sparse.linalg import factorized


def fit_hand(rest, target, faces, fingers, axes, rook, side, pose):
    # One equation per undirected edge. Weight long edges less strongly so
    # the low-resolution wrist cannot dominate small finger joints.
    edges = np.unique(np.sort(np.vstack([
        faces[:, [k, (k + 1) % 3]] for k in range(3)
    ]), axis=1), axis=0)
    i, j = edges.T
    delta = rest[i] - rest[j]
    weight = 1 / np.maximum(1, np.linalg.norm(delta, axis=1) / 3)
    count = len(i)
    incidence = sparse.coo_matrix((
        np.tile([1., -1.], count),
        (np.repeat(np.arange(count), 2), edges.ravel())
    ), shape=(count, len(rest))).tocsr()
    neighbours = abs(incidence.T)
    weighted = incidence.T @ sparse.diags(weight)
    pin = np.where(fingers == 0, .014, .155)
    pin[rest[:, 2] < 10] = 10
    pin[fingers == 1] = .14
    if pose in ('slide', 'fist'):
        # The resting thumb overlaps the index in 3D. Measure distance
        # through skin from each tip to distinguish the two layers.
        graph = sparse.coo_matrix((np.linalg.norm(delta, axis=1), (i, j)),
                                  shape=(len(rest), len(rest))).tocsr()

        def distance_from_tip(d):
            tip = (fingers == d) & (rest[:, 2] > rest[fingers == d, 2].max() - 6)
            return sparse.csgraph.dijkstra(graph, indices=np.flatnonzero(tip),
                                           min_only=True, directed=False)

        thumb = distance_from_tip(1)
    if pose == 'fist':
        # Cup the resting thumb over the curled index. Follow the
        # thumb's skin, even when it touches the side of the palm.
        target = target.copy()
        reach = np.clip((74 - thumb) / 45, 0, 1)
        reach = reach * reach * (3 - 2 * reach)
        rotation = .82 * np.clip((64 - thumb) / 44, 0, 1)
        x, y = target[:, 0] + 65, target[:, 1] + 51
        target[:, 0] = -65 + x*np.cos(rotation) - y*np.sin(rotation) + 6*reach
        target[:, 1] = -51 + y*np.cos(rotation) + x*np.sin(rotation) - 2*reach
        # Oppose the thumb across the palm, beginning at its base.
        theta = .39 * reach
        y, z = target[:, 1] + 31, target[:, 2] - 43
        target[:, 1] = -31 + y*np.cos(theta) + z*np.sin(theta)
        target[:, 2] = 43 + z*np.cos(theta) - y*np.sin(theta)
    if pose == 'slide':
        u = np.clip((77 - thumb) / 54, 0, 1)
        influence = (u * u * (3 - 2 * u))[:, None]
        # Open the web from the thenar eminence and preserve thickness
        # across the thumb's two joints. Do not flatten the web with
        # a position-only Laplacian after solving the local rotations.
        opened = rest + influence * [-28, -8, -6]
        # A light opposition at the distal joint lets the tip turn
        # back toward the index along the side of the grip.
        opened[:, 0] += 3 * np.clip((rest[:, 2] - 85) / 24, 0, 1) * influence[:, 0]
        radial = np.clip((distance_from_tip(2) - 37) / 23, 0, 1)
        blend = (radial * np.clip((105 - thumb) / 30, 0, 1))[:, None]
        target = target + blend * (opened - target)
        pin = np.maximum(pin, .42 * influence[:, 0])
    solve = factorized((weighted @ incidence + sparse.diags(pin)).tocsc())
    anchors = pin[:, None] * target
    points = solve(anchors)

    # Alternate a proper local rotation with a global least-squares solve.
    # Start with extra compliance in the folded web at the thumb root.
    root = [-side * 54 if rook else 44, -26, 68]
    web = np.exp(-np.sum(((rest - root) / [32, 32, 34]) ** 2, axis=1))
    for step in range(34):
        tensors = weight[:, None, None] * delta[:, :, None] * (points[i] - points[j])[:, None, :]
        covariance = (neighbours @ tensors.reshape(count, 9)).reshape(-1, 3, 3)
        u, _, vh = np.linalg.svd(covariance)
        u[np.linalg.det(u @ vh) < 0, :, 2] *= -1
        rotation = u @ vh
        rotated = np.einsum('ij,ijk->ik', delta, (rotation[i] + rotation[j]) * .5)
        soften = max(.03, (1 - step / 20) * .3)
        if pose != 'slide':
            rotated *= 1 - soften * (web[i] + web[j])[:, None] * .5
        points = solve(weighted @ rotated + anchors)

    if pose == 'slide':
        # Unfold the skin at the thumb saddle only, leaving both pads intact.
        region = np.maximum(abs(thumb - 51) / 18, np.linalg.norm(
            (rest - [-47, -6, 71]) / [21, 20, 22], axis=1))
        hold = .092 + 5 * np.clip((region - .7) / .55, 0, 1) ** 3
        points = factorized((incidence.T @ incidence + sparse.diags(hold)).tocsc())(hold[:, None] * points)
        t = np.clip((-(rest @ axes[1]) - 3) / 24, 0, 1)
        return rest + (points - rest) * (t ** 2 * (3 - 2 * t))[:, None]

    # Unfold the thumb web over the connected surface. The neutral fist
    # places two layers of skin in the same space. Restore the pad thickness
    # along the smoothed normal after removing that fold.
    centre = [-side * 53 if rook else 47, -25 if side < 0 else -9, 59]
    radius = 18 if rook else 14
    if pose == 'fist':
        radius = 19
    distance = np.linalg.norm((rest - centre) / [1.1, 1.3, 1.0], axis=1)
    hold = (0.068 if pose == "fist" else 1e-5) + 12 * np.clip((distance - radius) / 12, 0, 1) ** 3
    laplacian = incidence.T @ incidence
    points = factorized((laplacian + sparse.diags(hold)).tocsc())(hold[:, None] * points)
    smooth = factorized((sparse.eye(len(rest)) + 1.3 * laplacian).tocsc())
    centre = [-side * 82, -20, 49] if rook else [66, -23, 61]
    thickness = 9 if rook else 5.5
    area = np.exp(-.5 * np.sum(((points - centre) / [11, 16, 14]) ** 2, axis=1))
    for _ in range(14):
        normals = np.zeros_like(points)
        corners = points[faces]
        face_normals = np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0])
        for k in range(3):
            np.add.at(normals, faces[:, k], face_normals)
        normals = smooth(normals)
        normals /= np.maximum(1e-5, np.linalg.norm(normals, axis=1, keepdims=True))
        points += area[:, None] * (thickness * normals / 14 - .045 * (laplacian @ points))

    # Match both sides of the wrist boundary exactly.
    t = np.clip((-(rest @ axes[1]) - 3) / 24, 0, 1)
    return rest + (points - rest) * (t ** 2 * (3 - 2 * t))[:, None]


if __name__ == '__main__':
    request = json.load(sys.stdin)
    result = fit_hand(*(np.asarray(request[k]) for k in ('base', 'target', 'tri', 'digits', 'axes')),
                      request['role'] == 'rook', request['side'], request.get('pose'))
    json.dump(result.tolist(), sys.stdout, allow_nan=False)
