"""Promote only the two checked N53e sheets; never rewrite the accepted bubble or other assets."""
from pathlib import Path
from PIL import Image
import json,hashlib,shutil
ROOT=Path(__file__).resolve().parents[2];P=ROOT/'docs/art-previews';spec=json.loads((ROOT/'art/source/n53e-generation-inputs.json').read_text(encoding='utf-8'))
draft=json.loads((ROOT/'art/.scratch/n53/shield-manifest.json').read_text(encoding='utf-8'));old=json.loads((P/'n53-shield-manifest.json').read_text(encoding='utf-8'))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for n,h in spec['n53Before'].items():assert sha(ROOT/'art/incoming'/n)==h,n
for n,h in spec['n52Before'].items():assert sha(ROOT/'art/incoming'/n)==h,n
replacements={}
for n in spec['fixedFiles']:
 a=next(a for a in draft['assets'] if a['file']==n);source=ROOT/a['path'];im=Image.open(source).convert('RGBA')
 assert sha(source)==a['sha256'] and im.size==(a['cell']*a['frameCount'],a['cell'])
 for i in range(a['frameCount']):assert im.crop((i*192+64,64,i*192+128,128)).getchannel('A').getextrema()==(0,0),(n,i)
 a['path']='art/incoming/'+n;a['provenance']['task']='N53e';a['provenance']['baselineRevision']=spec['baselineRevision'];a['provenance']['baselineSha256']=spec['n53Before'][n]
 replacements[n]=(a,source)
for n,(a,source) in replacements.items():shutil.copyfile(source,ROOT/a['path'])
old['assets']=[replacements[a['file']][0] if a['file'] in replacements else a for a in old['assets']]
old['n53e']=dict(status='Revised, awaiting Claude review',unchangedOtherN53=17,unchangedN52b=25,centralClearBox=[64,64,128,128])
(P/'n53-shield-manifest.json').write_text(json.dumps(old,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
for n,h in spec['n53Before'].items():
 if n not in spec['fixedFiles']:assert sha(ROOT/'art/incoming'/n)==h,n
for n,h in spec['n52Before'].items():assert sha(ROOT/'art/incoming'/n)==h,n
print('Promoted2 N53e sheets; other17 N53 and25 N52b exact; all20 centre windows alpha0')
