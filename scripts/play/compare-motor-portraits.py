"""Compare fixed skin and hair regions of the four Hearth paintings.

Use native, unlit head mattes from the candidate take. Keep the same
pixels in both comparisons even if a strand crosses the boundary.
"""
import hashlib
import json
from pathlib import Path
import sys

import cv2
import mediapipe as mp
import numpy as np


UPPER_FACE = [10, 151, 9, 8, 168, 6, 197, 195, 5, 4, 1, 127, 356, 33, 263, 133, 362, 234, 454]
LIP_LOOPS = np.array([[61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146],
             [78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95]])


def model(folder, name, digest):
    path = folder / name
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Unexpected model {name}")
    return mp.tasks.BaseOptions(model_asset_path=str(path),
                                delegate=mp.tasks.BaseOptions.Delegate.CPU)


def image(a):
    return mp.Image(image_format=mp.ImageFormat.SRGB,
                    data=cv2.cvtColor(a, cv2.COLOR_BGR2RGB))


def landmarks(task, a, *, depth=False):
    faces = task.detect(image(a)).face_landmarks
    if len(faces) != 1:
        raise ValueError("Check the portrait crop")
    h, w = a.shape[:2]
    if depth:
        return np.array([(p.x*w, p.y*h, p.z*w) for p in faces[0]])
    return np.array([(p.x * w, p.y * h) for p in faces[0]])


def proportions(ref, current):
    # Use the forehead, orbital rims, nasal bridge and temples as anchors.
    # Exclude the jaw, eyelid interiors and lips from the fitted transform.
    anchors = UPPER_FACE
    a, b = ref[anchors], current[anchors]
    x, y = a-a.mean(0), b-b.mean(0)
    u, _, vt = np.linalg.svd(x.T @ y)
    rot = u @ vt
    if np.linalg.det(rot) < 0:
        raise ValueError("Reflected fit")
    scale = np.sum((x @ rot)*y) / np.sum(x*x)
    transform = rot * scale
    offset = b.mean(0) - a.mean(0) @ transform
    aligned = ref @ transform + offset
    residual = current - aligned
    def delta(i, j):
        return (np.linalg.norm(current[i]-current[j])/scale -
                np.linalg.norm(ref[i]-ref[j]))
    metrics = np.array([*(b.mean(0)-a.mean(0)), 100*(scale-1),
                     np.degrees(np.arctan2(rot[0,1], rot[0,0])),
                     np.linalg.norm(residual, axis=1).mean(),
                     delta(33, 263), delta(61, 291), delta(1, 152), delta(10, 152)])


    return metrics, transform, offset, aligned


def face_options(models):
    return mp.tasks.vision.FaceLandmarkerOptions(base_options=model(
        models, "face_landmarker.task", "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff"),
        min_face_detection_confidence=.22, min_face_presence_confidence=.22)


def lip_contours(ref, observed, aligned, origin):
    # Ordered outer and inner loops. Compare both to the original
    # painting and to the same upper-face fit used for the chin.
    indices = LIP_LOOPS
    result = []
    for points in (ref, observed, aligned):
        delta = observed[indices] - points[indices]
        result.append(dict(
            loops=(points[indices]+origin).round(2).tolist(),
            distance=round(float(np.linalg.norm(delta, axis=2).mean()), 2),
            gap=round(float(np.linalg.norm(points[13]-points[14])), 1)))
    return result


def portrait_row(ref, observed, x, painting, render, prior=None, fit=None):
    metrics, rot, shift, aligned = fit or proportions(ref, observed)
    origin = np.array([x, 0])
    offset = shift + origin - origin @ rot
    show = [10, 151, 9, 168, 6, 1, 4, 127, 356, 33, 263, 133, 362, 234,
            454, 61, 291, 13, 14, 152, 159, 386, 145, 374, 70, 300, 105, 334]
    points = np.stack([ref, observed, aligned], 1)[show]+origin
    # Decompose offsets in the original pixel grid. Exclude both of
    # these features from the 19 anchors used for alignment.
    offsets = []
    for guide in (ref, aligned):
        delta = observed-guide
        offsets.append(np.stack([delta[[13, 14]].mean(0), delta[152]]).round(1).tolist())
    return dict(
        prior=None if prior is None else round(float(prior), 2),
        painting=painting, render=render, offsets=offsets,
        mouth=lip_contours(ref, observed, aligned, origin),
        matrix=np.r_[rot.ravel(), offset].tolist(),
        points=points.round(2).tolist(),
        raw=round(float(np.linalg.norm(observed-ref, axis=1).mean()), 2),
        adjusted=round(float(metrics[4]), 2), size=round(100+float(metrics[2]), 1),
        roll=round(float(metrics[3]), 2))


def check_vowel(take, models, rows=None):
    # Use the final encoded film for both cues, including compression.
    vision = mp.tasks.vision
    with vision.FaceLandmarker.create_from_options(face_options(models)) as detector:
        for actor, x in [("rook", 165), ("kade", 980)]:
            for name in ("vowel", "vowel-tag", "vowel-apex", "rounded-guide",
                         "vowel-rounded", "between-guide", "vowel-between"):
                pixels = cv2.imread(str(take/(name+".png")))
                if pixels is None:
                    raise ValueError("Run motor-vowel-review.mjs first")
                crop = cv2.resize(pixels, (1672, 941))[:520, x:x+556]
                pts = landmarks(detector, crop)
                if name in ("vowel", "rounded-guide", "between-guide"):
                    ref, painting = pts, name+".png"
                elif rows is not None:
                    rows[actor+name] = portrait_row(ref, pts, x, painting, name+".png")
                print(actor, name, "mean px", round(np.linalg.norm(pts-ref, axis=1).mean(), 2),
                      "lip gap px", round(np.linalg.norm(pts[13]-pts[14]), 2),
                      "mouth width px", round(np.linalg.norm(pts[61]-pts[291]), 2),
                      "chin displacement px", np.round(pts[152]-ref[152], 1))


def check_turn(take, models):
    """Validate the unused painting separately. Never feed these tracks to the fitter."""
    def frame(name):
        pixels = cv2.imread(str(take/(name+".png")))
        if pixels is None:
            raise ValueError(f"Missing frame {name}")
        return cv2.resize(pixels, (1672, 941))

    paintings = list(map(frame, ["reach/reference", "between-guide", "rounded-guide", "slide/reference"]))
    film = list(map(frame, ["reach/render", "vowel-between", "vowel-rounded", "slide/render"]))

    # Test the camera against stationary lamps, crane, ship and cases.
    # Exclude actors, the key and the counter where reflections can move.
    sift = cv2.SIFT_create()

    def features(im):
        keypoints, descriptors = sift.detectAndCompute(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), None)
        return np.array([k.pt for k in keypoints]), descriptors

    between, descriptors = features(paintings[1])
    for key, im in zip([132, 155, 159], [paintings[0], paintings[2], paintings[3]]):
        points, query = features(im)
        x, y = points.T
        fixed = ((x < 155) | (x > 1600) | ((x > 672) & (x < 960) & (y < 472))
                 | ((x > 1460) & (y > 783)) | ((x < 280) & (y > 821)))
        pairs = cv2.BFMatcher().knnMatch(query, descriptors, k=2)
        matches = [(a.queryIdx, a.trainIdx) for a, b in pairs
                   if fixed[a.queryIdx] and a.distance < .74*b.distance]
        if len(matches) < 20:
            raise ValueError(f"Too few stationary matches at {key}")
        src, dst = np.array(matches).T
        transform, mask = cv2.estimateAffinePartial2D(points[src], between[dst], ransacReprojThreshold=3)
        if transform is None or mask.sum() < 20:
            raise ValueError(f"No stable registration at {key}")
        # Report actual displacement before any alignment.
        shifts = (between[dst]-points[src])[mask.ravel() > 0]
        print(key, "to 144, fixed inliers", len(shifts), "of", len(matches),
              "median xy px", np.median(shifts, axis=0).round(2),
              "p90 distance px", round(np.percentile(np.linalg.norm(shifts, axis=1), 90), 2))

    with mp.tasks.vision.FaceLandmarker.create_from_options(face_options(models)) as detector:
        for label, frames in [("Painting", paintings), ("Film", film)]:
            pts = np.stack([landmarks(detector, im[:520, 980:1536])[UPPER_FACE] for im in frames])
            delta = pts-pts[0]
            axis = delta[-1].ravel()
            progress = delta.reshape(4, -1) @ axis / (axis @ axis)
            residual = delta-progress[:, None, None]*delta[-1]
            rms = np.sqrt((residual**2).sum(2).mean(1))
            print(label, "132/144/155/159, mean shift xy px", delta.mean(1).round(2).tolist(),
                  "progress", progress.round(3), "off-axis RMS px", rms.round(2))


def check_posture(folder):
    """Run the mesh checks on this lens and pose, independently of the original take."""
    if json.loads((folder/"marks.json").read_text()).get("study") != "posture":
        raise ValueError("Render the candidate with --posture")
    folds, rear = [json.loads((folder/name).read_text()) for name in ("folds.json", "armhole.json")]
    if len(folds) != 160 or len(rear) != 160:
        raise ValueError("Expected a full pose sweep and rear armhole sweep")
    for i, (row, seam) in enumerate(zip(folds, rear)):
        neck = row["kade"]["neck"]
        if not (neck["triangles"] > 3000 and .2 < neck["min"] <= neck["max"] < 3
                and neck["alignment"] > 0):
            raise ValueError(f"Neck fold, stretch or reversed normal at frame {i}")
        for role in ("rook", "kade"):
            face = row[role]
            if (face["unique"] or face["reversedNormals"] or face["lining"] or
                    face["tongue"] or any(face["dental"]) or not min(face["min"], face["alignment"]) > 0):
                raise ValueError(f"{role} face or mouth crossing at frame {i}")
        if (seam["frame"] != i or seam["liner"] or
                min(seam[k] for k in ("jacket", "sleeve", "pauldron")) <= 0):
            raise ValueError(f"Check rear armhole coverage at frame {i}")


def body_motion(folder, posture=False):
    # A new head rotation can change the measured lip clearance.
    # The jaw control, phonemes, elbow swivel and tag must still agree.
    rows = json.loads((folder/"sweep.json").read_text())
    if len(rows) != 160:
        raise ValueError("Expected 160 frames")
    for row in rows:
        if len(row["motion"]) != 10:
            raise ValueError("Expected two heads and four arm controls")
        row["motion"] = row["motion"][6:]
        del row["speech"]["gap"]
        del row["reachMarkers"]["head"]
        if posture:
            # The tag is projected through a different lens. Its 3D
            # contact, the finger pads and all arm controls must agree.
            del row["plate"]
    return rows


def detail(images, mask):
    # Keep samples at least three pixels inside the shared hair region.
    interior = cv2.erode(mask.astype(np.uint8), np.ones((7, 7), np.uint8)) != 0
    if not interior.any():
        raise ValueError("No hair interior for texture comparison")
    result = []
    for frame in images:
        gray = cv2.cvtColor(frame.astype(np.float32), cv2.COLOR_BGR2GRAY)
        fine = cv2.GaussianBlur(gray, (0, 0), .9)
        broad = cv2.GaussianBlur(gray, (0, 0), 2.8)
        result.append([np.mean(np.abs(band[interior])) for band in (gray-fine, fine-broad)])
    return np.round(np.asarray(result, dtype=float), 2)


def sleeve_motion(folder):
    # Only clearance from cloth to counter can change. Preserve every
    # hand contact, head angle, expression and tracked point.
    rows = json.loads((folder/"sweep.json").read_text())
    if len(rows) != 160:
        raise ValueError("Expected 160 frames")
    for row in rows:
        for arm in ("rookL", "rookR", "kadeL", "kadeR"):
            cloth, hand = row["contacts"][arm]
            if not cloth > 0:
                raise ValueError(f"{arm} sleeve touched the counter")
            row["contacts"][arm] = hand
    return rows


def compare(before, after, mattes, models, report=False, refit=False, speech=False, arms=False, retimed=False, shoulder=False, key_arm=False, posture=False):
    rows = {}
    if shoulder or key_arm:
        previous, current = sleeve_motion(before), sleeve_motion(after)
        for i, (a, b) in enumerate(zip(previous, current)):
            # The earlier study moved elevation alone. The key arm fit
            # adjusts both clavicle axes and the elbow swivel. Neither
            # may change the wrist target, grip, key or performance.
            for row in (a, b):
                if not 0 <= row.pop("armDrift") < .01:
                    raise ValueError(f"Bone length changed at frame {i}")
                if key_arm:
                    del row["motion"][6:9]
                else:
                    del row["motion"][7]
                for joint in ("RUArm", "RFArm"):
                    del row["reachMarkers"][joint]
            x, y = [row["reachMarkers"].pop("RHand") for row in (a, b)]
            if a != b or not np.allclose(x, y, atol=1e-10, rtol=0):
                raise ValueError(f"Changed performance outside the shoulder at frame {i}")
    elif retimed:
        previous, current = [json.loads((folder/"sweep.json").read_text()) for folder in (before, after)]
        if arms or refit or len(previous) != 160 or len(current) != 160:
            raise ValueError("Expected two complete takes for retiming")
        for i, (a, b) in enumerate(zip(previous, current)):
            if i in (0, 64, 132, 159):
                for key in ("motion", "plate", "grasp", "thorax"):
                    if a[key] != b[key]:
                        raise ValueError(f"Changed guide {i}, {key}")
            for row in (a, b):
                del row["speech"]["gap"]
            if a["age"] != b["age"] or a["speech"] != b["speech"]:
                raise ValueError(f"Changed dialogue timing at {i}")
    elif arms:
        if refit or sleeve_motion(before) != sleeve_motion(after):
            raise ValueError("The arm comparison requires identical poses and hand contacts")
    elif refit or posture:
        if posture:
            check_posture(after)
        if body_motion(before, posture) != body_motion(after, posture):
            raise ValueError("Expected identical body, contact and speech controls")
    elif (before/"sweep.json").read_bytes() != (after/"sweep.json").read_bytes():
        raise ValueError("Expected identical motion sweeps")
    vision = mp.tasks.vision
    sg = vision.ImageSegmenterOptions(base_options=model(
        models, "selfie.tflite", "c6748b1253a99067ef71f7e26ca71096cd449baefa8f101900ea23016507e0e0"),
        output_category_mask=False, output_confidence_masks=True)
    fl = face_options(models)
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
                observed = [landmarks(detector, a[roi]) for a in takes]
                scores = [np.linalg.norm(q-pts, axis=1).mean() for q in observed]
                fit = proportions(pts, observed[-1])
                if report:
                    base = folder+"/" if folder else ""
                    rows[name+str(frame)] = portrait_row(
                        pts, observed[-1], x, base+"reference.png", base+"render.png", scores[0], fit)
                    marks_file = after/folder/"marks.json"
                    if marks_file.exists():
                        marks = json.loads(marks_file.read_text())["surfaces"]
                        ear = [marks[name+k] for k in ("Ear", "Stud") if name+k in marks]
                        rows[name+str(frame)]["ear"] = ear
                print("shift xy, scale %, roll deg, residual px, span deltas px "
                      "(eye corners, mouth, nose-chin, forehead-chin)",
                      np.round(fit[0], 2))
                print(name, frame, "landmarks", np.round(scores, 2))
                for label, cat, parts in [("face", 3, [4, 5]), ("hair", 1, [1, 2, 3])]:
                    mask = pred.confidence_masks[cat].numpy_view().squeeze() > .85
                    mask &= np.isin(groups, parts)
                    if mask.sum() < 10000:
                        raise ValueError(f"Check {name} {label} mask")
                    errors = [a[roi][mask].astype(float)-ref[roi][mask] for a in takes]
                    print(label, mask.sum(), np.round(np.abs(errors).mean((1, 2)), 2),
                          "RGB bias", np.round(errors[1].mean(0)[::-1], 1))
                    if label == "hair":
                        print("Hair contrast [fine, broad] for guide, earlier, current",
                              detail([a[roi] for a in [ref, *takes]], mask).tolist())


    if report:
        options = ""
        if speech:
            check_vowel(after, models, rows)
            options = ('<option value="vowel-apex">Open vowel</option>'
                       '<option value="vowel-tag">Nearest key</option>'
                       '<option value="vowel-between">Between · 144</option>'
                       '<option value="vowel-rounded">Rounded vowel</option>')
        template = Path(__file__).with_name("motor-proportions.html.in").read_text()
        (after/"proportions.html").write_text(template.replace("__DATA__", json.dumps(rows)).replace("__SPEECH__", options))


if __name__ == "__main__":
    if sys.argv[1] == "--check-turn":
        check_turn(Path(sys.argv[2]), Path(sys.argv[3]))
        sys.exit(0)
    if sys.argv[1] == "--vowel":
        check_vowel(Path(sys.argv[2]), Path(sys.argv[3]))
        sys.exit(0)
    compare(*map(Path, sys.argv[1:5]), report="--report" in sys.argv[5:],
            refit="--refit" in sys.argv[5:], speech="--speech" in sys.argv[5:],
            arms="--arms" in sys.argv[5:], retimed="--retimed" in sys.argv[5:],
            shoulder="--shoulder" in sys.argv[5:], key_arm="--key-arm" in sys.argv[5:],
            posture="--posture" in sys.argv[5:])
