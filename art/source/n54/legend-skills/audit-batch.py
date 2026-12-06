"""Audit a new canonical batch and cache the immutable earlier asset checks."""
from pathlib import Path
from PIL import Image,ImageSequence
import argparse,json,hashlib,numpy as np
R=Path(__file__).resolve().parents[4];O=R/'docs/art-previews'
ap=argparse.ArgumentParser();ap.add_argument('--batch',required=True);ap.add_argument('--converted',required=True);args=ap.parse_args();b=args.batch;prefix=f'n54-legend-skills-batch{b}';S=R/f'scratch/n54-lskill{b}-head';S.mkdir(parents=True,exist_ok=True)
def read(p):return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def tsha(p):return hashlib.sha256(Path(p).read_text(encoding='utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode('utf8')).hexdigest()
part=read(O/f'n54-legend-skills-canonical-batch{b}.json');library=read(O/'n54-legend-skills-runtime.json');source=read(O/f'{prefix}.json');gen=read(R/f'art/source/n54/legend-skills/source-batch{b}/generation.json');rows=[];pal={};pixels=0
for x in part['assets']:
 inp=R/x['path'];src=R/x['source'];out=Path(args.converted)/x['file'];assert sha(inp)==sha(src)==sha(out)==x['sha256'];im=Image.open(inp).convert('RGBA');a=np.asarray(im);assert im.size==(1024,256) and im.tobytes()==Image.open(out).convert('RGBA').tobytes();pixels+=im.width*im.height;colors={tuple(v) for v in a[a[:,:,3]>0][:,:3]};assert len(colors)<=64 and set(np.unique(a[:,:,3])).issubset({0,64,128,192,255});pal.setdefault(x['classId'],set()).update(colors);hs=[]
 for i,f in enumerate(x['frames']):
  imf=im.crop((i*256,0,(i+1)*256,256));h=hashlib.sha256(imf.tobytes()).hexdigest();assert h==f['rgbaSHA256'];bb=imf.getbbox();assert bb and min(bb[0],bb[1],256-bb[2],256-bb[3])>=2;hs.append(h)
 assert len(set(hs))==4;rows.append({'file':x['path'],'sha256':sha(inp),'nativePixels':im.width*im.height,'RGBColors':len(colors),'alpha':list(map(int,np.unique(a[:,:,3]))),'frameRGBA':hs})
assert pixels==len(part['assets'])*4*256*256 and all(len(v)<=64 for v in pal.values());originals=[]
for x in gen['records']+gen.get('history',[]):
 p=R/x['raw']['path'];assert sha(p)==sha(x['generatedAbsolutePath'])==x['originalSHA256']==x['raw']['sha256'];prompt=R/x['promptFile']['path'] if 'promptFile' in x else R/f"art/source/n54/legend-skills/source-batch{b}/prompts/{x['key']}.txt"
 if 'promptFile' in x:assert sha(prompt)==x['promptFile']['sha256']
 assert prompt.read_text('utf-8-sig').rstrip()==x['literalPrompt'].rstrip();originals.append({'file':x['raw']['path'],'sha256':sha(p),'originalByteExact':True,'prompt':prompt.relative_to(R).as_posix(),'promptSHA256':sha(prompt),'historyOnly':x in gen.get('history',[])})
for x in source.get('sourceReadOnlyBindings',source.get('readOnlyBindings',[])):assert sha(R/x['path'])==x['sha256'],x['path']
for x in source['bodyBindings']:
 assert sha(R/x['path'])==x['sha256'];im=Image.open(R/x['path']).convert('RGBA')
 for i,h in enumerate(x['frameRGBA']):assert hashlib.sha256(im.crop((i*256,0,(i+1)*256,256)).tobytes()).hexdigest()==h
gifs=[]
view=source.get('preview',source.get('inspection'));assert view
for key,e in view['actualDecodedGIFs'].items():
 suffix='effects' if key in ['effects','effects.gif'] else 'game-scale';p=O/f'{prefix}-{suffix}.gif';assert sha(p)==e['sha256'];g=Image.open(p);assert g.n_frames==e.get('frames',e.get('actualFrames'));frames=[]
 for i,f in enumerate(ImageSequence.Iterator(g)):
  im=f.convert('RGBA');assert f.info['duration']==e['durationsMs'][i];frames.append({'index':i,'durationMs':f.info['duration'],'rgbaSHA256':hashlib.sha256(im.tobytes()).hexdigest()})
  if suffix=='game-scale':
   if i%4==0:page=Image.new('RGB',(1920,1080))
   page.paste(im.convert('RGB').resize((960,540),Image.Resampling.LANCZOS),(i%2*960,i%4//2*540))
   if i%4==3 or i==g.n_frames-1:page.save(S/f'actual-game-page-{i//4}.png')
  else:
   if i==0:contact=Image.new('RGB',(im.width,im.height*g.n_frames))
   contact.paste(im.convert('RGB'),(0,i*im.height))
 if suffix=='effects':contact.save(S/'actual-effects4.png')
 gifs.append({'file':p.relative_to(R).as_posix(),'sha256':sha(p),'actualDecodedFrames':frames})
registry=read(R/'art/selected-assets.json');selected=[x for x in registry['assets'] if x['task']=='N54-LEGEND-SKILLS'];assert len(selected)==library['availableCanonical']==len(library['assets']);assert len({x['file'] for x in selected})==len(selected);previous=[]
for x in library['assets']:
 assert sha(R/x['path'])==sha(R/x['source'])==x['sha256'];assert next(r for r in selected if r['file']==x['path'])['sha256']==x['sha256']
 if x['path'] not in {r['file'] for r in rows}:previous.append({'file':x['path'],'sha256':x['sha256'],'earlierCanonicalUnchanged':True})
bound=[f'docs/art-previews/n54-legend-skills-canonical-batch{b}.json',f'docs/art-previews/{prefix}.json',f'art/source/n54/legend-skills/source-batch{b}/generation.json','docs/art-previews/n54-legend-skills-runtime.json','art/selected-assets.json','art/source/n54/legend-skills/audit-batch.py']
report={'task':'N54-LSKILL-'+b+' HeadQA','technicalPass':True,'humanVisualPass':False,'artPass':False,'canonicalCount':len(rows),'newArtCompletedSkillIDs':list(part['skills']),'availableSkillArt':library['availableSkillArt'],'remainingSkillArt':len(library['missingSkillArt']),'authoredFXPhases':len(rows)*4,'nativePixelsCompared':pixels,'nativeRGBABytesCompared':pixels*4,'sharedClassRGBThisBatchOnly':{k:len(v) for k,v in pal.items()},'paletteScope':'RGB64 per sheet/class within this batch; each element retains its own material; earlier palette/PNG pixels are unchanged.','originalGeneratedBytesVerified':originals,'files':rows,'earlierCanonicalCachedHashesVerified':previous,'actualGIFs':gifs,'sourceBindings':[{'file':p,'sha256':tsha(R/p),'hashPolicy':'sha256-utf8-lf'} for p in bound],'historicalQA':'Earlier batch QA remains the immutable report for its published snapshot; its old global library/registry hash is not claimed to equal this expanded snapshot. Earlier actual PNG pixels/source proofs are unchanged and checked above.','runtimeIntegrated':False,'CodeAcknowledged':False,'deployed':False}
(O/f'{prefix}-head-qa.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n');print(json.dumps({k:report[k] for k in ['technicalPass','canonicalCount','nativePixelsCompared','sharedClassRGBThisBatchOnly','remainingSkillArt','humanVisualPass']}))
