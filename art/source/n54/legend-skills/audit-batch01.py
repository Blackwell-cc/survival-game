"""Independent Head source/native/pipeline/GIF audit; keep human review explicit."""
from pathlib import Path
from PIL import Image,ImageSequence
import json,hashlib,numpy as np
R=Path(__file__).resolve().parents[4];O=R/'docs/art-previews';S=R/'scratch/n54-lskill01-head';S.mkdir(parents=True,exist_ok=True)
def read(p):return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def tsha(p):return hashlib.sha256(Path(p).read_text(encoding='utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode('utf8')).hexdigest()
m=read(O/'n54-legend-skills-runtime.json');source=read(O/'n54-legend-skills-batch01.json');gen=read(R/'art/source/n54/legend-skills/source-batch01/generation.json');rows=[];total=0;pal={}
for x in m['assets']:
 src=R/x['source'];inp=R/x['path'];out=Path('D:/UPCLASS-N54-LSKILL01-HEAD-CHECK')/x['file'];assert sha(inp)==sha(src)==sha(out)==x['sha256'];im=Image.open(inp).convert('RGBA');a=np.asarray(im);assert im.size==(1024,256) and im.tobytes()==Image.open(out).convert('RGBA').tobytes();total+=im.width*im.height
 colors={tuple(v) for v in a[a[:,:,3]>0][:,:3]};assert len(colors)<=64 and set(np.unique(a[:,:,3])).issubset({0,64,128,192,255});pal.setdefault(x['classId'],set()).update(colors);hs=[]
 for i,f in enumerate(x['frames']):
  part=im.crop((i*256,0,(i+1)*256,256));h=hashlib.sha256(part.tobytes()).hexdigest();assert h==f['rgbaSHA256'];hs.append(h);b=part.getbbox();assert b and min(b[0],b[1],256-b[2],256-b[3])>=2
 assert len(set(hs))==4;rows.append({'file':x['path'],'sha256':sha(inp),'nativePixels':im.width*im.height,'RGBColors':len(colors),'alpha':list(map(int,np.unique(a[:,:,3]))),'frameRGBA':hs})
assert total==1310720 and all(len(v)<=64 for v in pal.values());raws=[]
for x in gen['records']+gen['history']:
 p=R/x['raw']['path'];assert sha(p)==sha(x['generatedAbsolutePath'])==x['originalSHA256']==x['raw']['sha256']
 prompt=R/x['promptFile']['path'] if 'promptFile' in x else R/f"art/source/n54/legend-skills/source-batch01/prompts/{x['key']}.txt"
 if 'promptFile' in x:assert sha(prompt)==x['promptFile']['sha256']
 assert prompt.read_text('utf-8-sig').rstrip()==x['literalPrompt'].rstrip();raws.append({'file':x['raw']['path'],'sha256':sha(p),'originalByteExact':True,'prompt':prompt.relative_to(R).as_posix(),'promptSHA256':sha(prompt),'historyOnly':x in gen['history']})
assert len(raws)==6
for b in source['sourceReadOnlyBindings']:
 assert sha(R/b['path'])==b['sha256'],b['path']
bodyPixels=0
for b in source['bodyBindings']:
 im=Image.open(R/b['path']).convert('RGBA');assert sha(R/b['path'])==b['sha256'];bodyPixels+=im.width*im.height
 for i,h in enumerate(b['frameRGBA']):assert hashlib.sha256(im.crop((i*256,0,(i+1)*256,256)).tobytes()).hexdigest()==h
gifs=[]
for key,expected in source['preview']['actualDecodedGIFs'].items():
 suffix='effects' if key=='effects.gif' else 'game-scale';p=O/f'n54-legend-skills-batch01-{suffix}.gif';assert sha(p)==expected['sha256'];g=Image.open(p);assert g.n_frames==expected['frames'];frames=[]
 for i,f in enumerate(ImageSequence.Iterator(g)):
  im=f.convert('RGBA');assert f.info['duration']==expected['durationsMs'][i];frames.append({'index':i,'durationMs':f.info['duration'],'rgbaSHA256':hashlib.sha256(im.tobytes()).hexdigest()})
  if suffix=='game-scale':
   if i%4==0:page=Image.new('RGB',(1920,1080))
   page.paste(im.convert('RGB').resize((960,540),Image.Resampling.LANCZOS),(i%2*960,(i%4)//2*540))
   if i%4==3:page.save(S/f'actual-game-page-{i//4}.png')
  else:
   if i==0:contact=Image.new('RGB',(im.width,im.height*g.n_frames))
   contact.paste(im.convert('RGB'),(0,i*im.height))
 if suffix=='effects':contact.save(S/'actual-effects4.png')
 gifs.append({'file':p.relative_to(R).as_posix(),'sha256':sha(p),'actualDecodedFrames':frames})
reg=read(R/'art/selected-assets.json');selected=[x for x in reg['assets'] if x['task']=='N54-LEGEND-SKILLS'];assert len(selected)==5
for x in m['assets']:assert next(a for a in selected if a['file']==x['path'])['sha256']==x['sha256']
bound=['docs/art-previews/n54-legend-skills-runtime.json','docs/art-previews/n54-legend-skills-canonical-batch01.json','docs/art-previews/n54-legend-skills-batch01.json','art/source/n54/legend-skills/source-batch01/generation.json','docs/art-previews/n54-legend-skill-event-handoff.md','art/selected-assets.json','art/source/n54/legend-skills/audit-batch01.py']
report={'task':'N54-LSKILL-01 Head QA','technicalPass':True,'humanVisualPass':False,'artPass':False,'canonicalCount':5,'artCompletedSkillIDs':['broadSlash','magicBolt'],'remainingSkillArt':16,'authoredFXPhases':20,'nativePixelsCompared':total,'nativeRGBABytesCompared':total*4,'sharedWholeClassRGB':{k:len(v) for k,v in pal.items()},'originalGeneratedBytesVerified':raws,'unchangedLegendaryBodyPixelsVerified':bodyPixels,'files':rows,'actualGIFs':gifs,'sourceBindings':[{'file':p,'sha256':tsha(R/p),'hashPolicy':'sha256-utf8-lf'} for p in bound],'runtimeIntegrated':False,'CodeAcknowledged':False,'deployed':False}
(O/'n54-legend-skills-batch01-head-qa.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n');print(json.dumps({k:report[k] for k in ['technicalPass','canonicalCount','nativePixelsCompared','sharedWholeClassRGB','humanVisualPass']}))
