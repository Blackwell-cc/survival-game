"""Generated raster masters + continuous-time motion study. Not runtime gameplay.
No raster effect shapes are drawn by this script. Four originals come from image_gen.
Transforms/alpha/camera are explicit animation choreography, not new authored poses.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json,hashlib,math,subprocess
import numpy as np
ROOT=Path(__file__).resolve().parents[5];OWN=Path(__file__).parent;PRE=ROOT/'docs/art-previews'
NATIVE=OWN/'native';NATIVE.mkdir(exist_ok=True)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def write(p,v):p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
def rel(p):return Path(p).relative_to(ROOT).as_posix()
generation=json.loads((OWN/'generation.json').read_text());assets=[];masters={}
names={'ice-rotor':'fx_legend_mage_frost_rotor_smooth.png','magic-seal':'fx_legend_mage_ground_seal_smooth.png',
       'frost-fracture':'fx_legend_ground_frost_fracture.png','scorch-fracture':'fx_legend_ground_scorch_fracture.png'}
for a in generation['jobs']:
    src=OWN/'raw'/(a['id']+'.raw.png');assert sha(src)==a['sha256']
    raw=Image.open(src).convert('RGBA')
    # Canvas padding, not alpha keying: retain all 256 soft levels and the generated glow.
    native=Image.new('RGBA',(512,512));native.alpha_composite(raw.resize((448,448),Image.Resampling.LANCZOS),(32,32))
    arr=np.array(native);arr[arr[:,:,3]==0]=0;native=Image.fromarray(arr)
    n=NATIVE/names[a['id']];native.save(n)
    dest=ROOT/'art/incoming'/names[a['id']];native.resize((1024,1024),Image.Resampling.NEAREST).save(dest)
    masters[a['id']]=native
    assets.append(dict(id=a['id'],file=rel(dest),source=rel(src),sourceSha256=sha(src),sha256=sha(dest),
        native=rel(n),nativeGrid=[512,512],inputIntegerScale=2,origin=[256,256],alphaLevels=len(np.unique(arr[:,:,3])),
        rasterRgbaSha256=hashlib.sha256(native.tobytes()).hexdigest(),filter='LINEAR for FX only',
        blend='NORMAL, optional restrained separate ADD core; never add dark scorch',
        referenceStatus='owner style references only; no copied reference pixels',runtimeIntegrated=False))

legend=json.loads((PRE/'n54-legend-runtime.json').read_text());actor={a['file']:a for a in legend['assets']}
idleName='hero_mage_legendary_idle_2f.png';castName='hero_mage_legendary_cast_6f.png';runName='hero_mage_legendary_run_4f.png'
idle=Image.open(ROOT/'art/incoming'/idleName).convert('RGBA').crop((0,0,256,256))
cast=Image.open(ROOT/'art/incoming'/castName).convert('RGBA')
castFrames=[cast.crop((i*256,0,(i+1)*256,256)) for i in range(6)]
run=Image.open(ROOT/'art/incoming'/runName).convert('RGBA');runFrames=[run.crop((i*256,0,(i+1)*256,256)) for i in range(4)]
monName='mon_lair_brute_idle_2f.png';mon=Image.open(ROOT/'art/incoming'/monName).convert('RGBA').crop((0,0,256,256))
oldName='fx_legend_mage_frostring_loop_4f.png';old=Image.open(ROOT/'art/incoming'/oldName).convert('RGBA')
tileName='tile_town_grass_a.png';tile=Image.open(ROOT/'art/incoming'/tileName).convert('RGBA').resize((128,128),Image.Resampling.NEAREST)
bindings=[dict(file='art/incoming/'+n,sha256=sha(ROOT/'art/incoming'/n)) for n in [idleName,castName,runName,monName,oldName,tileName]]

def clamp(v):return min(1,max(0,v))
def smooth(v):v=clamp(v);return v*v*(3-2*v)
def opacity(im,value):
    im=im.copy();im.putalpha(im.getchannel('A').point(lambda a:round(a*clamp(value))));return im
def drawAt(canvas,im,center,scale,alpha=1):
    if scale<=0 or alpha<=0:return
    sz=(max(1,round(im.width*scale)),max(1,round(im.height*scale)))
    im=im.resize(sz,Image.Resampling.BICUBIC)
    if alpha<1:im=opacity(im,alpha)
    canvas.alpha_composite(im,(round(center[0]-sz[0]/2),round(center[1]-sz[1]/2)))
def drawActor(canvas,im,foot,zoom,origin=(128,192),draw=.5):
    s=zoom*draw;sz=(round(im.width*s),round(im.height*s));canvas.alpha_composite(im.resize(sz,Image.Resampling.NEAREST),
        (round(foot[0]-origin[0]*s),round(foot[1]-origin[1]*s)))

def background(size,zoom):
    im=Image.new('RGBA',size,(28,34,43,255));ts=64*zoom
    for y in range(math.ceil(size[1]/ts)):
        for x in range(math.ceil(size[0]/ts)):
            x0=round(x*ts);y0=round(y*ts);x1=round((x+1)*ts);y1=round((y+1)*ts)
            im.alpha_composite(tile.resize((x1-x0,y1-y0),Image.Resampling.NEAREST),(x0,y0))
    return im

def render(t,size=(960,540),zoomOverride=None):
    zoom=zoomOverride if zoomOverride is not None else 1.6875*size[0]/1920
    canvas=background(size,zoom);d=ImageDraw.Draw(canvas)
    # These annotations are outside canonical textures and explicitly distinguish study from gameplay.
    d.rectangle((0,0,size[0],42 if size[0]==960 else 66),fill=(16,22,35,245))
    d.text((12,8),'LEGEND FROST / SMOOTH V2 - ART MOTION STUDY, NOT GAMEPLAY',fill='white')
    d.text((12,24),'continuous spin / broad field / ground seal / fading fractures',fill='#9bdfff')
    impactFoot=(size[0]*.5,size[1]*.58)
    foot=(impactFoot[0]+100*smooth((t-1.6)/1)*zoom,impactFoot[1]);worldCanvas=560;pixel=worldCanvas*zoom
    sealAlpha=.68*smooth(t/.35)*(1-smooth((t-1.85)/.55))
    grow=.22+.78*smooth((t-.28)/.3)
    rotorAlpha=.82*smooth((t-.28)/.18)*(1-smooth((t-1.95)/.45))
    crackAlpha=.78*smooth((t-.5)/.15)*(1-smooth((t-2.3)/1.3))
    # Plane projection is 1:1; camera rotation/perspective is not invented over an isotropic sim AoE.
    drawAt(canvas,masters['frost-fracture'],impactFoot,pixel/512,crackAlpha)
    seal=masters['magic-seal'].rotate(-t*18,resample=Image.Resampling.BICUBIC)
    drawAt(canvas,seal,foot,pixel*.91/512,sealAlpha)
    angle=-360*3.5*max(0,t-.28)
    rotor=masters['ice-rotor'].rotate(angle,resample=Image.Resampling.BICUBIC)
    drawAt(canvas,rotor,foot,pixel/512*grow,rotorAlpha)
    # Monsters straddle the proposed 240-world radius. Body size/position never follows expanding art.
    for dx,dy in [(-220,-62),(210,-50),(-205,105),(210,120)]:
        drawActor(canvas,mon,(impactFoot[0]+dx*zoom,impactFoot[1]+dy*zoom),zoom,origin=(128,224))
    if .12<t<.522:
        i=min(5,int((t-.12)/.067));body=castFrames[i]
    elif 1.6<t<2.6:body=runFrames[int((t-1.6)*8)%4]
    else:body=idle
    drawActor(canvas,body,foot,zoom)
    d=ImageDraw.Draw(canvas)
    if size[0]==1920:
        d.text((16,size[1]-28),'Stage camera1.6875 / body~127px / art radius240world proposal; Code owns actual damage and hit event',fill='white')
    return canvas

still=render(.94,(1920,1080));still.save(PRE/'n54-legend-smooth-frost-1920.png')
frames=[render(i/50).convert('RGB') for i in range(200)]
paletteSource=Image.new('RGB',(960,1620))
for k,i in enumerate([0,47,138]):paletteSource.paste(frames[i],(0,k*540))
palette=paletteSource.quantize(colors=256,method=Image.Quantize.FASTOCTREE)
gifFrames=[f.quantize(palette=palette,dither=Image.Dither.NONE) for f in frames]
gifFrames[0].save(PRE/'n54-legend-smooth-frost.gif',save_all=True,append_images=gifFrames[1:],duration=20,loop=0,optimize=False,disposal=1)
video=PRE/'n54-legend-smooth-frost-60fps.mp4'
enc=subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','960x540','-r','60','-i','-',
    '-an','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',str(video)],stdin=subprocess.PIPE)
for i in range(240):enc.stdin.write(render(i/60).convert('RGB').tobytes())
enc.stdin.close();assert enc.wait()==0
# Timeline contact samples show emergence, full rotation and an actually vanishing ground trace.
contact=Image.new('RGB',(1920,720))
for i,t in enumerate([.2,.55,1.1,2.05,2.75,3.95]):
    tileim=render(t,(640,360)).convert('RGB');ImageDraw.Draw(tileim).text((10,340),f'{t:.2f}s',fill='white')
    contact.paste(tileim,((i%3)*640,(i//3)*360))
contact.save(PRE/'n54-legend-smooth-timeline.png')

compare=Image.new('RGBA',(1920,1080),(20,27,38,255));compare.alpha_composite(background((960,1080),1.6875),(0,0));dd=ImageDraw.Draw(compare)
compare.alpha_composite(render(.94,(960,1080),zoomOverride=1.6875),(960,0))
drawActor(compare,idle,(470,620),1.6875)
im=old.crop((256,0,512,256)).resize((round(256*.65*1.6875),)*2,Image.Resampling.NEAREST)
compare.alpha_composite(im,(470-round(128*.65*1.6875),620-round(176*.65*1.6875)))
dd.text((40,80),'BASELINE ART / FOUR LIFECYCLE KEYS',fill='white')
dd.text((1000,80),'NEW RASTER MASTERS + CONTINUOUS MOTION',fill='white')
dd.text((40,900),'Baseline sizing = old art proposal, NOT a measured capture of current private runtime.',fill='#bbbbbb')
compare.save(PRE/'n54-legend-smooth-before-after.png')

contract=dict(task='N54-LEGEND-SMOOTH-v2',ownerDate='2026-12-06',status='new-art-and-motion-study-ready-for-Code',
    assets=assets,inputBindings=bindings,all18Skills=['broadSlash','whirlSlash','shieldBash','swordWave','warCry','charge','groundSlam','bladeOrbit','skyBlades','magicBolt','fireball','frostRing','chainLightning','meteor','manaShield','blink','iceLance','thunderStorm'],
    frost=dict(worldAnchor='actor ground',nativeOrigin=[256,256],textureCanvasWorld=560,logicalRadiusProposal=240,
        planeScale=[1,1],rotateBeforeGroundProjection=True,rotorRevolutionsPerSecond=3.5,sealDegreesPerSecond=-18,
        clock='accumulated simulation-active seconds; pause freezes age/angle',
        charge=[0,.35],expansion=[.28,.58],rotorFade=[1.95,2.4],fractureFade=[2.3,3.6],
        actualHitEvent='authoritative simulation event; illustrative0.5s must be rebound',
        damageMultiplier='Code to tune Legend/prologue only, never infer damage from texture',
        follow='rotor/seal follow actor; fracture snapshots world position at hit, never follows actor afterward'),
    preview=dict(file='docs/art-previews/n54-legend-smooth-frost.gif',fps=50,renderedSamples=200,
        encodedGifFrames=Image.open(PRE/'n54-legend-smooth-frost.gif').n_frames,durationSeconds=4,
        video='docs/art-previews/n54-legend-smooth-frost-60fps.mp4',videoFps=60,videoFrames=240,
        trueAuthoredRasterMasters=4,transformedAnimationSamples=200,newAuthoredCharacterPoses=0,runtimeCapture=False,
        still='docs/art-previews/n54-legend-smooth-frost-1920.png',stillZoom=1.6875,bodyScreenPixels=126.5625),
    existing49Policy='Preserve historical baseline until Code adapter switches the relevant frost layers atomically; do not draw both styles together.',
    CodeAcknowledged=False,runtimeIntegrated=False,deployed=False,
    userReferences=[dict(file=rel(p),sha256=sha(p)) for p in (OWN/'references').glob('*.png')])
write(PRE/'n54-legend-smooth-runtime.json',contract)
print(json.dumps({'assets':len(assets),'gifFrames':200,'alphaLevels':[a['alphaLevels'] for a in assets]}))
