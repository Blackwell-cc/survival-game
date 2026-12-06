from pathlib import Path
from PIL import Image
import numpy as np,json,shutil
O=Path(__file__).resolve().parent
(O/'raw').mkdir(exist_ok=True)
for k,p in json.loads((O/'generated-paths.json').read_text('utf8')).items():
 shutil.copyfile(p,O/'raw'/f'{k}.png');im=Image.open(p).convert('RGBA');a=np.array(im);mask=a[:,:,3]>=128;ys,xs=np.where(mask);rgb=a[mask&(np.indices(mask.shape)[0]>ys.max()-(ys.max()-ys.min())*.16)][:,:3];u,c=np.unique(rgb,axis=0,return_counts=True);ii=np.argsort(c)[-8:][::-1];print(k,im.size,'bbox128',Image.fromarray(mask.astype('uint8')*255).getbbox(),'lowFloorRGB',[(u[i].tolist(),int(c[i])) for i in ii]);out=a.copy();out[:,:,3]=np.where(mask,255,0);out[~mask]=0;Image.fromarray(out).save(O/'raw'/f'{k}-alpha128-inspection.png')
