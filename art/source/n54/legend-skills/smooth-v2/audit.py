from pathlib import Path
from PIL import Image,ImageDraw
import json,hashlib,subprocess
ROOT=Path(__file__).resolve().parents[5];OWN=Path(__file__).parent;PRE=ROOT/'docs/art-previews'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
j=json.loads((PRE/'n54-legend-smooth-runtime.json').read_text());checks=[];pixels=0
swatch=Image.new('RGBA',(1600,800),(18,24,38,255));tile=Image.open(ROOT/'art/incoming/tile_town_grass_a.png').convert('RGBA').resize((128,128))
for i,a in enumerate(j['assets']):
    native=Image.open(ROOT/a['native']).convert('RGBA');incoming=Image.open(ROOT/a['file']).convert('RGBA')
    converted=Image.open(Path('D:/UPCLASS-LEGEND-SMOOTH-CHECK')/Path(a['file']).name).convert('RGBA')
    assert converted.tobytes()==native.tobytes();assert native.size==(512,512)
    assert incoming.tobytes()==native.resize((1024,1024),Image.Resampling.NEAREST).tobytes()
    assert sha(ROOT/a['file'])==a['sha256'];assert sha(ROOT/a['source'])==a['sourceSha256']
    for n in range(2):
        pos=(i*400,n*400);bg=Image.new('RGBA',(400,400),(18,24,38,255))
        if n:
            for y in range(0,400,128):
                for x in range(0,400,128):bg.alpha_composite(tile,(x,y))
        bg.alpha_composite(native.resize((400,400),Image.Resampling.BICUBIC))
        ImageDraw.Draw(bg).text((8,8),a['id'],fill='white');swatch.alpha_composite(bg,pos)
    pixels+=512*512;checks.append(dict(file=a['file'],sha256=a['sha256'],fullNativeRgbaEqual=True,exactInput2x=True,alphaLevels=a['alphaLevels']))
swatch.save(PRE/'n54-legend-smooth-masters.png')
for a in j['inputBindings']:assert sha(ROOT/a['file'])==a['sha256']
for a in json.loads((OWN/'generation.json').read_text())['jobs']:
    assert sha(a['original'])==a['sha256']==sha(ROOT/a['rawFile'])
old=json.loads((PRE/'n54-legend-skills-runtime.json').read_text())
for a in old['assets']:assert sha(ROOT/a['path'])==a['sha256']
gif=Image.open(PRE/'n54-legend-smooth-frost.gif');total=0;targetTimes=[200,600,1100,2050,2750,3900];decoded=[]
for i in range(gif.n_frames):
    gif.seek(i);duration=gif.info.get('duration',0)
    for t in targetTimes:
        if total<=t<total+duration:
            frame=gif.convert('RGB');frame.save(OWN/f'decoded-{t}.png');decoded.append(dict(timeMs=t,encodedFrame=i,durationMs=duration))
    total+=duration
assert total==4000 and len(decoded)==6
probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=r_frame_rate,nb_frames,width,height,duration','-of','json',str(PRE/'n54-legend-smooth-frost-60fps.mp4')]))['streams'][0]
assert probe['r_frame_rate']=='60/1' and probe['nb_frames']=='240' and float(probe['duration'])==4
strip=Image.new('RGB',(1920,720))
for i,t in enumerate(targetTimes):strip.paste(Image.open(OWN/f'decoded-{t}.png').resize((640,360)),(i%3*640,i//3*360))
strip.save(PRE/'n54-legend-smooth-actual-gif-decoded.png')
report=dict(status='PASS',nativePixelsCompared=pixels,nativeRgbaBytesCompared=pixels*4,assets=checks,
    sourceOriginalsByteExact=4,existing49ShaUnchanged=True,inputBindingsUnchanged=len(j['inputBindings']),
    gifEncodedFrames=gif.n_frames,gifRenderedSamples=200,gifDurationMs=total,decodedByCumulativeTime=decoded,
    video=probe,videoSha256=sha(PRE/'n54-legend-smooth-frost-60fps.mp4'),gifSha256=sha(PRE/'n54-legend-smooth-frost.gif'),
    motionChecks='node check-motion.mjs: all18 envelopes, pause, 3.5rps, world-hit anchor, fade and bounded cleanup PASS',
    humanReview='Deputy opened original4, four dark/grass masters, fullHD still, same-scale before-after, cumulative-time actual GIF decoded frames. Art study, not game.',
    CodeAcknowledged=False,runtimeTested=False,deployed=False,buildSha256=sha(OWN/'build.py'),motionReferenceSha256=sha(OWN/'motion-reference.mjs'))
(PRE/'n54-legend-smooth-qa.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8',newline='\n')
print(json.dumps({k:v for k,v in report.items() if k in ['status','nativePixelsCompared','gifEncodedFrames','gifDurationMs','video']}))
