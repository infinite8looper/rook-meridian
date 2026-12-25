"""Joins the lighting pass into one sheet: sheet.py set.json pass-folder out.webp"""
import json,sys
import numpy as np
from PIL import Image
data=json.load(open(sys.argv[1]));folder,out=sys.argv[2:4];wet=data['wet'];sx,sy=wet['span']
# The officer's scene has a sheet of deck views alone.
views=[wet['at'][n] for n in data['views']];apron='witness' not in data['views']
sheet=np.zeros((max(y+h for _,y,_,h in views),2048,3),np.uint8) if apron else np.asarray(Image.open(folder+'/bake.png').convert('RGB')).copy()
for name,view in data['views'].items():
    x,y,W,H=wet['at'][name]
    im=Image.open(folder+'/floor-'+name+'.png').convert('RGB');full=im.height;top=(sy-view['top'])/(2*sy)*full
    part=im.resize((W-3,H-3),Image.LANCZOS,box=(0,top,im.width,full))
    sheet[y:y+H,x:x+W]=np.pad(np.asarray(part),((1,2),(1,2),(0,0)),'edge')
# The game's deck material tints the floor views and lower steps; undo it here.
level=np.ones(sheet.shape);tint=np.array([.985,.925,.945]);level[:None if apron else wet['tall']]=1/tint
for f in [] if apron else data['survey']:
    if f['part']!='set':
        u,v=(np.array(f['uv'])*2048).T;level[int(v.min())-1:int(v.max())+2,int(u.min())-1:int(u.max())+2]=1/tint
sheet=np.clip(sheet*level+.5,0,255).astype(np.uint8)
Image.fromarray(sheet).save(out,quality=88,method=6)
