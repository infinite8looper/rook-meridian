import numpy as np,cv2
from scipy import ndimage
def mask(im):
    """Foreground of a figure on seamless gray. im: uint8 RGB."""
    f=cv2.GaussianBlur(im,(0,0),1).astype(np.float32);h,w=f.shape[:2]
    lab=cv2.cvtColor((f/255).astype(np.float32),cv2.COLOR_RGB2LAB)
    # the backdrop varies slowly: fit a quadratic to the side borders and top
    yy,xx=np.mgrid[:h,:w];A=np.stack([np.ones_like(xx),xx/w,yy/h,(xx/w)**2,(yy/h)**2,xx*yy/w/h],-1).astype(np.float32)
    ok=np.zeros((h,w),bool);b=max(3,w//40);ok[:b]=1;ok[:h*2//3,:b]=1;ok[:h*2//3,-b:]=1
    for _ in range(4):
        bg=np.stack([A@np.linalg.lstsq(A[ok],lab[...,k][ok],rcond=None)[0] for k in range(3)],-1);d=np.linalg.norm((lab-bg)*[1,1.6,1.6],axis=-1);ok=(d<4)
        if ok.sum()<500:break
    m=d>5.5
    m=ndimage.binary_opening(m,iterations=1);m=ndimage.binary_closing(m,iterations=3)
    lab_,n=ndimage.label(m)
    if n>1:
        s=ndimage.sum(m,lab_,range(1,n+1));m=lab_==1+np.argmax(s)
    inv,n=ndimage.label(~m);s=ndimage.sum(~m,inv,range(1,n+1))
    edge=set(np.unique(np.r_[inv[0],inv[:,0],inv[:,-1]]))
    for i in range(1,n+1):
        if i not in edge and s[i-1]<0.0015*h*w:m[inv==i]=1
    return m
def panels(path,cols,rows,box=None):
    im=cv2.cvtColor(cv2.imread(path),cv2.COLOR_BGR2RGB);h,w=im.shape[:2]
    return [im[r*h//rows:(r+1)*h//rows,c*w//cols:(c+1)*w//cols] for r in range(rows) for c in range(cols)]
if __name__=='__main__':
    import sys
    for f,c,r in[(sys.argv[1],int(sys.argv[2]),int(sys.argv[3]))]:
        ps=panels(f,c,r);o=[]
        for p in ps:
            m=mask(p);q=p.copy();q[~m]=[255,0,255];o.append(q)
        h=min(x.shape[0] for x in o);w=min(x.shape[1] for x in o);o=[x[:h,:w] for x in o]
        cv2.imwrite('masks.jpg',np.concatenate([np.concatenate(o[i*c:(i+1)*c],1) for i in range(r)],0)[:,:,::-1])
