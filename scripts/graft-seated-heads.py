"""usage: uv run --no-project --with pillow --with numpy python scripts/graft-seated-heads.py OLD_SEATED_DIR
The top band of every figure's texture holds the face and hair. This puts the standing
pair's band over the seated bodies, to go with the heads from graft-seated-heads.mjs."""
import sys
from pathlib import Path
from PIL import Image
art=Path(__file__).resolve().parents[1]/'assets/art';old=Path(sys.argv[1])
for body,head in (('seated-rook','motor-rook-17'),('seated-kade','motor-kade-19')):
 im=Image.open(old/(body+'-1.webp')).convert('RGB')
 im.paste(Image.open(art/(head+'.webp')).convert('RGB').crop((0,0,im.width,622)),(0,0))
 im.save(art/(body+'-2.webp'),quality=90,method=6)
