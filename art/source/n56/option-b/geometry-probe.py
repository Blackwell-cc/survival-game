from pathlib import Path
from PIL import Image
import numpy as np,json
O=Path(__file__).resolve().parent;R=O.parents[3];rows=[]
for part in ['warning','fall','impact']:
 old=Image.open(R/f'art/source/n54/legend-skills/source-batch05/raw/mage-meteor-{part}.png').convert('RGBA');new=Image.open(O/'raw'/f'{part}.raw.png').convert('RGBA');assert old.size==new.size==(1254,1254)
 for n in range(4):
  box=(n%2*627,n//2*627,(n%2+1)*627,(n//2+1)*627);a=np.array(old.crop(box));b=np.array(new.crop(box));ma=a[:,:,3]>=128;mb=b[:,:,3]>=128;intersection=(ma&mb).sum();union=(ma|mb).sum();y,x=np.where(ma);yy,xx=np.where(mb);bounds=lambda x,y:[int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1)]
  rows.append({'part':part,'index':n,'alpha128IoU':float(intersection/union),'oldBrightBounds':bounds(x,y),'newBrightBounds':bounds(xx,yy),'newAlphaAreaRatio':float(mb.sum()/ma.sum()),'originalAlphaWouldBeExactIfReused':True})
(O/'geometry-probe.json').write_text(json.dumps(rows,indent=2)+'\n',encoding='utf8',newline='\n');print(json.dumps(rows))
