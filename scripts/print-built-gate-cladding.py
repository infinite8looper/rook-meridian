"""Print original industrial sheet metal, heat sinks and caution plates for the jump gates.

Run from the repository root with Pillow and NumPy. Every plate uses the same
roughly 48 metre workshop bay; material wear and fasteners stay in proportion.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

S = 512
rng = np.random.default_rng(53170)
atlas = Image.new("RGB", (S * 4, S * 2))


def skin(kind):
    base = [(105, 115, 120), (96, 103, 106), (84, 94, 99), (56, 68, 74),
            (92, 88, 74), (98, 106, 109), (78, 75, 65), (86, 96, 102)][kind]
    low = Image.fromarray(rng.integers(0, 255, (12, 12), dtype=np.uint8))
    mottling = np.asarray(low.resize((S, S), Image.Resampling.BICUBIC)).astype(float) / 15 - 8
    grain = rng.normal(0, 2.6, (S, S)) + rng.normal(0, 1.4, (S, 1))
    img = Image.fromarray(np.uint8(np.clip(base + (mottling + grain)[:, :, None], 0, 255)))
    d = ImageDraw.Draw(img)

    def line(points, color, width=1):
        d.line(points, fill=color, width=width)

    def seam(points):
        line([(x+2, y+3) for x, y in points], (145, 151, 149), 3)
        line(points, (39, 46, 48), 4)
        line(points, (52, 54, 50))

    def bolt(x, y):
        d.ellipse((x-4, y-3, x+5, y+6), fill=(41, 45, 45))
        d.ellipse((x-3, y-4, x+3, y+2), fill=(138, 141, 135))
        line([(x-2, y+1), (x+1, y-2)], (45, 49, 49))

    def vent(x, y, w, h, bronze=False):
        d.rectangle((x, y, x+w, y+h), fill=(42, 46, 45), outline=(146, 146, 130), width=3)
        for yy in range(y+7, y+h-2, 10):
            line([(x+5, yy+2), (x+w-5, yy+2)], (16, 22, 23), 5)
            line([(x+6, yy-1), (x+w-6, yy-1)], (134, 101, 75) if bronze else (104, 117, 117), 3)

    seam([(8, 0), (8, 200), (17, 209), (17, 497), (494, 497), (503, 488), (503, 0)])
    for x in [28, 483]:
        for y in [26, 172, 334, 479]:
            bolt(x, y)
    if kind in [0, 1, 2, 5, 7]:
        y = [117, 276, 367, 0, 0, 154, 0, 319][kind]
        seam([(17,y),(99,y),(116,y+15),(345,y+15),(360,y),(501,y)])
        seam([(362,y+3),(362,473),(355,480),(235,480)])
        if kind in [0, 5]:
            vent(381, 193, 82, 94)
            for yy in [307, 322, 337]:
                line([(396, yy), (441, yy)], (153, 141, 103), 4)
        if kind in [1, 7]:
            vent(61, 51, 222, 56)
            seam([(62,201),(70,192),(197,192),(205,200),(205,253),(62,253),(62,201)])
            for x in [73, 193]:
                bolt(x, 204)
    if kind in [3, 6]:
        for x in [38, 264]:
            vent(x, 42, 207, 420, kind == 6)
        for yy in [103, 371]:
            d.rectangle((36,yy,473,yy+12),fill=(70,77,77),outline=(118,124,119),width=2)
            for xx in [52, 234, 281, 452]:
                bolt(xx, yy+6)
    if kind == 4:
        d.rectangle((38, 32, 474, 473), fill=(58, 58, 48))
        tape = Image.new("RGB", (410, 410), (55, 58, 50))
        brush = ImageDraw.Draw(tape)
        for x in range(-480, 501, 111):
            brush.polygon([(x,0),(x+55,0),(x+465,410),(x+410,410)],fill=(156,126,58))
        img.paste(tape, (51,47))
        seam([(40,34),(471,34),(471,471),(40,471),(40,34)])
    # Long edge scuffs and short scratches follow the finish of the metal.
    surface = Image.new("RGBA", (S,S))
    pen = ImageDraw.Draw(surface)
    for i in range(400):
        x, y = rng.integers(8, S-8, 2)
        length = int(rng.integers(2, 22))
        pen.line((x,y,x+length,y+int(rng.integers(-2,3))), (191,184,159,int(rng.integers(10,65))))
    for i in range(100):
        y=int(rng.integers(12,S-15));x=int(rng.choice([16,19,36,473,493,502]))
        pen.line((x,y,x,y+int(rng.integers(2,13))), (206,196,164,90))
    return Image.alpha_composite(img.convert("RGBA"), surface).convert("RGB")


for index in range(8):
    atlas.paste(skin(index), (index % 4 * S, index // 4 * S))
atlas.save(Path("assets/art/built-gate-cladding.webp"), quality=88, method=6)
