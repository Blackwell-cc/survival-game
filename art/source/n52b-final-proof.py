"""Native G5 composites on dark and actual grass, using each file's correct blend."""
from PIL import Image,ImageDraw,ImageFont,ImageChops
from pathlib import Path
import json
r=Path('.');m=json.loads((r/'docs/art-previews/n52-mage-vfx.json').read_text(encoding='utf-8'));names=['fx_fire_glow_8f.png','fx_fire_ember_6f.png','fx_fire_ground_8f.png','fx_fire_scorch_1f.png'];aa=[a for a in m['assets'] if a['file'] in names];width=128*8;height=sum((a['cell']+24)*3 for a in aa);out=Image.new('RGB',(width,height),'#1a1526');d=ImageDraw.Draw(out);font=ImageFont.load_default(size=14);tile=Image.open('public/assets/tile_grass_a.png').convert('RGB');y=0
for a in aa:
 sheet=Image.open(r/a['path']).convert('RGBA');c=a['cell']
 for grass,correct in [(False,False),(False,True),(True,True)]:
  light=a['kind']=='light' and correct;d.text((3,y+3),a['file']+' / '+('GRASS' if grass else 'DARK')+' / '+('ADD' if light else 'NORMAL')+' / native1x',font=font,fill='white')
  for k in range(a['frameCount']):
   bg=Image.new('RGB',(c,c),'#1a1526')
   if grass:
    for yy in range(0,c,tile.height):
     for xx in range(0,c,tile.width):bg.paste(tile,(xx,yy))
   f=sheet.crop((k*c,0,(k+1)*c,c))
   if light:bg=ImageChops.add(bg,ImageChops.multiply(f.convert('RGB'),f.getchannel('A').convert('RGB')))
   else:bg.paste(f,(0,0),f)
   out.paste(bg,(k*c,y+24))
  y+=c+24
out.save(r/'docs/art-previews/n52-mage-vfx-fire-g5-proof.png')
