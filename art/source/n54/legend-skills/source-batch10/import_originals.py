from pathlib import Path
from PIL import Image
import json,shutil,numpy as np
O=Path(__file__).resolve().parent;g=json.loads((O/'generated-paths.json').read_text('utf8'))
(O/'raw').mkdir(exist_ok=True);(O/'history').mkdir(exist_ok=True)
for k,p in g.items():
 dest=(O/'history'/'mage-icelance-trail-first-rejected.png') if k.startswith('rejected') else O/'raw'/f'{k}.png';shutil.copyfile(p,dest)
 if k.startswith('rejected'):continue
 im=Image.open(p).convert('RGBA');print(k,im.size)
 for i in range(4):
  a=np.array(im.crop((i%2*627,i//2*627,(i%2+1)*627,(i//2+1)*627)));m=a[:,:,3]>=128;b=Image.fromarray(m.astype('uint8')*255).getbbox();print(i,b,'edge',int(m[0].sum()+m[-1].sum()+m[:,0].sum()+m[:,-1].sum()))
  if k.endswith('flight'):
   axis=[346,346,322,321][i];test=(a[:,:,3]>=192);test[:axis-5]=False;test[axis+6:]=False;ys,xs=np.where(test);xr=int(xs.max());yy=int(np.median(ys[xs>=xr-2]));print('tip',xr,yy)
