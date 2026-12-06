"""Bind completed batch evidence to the current eighteen-skill art delivery."""
from pathlib import Path
from PIL import Image
import json,hashlib
R=Path(__file__).resolve().parents[4];O=R/'docs/art-previews'
def read(p):return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def tsha(p):return hashlib.sha256(Path(p).read_text(encoding='utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode('utf8')).hexdigest()
m=read(O/'n54-legend-skills-runtime.json');plan=read(Path(__file__).parent/'plan.json');reg=read(R/'art/selected-assets.json')
assert len(m['assets'])==m['availableCanonical']==49 and len(m['skills'])==len(m['availableSkillArt'])==18
assert m['allSkillsArtComplete'] and not m['missingSkillArt'] and not m['runtimeIntegrated'] and not m['CodeAcknowledged'] and not m['deployed']
assert set(m['skills'])=={r['skillId'] for r in plan['rows']} and all(r['legendCombatFXComplete'] for r in plan['rows'])
selected=[r for r in reg['assets'] if r['task']=='N54-LEGEND-SKILLS'];assert len(selected)==49
paths=[a['path'] for a in m['assets']];assert len(set(paths))==49
files=[];batchEvidence=[];originals=[];gifs=[];cachedPixels=0;assetBatch={}
for b in range(1,11):
 p=O/f'n54-legend-skills-batch{b:02}-head-qa.json';q=read(p)
 assert q['technicalPass'] and q['humanVisualPass'] and q['artPass']
 assert not q['runtimeIntegrated'] and not q['CodeAcknowledged'] and not q['deployed']
 batchEvidence.append({'file':p.relative_to(R).as_posix(),'sha256':tsha(p),'hashPolicy':'sha256-utf8-lf','canonical':q['canonicalCount'],'humanArtPass':True})
 cachedPixels+=q['nativePixelsCompared']
 for a in q['originalGeneratedBytesVerified']:
  assert sha(R/a['file'])==a['sha256'] and sha(R/a['prompt'])==a['promptSHA256'];originals.append(a)
 for a in q['actualGIFs']:
  assert sha(R/a['file'])==a['sha256'];gifs.append({'file':a['file'],'sha256':a['sha256'],'independentlyDecodedAndHumanReviewedFrames':len(a['actualDecodedFrames'])})
 for a in q['files']:
  assetBatch[a['file']]=f'{b:02}'
  current=next(x for x in m['assets'] if x['path']==a['file']);assert sha(R/a['file'])==current['sha256']==a['sha256']
for a in m['assets']:
 assert sha(R/a['path'])==sha(R/a['source'])==a['sha256']
 assert next(x for x in selected if x['file']==a['path'])['sha256']==a['sha256']
 assert sum(x['file']==a['path'] for x in reg['assets'])==1
 im=Image.open(R/a['path']).convert('RGBA');source=Image.open(R/a['source']).convert('RGBA')
 assert im.size==(1024,256) and im.tobytes()==source.tobytes()
 for f in a['frames']:assert hashlib.sha256(im.crop((f['index']*256,0,(f['index']+1)*256,256)).tobytes()).hexdigest()==f['rgbaSHA256']
 files.append({'file':a['path'],'source':a['source'],'sha256':a['sha256'],'skillId':a['skillId'],'classId':a['classId'],'batch':a.get('batch',assetBatch[a['path']])})
for a in m['sourceBindings']:assert tsha(R/a['file'])==a['sha256']
assert cachedPixels==49*4*256*256 and len(originals)==51
bound=['docs/art-previews/n54-legend-skills-runtime.json','art/selected-assets.json','art/source/n54/legend-skills/plan.json','art/source/n54/legend-skills/final-audit.py']
report={'task':'N54 legendary skill art FINAL','date':'2026-12-06','artPass':True,'skills':18,'WarriorSkills':9,'MageSkills':9,'canonicalSheets':49,'authoredFXPhases':196,'originalGenerationsIncludingRejectedHistory':51,'cachedPipelineChecksPNGAndFullRGBA':49,'cachedPipelineNativePixels':cachedPixels,'cachedPipelineRGBABytes':cachedPixels*4,'currentSourceVsCanonicalFullRGBARechecked':True,'currentRegistryDuplicateCount':0,'encodedPreviewFramesIndependentlyDecodedAndHumanReviewed':sum(x['independentlyDecodedAndHumanReviewedFrames'] for x in gifs),'files':files,'batchHumanEvidence':batchEvidence,'actualEncodedProofs':gifs,'sourceBindings':[{'file':p,'sha256':tsha(R/p),'hashPolicy':'sha256-utf8-lf'} for p in bound],'historicalScope':'Earlier batch global runtime/registry/script hashes describe their immutable published snapshot. This final report binds the expanded current library; earlier PNG pixels and their source proofs are unchanged. Meteor05 axis clarification is metadata only.','runtimeIntegrated':False,'CodeAcknowledged':False,'deployed':False,'gameplayBalanceVerified':False,'playURL':None,'remainingOutsideSkillArt':['Code event/renderer integration and actual gameplay balance','Boss animation contract and production','Arena modules and story/cutscene sequence']}
(O/'n54-legend-skills-final-qa.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
print(json.dumps({k:report[k] for k in ['artPass','skills','canonicalSheets','authoredFXPhases','originalGenerationsIncludingRejectedHistory','cachedPipelineNativePixels','cachedPipelineRGBABytes','encodedPreviewFramesIndependentlyDecodedAndHumanReviewed','runtimeIntegrated']}))
