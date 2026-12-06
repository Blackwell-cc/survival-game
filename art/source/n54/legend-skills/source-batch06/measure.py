from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np,json
OWN=Path(__file__).resolve().parent
rows=[];contact=Image.new('RGB',(1536,5*512),'#222033')
for row,p in enumerate((OWN/'raw').glob('*.png')):
 im=Image.open(p).convert('RGBA'); w,h=im.size; vals=[]
 for i in range(4):
  f=im.crop((i%2*w//2,i//2*h//2,(i%2+1)*w//2,(i//2+1)*h//2));a=np.array(f);a[a[:,:,3]<96]=0;xs,ys=np.where(a[:,:,3]>0)[1],np.where(a[:,:,3]>0)[0];vals.append({'i':i,'bounds':[int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1)],'alpha0':int((a[:,:,3]==0).sum())});small=f.resize((384,256));bg=Image.new('RGBA',(384,256),'#1b1728');bg.alpha_composite(small);contact.paste(bg.convert('RGB'),(i*384,row*512+25));ImageDraw.Draw(contact).text((i*384,row*512+5),p.stem+' '+str(i),fill='white')
 rows.append({'key':p.stem,'size':im.size,'phases':vals})
contact.save(OWN/'raw-measured.png');print(json.dumps(rows))
