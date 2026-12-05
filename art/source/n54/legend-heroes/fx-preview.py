"""Preview only actual static covers + imagegen FX; body is deliberately not animated."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageEnhance
import json,hashlib
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[3];OUT=ROOT/'docs/art-previews'
data=json.loads((OUT/'n54-legend-hero-fx.json').read_text(encoding='utf-8'))
layers=data['layers'];font=ImageFont.load_default(size=22);small=ImageFont.load_default(size=17)
def picture(canvas,im,point,origin,scale,opacity=1):
    im=im.copy()
    if opacity!=1:im.putalpha(im.getchannel('A').point(lambda a:round(a*opacity)))
    sampling=Image.Resampling.NEAREST if float(scale).is_integer() else Image.Resampling.BILINEAR
    im=im.resize((round(im.width*scale),round(im.height*scale)),sampling)
    canvas.alpha_composite(im,(round(point[0]-origin[0]*scale),round(point[1]-origin[1]*scale)))
def effect(canvas,key,n,point,scale,opacity=1):
    if key not in layers:return
    meta=layers[key];cell=meta['cell'];s=Image.open(ROOT/meta['output']).convert('RGBA')
    im=s.crop((cell*n,0,cell*(n+1),cell));p=meta['placement']
    picture(canvas,im,(point[0]+p[0]*scale,point[1]+p[1]*scale),meta['origin'],scale,opacity)
def hero(canvas,cls,n,point,scale):
    effect(canvas,'ground-fire',n,point,scale,.8)
    effect(canvas,'warrior-dragon-spirit' if cls=='warrior' else 'mage-halo-ribbons',n,point,scale,.88)
    if cls=='mage':effect(canvas,'mage-crystals',n,point,scale,.9)
    picture(canvas,Image.open(OWN/f'{cls}-static-cover.png').convert('RGBA'),point,[128,169],scale)
    effect(canvas,'warrior-weapon-flame' if cls=='warrior' else 'mage-staff-flame',n,point,scale,.9)
    if cls=='mage':effect(canvas,'mage-book',n,point,scale)
    effect(canvas,'embers',n,point,scale,.8)
def floor(w,h,grass):
    tile=Image.open(ROOT/'art/incoming'/('tile_town_grass_a.png' if grass else 'tile_town_cobble_c.png')).convert('RGB')
    tile=tile.resize((128,128),Image.Resampling.NEAREST)
    if not grass:tile=ImageEnhance.Brightness(tile).enhance(.36)
    out=Image.new('RGB',(w,h))
    for y in range(0,h,128):
        for x in range(0,w,128):out.paste(tile,(x,y))
    return out.convert('RGBA')
frames=[];detail=[]
for n in range(4):
    im=Image.new('RGBA',(1920,1080),(17,15,30,255));d=ImageDraw.Draw(im)
    d.text((40,25),'N54 | SELECTED LEGENDARY HEROES | SEPARATE ANIMATED EFFECTS',font=font,fill='#f8dfa9')
    d.text((40,65),'Actual game-size bodies126px. Static hero covers + four drawn VFX phases. Not a runtime capture.',font=small,fill='#c8badb')
    for row,grass in enumerate([False,True]):
        y=120+row*430;im.alpha_composite(floor(1840,390,grass),(40,y))
        d.text((65,y+15),'MEADOW READABILITY' if grass else 'DARK FLOOR READABILITY',font=small,fill='#f9e6bb')
        for col,cls in enumerate(['warrior','mage']):
            p=(500+col*900,y+310);hero(im,cls,n,p,.84375)
            normal_path=OWN/'identity'/f'{cls}-current-neutral.png'
            normal=Image.open(normal_path if normal_path.exists() else OWN/'identity'/f'{cls}-neutral.png').convert('RGBA')
            picture(im,normal,(p[0]-250,p[1]),[96,169],.84375)
            d.text((p[0]-290,p[1]+37),'NORMAL',font=small,fill='white')
            d.text((p[0]-50,p[1]+64),cls.upper()+' LEGEND',font=small,fill='#ffe2a8')
    d.text((42,1010),'VFX phase '+str(n+1)+'/4 |140ms/frame |560ms loop | completed layers '+str(len(layers))+'/8',font=small,fill='#cfbfdc')
    if data['missing']:d.text((42,1040),'Pending: '+', '.join(data['missing']),font=small,fill='#cfbfdc')
    frames.append(im.convert('RGB'))
    im=Image.new('RGBA',(1400,780),(20,17,34,255));d=ImageDraw.Draw(im)
    d.text((35,22),'DETAIL x2 | EFFECT MOTION ONLY | NOT ACTUAL GAME SIZE',font=font,fill='#efd39d')
    for col,cls in enumerate(['warrior','mage']):
        hero(im,cls,n,(350+col*700,640),2)
        d.text((260+col*700,743),cls.upper(),font=font,fill='#efd39d')
    detail.append(im.convert('RGB'))
frames[0].save(OUT/'n54-legend-hero-effects.png')
frames[0].save(OUT/'n54-legend-hero-effects.gif',save_all=True,append_images=frames[1:],duration=140,loop=0,disposal=2)
detail[0].save(OUT/'n54-legend-hero-effects-detail.png')
detail[0].save(OUT/'n54-legend-hero-effects-detail.gif',save_all=True,append_images=detail[1:],duration=140,loop=0,disposal=2)
for key in ['effects','effects-detail']:
    with Image.open(OUT/f'n54-legend-hero-{key}.gif') as check:assert check.n_frames==4
decoded=Image.new('RGB',(1400,780),(20,17,34))
for n,frame in enumerate(detail):decoded.paste(frame.resize((700,390),Image.Resampling.NEAREST),((n%2)*700,(n//2)*390))
decoded.save(OUT/'n54-legend-hero-fx-decoded.png')
print(json.dumps({'fxLayers':len(layers),'gifFrames':4,'bodyMotion':False,'missing':data['missing']}))
