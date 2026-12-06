"""Bake four transparent Aster cloud shapes using the game's own nebula filaments."""
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "assets/art"
SIZE = 1024


def noise(rng, side):
    field = rng.random((side, side), dtype=np.float32)
    return np.asarray(Image.fromarray(field).resize((SIZE, SIZE), Image.Resampling.BICUBIC))


def cloud(variant, filaments):
    rng = np.random.default_rng(13581 + variant)
    y, x = np.mgrid[-1:1:complex(SIZE), -1:1:complex(SIZE)]
    broad = noise(rng, 6)
    mid = noise(rng, 23)
    fine = noise(rng, 92)
    # Separate rounded lobes overlap under the filaments. The silhouette fades
    # before it meets any edge of the texture at every level of magnification.
    body = np.zeros_like(x)
    for _ in range(19):
        angle = rng.uniform(0, 2 * np.pi)
        offset = .49 * np.sqrt(rng.random())
        cx, cy = np.cos(angle) * offset, np.sin(angle) * offset * .78
        wx, wy = rng.uniform(.24, .53, 2)
        body += np.maximum(0, 1 - ((x-cx)/wx)**2 - ((y-cy)/wy)**2)**2
    filaments = np.roll(np.rot90(filaments, variant), (71*variant, 103*variant), axis=(0, 1))
    edge = np.clip(3.1 * (1 - np.hypot(x, y)), 0, 1)
    column = np.maximum(0, np.sqrt(body) + .75*(broad-.5) + .44*(mid-.5) + .19*(fine-.5))
    density = (1 - np.exp(-1.6 * column**2)) * edge
    detail = np.clip(.22 + .43*broad + .31*filaments + .18*mid + .13*fine, 0, 1)
    # Dust facing the light is bluer. Deep columns absorb the same light.
    exposure = detail * (1 - .68*density)
    incoming = np.roll(density, (-17, 26), axis=(0, 1))
    relief = np.clip((density - incoming)*2.9, 0, 1)
    rim = (1 - density)**1.3 * np.sqrt(density)
    veins = np.maximum(0, filaments - .34) * (rim + .35*relief + .22)
    scatter = .48*relief + .6*veins
    rgb = [10+49*exposure+48*scatter, 14+62*exposure+61*scatter, 31+92*exposure+78*scatter]
    pixels = np.dstack([*rgb, 245*density]).clip(0, 255).astype(np.uint8)
    return Image.fromarray(pixels)


if __name__ == "__main__":
    with Image.open(ART / "nebula-filaments.webp") as source:
        filaments = np.asarray(source.convert("L").resize((SIZE, SIZE)), dtype=np.float32)/255
    # The source also fills the space between the shell billows. A round
    # column with a feathered limb keeps distant stars out of the dark core.
    y, x = np.mgrid[-1:1:complex(SIZE), -1:1:complex(SIZE)]
    radius = np.hypot(x, y)
    column = np.sqrt(np.clip(1-(radius/.96)**2, 0, 1))
    alpha = np.clip(2.4*column, 0, 1) * column
    light = .28 + .4*(1-column)
    core = np.dstack([12+12*light, 15+15*light, 29+33*light, 218*alpha]).astype(np.uint8)
    Image.fromarray(core).save(ART / "aster-cloud-core.webp", quality=91, method=6)
    for index in range(4):
        cloud(index, filaments).save(ART / f"aster-cloud-{index}.webp", quality=91, method=6)
