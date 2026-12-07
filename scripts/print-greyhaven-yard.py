"""Extend the set material behind Senet for parallax during the service-door shot."""
from pathlib import Path
import numpy as np
from PIL import Image

art = Path(__file__).resolve().parents[1] / 'assets/art'
source = Image.open(art / 'tobin-back-door.webp').convert('RGB')
w, h = source.size
y, x = np.mgrid[:h, :w]
# Coordinates on the scaled composition survey. The silhouette is padded
# to remove even the detached hairs from scenery seen when the actress turns.
sx, sy = x * 1050 / w, y * 591 / h
edge = np.interp(sy, [0,28,67,103,151,205,239,262,293,320,367,425,480,533,590],
                      [538,557,577,587,591,589,582,568,579,593,611,635,643,640,627])
def mirror(value, span):
    return span - np.abs(np.mod(value, 2*span) - span)

# Extend three structural bays in their own directions. The shadowed jamb
# continues up the facade, and rows of stone keep their height on the walk.
wall_x = 604 + mirror(sx-598, 38)
stone_x = 732 + mirror(sx-630, 84)
glass_x = 281 + mirror(sx-281, 49)
sample_x = np.where(sx < 440, glass_x, np.where(sy>450,stone_x,wall_x))
sample_y = np.where(sx<440, sy, np.where(sy>450,sy,np.where(sy>207,162+mirror(sy-207,38),sy)))
# A short feather is wholly outside the painted performer. The visible
# architecture, rain, and reflected light keep their source pixels.
alpha = np.clip((edge+7-sx)/7,0,1)[...,None]
pix = np.asarray(source)
fill = pix[np.clip((sample_y*h/591).astype(int),0,h-1),np.clip((sample_x*w/1050).astype(int),0,w-1)]
out = Image.fromarray(np.rint(fill*alpha+pix*(1-alpha)).astype('uint8'))
out.save(art / 'greyhaven-service-yard.webp',quality=96,method=6)
