"""usage: story_export.py WHO FACE"""
import export as E,sys,pickle
who,face=sys.argv[1:3];M=pickle.load(open(who+'-mesh.pkl','rb'));W=E.REPO+'assets/'
E.export(who,M,W+f'cast/{who}-1.bin',f'art/story-{who}-1.webp',face=face)
im=E.cv2.imread(who+'-tex.png');E.cv2.imwrite(W+f'art/story-{who}-1.webp',im,[E.cv2.IMWRITE_WEBP_QUALITY,88])
