from pathlib import Path
import json,hashlib
own=Path(__file__).resolve().parent
p=own/'generation.json';data=json.loads(p.read_text(encoding='utf-8'))
for entry in data:
    original=Path(entry['generatedAbsolutePath']);raw=own/entry['raw']
    original_sha=hashlib.sha256(original.read_bytes()).hexdigest()
    assert original_sha==hashlib.sha256(raw.read_bytes()).hexdigest(),entry['key']
    entry['originalSha256']=original_sha
    entry['rawSha256']=original_sha
    entry['sourceCopyByteIdentical']=True
with p.open('w',encoding='utf-8',newline='\n') as f:json.dump(data,f,ensure_ascii=False,indent=2);f.write('\n')
print(json.dumps({'verifiedOriginalRawCopies':len(data)}))
