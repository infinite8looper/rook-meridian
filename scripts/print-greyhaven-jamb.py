"""Bake the continuous safety-enamel wrap for the two Greyhaven door jambs.

The 0.54 m perimeter and 2.275 m height are unfolded at about 0.55 mm per
texel. Store the lower and upper courses beside each other on one 2K page.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

art = Path(__file__).resolve().parents[1] / "assets/art"
rng = np.random.default_rng(4116)
width, course = 1024, 1920
gutter = 3
w, h = width - 2*gutter, 2*(course - 2*gutter)

def fluctuations(pitch):
    # Independent scales for knocks in the coating, flake lips and fine pits.
    small = rng.integers(0, 256, (round(h/pitch)+2, round(w/pitch)+2), dtype=np.uint8)
    field = Image.fromarray(small).resize((w, h), Image.Resampling.BICUBIC)
    return (np.asarray(field, dtype=np.float32)-127.5)/127.5

# The four rounded arrises collect wear from crates passing through the door.
distance = np.arange(w)/w*.54
edges = np.minimum.reduce([np.abs(distance-a) for a in [0,.19,.27,.46,.54]])
knocks = (.52*fluctuations(51) + .29*fluctuations(16) + .16*fluctuations(6)
          + .09*fluctuations(2) + .46*np.exp(-edges/.005)[None,:])
roller = fluctuations(9)
pits = rng.normal(0, 1, (h,w)).astype(np.float32)
# Colours sampled on the illustrated orange jamb. Use only the palette:
# the plate, screw heads and their shadows belong to the moving camera.
painting = np.asarray(Image.open(art/"tobin-back-door.webp").convert("RGB"))
patch = painting[20:210,1568:1616].reshape(-1,3).astype(float)
orange = np.median(patch[(patch[:,0]-patch[:,2]>68)&(patch[:,0]>100)],axis=0)
oxide = np.median(patch[(patch[:,0]<64)&(patch[:,0]>25)],axis=0)
coat = np.clip((knocks-.34)*20,0,1)
iron = np.clip((knocks-.39)*23,0,1)
patina = fluctuations(110)*9+roller*5+pits*3
colour = orange+(patina[:,:,None])
colour += (np.array([191,145,83])-colour)*coat[:,:,None]
colour += (oxide+[14,15,15]+(roller*11+pits*6)[:,:,None]-colour)*iron[:,:,None]
panel = Image.fromarray(np.clip(colour,0,255).astype(np.uint8))
# Hairline abrasion runs have a cutting direction and do not cross an arris.
draw = ImageDraw.Draw(panel,"RGBA")
for _ in range(480):
    x,y=int(rng.integers(w)),int(rng.integers(h))
    length=int(rng.integers(5,38))
    draw.line([(x,y),(x+int(rng.integers(-5,6)),y+length)],
              fill=(92,68,45,int(rng.integers(55,140))),width=1)
pixels=np.asarray(panel)
page=Image.new("RGB",(width*2,2048))
for i in range(2):
    # Use the neighboring course in the gutters so bilinear sampling remains
    # continuous at the horizontal join. Wrap the hidden perimeter seam.
    rows=np.clip(np.arange(course)+i*(course-2*gutter)-gutter,0,h-1)
    columns=(np.arange(width)-gutter)%w
    page.paste(Image.fromarray(pixels[rows[:,None],columns]),(i*width,128))
# An independent piece of drilled, burnished steel fits in the top gutter.
y,x=np.mgrid[:128,:128]-63.5
radius=np.hypot(x,y)
grain=rng.normal(0,4,(128,128))
stain=np.asarray(Image.fromarray(rng.integers(0,255,(9,9),dtype=np.uint8)).resize((128,128),Image.Resampling.BICUBIC),dtype=float)/255
lathe=2.3*np.cos(radius*1.7)+1.9*np.sin(radius*1.18+.12*np.sin(x*.18))
metal=np.array([99,91,78])+(grain+lathe)[:,:,None]-stain[:,:,None]*[22,28,32]
steel=Image.fromarray(np.clip(metal,0,255).astype(np.uint8))
scratches=ImageDraw.Draw(steel,"RGBA")
for _ in range(50):
    x0,y0=rng.integers(0,128,2)
    scratches.line([(x0,y0),(x0+int(rng.integers(2,19)),y0-int(rng.integers(1,6)))],
                   fill=(187,173,150,int(rng.integers(50,105))))
page.paste(steel,(0,0))
page.save(art/"greyhaven-jamb-enamel.webp",quality=94,method=6)
