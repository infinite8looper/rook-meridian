"""Print the first rebuild receipt, two pay chits and the apprenticeship nameplate."""
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont


def print_receipt():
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
    image = Image.fromarray(np.uint8(np.clip(stock, 0, 255)))
    draw = ImageDraw.Draw(image)
    ink = (49, 53, 48)
    draw.rectangle((15, 15, 752, 445), outline=(126, 105, 77), width=3)
    draw.text((36, 30), "TOBIN  /  SHIPWRIGHT", fill=ink, font=font(46))
    draw.text((38, 97), "GREYHAVEN YARD      •      WORK ORDER 001", fill=ink, font=font(28))
    draw.line((38, 156, 730, 156), fill=ink, width=2)
    draw.text((38, 172), "Engine rebuild", fill=ink, font=font(38))
    draw.text((38, 249), "E. ROOK   /   HALF SHARE", fill=ink, font=font(30))
    draw.text((38, 315), "25,000 credits", fill=(67, 71, 60), font=font(55))
    for left, title in [(0, "10,000"), (384, "15,000")]:
        draw.rounded_rectangle((left+2, 471, left+381, 640), 7, fill=(105, 112, 94), outline=(174, 160, 117), width=7)
        for j in range(4):
            draw.line((left+16, 491+3*j, left+364, 491+3*j), fill=(160, 150, 110))
        draw.text((left+192, 554), title, fill=(219, 210, 177), font=font(49), anchor="mm")
        draw.text((left+192, 606), "YARD PAY OFFICE", fill=(219, 210, 177), font=font(19), anchor="mm")
    draw.rectangle((0, 650, 767, 767), fill=(109, 91, 64))
    draw.rounded_rectangle((5, 655, 762, 761), 12, outline=(180, 158, 117), width=3)
    draw.text((384, 707), "E. ROOK    /    APPRENTICE", font=font(49), fill=(224, 204, 163), anchor="mm")
    image.save(Path("assets/art/tobin-receipt.webp"), quality=95, method=6)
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
    print_receipt()
