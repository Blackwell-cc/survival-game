"""Normalize complete image_gen sheets; never draw VFX body geometry."""
from PIL import Image,ImageDraw,ImageChops,ImageFont
from pathlib import Path
from functools import lru_cache
import json,hashlib,sys
ROOT=Path(__file__).resolve().parents[2]
skill=sys.argv[1];OUT=Path(sys.argv[2]).resolve() if len(sys.argv)>2 else ROOT/'art/.scratch/n53'
SOURCE_ROOT=Path(sys.argv[3]).resolve() if len(sys.argv)>3 else ROOT
assert SOURCE_ROOT==ROOT or OUT!=ROOT/'art/incoming','External sources are scratch-only; merge source commits before canonical production.'
OUT.mkdir(parents=True,exist_ok=True)
PREVIEW=ROOT/'docs/art-previews' if OUT==ROOT/'art/incoming' else OUT
prefix='n53-'+skill if PREVIEW!=OUT else skill
plan=json.loads((ROOT/'art/source/n53-generation-inputs.json').read_text(encoding='utf-8'))
fixPath=ROOT/'art/source/n53e-generation-inputs.json'
if fixPath.exists():
 fixes={a['file']:a for a in json.loads(fixPath.read_text(encoding='utf-8'))['assets'] if a.get('source')}
 plan['assets']=[fixes.get(a['file'],a) for a in plan['assets']]
ALPHA=[0,64,128,192,255];assets=[]
for spec in plan['assets']:
 if spec['skill']!=skill or not spec['source']:continue
 source=SOURCE_ROOT/spec['source'];raw=Image.open(source).convert('RGBA');cols,rows=spec['layout'];cell=spec['cell'];count=spec['frames']
 recordedCrops=spec.get('frameCrops',spec.get('sourceCrops'))
 if recordedCrops:
  assert len(recordedCrops)==count
  frames=[raw.crop((x,y,x+w,y+h)) for x,y,w,h in recordedCrops]
 else:frames=[raw.crop((round(i%cols*raw.width/cols),round(i//cols*raw.height/rows),round((i%cols+1)*raw.width/cols),round((i//cols+1)*raw.height/rows))) for i in range(count)]
 boxes=[f.getchannel('A').point(lambda a:255 if a>=48 else 0).getbbox() for f in frames];valid=[b for b in boxes if b]
 union=(min(b[0] for b in valid),min(b[1] for b in valid),max(b[2] for b in valid),max(b[3] for b in valid))
 if spec.get('preserveCell'):union=(0,0,frames[0].width,frames[0].height)
 scale=min(spec['fit'][0]/(union[2]-union[0]),spec['fit'][1]/(union[3]-union[1]));size=(round((union[2]-union[0])*scale),round((union[3]-union[1])*scale))
 sheet=Image.new('RGBA',(cell*count,cell));clearedCounts=[]
 for i,f in enumerate(frames):
  f=f.crop(union).resize(size,Image.Resampling.BOX);px=[]
  for r,g,b,a in f.get_flattened_data():
   a=min(ALPHA,key=lambda q:abs(q-a))
   if spec['element']=='arcane' and a:
    hot=min(r,g,b)>=235 and a>=192
    gold=spec['file']=='fx_bolt_max_8f.png' and r>=210 and r>g+4 and g>b+8
    if gold:r,g,b=255,211,77
    if not hot and not gold:
     t=max(0,min(1,g/220));r,g,b=round(65+110*t),round(12+58*t),round(155+100*t);a=min(a,192)
   if spec['element']=='arcane-ice' and a:
    hot=min(r,g,b)>=245 and a>=192
    gold=r>=180 and r>g+5 and g>b+10
    if not hot and not gold:
     a=min(a,64 if r>=200 and max(r,g,b)-min(r,g,b)<=70 else 192 if r<150 and g<200 else 128)
   if spec['element']=='ice' and a:
    hot=min(r,g,b)>=235 and a>=192
    gold=r>=180 and r>g+5 and g>b+10
    if not hot and not gold:a=min(a,128 if r>=160 else 192)
   px.append((r,g,b,a) if a else (0,0,0,0))
  f.putdata(px)
  if spec.get('task')=='N53e' and spec.get('centralClearBox'):
   assert f.size==(cell,cell)
   clearBox=tuple(spec['centralClearBox']);clearedCounts.append(sum(a>0 for a in f.crop(clearBox).getchannel('A').get_flattened_data()))
   # Explicit requested alpha cleanup only: delete remnants in the centre third; add no body pixels.
   f.paste((0,0,0,0),clearBox)
  sheet.alpha_composite(f,(i*cell+(cell-size[0])//2,(cell-size[1])//2))
 pixels=[p[:3] for p in sheet.get_flattened_data() if p[3]];swatch=Image.new('RGB',(len(pixels),1));swatch.putdata(pixels)
 pal=swatch.quantize(colors=64,method=Image.Quantize.MEDIANCUT).getpalette();palette=[tuple(pal[i:i+3]) for i in range(0,192,3)]
 @lru_cache(None)
 def mapped(rgb):return min(palette,key=lambda q:sum((q[k]-rgb[k])**2 for k in range(3)))
 sheet.putdata([mapped(p[:3])+(p[3],) if p[3] else (0,0,0,0) for p in sheet.get_flattened_data()])
 path=OUT/spec['file'];sheet.save(path);meta=[]
 for i in range(count):
  f=sheet.crop((i*cell,0,(i+1)*cell,cell));b=f.getbbox();assert b and min(b[:2])>=2 and max(b[2:])<=cell-2,(spec['file'],i,b)
  meta.append(dict(index=i,bounds=b,rgbaSha256=hashlib.sha256(f.tobytes()).hexdigest()))
 assert len({a['rgbaSha256'] for a in meta})==count,spec['file']
 colors=len({p[:3] for p in sheet.get_flattened_data() if p[3]});alpha=sorted(set(sheet.getchannel('A').get_flattened_data()));assert colors<=64 and set(alpha).issubset(set(ALPHA))
 normalization='Common crop, BOX resample, shared64RGB palette and alpha snapped0/64/128/192/255. No VFX body geometry drawn.'
 if spec['element']=='arcane':normalization+=' Arcane noncore graded violet, green12-70, opacity capped192; small white/gold highlights retained.'
 if spec['element']=='arcane-ice':normalization+=' Clear glass body opacity capped64/128/192 by source colour; pure white/gold rim alpha retained.'
 if spec['element']=='ice':normalization+=' Clear ice body opacity capped128/192; white/gold facet highlights retained.'
 assets.append(dict(file=spec['file'],path=str(path.relative_to(ROOT)).replace('\\','/'),grid=sheet.size,size=sheet.size,cell=cell,frameCount=count,frames=meta,colors=colors,alphaSteps=alpha,kind=spec['kind'],element=spec['element'],scale=1,sha256=hashlib.sha256(path.read_bytes()).hexdigest(),provenance=dict(sourcePath=spec['source'],sourceSha256=hashlib.sha256(source.read_bytes()).hexdigest(),prompt=spec['prompt'],layout=spec['layout'],commonCrop=union,fitBox=spec['fit'],normalization=normalization)))
 for key in ['editPrompt','referenceImage','referenceSha256','discardedDraft']:
  if key in spec:assets[-1]['provenance'][key]=spec[key]
 for key in ['sourceMetadata','producer','generatorOutputPath','authoredPhases','peakFrame','referenceRoles']:
  if key in spec:assets[-1]['provenance'][key]=spec[key]
 if recordedCrops:assets[-1]['provenance']['sourceFrameCrops']=recordedCrops
 if spec.get('sourceGroundAnchorPerCell'):
  ax,ay=spec['sourceGroundAnchorPerCell'];sx=size[0]/(union[2]-union[0]);sy=size[1]/(union[3]-union[1])
  assets[-1]['nativeGroundAnchor']=[round((cell-size[0])//2+(ax-union[0])*sx,3),round((cell-size[1])//2+(ay-union[1])*sy,3)]
  assets[-1]['provenance']['sourceGroundAnchorPerCell']=[ax,ay]
 if clearedCounts:assets[-1]['provenance']['alphaCleanup']=dict(box=spec['centralClearBox'],deletedVisiblePixelsPerFrame=clearedCounts,method='Only delete residual alpha in the explicitly required central third; no generated rim/shard body added or constructed.')
 if 'discardedEdits' in spec:assets[-1]['provenance']['discardedEdits']=spec['discardedEdits']
(PREVIEW/(prefix+'-manifest.json')).write_text(json.dumps(dict(task='N53',skill=skill,assets=assets),ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
grass=Image.open(ROOT/'public/assets/tile_grass_a.png').convert('RGBA')
W=max(a['cell']*a['frameCount']*2 for a in assets)+160;H=sum(a['cell']*4+56 for a in assets)
proof=Image.new('RGB',(W,H),'#1a1526');draw=ImageDraw.Draw(proof);y=0
for a in assets:
 cold=skill=='moments' or a['element'] in ('arcane','arcane-ice','ice','storm-max') or (a['element']=='storm' and a['kind']=='solid');darkBlend='ADD' if cold or a['kind']=='light' else 'NORMAL';grassBlend='NORMAL' if cold else darkBlend
 draw.text((8,y+4),a['file']+' | all frames 2x / dark '+darkBlend+' then grass '+grassBlend,fill='white');sheet=Image.open(ROOT/a['path']).convert('RGBA');c=a['cell'];y+=28
 for row in range(2):
  for i in range(a['frameCount']):
   f=sheet.crop((i*c,0,(i+1)*c,c));bg=Image.new('RGBA',(c,c),'#1a1526')
   if row:
    for gy in range(0,c,64):
     for gx in range(0,c,64):bg.alpha_composite(grass,(gx,gy))
   if (row==0 and darkBlend=='ADD') or (row==1 and grassBlend=='ADD'):
    light=Image.new('RGB',f.size);light.paste(f.convert('RGB'),(0,0),f.getchannel('A'));p=ImageChops.add(bg.convert('RGB'),light)
   else:bg.alpha_composite(f);p=bg.convert('RGB')
   proof.paste(p.resize((c*2,c*2),Image.Resampling.NEAREST),(160+i*c*2,y+row*c*2))
 y+=c*4+28
proof.save(PREVIEW/(prefix+'-native.png'))
print(json.dumps(dict(skill=skill,files=len(assets),out=str(OUT))))
