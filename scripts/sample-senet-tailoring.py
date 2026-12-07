"""Measure Senet's shirt form. Pass the pinned MPFB base.obj and adult female target.gz.

Sources and the sampling method are recorded in docs/SENET-DOOR-STUDY.md.
The output gives half-sections from centre front to centre back in millimetres.
"""
import argparse
import gzip
import hashlib
import math
from pathlib import Path


def load(base, target):
    for source, digest in [(base, "8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c"),
                           (target, "e9d6212373ac5f1e2c596fa145e363385f4d169c3c6c88ede3bab93b681af041")]:
        if hashlib.sha256(source.read_bytes()).hexdigest() != digest:
            raise ValueError(f"Expected the pinned MPFB source for {source}")
    vertices, surface, group = [], [], None
    for line in base.read_text().splitlines():
        fields = line.split()
        if not fields:
            continue
        if fields[0] == 'v':
            vertices.append([float(x) for x in fields[1:4]])
        elif fields[0] == 'g':
            group = fields[1]
        elif fields[0] == 'f' and group == 'body':
            surface.append([int(c.split('/')[0])-1 for c in fields[1:]])
    with gzip.open(target, 'rt') as f:
        for line in f:
            idx, *delta = line.split()
            point = vertices[int(idx)]
            for k, value in enumerate(delta):
                point[k] += float(value)
    return vertices, surface


def section(vertices, surface, y):
    segments = []
    for face in surface:
        crossing = []
        for start, end in zip(face, face[1:]+face[:1]):
            a, b = vertices[start], vertices[end]
            if (a[1] <= y) != (b[1] <= y):
                t = (y-a[1])/(b[1]-a[1])
                crossing.append((a[0]+t*(b[0]-a[0]), a[2]+t*(b[2]-a[2])-.50))
        if len(crossing) == 2:
            segments.append(crossing)
    measures = []
    for azimuth in range(17):
        x, z = math.sin(azimuth*math.pi/16), math.cos(azimuth*math.pi/16)
        hits = []
        for (ax, az), (bx, bz) in segments:
            dx, dz = bx-ax, bz-az
            det = x*dz-z*dx
            if abs(det) < 1.e-10:
                continue
            r, t = (ax*dz-az*dx)/det, (ax*z-az*x)/det
            if r > 0 and -1.e-8 <= t <= 1+1.e-8:
                hits.append(r)
        measures.append(round(min(hits)*110))
    return measures


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base', type=Path)
    parser.add_argument('target', type=Path)
    args = parser.parse_args()
    vertices, surface = load(args.base, args.target)
    # The upper arm joins the thorax above this range, where the sewn armhole
    # and shoulder pattern take over. Loose cloth bridges the sternum and waist.
    for i in range(17):
        print(' [' + ','.join(map(str, section(vertices, surface, .05+i*.235))) + '],')
