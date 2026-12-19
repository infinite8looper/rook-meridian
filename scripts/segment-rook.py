"""Offline measurements of cast paintings. No game assets are overwritten."""
import hashlib
import json
from pathlib import Path
import sys

import cv2
import mediapipe as mp
import numpy as np
import onnxruntime as ort

vision = mp.tasks.vision
HASHES = {
    'vision_encoder.onnx':'9f8433273a6750b587779baa0cf5508111001bf7e7acfcf585d370139fd366d0',
    'prompt_encoder_mask_decoder.onnx':'f4514391764fbd56e08e119060d874ecd7d52994bfb1968af159e12d4943b5bb',
    'face_landmarker.task':'64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff',
    'hand_landmarker.task':'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1',
    'pose_landmarker_full.task':'5134a3aad27a58b93da0088d431f366da362b44e3ccfbe3462b3827a839011b1',
    'selfie.tflite':'c6748b1253a99067ef71f7e26ca71096cd449baefa8f101900ea23016507e0e0'
}


def checked(path, digest):
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f'Unexpected input {path}')
    return str(path)


def image(rgb):
    return mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(rgb))


def paths(binary):
    contours, _ = cv2.findContours(binary.astype('uint8'),cv2.RETR_LIST,cv2.CHAIN_APPROX_SIMPLE)
    return [cv2.approxPolyDP(p,.55,True).reshape(-1,2).tolist() for p in contours if cv2.contourArea(p)>12]


class Segment:
    def __init__(self, files):
        opt=ort.SessionOptions()
        opt.intra_op_num_threads=4
        self.encoder,self.decoder=[ort.InferenceSession(files[name+'.onnx'],opt,providers=['CPUExecutionProvider'])
            for name in ['vision_encoder','prompt_encoder_mask_decoder']]

    def __call__(self, rgb, prior, studio=False):
        # Pick interior points for the component, including both feet.
        h,w=prior.shape
        k=1024/max(h,w)
        u,v=round(w*k),round(h*k)
        x=np.zeros((1024,1024,3),np.float32)
        x[:v,:u]=(cv2.resize(rgb,(u,v))/255.-[.485,.456,.406])/[.229,.224,.225]
        emb,pos=self.encoder.run(None,{'pixel_values':x.transpose(2,0,1)[None]})
        dist=cv2.distanceTransform(prior.astype('uint8'),cv2.DIST_L2,5)
        prompts=[]
        for band in np.array_split(np.arange(h),6):
            for zone in np.array_split(np.arange(w),2):
                q=dist[band[0]:band[-1]+1,zone[0]:zone[-1]+1]
                _,peak,_,(a,b)=cv2.minMaxLoc(q)
                if peak>min(h,w)*.035:
                    prompts.append([(zone[0]+a+.5)*u/w,(band[0]+b+.5)*v/h])
        if not prompts:
            raise ValueError('No reliable foreground seeds')
        _,masks=self.decoder.run(None,{'input_points':np.array([[prompts]],np.float32),
            'input_labels':np.ones((1,1,len(prompts)),np.int64),
            'image_embeddings':emb,'image_positional_embeddings':pos})
        masks=[cv2.resize(cv2.resize(m,(1024,1024))[:v,:u],(w,h))>0 for m in masks[0,0]]
        mask=max(masks,key=lambda m:(m & prior).sum()/max(1,(m | prior).sum()))
        # Snap only the uncertain boundary to native RGB edges. Definite
        # classes stay fixed and nothing is painted into the source image.
        size=2*max(3,round(h*.014))+1
        kernel=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(size,size))
        state=np.where(mask,cv2.GC_PR_FGD,cv2.GC_PR_BGD).astype('uint8')
        state[cv2.erode(mask.astype('uint8'),kernel)>0]=cv2.GC_FGD
        state[cv2.dilate(mask.astype('uint8'),kernel)==0]=cv2.GC_BGD
        # The portrait encoder can select the face alone. Rescue connected
        # clothing and hair that are clearly distinct from the studio paper.
        r,g,b=rgb.astype(np.int16).transpose(2,0,1)
        native=(r-b>11)|(g<82)|(g>137)|(b<79)
        if studio:
            # Adapt to light or dark photo paper. Compare with the
            # side strips on this sheet instead of Rook's gray card.
            bg=np.concatenate((rgb[:,:4],rgb[:,-4:]),axis=1)
            paper=np.median(bg,axis=1)
            paper=cv2.blur(paper,(1,35))
            diff=np.linalg.norm(rgb.astype(float)-paper[:,None,:],axis=2)
            native=(diff>29)&(prior|mask)
            # An isolated jacket can win even when the pose includes
            # the feet. Re-seed from the independent person classifier.
            occupied=np.flatnonzero(mask.any(axis=1))
            if mask.mean()>.83 or (h>1.55*w and (not occupied.size or np.ptp(occupied)<.94*h or occupied[-1]<.953*h)):
                mask=prior|(diff>40)
                native=(diff>29)&mask
                state=np.where(mask,cv2.GC_PR_FGD,cv2.GC_PR_BGD).astype('uint8')
                state[cv2.erode(mask.astype('uint8'),kernel)>0]=cv2.GC_FGD
                state[cv2.dilate(mask.astype('uint8'),kernel)==0]=cv2.GC_BGD
            state[(diff<9)&~prior]=cv2.GC_BGD
            if h>1.55*w:
                # Dark trousers and boots can be missed when the apron
                # and sleeves form stronger disconnected components.
                native |= diff>53
        _,cc,stats,_=cv2.connectedComponentsWithStats(native.astype('uint8'))
        keep=[i for i in range(1,len(stats)) if stats[i,4]>100 and (mask[cc==i]).sum()>stats[i,4]*.2]
        support=np.isin(cc,keep).astype('uint8')
        state[support>0]=cv2.GC_PR_FGD
        state[cv2.erode(support,np.ones((5,5),np.uint8))>0]=cv2.GC_FGD
        cv2.setRNGSeed(42)
        cv2.grabCut(rgb,state,None,None,None,3,cv2.GC_INIT_WITH_MASK)
        return (state&1)>0


def hand_points(hand,rgb,box):
    a,b,c,d=box
    h,w=rgb.shape[:2]
    length=int(max(c-a,d-b)*1.75)
    u=max(0,min(w-length,(a+c-length)//2))
    v=max(0,min(h-length,(b+d-length)//2))
    crop=rgb[v:v+length,u:u+length]
    readings=[]
    for r in [0,2]:
        scaled=cv2.resize(np.rot90(crop,r),(384,384),interpolation=cv2.INTER_CUBIC)
        result=hand.detect(image(scaled)).hand_landmarks
        if result:
            xy=np.array([[p.x,p.y] for p in result[0]])
            readings.append(([u,v]+(1-xy if r else xy)*length))
    if len(readings)!=2:
        return []
    diff=np.linalg.norm(readings[0]-readings[1],axis=1)
    pts=np.mean(readings,axis=0)
    return [[round(float(x),2),round(float(y),2)] if delta<length*.044 and
            a-3<=x<c+3 and b-8<=y<d+3 else None for (x,y),delta in zip(pts,diff)]


def cheek_edges(rgb):
    # The automatic foreground includes the hair. Search only the two
    # observed skin boundaries of Rook's front portrait, below the ears
    # and above the open collar. Recalibrate these windows on a new sheet.
    red=cv2.cvtColor(rgb,cv2.COLOR_RGB2Lab)[:,:,1]
    colour=cv2.GaussianBlur(red.astype(float),(5,5),1.3)
    rows=[]
    for y in range(257,336,5):
        row=colour[y]
        left=max(range(189,202),key=lambda i:row[i+2]-row[i-2])
        right=max(range(364,379),key=lambda i:row[i-2]-row[i+2])
        if min(row[left+2]-row[left-2],row[right-2]-row[right+2])<3:
            raise ValueError(f'Check skin boundary on row {y}')
        rows.append([y,left,right])
    return rows


def process(art, models):
    meta=json.loads((art/'reference.json').read_text())
    regions=art/'hand-regions.json'
    zones=json.loads(regions.read_text()) if regions.exists() else {}
    files={key:checked(models/key,value) for key,value in HASHES.items()}

    def base(name):
        return mp.tasks.BaseOptions(model_asset_path=files[name],delegate=mp.tasks.BaseOptions.Delegate.CPU)

    sam=Segment(files)
    sg=vision.ImageSegmenter.create_from_options(vision.ImageSegmenterOptions(
        base_options=base('selfie.tflite'),output_category_mask=True))
    pose=vision.PoseLandmarker.create_from_options(vision.PoseLandmarkerOptions(
        base_options=base('pose_landmarker_full.task'),min_pose_detection_confidence=.3))
    face=vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
        base_options=base('face_landmarker.task'),min_face_detection_confidence=.35,min_face_presence_confidence=.35))
    hand=vision.HandLandmarker.create_from_options(vision.HandLandmarkerOptions(
        base_options=base('hand_landmarker.task'),min_hand_detection_confidence=.25,min_hand_presence_confidence=.4))
    result={}
    for kind,cells in meta['rects'].items():
        sheet=cv2.cvtColor(cv2.imread(checked(art/(kind+'.png'),meta['hashes'][kind])),cv2.COLOR_BGR2RGB)
        for num,cell in enumerate(cells,1):
            key=kind+'-'+str(num)
            x,y,w,h=cell
            src=sheet[y:y+h,x:x+w].copy()
            img=image(src)
            prediction=sg.segment(img)
            prior=prediction.category_mask.numpy_view().reshape(h,w)!=0
            mask=sam(src,prior,meta['role']!='rook')
            row={'cell':cell,'contours':paths(mask)}
            if key=='face-1' and meta['role']=='rook':
                row['cheek']=cheek_edges(src)
            if kind=='face':
                faces=face.detect(img).face_landmarks
                row['face']=[[round(p.x*w,2),round(p.y*h,2)] for p in faces[0]] if faces else []
            else:
                detection=pose.detect(img).pose_landmarks
                row['body']=[[round(p.x*w,2),round(p.y*h,2),round(p.visibility,3)] for p in detection[0]] if detection else []
                boxes=zones.get(key+'.png')
                if boxes is None:
                    boxes={}
                    for side,index in [('left',15),('right',16)]:
                        if not detection or detection[0][index].visibility<.45:
                            continue
                        p=detection[0][index]
                        box=(p.x*w-.05*h,p.y*h-.03*h,p.x*w+.05*h,p.y*h+.12*h)
                        boxes[side]=list(map(round,box))
                row['hands']={side:hand_points(hand,src,box) for side,box in boxes.items()}
            print(key,mask.sum(),len(row['contours']),[sum(bool(p) for p in l) for l in row.get('hands',{}).values()])
            result[key]=row
    return {'sources':meta['hashes'],'models':HASHES,'views':result}


if __name__=='__main__':
    art,models,out=map(Path,sys.argv[1:])
    with out.open('x') as f:
        json.dump(process(art,models),f,separators=(',',':'))
        f.write('\n')
