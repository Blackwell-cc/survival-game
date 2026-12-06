from pathlib import Path
from PIL import Image
import json,hashlib,shutil,numpy as np
O=Path(__file__).resolve().parent;paths=json.loads((O/'generated-paths.json').read_text('utf8'))
out=[]
for k,p in paths.items():
 d=O/'raw'/f'{k}.raw.png';shutil.copyfile(p,d);a=np.array(Image.open(d).convert('RGBA'));al=a[:,:,3];m=[]
 for t in [0,1,8,32,64,128,192,254]:
  y,x=np.where(al>t);m.append({'alphaGT':t,'bounds':[int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1)] if len(x) else None,'edgePixels':int((al[0]>t).sum()+(al[-1]>t).sum()+(al[:,0]>t).sum()+(al[:,-1]>t).sum())})
 out.append({'key':k,'size':list(Image.open(d).size),'alphaExtrema':[int(al.min()),int(al.max())],'uniqueAlpha':len(np.unique(al)),'edgeAlphaMax':int(max(al[0].max(),al[-1].max(),al[:,0].max(),al[:,-1].max())),'masks':m})
print(json.dumps(out))
