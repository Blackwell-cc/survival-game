"""Actual new cover timeline vs approved base; no fake runtime capture or static-over-walk."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,subprocess,hashlib,io
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[3];OUT=ROOT/'docs/art-previews'
meta=json.loads((OUT/'n54-legend-hero-cover.json').read_text(encoding='utf-8'))
binding=json.loads((OWN/'base-motion-binding.json').read_text(encoding='utf-8'))
font=ImageFont.load_default(size=22);small=ImageFont.load_default(size=17)
def place(out,im,point,origin,scale):
    sample=Image.Resampling.NEAREST if float(scale).is_integer() else Image.Resampling.BILINEAR
    im=im.resize((round(im.width*scale),round(im.height*scale)),sample)
    out.alpha_composite(im,(round(point[0]-origin[0]*scale),round(point[1]-origin[1]*scale)))
def base(cls,state,n):
    entry=binding['classes'][cls][state]
    raw=subprocess.check_output(['git','show',binding['sourceCommit']+':'+entry['source']],cwd=ROOT)
    assert hashlib.sha256(raw).hexdigest()==entry['sha256']
    im=Image.open(io.BytesIO(raw)).convert('RGBA');return im.crop((n*192,0,(n+1)*192,192))
def cover(cls,state,n):
    entry=meta['classes'][cls]['states'][state];im=Image.open(ROOT/entry['file']).convert('RGBA')
    return im.crop((n*256,0,(n+1)*256,256))
tile=Image.open(ROOT/'art/incoming/tile_town_grass_a.png').convert('RGB').resize((128,128),Image.Resampling.NEAREST)
def grass(w,h):
    out=Image.new('RGB',(w,h))
    for y in range(0,h,128):
        for x in range(0,w,128):out.paste(tile,(x,y))
    return out.convert('RGBA')
details=[];game=[]
for n in range(4):
    detail=Image.new('RGBA',(1920,540),(21,18,34,255));d=ImageDraw.Draw(detail)
    d.text((25,15),'N54 LEGENDARY WALK | ACTUAL AUTHORED A - PASS - B - PASS | NATIVE DETAIL x2',font=font,fill='#f0d59f')
    d.text((25,49),'No VFX in this motion proof. No static cover over moving base. Source preview; Code adapter pending.',font=small,fill='#c4b6d6')
    im=grass(1920,1080);dg=ImageDraw.Draw(im)
    dg.rectangle((0,0,1920,125),fill=(20,18,33,255));dg.text((35,28),'N54 | NEW LEGENDARY WALK SOURCE | TRUE FHD BODY SIZE ~127px',font=font,fill='#f1d7a2')
    dg.text((35,70),'Four256-cell source sheets: idle2 held / run4. Base192 unchanged. Not a runtime capture or activated outfit.',font=small,fill='#c5b8d7')
    for cls,positions in [('warrior',[250,710]),('mage',[1190,1650])]:
        for x,legend in zip(positions,[False,True]):
            pic=cover(cls,'run',n) if legend else base(cls,'run',n)
            origin=[128,192] if legend else [96,169]
            place(detail,pic,(x,430),origin,2)
            d.text((x-100,470),cls.upper()+(' LEGEND' if legend else ' BASE'),font=font,fill='#f2daa7')
            place(im,pic,(x,650),origin,.84375)
            dg.text((x-95,700),cls.upper()+(' LEGEND' if legend else ' BASE'),font=font,fill='#fff0c7')
    d.text((25,510),f'phase {n+1}/4 |160ms/frame |640ms loop | actor motion only',font=small,fill='#c7b8d8')
    dg.text((35,1000),f'phase {n+1}/4 |160ms/frame |640ms loop | coverorigin128,192/draw0.5 | world feet match base96,169',font=small,fill='#fff0c7')
    details.append(detail.convert('RGB'));game.append(im.convert('RGB'))
for name,frames in [('walk-detail',details),('walk-game-scale',game)]:
    frames[0].save(OUT/f'n54-legend-hero-cover-{name}.png')
    frames[0].save(OUT/f'n54-legend-hero-cover-{name}.gif',save_all=True,append_images=frames[1:],duration=160,loop=0,disposal=2)
decoded=Image.new('RGB',(1920,540),(21,18,34))
for n,pic in enumerate(details):decoded.paste(pic.resize((960,270),Image.Resampling.NEAREST),((n%2)*960,(n//2)*270))
decoded.save(OUT/'n54-legend-hero-cover-walk-decoded.png')
print(json.dumps({'walkTimelineFrames':4,'durationMs':160,'bodySourceAnimation':True,'runtimeCapture':False}))
