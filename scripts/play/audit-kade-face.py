"""Measure visible Kade landmarks on exported review frames, in native pixels."""

import base64
import hashlib
import json
from pathlib import Path
import sys

import mediapipe as mp
import numpy as np

# Same pinned model and options as segment-rook.py. Strict profiles
# occlude one side, and can produce inverted or invented landmarks.
task = Path(sys.argv[1])
digest = hashlib.sha256(task.read_bytes()).hexdigest()
if digest != "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff":
    raise ValueError("Expected the pinned FaceLandmarker task from segment-rook.py")

groups = {
    "eyes": [468, 473, 33, 133, 362, 263, 159, 386, 145, 374],
    "nose": [1, 4, 6, 168, 2, 98, 327],
    "mouth": [61, 291, 0, 13, 14, 17, 37, 267],
    "jaw": [234, 454, 172, 397, 136, 365, 150, 379, 176, 400, 152],
    "brows": [46, 53, 52, 65, 55, 285, 295, 282, 283, 276],
}
selected = sum(groups.values(), [])
frames = json.load(sys.stdin)
if set(frames) != {"face-1", "face-2", "face-6"}:
    raise ValueError("Expected the frontal portrait and both obliques")

vision = mp.tasks.vision
base = mp.tasks.BaseOptions
options = vision.FaceLandmarkerOptions(
    base_options=base(model_asset_path=str(task), delegate=base.Delegate.CPU),
    min_face_detection_confidence=0.35,
    min_face_presence_confidence=0.35,
)
results = {}
with vision.FaceLandmarker.create_from_options(options) as detector:
    for key, frame in frames.items():
        rgba = np.frombuffer(base64.b64decode(frame["rgba"]), np.uint8).reshape(
            512, 512, 4
        )
        rgb = np.ascontiguousarray(rgba[:, :, :3])
        rgb[rgba[:, :, 3] == 0] = 102
        src = np.asarray(frame["source"])
        observation = detector.detect(
            mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
        )
        if not observation.face_landmarks:
            raise ValueError(f"No visible landmarks on {key}")
        dst = np.asarray([[p.x, p.y] for p in observation.face_landmarks[0]]) * 512
        if not dst[468, 1] < dst[13, 1] < dst[152, 1] or not dst[468, 0] < dst[473, 0]:
            raise ValueError(f"Invalid face orientation in {key}")
        delta = dst - src
        error = np.linalg.norm(delta, axis=1)
        results[key] = {
            "meanPixels": round(float(error[selected].mean()), 3),
            "byRegion": {
                name: round(float(error[ids].mean()), 3) for name, ids in groups.items()
            },
            # Use signed offsets to distinguish a framing error from
            # cheeks that are too wide or a chin that projects too far.
            # Pairs are in landmark order, positive right and down.
            "renderMinusSourceXY": {
                name: np.round(delta[ids], 2).tolist() for name, ids in groups.items()
            },
            "maxPixels": round(float(error[selected].max()), 3),
            "interocularPixels": [
                round(float(np.linalg.norm(pts[468] - pts[473])), 3)
                for pts in (src, dst)
            ],
        }
print(
    json.dumps(
        {
            "sha256": digest,
            "mediapipe": mp.__version__,
            "landmarks": groups,
            "results": results,
        }
    )
)
