from pathlib import Path
from PIL import Image
import numpy as np
O=Path(__file__).resolve().parent
for key in ['mage-manashield-loop','mage-manashield-break','mage-blink-depart','mage-blink-arrive']:
 im=Image.open(O/'raw'/f'{key}.png').convert('RGBA');print(key)
 for i in range(4):
  a=np.array(im.crop((i%2*627,i//2*627,(i%2+1)*627,(i//2+1)*627)));m=a[:,:,3]>=180;ys,xs=np.where(m);rows=m.sum(1);r=np.argmax(rows[420:600])+420;xx=np.where(m[r])[0];print(i,'rowmax',r,'xmid',(int(xx.min())+int(xx.max()))/2,'maxrow',int(rows[r]),'bounds',int(ys.min()),int(ys.max()))
