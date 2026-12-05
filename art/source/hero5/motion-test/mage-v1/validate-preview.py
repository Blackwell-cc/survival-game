"""Run after npm art COPY for the two candidates; inspect GIF bytes actually delivered."""
from pathlib import Path
from PIL import Image
import json,hashlib
ROOT=Path(__file__).resolve().parents[5]
BASE=Path(__file__).resolve().parent
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
p=BASE/'preview.json';r=json.loads(p.read_text(encoding='utf-8'));results=[]
for field in ['candidateRun','candidateIdle']:
 src=ROOT/r[field];out=ROOT/'art/.scratch/hero5-motion-test-mage'/src.name
 assert src.read_bytes()==out.read_bytes()
 a=Image.open(src).convert('RGBA');b=Image.open(out).convert('RGBA');assert a.tobytes()==b.tobytes()
 assert set(a.getchannel('A').get_flattened_data())=={0,255}
 assert len({c[:3] for c in a.get_flattened_data() if c[3]})<=64
 results.append({'file':r[field],'sha256':sha(src),'pipelineCopyExact':True,'rgbaPixelExact':True,'sourceSize':list(a.size)})
for rec in json.loads((BASE/'baseline.json').read_text('utf-8'))['unchangedCanonical']:
 assert sha(ROOT/rec['file'])==rec['sha256']
gifs=[]
for suffix,n,ms in [('walk-compare',8,800),('idle-compare',4,1000),('game-scale',8,800)]:
 path=ROOT/f'docs/art-previews/hero5-motion-test-mage-{suffix}.gif';dur=[];right=[]
 with Image.open(path) as im:
  assert im.n_frames==n
  for i in range(im.n_frames):
   im.seek(i);f=im.convert('RGBA');assert f.getchannel('A').getextrema()==(255,255);dur.append(im.info['duration'])
   if suffix=='idle-compare':right.append(hashlib.sha256(f.crop((480,0,960,440)).tobytes()).hexdigest())
 assert sum(dur)==ms
 if right:assert len(set(right))==1
 gifs.append({'file':path.relative_to(ROOT).as_posix(),'sha256':sha(path),'decodedFrames':n,'totalDurationMs':sum(dur),'allOpaque':True,'idleRightPanelPixelIdentical':len(set(right))==1 if right else None})
r['technicalQA']={'npmArt':'2/2 passed COPY192','candidates':results,'gifDecode':gifs,'canonicalBaselineUnchanged':True,'visualStatus':'Deputy inspected all8 native poses and loop transition plus actual GIF decoded frames; owner motion acceptance pending','idleAuthoredNewPoses':0,'idleSource':'Approved neutral idle frame0, intentionally static as owner permitted'}
r['generationHistory']=[{'raw':f,'sha256':sha(BASE/f),'prompt':prompt,'promptSha256':sha(BASE/prompt),'role':role} for f,prompt,role in [('short-step.raw.png','short-step.prompt.txt','first compact test, superseded'),('opposite-half.raw.png','opposite-half.prompt.txt','opposite-leg anatomical correction guide, superseded'),('final-eight.raw.png','final-eight.prompt.txt','selected test source, all8 final poses')]]
r['validatorSha256']=sha(__file__)
p.write_text(json.dumps(r,indent=2)+'\n',encoding='utf-8',newline='\n')
print(json.dumps({'pipelinePassed':2,'runPoses':8,'idleMotion':'zero','headTopNativeY':r['headTopY'],'canonicalUntouched':True,'actualGIFsDecoded':3}))
