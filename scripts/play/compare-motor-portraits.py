"""Compare fixed skin and hair regions of the four Hearth paintings.

Use native, unlit head mattes from the candidate take. Keep the same
pixels in both comparisons even if a strand crosses the boundary.
"""
import hashlib
from pathlib import Path
import sys

import cv2
import mediapipe as mp
import numpy as np


def model(folder, name, digest):
    path = folder / name
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Unexpected model {name}")
    return mp.tasks.BaseOptions(model_asset_path=str(path),
                                delegate=mp.tasks.BaseOptions.Delegate.CPU)


def image(a):
    return mp.Image(image_format=mp.ImageFormat.SRGB,
                    data=cv2.cvtColor(a, cv2.COLOR_BGR2RGB))


def landmarks(task, a):
    faces = task.detect(image(a)).face_landmarks
    if len(faces) != 1:
        raise ValueError("Check the portrait crop")
    h, w = a.shape[:2]
    return np.array([(p.x * w, p.y * h) for p in faces[0]])


def compare(before, after, mattes, models):
    if (before/"sweep.json").read_bytes() != (after/"sweep.json").read_bytes():
        raise ValueError("Expected identical motion sweeps")
    vision = mp.tasks.vision
    sg = vision.ImageSegmenterOptions(base_options=model(
        models, "selfie.tflite", "c6748b1253a99067ef71f7e26ca71096cd449baefa8f101900ea23016507e0e0"),
        output_category_mask=False, output_confidence_masks=True)
    fl = vision.FaceLandmarkerOptions(base_options=model(
        models, "face_landmarker.task", "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff"),
        min_face_detection_confidence=.22, min_face_presence_confidence=.22)
    with (vision.ImageSegmenter.create_from_options(sg) as segmenter,
          vision.FaceLandmarker.create_from_options(fl) as detector):
        for frame, folder in [(0, ""), (64, "attention"), (132, "reach"), (159, "slide")]:
            if (before/folder/"reference.png").read_bytes() != (after/folder/"reference.png").read_bytes():
                raise ValueError(f"Changed reference in {folder}")
            ref = cv2.resize(cv2.imread(str(after/folder/"reference.png")), (1672, 941))
            takes = [cv2.imread(str(d/folder/"render.png")) for d in (before, after)]
            ids = cv2.imread(str(mattes/f"{frame}.png"))
            if any(a.shape != ref.shape for a in [ids, *takes]):
                raise ValueError("Expected native resolution")
            if not np.all((ids[:, :, 0] == 191) | (ids[:, :, 0] == 0)):
                raise ValueError("Expected a material matte")
            for name, x in [("rook", 165), ("kade", 980)]:
                roi = np.s_[:520, x:x+556]
                pred = segmenter.segment(image(ref[roi]))
                groups = np.rint(ids[roi][:, :, 2] / 21.25)
                pts = landmarks(detector, ref[roi])
                scores = [np.linalg.norm(landmarks(detector, a[roi])-pts, axis=1).mean()
                          for a in takes]
                print(name, frame, "landmarks", np.round(scores, 2))
                for label, cat, parts in [("face", 3, [4, 5]), ("hair", 1, [1, 2, 3])]:
                    mask = pred.confidence_masks[cat].numpy_view().squeeze() > .85
                    mask &= np.isin(groups, parts)
                    if mask.sum() < 10000:
                        raise ValueError(f"Check {name} {label} mask")
                    errors = [a[roi][mask].astype(float)-ref[roi][mask] for a in takes]
                    print(label, mask.sum(), np.round(np.abs(errors).mean((1, 2)), 2),
                          "RGB bias", np.round(errors[1].mean(0)[::-1], 1))


if __name__ == "__main__":
    compare(*map(Path, sys.argv[1:]))
