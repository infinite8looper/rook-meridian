"""Print limb sections for the Slate clothing mesh from MPFB's CC0 base body.

Pass the base OBJ and game weights pinned in docs/HUMAN-ANIMATION-RESEARCH.md.
The OBJ joint helper centroids are in the same coordinate system as the skin.
"""

import argparse
import hashlib
import json
from pathlib import Path

import numpy as np


def checked_input(path, digest):
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f"Unexpected source revision for {path}")
    return data.decode()


def parse_mesh(source):
    points, groups = [], {}
    for line in source.splitlines():
        fields = line.split()
        if not fields:
            continue
        if fields[0] == "v":
            points.append(tuple(map(float, fields[1:4])))
        elif fields[0] == "g":
            faces = groups.setdefault(fields[1], [])
        elif fields[0] == "f":
            poly = [int(index.split("/")[0]) - 1 for index in fields[1:]]
            for i in range(1, len(poly) - 1):
                faces.append([poly[0], poly[i], poly[i + 1]])
    return np.array(points), groups


def unit(vector):
    return vector / np.linalg.norm(vector)


def ray_distance(origin, direction, triangles):
    a, b, c = triangles.transpose(1, 0, 2)
    ab, ac = b - a, c - a
    p = np.cross(direction, ac)
    determinant = np.einsum("ij,ij->i", ab, p)
    good = np.abs(determinant) > 1e-9
    inv = np.divide(1, determinant, out=np.zeros_like(determinant), where=good)
    t = origin - a
    q = np.cross(t, ab)
    u = np.einsum("ij,ij->i", t, p) * inv
    v = (q @ direction) * inv
    d = np.einsum("ij,ij->i", ac, q) * inv
    return d[good & (u >= 0) & (v >= 0) & (u + v <= 1) & (d > 0)].min()


def sample(points, faces, weights, start, finish):
    used = {vertex for vertex, weight in weights if weight > .025}
    skin = points[[face for face in faces if any(v in used for v in face)]]
    axis = unit(finish - start)
    # Turn the source's anatomical right toward positive radial X. The second
    # radial axis points anteriorly, even on the pronated reference forearm.
    outer = unit(np.array([-1, 0, 0]) + axis * axis[0])
    front = unit(np.cross(outer, axis))
    front *= np.sign(front[2])
    directions = [outer * np.cos(a) + front * np.sin(a)
                  for a in np.arange(16) * (2 * np.pi / 16)]
    rows = []
    # The first quarter of the humerus and femur joins the torso surface.
    # Start below the axilla and crotch where a whole limb section is exposed.
    for fraction in np.linspace(.26, .86, 7):
        center = start + fraction * (finish - start)
        radii = np.array([ray_distance(center, d, skin) for d in directions])
        # Keep the asymmetric distribution about the bone. The original
        # costume patterns supply absolute girth and clearance for the joints.
        rows.append(np.rint(100 * radii / radii.mean()).astype(int).tolist())
    return rows


def face_depths(points, groups):
    """First visible skin or eyeball at the photographed cast's facial landmarks."""
    triangles = points[groups["body"] + groups["helper-r-eye"] + groups["helper-l-eye"]]
    low, high = triangles.min(axis=1), triangles.max(axis=1)
    # Source OBJ height and game height of chin, lips, nasal tip, pupils and brow.
    cast = [1.414, 1.439, 1.450, 1.498, 1.536, 1.555, 1.582]
    source = [6.20, 6.47, 6.56, 6.909, 7.284, 7.46, 7.70]
    print("  const crewFaceDepth=[")
    for y in np.linspace(1.414, 1.582, 57):
        height = np.interp(y, cast, source)
        row = []
        for x in np.arange(23) * .004:
            raw_x = x / .132
            possible = triangles[(low[:, 0] <= raw_x) & (high[:, 0] >= raw_x) &
                                 (low[:, 1] <= height) & (high[:, 1] >= height)]
            try:
                distance = ray_distance(np.array([raw_x, height, 3]), np.array([0, 0, -1]), possible)
                # Quantize anterior depth in half millimetres, preserving lips,
                # lids and nasal wings on either side of the midsagittal plane.
                row.append(round(2000 * (.132 * (3 - distance) - .073)))
            except ValueError:
                row.append(None)
        print("    " + json.dumps(row, separators=(",", ":")) + ",")
    print("  ];")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("obj", type=Path)
    parser.add_argument("weights", type=Path, nargs="?")
    parser.add_argument("--face", action="store_true", help="emit the face and visible eye surface")
    args = parser.parse_args()
    obj = checked_input(args.obj, "8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c")
    points, groups = parse_mesh(obj)
    if args.face:
        face_depths(points, groups)
        return
    if args.weights is None:
        parser.error("limb sampling requires the game weights")
    data = checked_input(args.weights, "9f4a773e74ce5ba08415b4f30070338e9f75bae5971b5075b10cd6b9caa58473")
    weights = json.loads(data)["weights"]

    def joint(name):
        return points[np.unique(groups["joint-r-" + name])].mean(axis=0)

    print("  const crewLimbSections={")
    for part, bone, start, finish in [
        ("sleeve", "upperarm_r", "shoulder", "elbow"),
        ("forearm", "lowerarm_r", "elbow", "hand"),
        ("thigh", "thigh_r", "upper-leg", "knee"),
        ("shin", "calf_r", "knee", "ankle"),
    ]:
        rows = sample(points, groups["body"], weights[bone], joint(start), joint(finish))
        print(f"    {part}:[")
        for row in rows:
            print("      " + json.dumps(row, separators=(",", ":")) + ",")
        print("    ],")
    print("  };")


if __name__ == "__main__":
    main()
