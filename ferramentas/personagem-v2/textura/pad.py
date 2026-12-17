import numpy as np,cv2,sys
from PIL import Image
from base import cobertura
from scipy import ndimage
UV=np.load(sys.argv[1]+'/UV.npy');T=np.load(sys.argv[1]+'/T.npy');ent,sai=sys.argv[2],sys.argv[3]
tex=np.asarray(Image.open(ent).convert('RGB'));TH,TW=tex.shape[:2]
cov=cobertura(UV,T,TW,TH)
core=cv2.erode(cov,np.ones((3,3),np.uint8),iterations=2)  # a borda da ilha costuma ter mistura com o fundo cinza
print('cobertura',cov.mean().round(3))
_,ind=ndimage.distance_transform_edt(core==0,return_indices=True)
out=tex[ind[0],ind[1]]
keep=core>0;out[keep]=tex[keep]
Image.fromarray(out).save(sai);np.save(sys.argv[1]+'/cov.npy',cov)
