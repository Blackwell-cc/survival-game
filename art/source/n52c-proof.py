"""Actual native-cell before/after composites; no VFX is drawn."""
from PIL import Image,ImageDraw,ImageFont,ImageChops
from pathlib import Path
import json
root=Path('.');out=root/'docs/art-previews';font=ImageFont.load_default(size=14)
names=[('fx_frost_halo_max_8f.png',256,8),('fx_frost_aura_8f.png',192,8),('fx_cast_burst_fire_12f.png',192,12)]
tile=Image.open('public/assets/tile_grass_a.png').convert('RGB')
def background(cell,grass):
 im=Image.new('RGB',(cell,cell),'#1a1526')
 if grass:
  for y in range(0,cell,tile.height):
   for x in range(0,cell,tile.width):im.paste(tile,(x,y))
 return im
def blend(bg,src,add):
 if add:return ImageChops.add(bg,ImageChops.multiply(src.convert('RGB'),src.getchannel('A').convert('RGB')))
 bg.paste(src,(0,0),src);return bg
for name,c,n in names:
 before=Image.open(root/'art/source/n52c-before'/name).convert('RGBA');after=Image.open(root/'art/incoming'/name).convert('RGBA')
 modes=[('dark NORMAL',False,False),('grass NORMAL',True,False),('dark ADD',False,True),('grass ADD',True,True)]
 canvas=Image.new('RGB',(c*4+180,(c+22)*n),'#1a1526');d=ImageDraw.Draw(canvas)
 # Each frame has before/after pairs on both grounds in NORMAL and ADD. Four columns x2 rows per frame.
 canvas=Image.new('RGB',(c*4+180,(c*2+48)*n),'#1a1526');d=ImageDraw.Draw(canvas)
 for k in range(n):
  yy=k*(c*2+48);d.text((5,yy+22),f'FRAME {k+1}\nBEFORE\n\nAFTER',font=font,fill='white')
  for j,(label,grass,add) in enumerate(modes):
   x=180+j*c;d.text((x+4,yy+3),label,font=font,fill='white')
   for row,sheet in enumerate([before,after]):canvas.paste(blend(background(c,grass),sheet.crop((k*c,0,(k+1)*c,c)),add),(x,yy+24+row*c))
 canvas.save(out/('n52-mage-vfx-n52c-'+name.removeprefix('fx_').removesuffix('.png')+'-proof.png'))
 # Compact frame0 before/after normal+ADD grass for visual inspection.
 compact=Image.new('RGB',(c*4,c+24),'#1a1526');cd=ImageDraw.Draw(compact)
 for j,(sheet,add,label) in enumerate([(before,False,'BEFORE NORMAL'),(after,False,'AFTER NORMAL'),(before,True,'BEFORE ADD'),(after,True,'AFTER ADD')]):
  k=6 if 'fire' in name else 0;compact.paste(blend(background(c,True),sheet.crop((k*c,0,(k+1)*c,c)),add),(j*c,24));cd.text((j*c+3,3),label,font=font,fill='white')
 compact.save(root/'art/.scratch/n52b'/('n52c-'+name))
 allframes=Image.new('RGB',(c*n,c*4+96),'#1a1526');ad=ImageDraw.Draw(allframes)
 for j,(label,grass,add) in enumerate(modes):
  ad.text((4,j*(c+24)+3),label,font=font,fill='white')
  for k in range(n):allframes.paste(blend(background(c,grass),after.crop((k*c,0,(k+1)*c,c)),add),(k*c,j*(c+24)+24))
 allframes.save(out/('n52-mage-vfx-n52c-'+name.removeprefix('fx_').removesuffix('.png')+'-after.png'))
