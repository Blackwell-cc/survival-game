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
    owner=Path('C:/Users/Phanu/AppData/Local/Temp/codex-clipboard-399ae6a1-bd8a-4eb0-b793-4096e9d55bd3.png')
    entry['referenceInputs']=[{'absolutePath':str(owner),'sha256':hashlib.sha256(owner.read_bytes()).hexdigest(),'role':'owner-selected wardrobe/effect identity; freshly rendered, never cropped from poster'}]
    if entry['key'] in ['warrior-selected','mage-selected']:
        cls=entry['key'].split('-')[0];ref=own/'identity'/f'{cls}-reference.png'
        entry['referenceInputs'].append({'path':ref.relative_to(own).as_posix(),'sha256':hashlib.sha256(ref.read_bytes()).hexdigest(),'role':'original HERO5 face/proportions input; retained unchanged even after new motion-base proof binding'})
with p.open('w',encoding='utf-8',newline='\n') as f:json.dump(data,f,ensure_ascii=False,indent=2);f.write('\n')
print(json.dumps({'verifiedOriginalRawCopies':len(data)}))
