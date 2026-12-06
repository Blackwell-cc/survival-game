"""Diagnostic annotation only; no body pixels edited or authored."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
O=Path(__file__).resolve().parent;im=Image.open(O/'raw/ultimate.raw.png').convert('RGBA');d=ImageDraw.Draw(im);font=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',16)
for box in [[795,380,891,475],[1307,365,1401,475]]:d.rectangle(box,outline=(255,60,40,255),width=3);d.text((box[0]-4,box[1]-22),'REMOVE EXTRA LEG',font=font,fill=(255,100,70,255))
im.save(O/'references/ultimate-extra-leg-guide.png')
