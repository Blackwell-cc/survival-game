from pathlib import Path
import json,hashlib
own=Path(__file__).resolve().parent;p=own/'combat-generation.json';data=json.loads(p.read_text(encoding='utf-8'))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for e in data:
    assert sha(own/e['raw'])==sha(Path(e['generatedAbsolutePath']))
    e['rawSha256']=sha(own/e['raw']);e['originalSha256']=e['rawSha256'];e['sourceCopyByteIdentical']=True
    e['referenceInputs']=[{'file':r,'sha256':sha(own/r),'role':'selected identity' if 'selected' in r else 'published base pose only; old equipment never copied'} for r in e['references']]
with p.open('w',encoding='utf-8',newline='\n') as f:json.dump(data,f,indent=2);f.write('\n')
print(json.dumps({'combatGenerationRawsVerified':len(data)}))
