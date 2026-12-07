"""Fit Senet's photographed field uniform to its front, back, sleeve and trim UVs."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import distance_transform_edt, map_coordinates

art = Path(__file__).resolve().parents[1]/"assets"/"art"
source = Image.open(art/"senet-fieldwork.webp").convert("RGB")
door = Image.open(art/"tobin-back-door.webp").convert("RGB")
portrait = Image.open(Path(__file__).resolve().parent/"art"/"senet-front.webp").convert("RGB")
half = source.width//2
front = source.crop((half,0,2*half,half))
back = source.crop((half,half,2*half,2*half))
# Power-of-two pages also give the WebGL 1 renderer a complete mip chain.
size = 1024
atlas = Image.new("RGB",(2*size,2*size))
u = np.linspace(0,1,size)[None,:]
v = np.linspace(0,1,size)[:,None]


def sample(photo,x,y):
    pixels = np.asarray(photo, dtype=float)
    xx, yy = np.broadcast_arrays(x,y)
    return np.stack([map_coordinates(pixels[:,:,i],[yy,xx],order=1,mode="nearest")
                     for i in range(3)],axis=2)

def mask_studio(photo):
    # Extend the closest edge of the costume into the neutral backing. The
    # trilinear filter can then graze a rolled seam without producing grey.
    pixels=np.asarray(photo,dtype=int)
    studio=(pixels[:,:,0]-pixels[:,:,2]<20)&(pixels[:,:,0]>57)
    nearest=distance_transform_edt(studio,return_distances=False,return_indices=True)
    return Image.fromarray(pixels[nearest[0],nearest[1]].astype('uint8'))

front,back=mask_studio(front),mask_studio(back)

def print_photo(pixels):
    tile = Image.fromarray(np.uint8(np.clip(pixels,0,255)))
    # Lift the broad studio shadows, keeping the garment's worn edges, nap and folds.
    low = np.asarray(tile.filter(ImageFilter.GaussianBlur(34)),dtype=float)
    return Image.fromarray(np.uint8(np.clip(pixels+.20*([151,108,63]-low),0,255)))


def torso(photo,back_view):
    # The leather, flap and belt are fitted separately over the torso. Under them,
    # continue the shirt with adjacent dyed canvas from the same photographed panel.
    mask = Image.new("L",photo.size)
    draw = ImageDraw.Draw(mask)
    if back_view:
        draw.line([(211,68),(274,176),(335,274),(394,395)],fill=255,width=60)
        draw.line([(411,68),(350,175),(287,274),(218,395)],fill=255,width=60)
        draw.rectangle((177,346,441,396),fill=255)
        draw.rectangle((272,183,349,241),fill=255)
        height = [65,90,134,185,250,317,371,439,518,559,575]
        width = [49,109,128,124,111,111,110,135,148,105,58]
    else:
        draw.polygon([(177,54),(449,54),(446,120),(384,129),(340,145),(314,169),
                      (280,143),(241,126),(180,126)],fill=255)
        draw.line([(210,64),(222,130),(210,232),(196,341)],fill=255,width=50)
        draw.line([(413,61),(403,133),(423,236),(438,339)],fill=255,width=55)
        draw.line([(212,262),(276,363)],fill=255,width=32)
        draw.line([(419,266),(364,358)],fill=255,width=37)
        draw.rectangle((177,339,447,389),fill=255)
        draw.rectangle((364,319,462,451),fill=255)
        draw.polygon([(336,170),(398,164),(407,272),(374,287),(337,268)],fill=255)
        height = [82,102,142,189,251,319,371,438,503,547,568]
        width = [53,110,123,125,115,110,110,135,150,112,56]
    y = np.interp(v[:,0], [0,.065,.16,.25,.39,.53,.65,.77,.87,.95,1],height)[:,None]
    x = 313+(2*u-1)*np.interp(y[:,0],height,width)[:,None]
    image = sample(photo,x,y)
    # Clean centre-side cloth above the belt supplies small hidden strips. Vary
    # the source continuously, so there is no stretched colour at the boundary.
    px = 212+np.abs((x*.97+.11*y)%152-76)
    py = 421+np.abs((y+.14*x)%142-71)
    replacement = sample(photo,px,py)
    alpha = np.asarray(mask.filter(ImageFilter.GaussianBlur(2.0)),dtype=float)
    blend = map_coordinates(alpha,np.broadcast_arrays(y,x),order=1)/255
    return print_photo(image*(1-blend[:,:,None])+replacement*blend[:,:,None])


def sleeve(photo,back_view):
    # Trace the left sleeve inside its silhouette from shoulder seam to cuff.
    # Interpolate the sloping cuff hem so neither edge collects grey studio pixels.
    if back_view:
        heights=[100,125,165,220,265,305,347,395,443,487,508,534,551]
        left=[166,146,125,97,77,59,43,32,22,19,18,17,17]
        right=[175,178,177,171,154,148,136,122,104,86,79,73,68]
    else:
        heights=[97,128,166,213,258,288,330,372,419,467,497,517,542]
        left=[168,143,122,98,77,64,50,40,30,24,23,21,19]
        right=[178,179,176,171,164,157,147,133,114,96,85,82,76]
    y = np.interp(v[:,0],np.linspace(0,1,len(heights)),heights)[:,None]
    a,b = [np.interp(y[:,0],heights,q)[:,None] for q in (left,right)]
    # Mirror the opposite side of the cut at the two seams. Keep samples inside.
    x = a+(b-a)*(.045+.91*u)
    fall = np.clip((v-.86)/.14,0,1)
    return print_photo(sample(photo,x,y+fall*(u-.5)*9))


atlas.paste(torso(front,False),(0,0))
atlas.paste(torso(back,True),(size,0))
forearms = [np.asarray(sleeve(photo,back_view),float)
            for photo,back_view in ((front,False),(back,True))]
door_folds = door.filter(ImageFilter.GaussianBlur(2.1))
twill = Image.open(art/"deck-twill.webp").convert("L")
yarn = np.asarray(twill,dtype=float)-np.asarray(twill.filter(ImageFilter.GaussianBlur(3)),dtype=float)
# Patches wholly inside the ochre sleeve. Preserve the rain marks and worn
# dye at their original scale, without burning the painted folds into the arm.
def surface_grain(box):
    swatch=door.crop(box).convert("L")
    return np.asarray(swatch,dtype=float)-np.asarray(swatch.filter(ImageFilter.GaussianBlur(3.4)),dtype=float)

shoulder_grain=surface_grain((776,600,846,713))
elbow_grain=surface_grain((713,694,792,790))
sleeve_atlas=Image.new("RGB",(2048,2048))
for i,photo in enumerate(forearms):
    # Both sides of the deltoid meet in the middle of the uninterrupted sleeve
    # in the doorway painting. Unwrap it across the seam, then return to the
    # long wardrobe sleeve below the bicep. Keep the real gathers at the elbow.
    t=np.clip(v/.565,0,1)
    h=np.interp(t[:,0],[0,.11,.28,.52,.74,1],[541,570,636,716,789,861])[:,None]
    mid=np.interp(t[:,0],[0,.2,.6,1],[810,792,761,740])[:,None]
    outer=np.interp(t[:,0],[0,.2,.6,1],[22,46,63,53])[:,None]
    x=mid+(1 if i==0 else -1)*outer*np.sin(np.pi*u)
    # The perspective view contains only a few dozen pixels across the cap.
    # Keep its folds at cloth scale. Sampling its highlights as individual
    # threads stretched them along the arm.
    paint_photo=print_photo(sample(door_folds,x,h-7*np.sin(np.pi*u)))
    paint=np.asarray(paint_photo,float)
    broad=np.asarray(paint_photo.filter(ImageFilter.GaussianBlur(44)),float)
    # Remove the deep cast shadow under the painted bent elbow. The elbow and
    # forearm in the game are different joints sharing this single canvas sleeve.
    lift=.30+.48*np.clip((v-.28)/.22,0,1)
    paint=paint+lift[:,:,None]*([142,97,53]-broad)
    paint=np.clip(paint,0,255)
    inside=np.clip((u-.52)/.47,0,1)
    wrist=np.clip((v-.506)/.112,0,1)
    original=1-(1-inside)*(1-wrist)
    # On the two sewn edges the front and back cuts share a narrow strip.
    shared=np.clip((.11-np.minimum(u,1-u))/.11,0,1)[:,:,None]
    base=photo*(1-shared)+(forearms[0]+forearms[1])*.5*shared
    result=paint*(1-original[:,:,None])+base*original[:,:,None]
    # Lay a continuous twill around the circumference with the grain running
    # down the arm. The two atlas halves run in opposite angular directions.
    # Two full fabric repeats meet at both seams and filter with the folds.
    around = u if i==0 else 2-u
    warp = 4*np.sin(2*np.pi*around+13*v)
    weft = 6*np.sin(np.pi*around)*np.sin(10*v)
    coords=np.broadcast_arrays(2*twill.height*v+weft,twill.width*around+warp)
    thread=map_coordinates(yarn,coords,order=1,mode="grid-wrap")
    result*=1+.014*thread[:,:,None]
    grain=np.zeros(result.shape[:2])
    for weight,swatch,repeats,offset in [(.70,shoulder_grain,4,0),(.46,elbow_grain,3,37)]:
        # An integer number of reflected swatches around the sleeve leaves its
        # two sewn sides continuous. Offset the grain tracks along the bias.
        gx=around*repeats*swatch.shape[1]+offset+8*np.sin(13*v+np.pi*around)
        gy=650*v+offset+14*np.sin(2*np.pi*around+v)
        grain+=weight*map_coordinates(swatch,np.broadcast_arrays(gy,gx),order=1,mode="reflect")
    result+=grain[:,:,None]
    dyed=Image.fromarray(np.uint8(np.clip(result,0,255)))
    tile=dyed.resize((size//2,size),Image.Resampling.LANCZOS)
    atlas.paste(tile,(i*size//2,size))
    # A half sleeve is about 18 cm around and 65 cm long. Lay the individual
    # threads in garment coordinates, continuous along both cut-piece edges.
    # In a 2/1 twill the warp floats over two picks before passing under one.
    cloth=np.asarray(dyed.resize((1024,2048),Image.Resampling.BICUBIC),dtype=float)
    y,x=np.mgrid[:2048,:1024]
    circ=(x+.5)/1024 if i==0 else 2-(x+.5)/1024
    down=(y+.5)/2048
    warp=225*circ+.42*np.sin(22*down+2*np.pi*circ)+.16*np.sin(71*down)
    pick=808*down+.24*np.sin(4*np.pi*circ+19*down)
    over=((np.floor(warp)+np.floor(pick))%3)!=0
    # Rounded yarn crowns catch a narrow highlight. A dark interstice stays
    # at each crossing even where a neighbouring thread comes to the surface.
    ridge=np.where(over,np.sin(np.pi*(warp%1)),np.sin(np.pi*(pick%1)))
    loft=.96+.095*(ridge-.50)+.012*np.cos(2*np.pi*(pick/17+warp/13))
    sleeve_atlas.paste(Image.fromarray(np.uint8(np.clip(cloth*loft[:,:,None],0,255))),(1024*i,0))
sleeve_atlas.save(art/"senet-sleeve-twill.webp",quality=96,method=6)

# The fourth quarter stores independent regions for the fittings applied over
# the shirt. Keep gutters so smaller mip levels cannot sample a neighboring trim.
trim = Image.new("RGB",(size,size),(104,76,48))
def patch(box,photo,quad,material=None):
    target = tuple(round(q*size) for q in box)
    w,h=target[2]-target[0],target[3]-target[1]
    tile=photo.transform((w,h),Image.Transform.QUAD,[v for p in quad for v in p],Image.Resampling.BICUBIC)
    if material:
        # A few centimetres of the portrait cover the entire unrolled trim.
        # Retain its weathering at low contrast and give the canvas the same
        # thread spacing as the sleeves; the edge stitching is on the mesh.
        pixels=np.asarray(tile,dtype=float)
        body=np.asarray(tile.filter(ImageFilter.GaussianBlur(12)),dtype=float)
        if material=="canvas":
            y,x=np.mgrid[:h,:w]
            fibre=map_coordinates(yarn,[y*.85,x*.85],order=1,mode="grid-wrap")
            rgb=[140,99,57]+.35*(body-np.median(body,axis=(0,1)))+.20*(pixels-body)+.72*fibre[:,:,None]
        else:
            rgb=[79,62,48]+.5*(body-np.median(body,axis=(0,1)))+.48*(pixels-body)
        tile=Image.fromarray(np.clip(rgb,0,255).astype('uint8'))
    trim.paste(tile,target[:2])

# The close portrait resolves the abraded grain and stitch holes between
# the shoulder keeper and the reinforced harness edge. Exclude the buckle
# from the swatch because its crossbars move with the actual 3D strap.
patch((.01,.01,.23,.99),portrait,[(249,1055),(238,1101),(333,1081),(329,1025)],"leather")
patch((.25,.01,.49,.31),front,[(341,177),(344,265),(394,274),(393,174)])  # chest pocket
patch((.25,.33,.49,.50),front,[(341,178),(344,198),(394,215),(393,177)])  # angular flap
patch((.51,.01,.80,.51),front,[(377,329),(375,437),(437,445),(448,328)])  # belt pouch
patch((.25,.53,.79,.68),portrait,[(494,1090),(381,1186),(444,957),(473,946)],"canvas")  # collar leaf
patch((.51,.71,.99,.98),portrait,[(570,942),(617,1150),(775,1150),(837,945)])  # throat above the open shirt
patch((.82,.01,.98,.66),front,[(302,214),(302,250),(324,249),(324,213)])  # placket
atlas.paste(trim,(size,size))
atlas.save(art/"senet-garment-materials.webp",quality=93,method=6)
