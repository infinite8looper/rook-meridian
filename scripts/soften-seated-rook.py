"""usage: uv run --no-project --with pillow --with numpy python scripts/soften-seated-rook.py
Daylight shows every strand and crease in the seated Rook atlas. This writes the pub's quieter copy."""
from pathlib import Path
import numpy as np
from PIL import Image,ImageFilter
art=Path(__file__).resolve().parents[1]/'assets/art';im=Image.open(art/'seated-rook-2.webp').convert('RGB')
a=np.asarray(im,float);soft=np.asarray(im.filter(ImageFilter.GaussianBlur(1)),float);keep=np.ones(a.shape[:2])
keep[:620,1024:]=.42;keep[660:1510,1024:]=.62;keep[1230:,:1024]=.55
mask=np.asarray(Image.fromarray((keep*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(4)),float)[:,:,None]/255
hair=np.zeros(a.shape[:2]+(1,));hair[:620,1024:]=.5
Image.fromarray(np.clip(128+((a*(1-hair)+soft*hair)-128)*mask,0,255).round().astype(np.uint8)).save(art/'pub-rook-2.webp',quality=82,method=6)
