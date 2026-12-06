from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
O=Path(__file__).resolve().parent;F=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',9);atlas=Image.new('RGB',(1536,848),'#242032');dd=ImageDraw.Draw(atlas)
for i,key in enumerate([f'ultimate-{n}' for n in range(6)]+[f'hurt-{n}' for n in range(2)]):
 src=Image.open(O/'inspection'/f'{key}.png').convert('RGBA');im=Image.new('RGBA',(128,128),'#242032');im.alpha_composite(src.crop((256,240,384,368)));d=ImageDraw.Draw(im)
 for q in range(0,128,16):d.line((q,0,q,128),fill='#566078');d.text((q+1,0),str(q+256),font=F,fill='white');d.line((0,q,128,q),fill='#566078');d.text((0,q+1),str(q+240),font=F,fill='white')
 x=i%4*384;y=i//4*424;dd.text((x+5,y+3),key+' actual native tail region',fill='white');atlas.paste(im.resize((384,384),Image.Resampling.NEAREST).convert('RGB'),(x,y+24))
atlas.save(O/'.scratch/tail-points.png')
