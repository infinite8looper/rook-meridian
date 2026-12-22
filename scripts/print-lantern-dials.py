"""Print the Lantern workshop's enamel dial and engraved brass desk plates.

Run from the repository root with Pillow, NumPy and fontTools installed.
The press readings and the traffic legend correspond to the physical controls.
"""
from io import BytesIO
from math import cos, pi, sin
from pathlib import Path

import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont


def print_fittings():
    face=TTFont("assets/font-1.woff")
    face.flavor=None
    font_bytes=BytesIO()
    face.save(font_bytes)
    scale=2
    def font(size):
        return ImageFont.truetype(BytesIO(font_bytes.getvalue()),size*scale)

    rng=np.random.default_rng(4631)
    y,x=np.mgrid[:512*scale,:512*scale]/scale
    grain=rng.normal(0,2.4,x.shape)
    tarnish=4*np.sin(.022*x+.045*y)+1.2*np.cos(.66*x+.13*y)
    pigment=np.array([196,188,162])+grain[:,:,None]+tarnish[:,:,None]
    # The retaining ring leaves soot around the outer edge.
    wear=np.clip((np.hypot(y-128,x-128)-108)/19,0,1)
    pigment-=wear[:,:,None]*np.array([23,32,37])
    plates=(y>=256)|(x>=256)
    brush=2.1*np.cos(.91*y)+1.2*np.sin(.51*y)
    pigment[plates]=np.array([69,70,61])+(brush+tarnish+grain)[plates,None]
    image=Image.fromarray(np.uint8(np.clip(pigment,0,255)))
    draw=ImageDraw.Draw(image)
    dark=(46,49,41)
    def at(*coords):
        return tuple(round(t*scale) for t in coords)
    def point(angle,r):
        return at(128+r*sin(angle),128-r*cos(angle))
    for tick in range(37):
        a=pi*(-.75+1.5*tick/36)
        draw.line((point(a,99 if tick%2 else 92),point(a,110)),fill=dark,width=2 if tick%2 else 4)
        if tick%6==0:
            draw.text(point(a,80),str(tick//2),font=font(16),anchor="mm",fill=dark)
    draw.text(at(128,88),"LANTERN",font=font(13),anchor="mm",fill=dark)
    draw.text(at(128,155),"RUNNER",font=font(12),anchor="mm",fill=dark)
    draw.text(at(128,172),"mm",font=font(14),anchor="mm",fill=dark)
    draw.arc(at(13,13,243,243),132,140,fill=(138,63,49),width=6)
    ink=(82,101,78)
    draw.ellipse(at(103,190,131,218),outline=ink,width=2)
    draw.line((at(104,201),at(130,201)),fill=ink,width=1)
    draw.text(at(117,197),"CAL",font=font(7),anchor="mm",fill=ink)
    draw.text(at(117,207),"R–17",font=font(8),anchor="mm",fill=ink)
    draw.text(at(150,207),"SN 44793",font=font(7),anchor="mm",fill=dark)
    def plate(box,text,size):
        l,t,r,b=box
        draw.rounded_rectangle(at(l+2,t+2,r-3,b-3),3*scale,outline=(138,125,97),width=2*scale)
        draw.text(at((l+r)//2,(t+b)//2),text,font=font(size),anchor="mm",fill=(212,203,170))
    for i,title in enumerate(["BELL","TWO","THREE","FOUR","VIS. A","VIS. B"]):
        plate((256,i*30,512,(i+1)*30),title,26)
    plate((0,256,512,313),"COLLAR   /   FLIGHT RETURNS",27)
    plate((0,313,512,371),"HOIST   •   VOICE EXCHANGE",26)
    plate((0,371,512,426),"M. BELL   /   BENCH No 4",25)
    image.save(Path("assets/art/lantern-instruments.webp"),quality=95,method=6)


if __name__=="__main__":
    print_fittings()
