"""Build the sixteen Greyhaven pavers from Amal Kumar's CC0 Granite Tile 04 scan.

Pass a directory containing the original 4K JPGs from
https://polyhaven.com/a/granite_tile_04. Ordinary builds use the finished atlas.
"""
import argparse
import hashlib
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
args = parser.parse_args()
art = Path(__file__).resolve().parents[1] / 'assets' / 'art'


def source(kind, digest):
    path = args.source / f'granite_tile_04_{kind}_4k.jpg'
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f'Expected the original 4K {kind} map at {path}')
    return Image.open(path)


colour = source('diff','bdbc606f7f13fd422303e3a02d6d721b5980d0e531e7fe02ff0af9586e944def')
roughness = source('rough','d0fa1ba236ef2cfccc9fde9b4b2f3235039a8426b4e334db6fcd26b0fad19953').convert('L')
atlas = Image.new('RGBA',(2048,2048))
# Left and right edges of the source cut through two more stones. The four
# whole interior columns each have four full courses with separate weathering.
for row in range(4):
    for col in range(4):
        x = round((.096+col*.20)*4096)
        y = round(row*.20*4096)
        box = (x+16,y+16,x+803,y+803)
        sample = np.array(colour.crop(box).resize((512,512),Image.Resampling.LANCZOS), dtype=float)
        rough = np.asarray(roughness.crop(box).resize((512,512),Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(1.4)),dtype=float)/255
        # Rain darkens the porous stone under the cold quay sky. The alpha
        # channel stores reflection strength for lighting, sampled at the same UV.
        rgb = .67*sample + [1,6,10]
        gloss = np.clip(.23+1.55*(1-rough)**2,.23,1)
        tile = Image.fromarray(np.uint8(np.clip(rgb,0,255))).convert('RGBA')
        tile.putalpha(Image.fromarray(np.uint8(np.rint(gloss*31)*255/31)))
        atlas.paste(tile,(col*512,row*512))
atlas.save(art/'greyhaven-wet-stone.webp',quality=91,alpha_quality=95,method=6)
