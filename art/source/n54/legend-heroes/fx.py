"""Pack genuine imagegen FX keyframes; no procedural replacement artwork."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import hashlib,json
OWN=Path(__file__).resolve().parent
ROOT=OWN.parents[3]
OUT=ROOT/'docs/art-previews'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def write(p,data):
    with p.open('w',encoding='utf-8',newline='\n') as f:json.dump(data,f,ensure_ascii=False,indent=2);f.write('\n')
CONFIG={
 'warrior-dragon-spirit':dict(cell=256,maxSize=[226,240],origin=[128,248],role='behind body; upper spectral aura',placement=[0,0]),
 'ground-fire':dict(cell=256,maxSize=[224,105],origin=[128,136],role='below feet; clear circle centre',placement=[0,0],sourceFrameAnchors=[[384,389],[386,389],[385,366],[386,366]]),
 'mage-halo-ribbons':dict(cell=256,maxSize=[234,228],origin=[128,240],role='behind mage body; halo and flowing ribbons',placement=[0,0]),
 'mage-book':dict(cell=128,maxSize=[68,76],origin=[64,64],role='floating book in front/right of mage',placement=[82,-78]),
 'warrior-weapon-flame':dict(cell=128,maxSize=[105,105],origin=[64,64],role='sword-attached flame overlay',placement=[-71,-29]),
 'mage-staff-flame':dict(cell=128,maxSize=[58,76],origin=[64,84],role='staff gem attached flame overlay',placement=[51,-127],sourceFrameAnchors=[[330.86,366.74],[294.62,366.86],[331.98,359.51],[293.62,359.95]],targetAttachment=[64,84]),
 'mage-crystals':dict(cell=256,maxSize=[230,230],origin=[128,230],role='floating crystals around sides, clear centre',placement=[0,0]),
 'embers':dict(cell=256,maxSize=[228,220],origin=[128,228],role='sparse front/back sparks',placement=[0,0]),
}
records={}; decoded={}
for key,cfg in CONFIG.items():
    src=OWN/'raw'/f'{key}.png'
    if not src.exists():continue
    im=Image.open(src).convert('RGBA'); w,h=im.size
    assert min(im.getchannel('A').getextrema())==0, key+' has no transparent background'
    crops=[]; union=None
    for n in range(4):
        x0=(n%2)*w//2;x1=((n%2)+1)*w//2;y0=(n//2)*h//2;y1=((n//2)+1)*h//2
        crop=im.crop((x0,y0,x1,y1))
        # Discard only very faint alpha noise; preserve genuine effect alpha above it.
        a=crop.getchannel('A').point(lambda a:0 if a<12 else a);crop.putalpha(a)
        box=a.point(lambda a:255 if a>=70 else 0).getbbox()
        assert box,key+' empty frame'
        union=box if union is None else (min(union[0],box[0]),min(union[1],box[1]),max(union[2],box[2]),max(union[3],box[3]))
        crops.append(crop)
    # Common union bounds and a single scale keep ring, head and emission position stable.
    union=(max(0,union[0]-4),max(0,union[1]-4),min(w//2,union[2]+4),min(h//2,union[3]+4))
    scale=min(cfg['maxSize'][0]/(union[2]-union[0]),cfg['maxSize'][1]/(union[3]-union[1]))
    size=(round((union[2]-union[0])*scale),round((union[3]-union[1])*scale))
    reduced=[crop.crop(union).resize(size,Image.Resampling.LANCZOS) for crop in crops]
    sample=Image.new('RGB',(size[0]*4,size[1]))
    for i,image in enumerate(reduced):sample.paste(image.convert('RGB'),(i*size[0],0))
    palette=sample.quantize(colors=64,method=Image.Quantize.MEDIANCUT)
    frames=[]
    for frame_index,crop in enumerate(crops):
        small=reduced[frame_index]
        # Palette only, no generated geometry: retain source alpha and draw every source phase.
        colour=small.convert('RGB').quantize(palette=palette,dither=Image.Dither.NONE).convert('RGB')
        # N53 A2 genuine-alpha levels, mapped only after resizing. Raw remains byte-identical.
        levels=[0,64,128,192,255]
        alpha=small.getchannel('A').point(lambda a:min(levels,key=lambda level:abs(level-a)))
        colour.putalpha(alpha)
        frame=Image.new('RGBA',(cfg['cell'],cfg['cell']))
        pos=((cfg['cell']-size[0])//2,(cfg['cell']-size[1])//2)
        if 'sourceFrameAnchors' in cfg:
            # Measured front-sun centres: keep circle grounded, retaining flame motion.
            ref=cfg['sourceFrameAnchors'][0];a=cfg['sourceFrameAnchors'][frame_index]
            pos=(pos[0]+round((ref[0]-a[0])*scale),pos[1]+round((ref[1]-a[1])*scale))
            if 'targetAttachment' in cfg:
                t=cfg['targetAttachment']
                pos=(round(t[0]-(a[0]-union[0])*scale),round(t[1]-(a[1]-union[1])*scale))
        frame.alpha_composite(colour,pos);frames.append(frame)
    sheet=Image.new('RGBA',(cfg['cell']*4,cfg['cell']))
    for i,frame in enumerate(frames):sheet.alpha_composite(frame,(i*cfg['cell'],0))
    p=OWN/f'{key}-4f.png';sheet.save(p)
    decoded[key]=frames
    records[key]={**cfg,'source':src.relative_to(ROOT).as_posix(),'sourceSha256':sha(src),'sourceSize':[w,h],
      'sourceLayout':[2,2],'sourceUnionCrop':union,'commonScale':scale,'output':p.relative_to(ROOT).as_posix(),
      'sha256':sha(p),'frames':4,'frameMs':140,'alpha':'genuine generated source alpha normalized to N53 A2 levels after resizing','alphaLevels':[0,64,128,192,255],
      'paletteSharedLoopMax':64,'blend':'NORMAL','startDelayMs':0,'repeat':-1,
      'occlusion':'BELOW_BODY' if key in ['ground-fire','warrior-dragon-spirit','mage-halo-ribbons','mage-crystals'] else 'ABOVE_BODY',
      'hotCoreBlend':'Keep violet/body colour NORMAL; ADD only on a separate masked hot-core, never the whole coloured sheet.',
      'frameBounds':[f.getbbox() for f in frames],
      'frameSha256':[hashlib.sha256(f.tobytes()).hexdigest() for f in frames],
      'status':'source FX pack, not registered/runtime integrated; positions provisional until cover rig'}
write(OUT/'n54-legend-hero-fx.json',{'task':'N54 A5','layers':records,'missing':[k for k in CONFIG if k not in records],
 'staticCovers':{cls:{'file':(OWN/f'{cls}-static-cover.png').relative_to(ROOT).as_posix(),'sha256':sha(OWN/f'{cls}-static-cover.png')} for cls in ['warrior','mage']},
 'baseMotionBinding':{'file':(OWN/'base-motion-binding.json').relative_to(ROOT).as_posix(),'sha256':sha(OWN/'base-motion-binding.json')} if (OWN/'base-motion-binding.json').exists() else None,
 'fullPromptProvenance':{'file':(OWN/'generation.json').relative_to(ROOT).as_posix(),'sha256':sha(OWN/'generation.json')},
 'timing':{'frames':4,'frameMs':140,'loopMs':560},'runtimeCapture':False,
 'knownLimits':['4 drawn source phases; reviewed for packing before runtime handoff.','Actor static here; no claim of body animation.','Attachments are static-preview placements until each cover pose has measured rig.']})
# Standalone layer sheet on neutral background, using source images only.
contact=Image.new('RGBA',(1280,len(records)*290),(20,17,33,255));d=ImageDraw.Draw(contact);font=ImageFont.load_default(size=18)
for row,(key,frames) in enumerate(decoded.items()):
    d.text((20,row*290+8),key,font=font,fill='#f4d697')
    for col,f in enumerate(frames):
        display=f if f.width==256 else f.resize((256,256),Image.Resampling.NEAREST)
        contact.alpha_composite(display,(130+col*282,row*290+30))
contact.convert('RGB').save(OUT/'n54-legend-hero-fx-layers.png')
print(json.dumps({'packed':list(records),'missing':[k for k in CONFIG if k not in records]},ensure_ascii=True))
