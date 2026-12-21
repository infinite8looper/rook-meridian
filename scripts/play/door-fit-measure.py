"""Fit Senet's anatomical points to the service-door guide. Run again
after rendering to score the detected face independently of the anchors.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path

import cv2
import mediapipe as mp
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation


def detect(detector, file):
    image = cv2.imread(str(file))
    if image.shape != (941, 1672, 3):
        raise ValueError(f"Unexpected frame size for {file}")
    crop = cv2.cvtColor(image[:540, 500:1040], cv2.COLOR_BGR2RGB)
    faces = detector.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=crop)).face_landmarks
    if len(faces) != 1:
        raise ValueError(f"Check the portrait framing of {file}")
    return np.array([[500 + p.x*540, p.y*540] for p in faces[0]])


def reaction(first, goal, rest, focal):
    # A head-only fit over-rotates the neck in the generated guide.
    # Let the load-bearing shoulder turn with it. The clothing landmarks
    # below are fixed in the neutral model, without any scale parameters.
    a, b = np.array(first['head']), np.array(first['body'])
    sleeve = np.array([[148, 1444, -12], [134, 1380, -88], [185, 1380, 2],
                       [115, 1288, 127], [207, 1240, 4], [196, 1124, -2]])-[0, 1452, 12]

    def film(p):
        return p[:, :2]*focal/p[:, 2:] + [836, 470.5]

    def coat(body):
        return Rotation.from_euler('XZY', body[[2, 0, 1]], degrees=True)

    start = film(coat(b).apply(sleeve)+b[3:]+a[3:])

    def score(q):
        face, body = q[:6], q[6:]
        skull = Rotation.from_euler('ZYX', face[:3], degrees=True)
        torso = coat(body)
        points = film(skull.apply(rest)+face[3:])
        shoulder = film(torso.apply(sleeve)+body[3:]+face[3:])
        angle = np.rad2deg((torso.inv()*skull).magnitude())
        return np.r_[((points-goal['source'])/3).ravel(), ((shoulder-start)/13).ravel(),
                     (body-b)/[3, 24, 3, 50, 9, 24], max(0, angle-84.9)*7,
                     max(0, np.linalg.norm(body[3:])-57)*2, max(0, body[5]+24)*2]

    solve = least_squares(score, np.r_[goal['head'], b])
    if not solve.success:
        raise ValueError(solve.message)
    result = {}
    for tick in range(0, 9, 2):
        u = tick/8
        # Eyes lead at the first sample, brow tension develops last.
        t = u**3*(10-15*u+6*u*u)
        head = a+t*(solve.x[:6]-a)
        body = b+t*(solve.x[6:]-b)
        result[f'listen-{67+tick}'] = dict(
            frame=67+tick, head=head.tolist(), body=body.tolist(),
            ids=first['ids'] if tick in (0, 8) else [],
            source=first['source'] if not tick else goal['source'] if tick == 8 else [],
            guide='door' if not tick else 'listen' if tick == 8 else None,
            gaze=min(1, 2*u), tension=u*u*(3-2*u))
    return result


def score_reaction(detector, folder, guide):
    # Report only an observed track between endpoints. A generated
    # in-between is not an independent target for the same renderer.
    frames = []
    groups = {'iris': [468, 473], 'brow': [107, 336], 'lip': [13, 14],
              'chin': [152], 'nose': [1]}
    opening = detect(detector, Path('assets/art/tobin-back-door.webp'))
    for frame in range(67, 76, 2):
        name = f'listen-{frame}'
        result = json.loads((folder/(name+'-marks.json')).read_text())
        seen = detect(detector, folder/(name+'.png'))
        target = opening if frame == 67 else guide if frame == 75 else None
        marks = []
        for key, ids in groups.items():
            for idx in ids:
                point = dict(feature=key, index=idx, xy=seen[idx].tolist())
                if target is not None:
                    point.update(goal=target[idx].tolist(),
                                 error=float(np.linalg.norm(seen[idx]-target[idx])))
                marks.append(point)
        item = dict(frame=frame, marks=marks, chin=result['chin'],
                    twist=result['turnDegrees'], gaze=result['gaze'])
        if target is not None:
            error = np.linalg.norm(seen[:468]-target[:468], axis=1)
            item.update(mean=error.mean(), p95=np.percentile(error, 95))
        frames.append(item)
    return frames


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('review', type=Path)
    parser.add_argument('task', type=Path)
    parser.add_argument('--guide', type=Path, default=Path('assets/art/tobin-back-door.webp'))
    parser.add_argument('--reaction', type=Path, help='Opening pose for the sparse head turn')
    parser.add_argument('--score-beat', type=Path, help='Directory of five rendered samples')
    parser.add_argument('--model', type=Path, help='Registered render to check')
    parser.add_argument('--out', type=Path, required=True)
    args = parser.parse_args()
    digest = sha256(args.task.read_bytes()).hexdigest()
    if digest != '64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff':
        raise ValueError('Use the same face task as the Hearth comparison')
    task = mp.tasks.BaseOptions(model_asset_path=str(args.task), delegate=mp.tasks.BaseOptions.Delegate.CPU)
    with mp.tasks.vision.FaceLandmarker.create_from_options(mp.tasks.vision.FaceLandmarkerOptions(base_options=task)) as detector:
        guide = detect(detector, args.guide)
        if args.score_beat:
            report = score_reaction(detector, args.score_beat, guide)
            args.out.write_text(json.dumps(report, indent=2)+'\n')
            return
        if args.model:
            observed = detect(detector, args.model)
            error = np.linalg.norm(observed-guide, axis=1)
            report = {'mean': error[:468].mean(), 'p95': np.percentile(error[:468], 95),
                      'iris': error[[468, 473]].tolist(), 'lip': error[[13, 14]].tolist()}
            args.out.write_text(json.dumps(report, indent=2)+'\n')
            return
    # The fitted standing joints are embedded in the frozen viewer. Its
    # sibling joints.json still describes an earlier stature.
    page = (args.review/'index.html').read_text()
    data = json.loads(page.split('joints}=', 1)[1].split(';\n', 1)[0])
    ids = [1, 4, 5, 6, 9, 10, 13, 17, 151, 152, 168, 175, 199, 61, 291, 33, 263]
    rest = np.array([data['joints'][f'face-{i}']['rest'] for i in ids]) - [0, 1452, 12]
    focal = 470.5/np.tan(.69/2)

    def residual(q):
        points = Rotation.from_euler('ZYX', q[:3], degrees=True).apply(rest)+q[3:]
        return (points[:, :2]*focal/points[:, 2:] + [836, 470.5] - guide[ids]).ravel()

    result = least_squares(residual, [-11, -28, 5, 55, 45, -800])
    if not result.success:
        raise ValueError(result.message)
    # Fixed shoulder and harness block selected separately in the model review.
    fit = {'head': result.x.tolist(), 'body': [3, -98, -3, 39, -16, -4],
           'ids': ids, 'source': guide[ids].tolist()}
    if args.reaction:
        trial = reaction(json.loads(args.reaction.read_text())['senet'], fit, rest, focal)
    else:
        trial = {'senet': fit}
    args.out.write_text(json.dumps(trial, indent=2)+'\n')


if __name__ == '__main__':
    main()
