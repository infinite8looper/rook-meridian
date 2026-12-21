"""Compare paired captures. The rectangles are framing checks, not semantic masks."""
from pathlib import Path
import subprocess
import sys

import numpy as np


regions = {
    "Rook": (278, 72, 577, 332),
    "Kade": (1159, 122, 1422, 377),
    "hangar": (690, 40, 960, 475),
    "bench": (677, 844, 1034, 922),
    "jacket": (222, 399, 511, 565),
    "guard": (1051, 395, 1116, 491),
}


def decode(path):
    raw = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(path), "-vf", "scale=1672:941",
        "-pix_fmt", "rgb24", "-f", "rawvideo", "-"
    ])
    return np.frombuffer(raw, np.uint8).reshape(941, 1672, 3).astype(float)


def compare(before, current):
    if (before / "sweep.json").read_bytes() != (current / "sweep.json").read_bytes():
        raise ValueError("Poses or timing changed. Do not attribute the difference to lighting.")
    errors = {name: [] for name in regions}
    for key in ("", "attention", "reach", "slide"):
        for file in ("reference.png", "marks.json"):
            if (before/key/file).read_bytes() != (current/key/file).read_bytes():
                raise ValueError(f"Different {file} at {key or 'opening'}")
        images = np.stack([decode(current/key/"reference.png"),
                           decode(before/key/"render.png"), decode(current/key/"render.png")])
        for label, (x, y, u, v) in regions.items():
            img = images[:, y:v, x:u]
            value = img @ np.array([.2126, .7152, .0722])
            err = np.abs(img[0] - img[1:]).mean((1, 2, 3))
            errors[label].append(np.r_[err, value.mean((1, 2)), value.std((1, 2))])
    print("Region     RGB error before/after    Luma and contrast, each guide/before/after")
    for label, values in errors.items():
        print(f"{label:9}", np.mean(values, 0).round(2))


def inspect_motion(folder):
    # Inspect changes in encoded luminance. This includes animation, antialiasing
    # and codec noise. The quiet ship patch helps detect an exposure jump.
    patches = {"ship": (752, 308, 887, 386), "Kade": regions["Kade"],
               "Rook": regions["Rook"], "hands": (542, 622, 1050, 833)}
    rows = {k: [] for k in patches}
    with subprocess.Popen([
        "ffmpeg", "-v", "error", "-i", str(folder / "turn.mp4"), "-an",
        "-vf", "extractplanes=y", "-pix_fmt", "gray", "-f", "rawvideo", "-"
    ], stdout=subprocess.PIPE) as decoder:
        previous = None
        for frame in range(160):
            raw = decoder.stdout.read(1672 * 942)
            image = np.frombuffer(raw, np.uint8).reshape(942, 1672)
            for name, (x, y, u, v) in patches.items():
                if previous is not None:
                    delta = image[y:v, x:u].astype(np.int16) - previous[y:v, x:u]
                    rows[name].append(np.abs(delta).mean())
            previous = image
        if decoder.stdout.read() or decoder.wait():
            raise ValueError("Expected 160 decoded frames")
    print(folder.name, "mean absolute luma step, peak and frame for review")
    for name, row in rows.items():
        print(f"{name:9} {np.mean(row):6.3f} {max(row):6.3f} {np.argmax(row)+1:3d}")


if __name__ == "__main__":
    first, second = map(Path, sys.argv[1:])
    compare(first, second)
    for take in (first, second):
        inspect_motion(take)
