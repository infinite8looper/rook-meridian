"""Bake UV swatches for Senet's shop door from its original 1672 x 941 painting.

Coordinates are measured in the 680 x 383 composition study. Each quadrangle
covers a single physical surface. The room never draws the entire painting.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

art = Path(__file__).resolve().parents[1] / "assets" / "art"
painting = Image.open(art / "tobin-back-door.webp").convert("RGB")
size = 512
atlas = Image.new("RGB", (size*2, size*2))

def surface(slot, quad):
    # Rectify perspective before UV wrapping. Pillow takes TL, BL, BR, TR.
    sx, sy = painting.width/680, painting.height/383
    points = [(round(x*sx,2), round(y*sy,2)) for x,y in quad]
    tile = painting.transform((size,size),Image.Transform.QUAD,
                              sum(([x,y] for x,y in points),[]),Image.Resampling.BICUBIC)
    if slot==2:
        pixels=np.asarray(tile,dtype=float)
        low=np.asarray(tile.filter(ImageFilter.GaussianBlur(7)),dtype=float)
        stone=np.array([75,79,80])+.48*(pixels-low)+.16*(low-np.median(low,axis=(0,1)))
        tile=Image.fromarray(np.clip(stone,0,255).astype('uint8'))
    atlas.paste(tile,(size*(slot%2),size*(slot//2)))

surface(0, [(642,0),(636,230),(658,230),(671,0)])       # chipped safety paint
surface(1, [(11,261),(12,292),(65,285),(65,257)])      # worn drawer enamel
surface(2, [(459,278),(438,333),(575,330),(515,278)])  # rain-dark paving
surface(3, [(45,125),(45,160),(58,160),(58,125)])      # oxidized brass tube
atlas.save(art / "greyhaven-door-materials.webp", quality=95, method=6)

# Sample the actual overcast above the dock. The distant sky has no ships,
# people, gantries or ground painted onto it. Those have their own geometry.
rng=np.random.default_rng(7116)
width,height=1536,768
haze=np.zeros((height,width))
for nx,ny,strength in [(9,6,.55),(30,11,.26),(73,34,.12),(213,97,.035)]:
    grain=Image.fromarray(rng.integers(0,255,(ny,nx),dtype=np.uint8))
    field=np.asarray(grain.resize((width,height),Image.Resampling.BICUBIC))/255-.5
    haze+=strength*field
sky_patch=np.asarray(painting.crop((1170,7,1222,48)),dtype=float)
base=np.median(sky_patch,axis=(0,1))
sky=base+35*haze[:,:,None]+np.linspace(-13,22,height)[:,None,None]
Image.fromarray(np.clip(sky,0,255).astype('uint8')).save(art/'greyhaven-rain-sky.webp',quality=91)
