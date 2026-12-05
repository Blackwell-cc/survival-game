"""Compose real delivered HERO5 frames on the game's grass; not a runtime capture."""
import argparse, hashlib, json, math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

p=argparse.ArgumentParser()
p.add_argument('--states',default='idle')
p.add_argument('--out',default='docs/art-previews/hero5-first-five-idle')
a=p.parse_args(); root=Path.cwd(); plan=json.loads((root/'art/source/hero5/plan.json').read_text('utf8'))
classes=plan['classes']; scale=plan['display']['artToScreenScale']; inputs={}
def load(file):
    data=(root/file).read_bytes();inputs[str(file).replace('\\','/')]=hashlib.sha256(data).hexdigest()
    return Image.open(root/file).convert('RGBA')
ground_file=Path('public/assets/tile_town_grass_a.png')
if not (root/ground_file).exists(): ground_file=Path('public/assets/tile_grass_a.png')
tile=load(ground_file); tile=tile.resize((round(tile.width*scale),round(tile.height*scale)),Image.Resampling.BILINEAR)
base=Image.new('RGBA',(1920,1080),(58,92,42,255))
for yy in range(0,1080,tile.height):
    for xx in range(0,1920,tile.width):base.alpha_composite(tile,(xx,yy))
font=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',24)
small=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',20)
draw=ImageDraw.Draw(base);draw.text((64,52),'HERO5 - selected identities / actual game-scale art preview',font=font,fill=(248,235,194,255))
draw.text((64,88),'192 px cells / 150 px neutral figure / approximately127 px on Full HD',font=small,fill=(248,235,194,255))
positions=[(300+i*330,620) for i in range(5)]
shadow=Image.new('RGBA',base.size,(0,0,0,0));shadow_draw=ImageDraw.Draw(shadow)
for x,y in positions: shadow_draw.ellipse((x-30,y-5,x+30,y+5),fill=(0,0,0,48))
base.alpha_composite(shadow);draw=ImageDraw.Draw(base)
for c,(x,y) in zip(classes,positions):
    draw.text((x,y+28),c.title(),font=font,anchor='mt',fill=(248,235,194,255),stroke_width=1,stroke_fill=(30,36,25,255))
frames=[];durations=[];sequence=[]
for state in a.states.split(','):
    s=plan['states'][state];sheets={c:load(Path(f'art/incoming/hero_{c}_default_{state}_{s["frames"]}f.png')) for c in classes}
    count=s['frames']*(2 if s['loop'] else 1)
    for i in range(count):
        frame=base.copy(); index=i%s['frames'];d=ImageDraw.Draw(frame);d.text((960,770),state.upper(),font=font,anchor='mt',fill=(248,235,194,255))
        for c,(x,y) in zip(classes,positions):
            piece=sheets[c].crop((index*192,0,(index+1)*192,192))
            # Exact display scale is the owner's selected0.5world times1.6875camera.
            screen=piece.resize((162,162),Image.Resampling.BILINEAR)
            frame.alpha_composite(screen,(round(x-96*scale),round(y-169*scale)))
        frames.append(frame.convert('RGB'));durations.append(round(1000/s['fps']));sequence.append({'state':state,'frame':index})
    if state=='death':
        frames.extend([frames[-1]]*8);durations.extend([100]*8);sequence.extend([{'state':'death','frame':s['frames']-1,'hold':True}]*8)
out=root/a.out;out.parent.mkdir(parents=True,exist_ok=True)
frames[0].save(str(out)+'.png')
frames[0].save(str(out)+'.gif',save_all=True,append_images=frames[1:],duration=durations,loop=0,disposal=2,optimize=False)
meta={'task':'HERO5','runtimeCapture':False,'inputs':inputs,'states':a.states.split(','),'display':plan['display'],'neutralBodyScreenHeight':126.5625,'sequence':sequence,'durationsMs':durations,'frames':len(frames),'ownerApprovalClaimed':False}
Path(str(out)+'.json').write_text(json.dumps(meta,indent=2)+'\n',encoding='utf8',newline='\n')
print(json.dumps({'png':str(out)+'.png','gif':str(out)+'.gif','frames':len(frames),'scale':scale,'screenHeight':126.5625}))
