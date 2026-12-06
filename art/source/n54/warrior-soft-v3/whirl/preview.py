"""Static raster composites of actual masters/bodies; no authored animation is invented."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json,hashlib,math
ROOT=Path(__file__).resolve().parents[5];OWN=Path(__file__).resolve().parent;DOC=ROOT/'docs/art-previews'
M=DOC/'n54-warrior-v3-whirl.json';meta=json.loads(M.read_text(encoding='utf8'))
font=lambda n:ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',n)
floor=Image.open(ROOT/'art/source/n54/lair-ground/native/lair_tile_scorched_stone_a.png').convert('RGBA')
bodyAttack=Image.open(ROOT/'art/incoming/hero_warrior_legendary_attack_6f.png').convert('RGBA').crop((512,0,768,256))
bodyIdle=Image.open(ROOT/'art/incoming/hero_warrior_legendary_idle_2f.png').convert('RGBA').crop((0,0,256,256))
rig=json.loads((ROOT/'docs/art-previews/n54-legend-runtime.json').read_text(encoding='utf8'))['classes']['warrior']['states']['attack']['frames'][2]
CAM=1.6875;bodyScale=.5*CAM;GROUND=[128,192]
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rel(p):return Path(p).relative_to(ROOT).as_posix()
def put(dst,im,point,origin,scale):
    # Uniform LINEAR-only preview sampling. Actor size is always fixed by actual display contract.
    size=(max(1,round(im.width*scale)),max(1,round(im.height*scale)))
    out=im.resize(size,Image.Resampling.BILINEAR);off=(round(point[0]-origin[0]*scale),round(point[1]-origin[1]*scale))
    dst.alpha_composite(out,off)
    return dict(originScreen=list(point),nativeOrigin=list(origin),uniformScreenScale=scale,renderedSize=list(size),destinationOffset=list(off),filter='BILINEAR')
def back(w,h,kind):
    out=Image.new('RGBA',(w,h),(20,16,31,255))
    if kind=='lair':
        # Tile is 128native/64world. Preview camera remains 1.6875 as for actual hero.
        t=floor.resize((108,108),Image.Resampling.BILINEAR)
        for y in range(0,h,108):
            for x in range(0,w,108):out.alpha_composite(t,(x,y))
    return out
atlas=Image.new('RGBA',(1680,1370),(16,14,24,255));draw=ImageDraw.Draw(atlas)
draw.text((24,10),'WARRIOR SOFT V3 / THREE STATIC MASTERS',font=font(28),fill='white')
draw.text((24,48),'512-native samples on dark / lair. Actual approved body is 126.56 screen px; no body regeneration.',font=font(19),fill='#d9badf')
samples=[]
for row,kind in enumerate(['dark','lair']):
    for col,r in enumerate(meta['records']):
        tile=back(540,600,kind);im=Image.open(ROOT/r['nativePath']).convert('RGBA')
        pos=[270,285];fx=put(tile,im,pos,r['nativeOrigin'],1)
        if r['key']!='contact':heroGround=[270,310]
        else:heroGround=[428,530]
        hb=put(tile,bodyIdle,heroGround,GROUND,bodyScale);hb['pose']='actual selected idle0'
        td=ImageDraw.Draw(tile);td.text((12,8),r['key'].upper()+' / '+kind,font=font(23),fill='white')
        td.text((12,560),'ONE static master / continuous alpha',font=font(17),fill='#f1d3ed')
        atlas.alpha_composite(tile,(20+col*550,100+row*620));samples.append(dict(key=r['key'],background=kind,effect=fx,body=hb))
p=DOC/'n54-warrior-v3-whirl-native-comparison.png';atlas.convert('RGB').save(p)
previews=[dict(path=rel(p),sha256=sha(p),size=list(atlas.size),purpose='native1x all three masters on dark/lair; hero fixed126.56px',samples=samples)]
for r in meta['records']:
    scene=back(1920,1080,'lair');im=Image.open(ROOT/r['nativePath']).convert('RGBA');key=r['key']
    ground=[960,600]
    if key=='rotor':
        worldScale=r['motionProposal']['uniformDrawScale'];pos=ground;radiusWorld=280
        desc='ART PROPOSAL: measured bright rim = 280 world radius. Damage/search coverage remains Code-owned.'
    elif key=='pressure':
        radiusWorld=180;worldScale=radiusWorld/r['nativeFeatures']['brightCoreOuterRadiusNative'];pos=ground
        desc='ART PROPOSAL: 180-world pressure rim. Event-bound pulse; actual radius/damage is Code-owned.'
    else:
        radiusWorld=None;worldScale=.35
        # Actual selected pose2 weapon-tip attachment; effect remains separate from body.
        tip=rig['weaponTip'];pos=[ground[0]+(tip[0]-GROUND[0])*bodyScale,ground[1]+(tip[1]-GROUND[1])*bodyScale]
        desc='ART PROPOSAL: contact origin on actual selected attack pose2 sword tip. No damage event is invented.'
    fx=put(scene,im,pos,r['nativeOrigin'],worldScale*CAM);hb=put(scene,bodyAttack if key=='contact' else bodyIdle,ground,GROUND,bodyScale);hb['pose']='actual selected attack2' if key=='contact' else 'actual selected idle0'
    d=ImageDraw.Draw(scene);d.rectangle((0,0,1920,110),fill=(17,14,26,245));d.text((28,12),key.upper()+' / STATIC SIZE COMPARISON ONLY',font=font(30),fill='white');d.text((28,54),desc,font=font(22),fill='#efcce9')
    d.rectangle((0,1004,1920,1080),fill=(17,14,26,245));d.text((28,1014),'Standing body150 x draw0.5 x camera1.6875 = 126.56 screen px; attack pose may crouch. No gameplay / motion claim.',font=font(21),fill='#efcce9')
    if key=='rotor':d.text((28,1046),'Outer soft glow may continue beyond the real camera frame; the 512-native sample shows the entire original.',font=font(17),fill='#c8abd1')
    p=DOC/('n54-warrior-v3-whirl-game-scale-'+key+'.png');scene.convert('RGB').save(p)
    previews.append(dict(path=rel(p),sha256=sha(p),size=[1920,1080],key=key,staticOnly=True,effect=fx,body=hb,effectDrawScaleWorldProposal=worldScale,brightRimRadiusWorldProposal=radiusWorld,attachedToActualRigFeature='attack2.weaponTip' if key=='contact' else 'caster-ground-world',camera=CAM,heroScreenHeight=126.5625,outerGlowMayCameraClip=(key=='rotor')))
meta['previews']=previews;meta['producerVisualInspectionComplete']=False
M.write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(json.dumps([dict(path=p['path'],size=p['size']) for p in previews],indent=2))
