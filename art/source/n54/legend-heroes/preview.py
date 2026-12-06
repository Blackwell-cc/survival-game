"""N54 selected wardrobe separation proof. Not a runtime capture or final rig."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
import hashlib, json

ROOT = Path(__file__).resolve().parents[4]
OWN = Path(__file__).resolve().parent
OUT = ROOT / 'docs/art-previews'
OUT.mkdir(parents=True, exist_ok=True)
def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def write_json(p, data):
    with Path(p).open('w', encoding='utf-8', newline='\n') as f:
        json.dump(data, f, indent=2, ensure_ascii=False); f.write('\n')
font = ImageFont.load_default(size=22)
small = ImageFont.load_default(size=17)
calibration = {
    'warrior': {'rawBodyTop': 27, 'rawFootPixelRow': 1100, 'rawGroundCentreX': 849},
    'mage': {'rawBodyTop': 70, 'rawFootPixelRow': 1209, 'rawGroundCentreX': 588}
}
actors, records = {}, {}
for cls, cal in calibration.items():
    source = OWN / 'raw' / f'{cls}-selected.png'
    im = Image.open(source).convert('RGBA')
    alpha = im.getchannel('A').point(lambda a: 255 if a >= 230 else 0)
    im.putalpha(alpha)
    scale = 150 / (cal['rawFootPixelRow'] - cal['rawBodyTop'] + 1)
    scaled = im.resize((round(im.width*scale), round(im.height*scale)), Image.Resampling.LANCZOS)
    scaled.putalpha(scaled.getchannel('A').point(lambda a: 255 if a >= 160 else 0))
    rgb = scaled.convert('RGB').quantize(colors=64, method=Image.Quantize.MEDIANCUT).convert('RGB')
    rgb.putalpha(scaled.getchannel('A')); scaled = rgb
    cell = Image.new('RGBA', (256,256))
    pos = (128-round(cal['rawGroundCentreX']*scale),169-round((cal['rawFootPixelRow']+1)*scale))
    cell.alpha_composite(scaled, pos)
    foot_adjust = 169-cell.getbbox()[3]
    aligned = Image.new('RGBA', cell.size); aligned.alpha_composite(cell,(0,foot_adjust)); cell=aligned
    assert cell.getbbox() and cell.getbbox()[0] > 0 and cell.getbbox()[2] < 256
    path = OWN / f'{cls}-static-cover.png'; cell.save(path)
    actors[cls] = cell
    records[cls] = {'raw':source.relative_to(ROOT).as_posix(), 'rawSha256':sha(source), 'rawSize':im.size,
        'calibration':cal,'reductionScale':scale,'footRoundingAdjustment':foot_adjust,'nativeCell':[256,256], 'groundOrigin':[128,169],
        'bodyHeight':150, 'bodyScreenFHD':126.5625, 'drawScale':.5,
        'status':'selected wardrobe static source; 256-square cover proposal, NOT final animation rig',
        'path':path.relative_to(ROOT).as_posix(),'sha256':sha(path),'visibleBounds':cell.getbbox(),
        'alphaValues':sorted(set(cell.getchannel('A').getdata())),
        'opaqueColours':len({p[:3] for p in cell.getdata() if p[3]})}

def tile_panel(w,h, kind):
    name = 'tile_town_grass_a.png' if kind=='grass' else 'tile_town_cobble_c.png'
    p = ROOT/'art/incoming'/name
    tile = Image.open(p).convert('RGB').resize((128,128),Image.Resampling.NEAREST)
    if kind!='grass': tile=ImageEnhance.Brightness(tile).enhance(.36)
    canvas=Image.new('RGB',(w,h))
    for y in range(0,h,128):
        for x in range(0,w,128): canvas.paste(tile,(x,y))
    return canvas.convert('RGBA'), {'source':p.relative_to(ROOT).as_posix(),'sha256':sha(p),
        'brightness':1 if kind=='grass' else .36,'note':'floor readability proof; not N54 arena art'}
def place(canvas, actor, ground, scale):
    sampling=Image.Resampling.NEAREST if float(scale).is_integer() else Image.Resampling.BILINEAR
    pic=actor.resize((round(actor.width*scale),round(actor.height*scale)),sampling)
    canvas.alpha_composite(pic,(round(ground[0]-actor.width/2*scale),round(ground[1]-169*scale)))
def normal(cls):
    current=OWN/'identity'/f'{cls}-current-neutral.png'
    return Image.open(current if current.exists() else OWN/'identity'/f'{cls}-neutral.png').convert('RGBA')

sheet=Image.new('RGBA',(1920,1080),(16,15,30,255)); d=ImageDraw.Draw(sheet)
d.text((40,24),'N54 | OWNER-SELECTED LEGENDARY WARDROBES | BODY / WEAPON SEPARATION',font=font,fill='#f1d69b')
d.text((40,60),'Static source proof. Fire, dragon spirit, halo and book are separate layers. Not a runtime capture.',font=small,fill='#b6adc7')
floor_records={}
for row,kind in enumerate(['dark','grass']):
    panel, floor_records[kind]=tile_panel(1840,320,kind)
    sheet.alpha_composite(panel,(40,110+row*360))
    for col,cls in enumerate(['warrior','mage']):
        x=100+col*900; y=110+row*360
        d.text((x,y+15),cls.upper()+(' / DARK FLOOR' if kind=='dark' else ' / GRASS'),font=font,fill='#f8e5b6')
        place(sheet, normal(cls),(x+170,y+260),.84375)
        place(sheet, actors[cls],(x+420,y+260),.84375)
        d.text((x+122,y+281),'NORMAL',font=small,fill='white')
        d.text((x+352,y+281),'LEGENDARY',font=small,fill='#ffe0a5')
        place(sheet,actors[cls],(x+665,y+297),1.5)
        d.text((x+594,y+18),'DETAIL 1.5x',font=small,fill='#f8e5b6')
d.text((45,864),'Actual game-size comparison: body150 x draw0.5 x camera1.6875 = 126.56 screen px.',font=font,fill='#efd39a')
d.text((45,903),'Oversized weapon preserved in a 256-square staging canvas. Base motion stays192; cover256 proposed with origin128,169.',font=small,fill='#c6badb')
d.text((45,938),'Warrior: selected greatsword, no shield. Mage: selected ring staff; floating book intentionally omitted from body layer.',font=small,fill='#c6badb')
d.text((45,976),'No flames baked into body. No old options selected. All sprites newly generated with built-in imagegen.',font=small,fill='#c6badb')
sheet.convert('RGB').save(OUT/'n54-legend-hero.png')
detail=Image.new('RGBA',(1400,480),(20,18,36,255)); dd=ImageDraw.Draw(detail)
for i,cls in enumerate(['warrior','mage']):
    dd.text((45+i*700,20),cls.upper()+' | NATIVE DETAIL x2',font=font,fill='#efd39a')
    place(detail,actors[cls],(350+i*700,410),2)
detail.convert('RGB').save(OUT/'n54-legend-hero-body-detail.png')
phone=sheet.resize((720,405),Image.Resampling.LANCZOS).convert('RGB')
phone.save(OUT/'n54-legend-hero-phone.png')
write_json(OUT/'n54-legend-hero.json',{'task':'N54 A5','selection':'owner-selected two designs relayed by Head',
    'normalProofBaseBinding':json.loads((OWN/'base-motion-binding.json').read_text(encoding='utf-8')) if (OWN/'base-motion-binding.json').exists() else None,
    'phase':'static separation proof; animation and effects in progress','runtimeCapture':False,
    'classes':records,'floorProofs':floor_records,'bodySizeProof':{'native':150,'drawScale':.5,'cameraScale':1.6875,'screen':126.5625},
    'knownLimits':['Static only; no final frame rig yet.','256-square staging avoids clipping greatsword; proposed cover origin128,169 needs runtime manifest support.','Effects/book are planned separate layers, not present in this first body-only proof.'],
    'outputs':[{'file':p.name,'sha256':sha(p)} for p in [OUT/'n54-legend-hero.png',OUT/'n54-legend-hero-body-detail.png',OUT/'n54-legend-hero-phone.png']]})
print(json.dumps({'classes':records,'preview':str(OUT/'n54-legend-hero.png')},ensure_ascii=True))
