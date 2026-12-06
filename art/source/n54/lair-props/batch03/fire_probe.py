from pathlib import Path
from PIL import Image
import numpy as np
O=Path(__file__).resolve().parent;im=Image.open(O/'raw/lair_fx_brazier_fire_4f.png').convert('RGBA');w,h=im.size;qx=w//2;qy=h//2
for i in range(4):
 box=(i%2*qx,i//2*qy,w if i%2 else qx,h if i//2 else qy);a=np.array(im.crop(box));m=(a[:,:,3]>=192)&(a[:,:,1]>180)&(a[:,:,2]>150);ys,xs=np.where(m);y=int(ys.max());xx=xs[ys>=y-3];print(i,'crop',box,'alpha128bounds',Image.fromarray(np.where(a[:,:,3]>=128,255,0).astype('uint8')).getbbox(),'corebase',[int(np.median(xx)),y])
