"""Cuts the texture crops the lighting pass reads: crops.py out-folder (from the repository root)"""
import sys
from PIL import Image
out=sys.argv[1];m=Image.open('docs/reference/service-stairs/materials.png').convert('RGB')
for name,x,y in [('tread',4,4),('yellow',634,4),('red',4,634),('concrete',634,634)]:m.crop((x,y,x+616,y+616)).save(f'{out}/{name}.png')
h=Image.open('assets/art/hearth-motor-pool-metals.webp').convert('RGB');q=h.width//2
for name,k in [('galv',6),('brushed',q+6)]:h.crop((k,k,k+q-12,k+q-12)).save(f'{out}/{name}.png')
Image.open('assets/art/ashby-lift-doors.webp').convert('RGB').save(out+'/lift.png')
