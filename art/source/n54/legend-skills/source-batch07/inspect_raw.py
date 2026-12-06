from pathlib import Path
from PIL import Image
import numpy as np,json,shutil
O=Path(__file__).resolve().parent
g=json.loads((O/'generated-paths.json').read_text('utf8'))
(O/'raw').mkdir(exist_ok=True)
for k,p in g.items():
 shutil.copyfile(p,O/'raw'/f'{k}.png');im=Image.open(p).convert('RGBA');w,h=im.size;out=[]
 for i in range(4):
  rect=[i%2*(w//2),i//2*(h//2),(i%2+1)*(w//2),(i//2+1)*(h//2)];a=np.array(im.crop(rect));aa=a[:,:,3];b=Image.fromarray(aa).point(lambda v:255 if v>=128 else 0).getbbox();out.append({'phase':i,'opaqueBounds':b,'edgeOpaque':int((aa[0,:]>=128).sum()+(aa[-1,:]>=128).sum()+(aa[:,0]>=128).sum()+(aa[:,-1]>=128).sum()),'centreAlpha':int(aa[h//4,w//4])})
 print(k,im.size,out)
