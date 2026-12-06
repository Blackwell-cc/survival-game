from pathlib import Path
from PIL import Image
import json,shutil,numpy as np
O=Path(__file__).resolve().parent;(O/'raw').mkdir(exist_ok=True);(O/'history').mkdir(exist_ok=True);(O/'.scratch').mkdir(exist_ok=True)
for key,p in json.loads((O/'generated-paths.json').read_text('utf8')).items():
 out=O/('history' if 'rejected' in key else 'raw')/f'{key}.raw.png';shutil.copyfile(p,out);im=Image.open(p).convert('RGBA');a=np.array(im);print(key,im.size,'alpha',im.getchannel('A').getextrema(),'corners',[im.getpixel(q)[3] for q in [(0,0),(im.width-1,0),(0,im.height-1),(im.width-1,im.height-1)]])
 if 'rejected' in key:continue
 cols,rows=(3,2) if key.startswith('ultimate') else (2,1);cw=im.width//cols;ch=im.height//rows
 for i in range(cols*rows):
  rect=[i%cols*cw,i//cols*ch,(i%cols+1)*cw,(i//cols+1)*ch];f=im.crop(rect);a=np.array(f);opaque=a[:,:,3]>=128;rgb=a[:,:,:3];bad=((rgb[:,:,0]>190)&(rgb[:,:,1]<65)&(rgb[:,:,2]<85))|((rgb[:,:,2]>220)&(rgb[:,:,0]<30)&(rgb[:,:,1]<30));opaque&=~bad;a[:,:,3]=np.where(opaque,255,0);a[~opaque]=0;f=Image.fromarray(a);f.save(O/'.scratch'/f'{key}-alpha128-{i}.png');print(i,'crop',rect,'bbox',f.getbbox(),'opaque',int(opaque.sum()))
