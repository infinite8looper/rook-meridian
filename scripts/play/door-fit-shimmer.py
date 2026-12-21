"""Measure short-lived luminance changes after tracking texture points.

Use the same moving samples for source and encoded images. Reject lost
tracks and report counts rather than treating occlusion as a light change.
"""
import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from scipy.spatial.transform import Rotation


def locate(frame, group, point):
    head = np.asarray(frame['head'])
    body = np.asarray(frame['body'])
    if group == 'coat':
        origin = head[3:] + body[3:]
        turn = Rotation.from_euler('XZY', body[[2, 0, 1]], degrees=True)
    else:
        origin = head[3:]
        turn = Rotation.from_euler('ZYX', head[:3], degrees=True)
    p = turn.apply(np.asarray(point)-[0, 1452, 12])+origin
    return p[:2]*(470.5/np.tan(.69/2))/p[2] + [836, 470.5]


def flow(image, other, xy):
    params = dict(winSize=(17, 17), maxLevel=2, minEigThreshold=1e-5)
    new, ok, _ = cv2.calcOpticalFlowPyrLK(image, other, xy, None, **params)
    old, back, _ = cv2.calcOpticalFlowPyrLK(other, image, new, None, **params)
    stable = np.linalg.norm(old-xy, axis=1) < .75
    return new, ok.ravel().astype(bool) & back.ravel().astype(bool) & stable


def measure(frames, k, points, before, after, mask):
    def sample(i, xy):
        return cv2.remap(frames[i], xy[:, 0], xy[:, 1], cv2.INTER_LINEAR).astype(float).ravel()
    current = sample(k, points)
    average = (sample(k-1, before)+sample(k+1, after))*.5
    return np.abs(current-average)[mask]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('work', type=Path)
    parser.add_argument('site', type=Path)
    args = parser.parse_args()
    cv2.setNumThreads(1)
    report = json.loads((args.site/'geometry.json').read_text())
    original = [cv2.imread(str(args.work/f'take-{k:02d}.png'), cv2.IMREAD_GRAYSCALE)
                for k in range(21)]
    capture = cv2.VideoCapture(str(args.site/'senet-turn.mp4'))
    decoded = []
    while True:
        ok, picture = capture.read()
        if not ok:
            break
        decoded.append(cv2.cvtColor(picture[:941], cv2.COLOR_BGR2GRAY))
    capture.release()
    if len(decoded) != 20 or any(p.shape != (941, 1672) for p in decoded):
        raise ValueError('Check decoded frame count and extent')
    errors = [float(cv2.absdiff(a, b).mean()) for a, b in zip(original, decoded)]
    if any(np.array_equal(a, b) for a, b in zip(decoded, decoded[1:])):
        raise ValueError('Duplicate image in the turn')
    regions = {
        'hair': ('face', [42, 1654, 61], 27, 26),
        'cheek': ('face', [38, 1555, 94], 17, 13),
        'coat': ('coat', [199, 1340, 6], 41, 32),
    }
    scores = {}
    for name, (part, center, w, h) in regions.items():
        results = []
        for k in range(1, 20):
            mid = locate(report['frames'][k], part, center)
            xy = np.mgrid[-w:w:2, -h:h:2].reshape(2, -1).T + mid
            xy = np.ascontiguousarray(xy, np.float32)
            before, a = flow(original[k], original[k-1], xy)
            after, b = flow(original[k], original[k+1], xy)
            mask = a & b
            if mask.sum() < 40:
                raise ValueError(f'Lost {name} at sample {k}')
            row = dict(sample=k, tracked=int(mask.sum()), attempted=len(mask))
            for label, images in [('source', original), ('mp4', decoded)]:
                if k+1 >= len(images):
                    continue
                change = measure(images, k, xy, before, after, mask)
                row[label] = dict(median=float(np.median(change)),
                                  p95=float(np.percentile(change, 95)))
            results.append(row)
        scores[name] = results
        for key in ['source', 'mp4']:
            observed = [d for d in results if key in d]
            peak = max(observed, key=lambda x: x[key]['p95'])
            print(name, key, 'median', np.median([d[key]['median'] for d in observed]),
                  'peak p95', peak[key]['p95'], 'sample', peak['sample'])
    print('Maximum decoded mean absolute luma change', max(errors))
    handles = []
    for name, k in [('before', 0), ('after', 20)]:
        handle = cv2.imread(str(args.work/f'{name}.png'), cv2.IMREAD_GRAYSCALE)
        # This rectangle is inside the face on both fitted endpoints.
        # Rain in the yard must be free to move on either side of the clip.
        values = cv2.absdiff(handle, original[k])[198:347, 733:844]
        largest = int(values.max())
        mean = float(values.mean())
        handles.append(dict(side=name, sample=k, faceMean=mean, facePeak=largest))
        print(name, 'face mean', mean, 'face peak', largest)
        if mean > 1:
            raise ValueError('Inspect the face at '+name)
    data = dict(encodingMeanAbsoluteError=errors, regions=scores, handles=handles)
    (args.site/'shimmer.json').write_text(json.dumps(data, indent=2)+'\n')


if __name__ == '__main__':
    main()
