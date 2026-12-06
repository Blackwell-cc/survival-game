from pathlib import Path
import json,hashlib
own=Path(__file__).resolve().parent;p=own/'cover-generation.json';data=json.loads(p.read_text(encoding='utf-8'))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for entry in data:
    assert sha(own/entry['raw'])==sha(Path(entry['generatedAbsolutePath']))
    entry['rawSha256']=sha(own/entry['raw']);entry['originalSha256']=entry['rawSha256'];entry['sourceCopyByteIdentical']=True
    entry['referenceInputs']=[{'file':ref,'sha256':sha(own/ref),'role':'pose guide only; no guide marks in output' if 'guide' in ref else 'selected identity or published base posture reference'} for ref in entry['references']]
with p.open('w',encoding='utf-8',newline='\n') as f:json.dump(data,f,indent=2);f.write('\n')
print(json.dumps({'bodyGenerationRaws':len(data),'explicitlyRejected':sum(e['status'].startswith('REJECTED') for e in data)}))
