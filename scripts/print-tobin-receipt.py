"""Print the first rebuild receipt, two pay chits and the apprenticeship nameplate."""
import argparse
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont


def print_receipt(receipt_only=False):
    face = TTFont("assets/font-1.woff")
    face.flavor = None
    font_data = BytesIO()
    face.save(font_data)

    def font(size):
        return ImageFont.truetype(BytesIO(font_data.getvalue()), size)

    y, x = np.mgrid[:768, :768]
    fibers = np.random.default_rng(4408).normal(0, 2.4, x.shape)
    fold = 10 * np.exp(-((x - 377 - .011 * y) / 3) ** 2)
    stock = np.array([218, 204, 168]) + (fibers + fold + 3 * np.cos(.007 * x + .013 * y))[:, :, None]
    # Foxing along the folds, grime near the thumb and pressure marks from
    # the old ticket punch. Leave the field sample docket's stock unchanged.
    rng = np.random.default_rng(705)
    edge = np.minimum.reduce([x, 767 - x, y, abs(y - 459)])
    stain = np.exp(-edge / 36) * (19 + 8*np.cos(.05*x) + 10*np.sin(.066*y))
    for _ in range(320):
        i, j = rng.integers(0, 768), rng.integers(0, 460)
        r = rng.integers(2, 14)
        xx = slice(max(0, i-r), i+r)
        yy = slice(max(0, j-r), j+r)
        spot = ((x[yy, xx]-i)**2 + (y[yy, xx]-j)**2) / r**2
        stain[yy, xx] += rng.uniform(2, 31) * np.maximum(0, 1-spot)
    image = Image.fromarray(np.uint8(np.clip(stock - stain[:, :, None] * [1, 1.3, 1.5], 0, 255)))
    draw = ImageDraw.Draw(image)
    ink = (49, 53, 48)
    draw.rectangle((15, 15, 752, 445), outline=(126, 105, 77), width=3)
    draw.text((36, 30), "TOBIN  /  SHIPWRIGHT", fill=ink, font=font(46))
    draw.text((38, 97), "GREYHAVEN YARD      •      WORK ORDER 001", fill=ink, font=font(28))
    draw.line((38, 156, 730, 156), fill=ink, width=2)
    draw.text((38, 172), "ENGINE REBUILD", fill=ink, font=font(38))
    draw.text((38, 249), "E. ROOK   /   HALF SHARE", fill=ink, font=font(30))
    draw.text((38, 315), "25,000 CREDITS", fill=ink, font=font(48))
    for row in (231, 305):
        for i in range(38, 729, 12):
            draw.line((i, row, i+7, row), fill=(121, 106, 87), width=2)
    red = (136, 59, 43)
    for radius in (87, 80, 59):
        draw.ellipse((615-radius, 222-radius, 615+radius, 222+radius), outline=red, width=3)
    draw.text((615, 169), "YARD", anchor="mm", fill=red, font=font(16))
    draw.ellipse((606, 185, 624, 203), outline=red, width=4)
    draw.line([(615, 204), (615, 268)], fill=red, width=5)
    draw.line([(587, 216), (643, 216)], fill=red, width=5)
    draw.arc((568, 193, 662, 267), 24, 156, fill=red, width=5)
    for i in (-1, 1):
        draw.polygon([(615+i*45, 236), (615+i*49, 254), (615+i*30, 244)], fill=red)
    # Shipwright's countersign and the yard office punch.
    draw.line([(483, 372), (562, 338), (521, 389), (559, 361), (581, 357),
               (553, 377), (611, 345), (576, 384), (629, 355), (613, 376),
               (661, 354), (646, 370), (708, 352), (518, 408), (688, 378)], fill=ink, width=4)
    draw.line((469, 393, 716, 393), fill=ink, width=1)
    for left, title in [(0, "10,000"), (384, "15,000")]:
        draw.rounded_rectangle((left+2, 471, left+381, 640), 7, fill=(105, 112, 94), outline=(174, 160, 117), width=7)
        for j in range(4):
            draw.line((left+16, 491+3*j, left+364, 491+3*j), fill=(160, 150, 110))
        draw.text((left+192, 554), title, fill=(219, 210, 177), font=font(49), anchor="mm")
        draw.text((left+192, 606), "YARD PAY OFFICE", fill=(219, 210, 177), font=font(19), anchor="mm")
    draw.rectangle((0, 650, 767, 767), fill=(197, 154, 96))
    draw.rounded_rectangle((5, 655, 762, 761), 12, outline=(75, 49, 31), width=3)
    draw.text((384, 707), "E. ROOK    /    APPRENTICE", font=font(49), fill=(37, 24, 19), anchor="mm")
    paper = np.asarray(image, dtype=float)
    paper += rng.normal(0, 5, x.shape)[:, :, None]
    paper[650:] -= (stain[650:] + rng.normal(0, 8, x[650:].shape))[:, :, None]
    Image.fromarray(np.uint8(np.clip(paper, 0, 255))).save(Path("assets/art/tobin-receipt.webp"), quality=95, method=6)
    if receipt_only:
        return
    docket = Image.fromarray(np.uint8(np.clip(stock[:512], 0, 255)))
    sheet = ImageDraw.Draw(docket)
    sheet.rectangle((18, 16, 749, 496), outline=(146, 131, 98), width=3)
    sheet.text((40, 32), "GOLDEN ANCHOR", fill=ink, font=font(51))
    sheet.text((40, 111), "FIELD SAMPLE   /   TRANSFER", fill=ink, font=font(33))
    sheet.line((40, 174, 725, 174), fill=ink, width=3)
    sheet.text((40, 202), "N. IVES     •     CUTS 01 + 02", fill=ink, font=font(29))
    sheet.text((40, 267), "RECEIVED AT GREYHAVEN", fill=ink, font=font(29))
    sheet.line((44, 411, 715, 411), fill=ink, width=2)
    sheet.text((42, 428), "RECEIVING SCIENTIST", fill=ink, font=font(22))
    docket.save(Path("assets/art/tobin-panel-docket.webp"), quality=95, method=6)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--receipt-only", action="store_true")
    print_receipt(parser.parse_args().receipt_only)
