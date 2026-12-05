"""Compose required N55 comparison from converter outputs outside the repository."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib,sys
ROOT=Path(__file__).resolve().parents[2];work=Path(sys.argv[1]).resolve();P=ROOT/'docs/art-previews'
assert not work.is_relative_to(ROOT),'Converter scratch must be outside the repository'
old=['vitality','swift','power','haste','reach','magnet','regen'];new=['guard','focus','wisdom'];bg='#1d1a2b'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
source=ROOT/'art/source/n55-generation.json';m=json.loads(source.read_text('utf-8'))
baseline=json.loads((work/'baseline.json').read_text('utf-8'));assert all(sha(ROOT/'art/incoming'/n)==h for n,h in baseline.items())
prompt=(ROOT/'art/prompts/62-passive-icons-round7.md').read_text('utf-8');style=prompt.split('```')[1].strip()
canvas=Image.new('RGB',(1088,528),bg);draw=ImageDraw.Draw(canvas);font=ImageFont.load_default(size=18);small=ImageFont.load_default(size=12)
draw.text((24,12),'N55 / X3 PASSIVE ICONS / 32px native + 4x nearest',font=font,fill='white')
draw.text((24,42),'EXISTING 7 - unchanged / converter16 colours',font=small,fill='#c5bedb')
images={}
for row,names,folder,y in [(0,old,'old32',66),(1,new,'new32',250)]:
 for i,n in enumerate(names):
  im=Image.open(work/folder/('icon_passive_'+n+'.png')).convert('RGBA');assert im.size==(32,32);images[n]=im
  x=32+i*148;large=im.resize((128,128),Image.Resampling.NEAREST);canvas.paste(large,(x,y),large);draw.text((x,y+136),n,font=small,fill='white')
draw.text((24,226),'NEW 3 - converter12 colours / guard checked first',font=small,fill='#c5bedb')
draw.text((24,428),'ACTUAL SIZE 1x / existing7 then new3',font=small,fill='#c5bedb')
for i,n in enumerate(old+new):
 im=images[n];x=32+i*103;canvas.paste(im,(x,458),im);draw.text((x-5,499),n,font=small,fill='white')
canvas.save(P/'n55-passive-icons.png')
for a in m['assets']:
 path=ROOT/a['path'];im=Image.open(path).convert('RGBA');native=images[a['file'].removeprefix('icon_passive_').removesuffix('.png')]
 rgb={p[:3] for p in native.get_flattened_data() if p[3]};alpha=sorted(set(native.getchannel('A').get_flattened_data()));bounds=native.getbbox()
 assert len(rgb)<=12 and alpha==[0,255] and min(bounds[:2])>=1 and max(bounds[2:])<=31
 assert max(bounds[2]-bounds[0],bounds[3]-bounds[1])<=28
 assert style in a['prompt'] and a['prompt'].startswith(style)
 desc=next(l for l in prompt.splitlines() if l.startswith('|') and '`'+a['file']+'`' in l).split('|')[-2].strip();assert desc in a['prompt']
 original=Path(a['generatorOutputPath']);assert not original.exists() or original.read_bytes()==path.read_bytes()
 a.update(sourceSha256=sha(path),sourceSize=list(im.size),sourceVisibleColors=len({p[:3] for p in im.get_flattened_data() if p[3]}),nativeSize=list(native.size),nativeVisibleColors=len(rgb),nativeAlpha=alpha,nativeBounds=list(bounds),nativeRgbaSha256=hashlib.sha256(native.tobytes()).hexdigest(),nativePngSha256=sha(work/'new32'/a['file']),pipelinePassed=True)
m.update(oldSevenSha256=baseline,referenceComposite=dict(role='Seven original icons converted16colours and displayed4x for style only, no reference pixels used in new icons',sha256=sha(work/'x3-reference.png')),expGemReference=dict(path='art/incoming/icon_item_big_gem.png',sha256=sha(ROOT/'art/incoming/icon_item_big_gem.png')),preview='docs/art-previews/n55-passive-icons.png',rawCaveat='Generator delivered1254square RGBA sources with more than12RGB and imperfect grid despite verbatim prompt. Raw bytes preserved; project converter produces hard-edged32square/at-most12RGB/binary-alpha deliverables for review, matching original X3 workflow.',pipelineOutput='Outside-repository scratch; not installed into public/assets.',producerVisualReview=True,visualReview='Opened guard comparison before generating focus/wisdom, then opened complete7old+3new4x/1x proof. Buckler/sun8rays, gold eye/red diamond/thin crosshair/whiteglint, purple open book/cyanEXP/two gold motes readable. No clipping, original seven unchanged; no runtime integration claimed.')
requirement=dict(requiredFlags=['--colors=12'],scope='REQUIRED for these three N55 icons during scratch checks and game integration. Pass applies only with this flag.',defaultIconPalette=16,defaultCommandCertified=False,rawIsNative32=False)
m['conversionRequirement']=requirement
source.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n','utf-8')
(P/'n55-passive-icons.json').write_text(json.dumps(dict(task='N55',passed=True,conversionRequirement=requirement,files=m['assets'],oldSevenUnchanged=True,previewSha256=sha(P/'n55-passive-icons.png'),runtimeIntegrated=False),ensure_ascii=False,indent=2)+'\n','utf-8')
print(json.dumps(dict(files=3,converted='32x32 /at-most12RGB /alpha0,255 /28px footprint, no clipping',oldSevenUnchanged=True,preview='docs/art-previews/n55-passive-icons.png')))
