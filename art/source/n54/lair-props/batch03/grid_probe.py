from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json
O=Path(__file__).resolve().parent;F=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',15)
for k in json.loads((O/'generated-paths.json').read_text('utf8')):
 im=Image.open(O/'raw'/f'{k}.png').convert('RGBA');h=im.height;y0=int(h*.74);b=Image.new('RGBA',im.size,'#19282b');b.alpha_composite(im);d=ImageDraw.Draw(b)
 for x in range(0,im.width,100):d.line((x,y0,x,h),fill='#4d6680',width=1);d.text((x+2,y0+2),str(x),font=F,fill='white')
 for y in range((y0//50+1)*50,h,50):d.line((0,y,im.width,y),fill='#4d6680',width=1);d.text((2,y+2),str(y),font=F,fill='white')
 b.crop((0,y0,im.width,h)).save(O/'.scratch'/f'{k}-base-grid.png')
