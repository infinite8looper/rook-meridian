import sys,numpy as np,mediapipe as mp,cv2,os
from mediapipe.tasks import python as T
from mediapipe.tasks.python import vision as V
M=os.path.expanduser('~/Library/Caches/Rook Meridian/shoulder/models/')
def detector():
    return V.FaceLandmarker.create_from_options(V.FaceLandmarkerOptions(base_options=T.BaseOptions(model_asset_path=M+'face_landmarker.task'),num_faces=1,min_face_detection_confidence=.2,min_face_presence_confidence=.2))
def detect(d,img):
    h,w=img.shape[:2];r=d.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=np.ascontiguousarray(img)))
    return np.array([[q.x*w,q.y*h,q.z*w] for q in r.face_landmarks[0]]) if r.face_landmarks else None
if __name__=='__main__':
    d=detector();im=cv2.cvtColor(cv2.imread(sys.argv[1]),cv2.COLOR_BGR2RGB);h,w=im.shape[:2];a=[]
    for i in range(6):
        x,y=i%3*w//3,i//3*h//2;c=im[y:y+h//2,x:x+w//3];r=detect(d,c);print(i,c.shape,None if r is None else r[[1,152,10,33,263]].round(1).tolist());a.append(np.full((478,3),np.nan) if r is None else r)
    np.save(sys.argv[2],np.array(a))
