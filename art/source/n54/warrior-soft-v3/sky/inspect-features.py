"""Native coordinate inspection only; no output asset painting."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json
O=Path(__file__).resolve().parent;font=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',12);m=json.loads((O/'manifest.json').read_text('utf8'));R=O.parents[4]
for rec in m['records']:
 im=Image.open(R/rec['nativePath']).convert('RGBA');a=np.array(im);d=ImageDraw.Draw(im)
 bg=Image.new('RGBA',im.size,'#21182d');bg.alpha_composite(im);d=ImageDraw.Draw(bg)
 for x in range(0,512,32):d.line((x,0,x,511),fill='#555060');d.text((x+1,1),str(x),font=font,fill='white')
 for y in range(32,512,32):d.line((0,y,511,y),fill='#555060');d.text((1,y+1),str(y),font=font,fill='white')
 bg.resize((1024,1024),Image.Resampling.NEAREST).save(O/'.scratch'/f"{rec['key']}-grid.png")
 Y,X=np.indices((512,512));lum=.2126*a[:,:,0]+.7152*a[:,:,1]+.0722*a[:,:,2];mask=(lum>180)&(a[:,:,3]>192);y,x=np.where(mask);print(rec['key'],'white bounds',[int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1)])
 if rec['key']=='sword':
  print('sword central lastmaterial',[(y,int(a[y,256,3]),a[y,256,:3].tolist()) for y in range(450,485,2)])
 if rec['key']=='warning':
  rad=np.hypot(X-255.5,Y-267);print('warningradius',np.percentile(rad[mask],[0,1,50,99,100]).tolist(),'centre',a[267,256].tolist())
 if rec['key']=='impact':
  print('impact basecentre',[(y,a[y,256].tolist()) for y in range(405,455,2)])
