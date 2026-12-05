"""Read-only native texture proofs. Cold colours NORMAL grass / ADD dark per Claude review."""
from PIL import Image,ImageDraw,ImageChops
from pathlib import Path
import json,sys
ROOT=Path(__file__).resolve().parents[2];skill=sys.argv[1];P=ROOT/'docs/art-previews'
m=json.loads((P/('n53-'+skill+'-manifest.json')).read_text(encoding='utf-8'));assets=m['assets']
grass=Image.open(ROOT/'public/assets/tile_grass_a.png').convert('RGBA')
W=max(a['cell']*a['frameCount']*2 for a in assets)+160;H=sum(a['cell']*4+56 for a in assets)
proof=Image.new('RGB',(W,H),'#1a1526');d=ImageDraw.Draw(proof);y=0
for a in assets:
 cold=skill=='moments' or a['element'] in ('arcane','arcane-ice','ice','storm-max') or (a['element']=='storm' and a['kind']=='solid');dark='ADD' if cold or a['kind']=='light' else 'NORMAL';green='NORMAL' if cold else dark;c=a['cell']
 d.text((8,y+4),a['file']+' | native 2x / dark '+dark+' / grass '+green,fill='white');s=Image.open(ROOT/a['path']).convert('RGBA');y+=28
 for row,blend in [(0,dark),(1,green)]:
  for i in range(a['frameCount']):
   f=s.crop((i*c,0,(i+1)*c,c));bg=Image.new('RGBA',(c,c),'#1a1526')
   if row:
    for gy in range(0,c,64):
     for gx in range(0,c,64):bg.alpha_composite(grass,(gx,gy))
   if blend=='ADD':
    light=Image.new('RGB',f.size);light.paste(f.convert('RGB'),(0,0),f.getchannel('A'));p=ImageChops.add(bg.convert('RGB'),light)
   else:bg.alpha_composite(f);p=bg.convert('RGB')
   proof.paste(p.resize((c*2,c*2),Image.Resampling.NEAREST),(160+i*c*2,y+row*c*2))
 y+=c*4+28
proof.save(P/('n53-'+skill+'-native.png'));print('Native proof: '+skill+' NORMAL grass / ADD dark for arcane/cyan; canonical PNGs unchanged')
