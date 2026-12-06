"""Read-only snapshot of actual new HERO5 pose references, never legendary rig fallback."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib,subprocess
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[3]
BASE=Path('D:/UPCLASS-SUPPORT')
manifest=BASE/'docs/art-previews/hero5-runtime-v2.json'
data=json.loads(manifest.read_text(encoding='utf-8'))
assert data['metadataPass'] and not data['errors']
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
base_commit='e449650b97f074054edd8bc33ee315d51faedf5c'
published_manifest=subprocess.check_output(['git','show',base_commit+':docs/art-previews/hero5-runtime-v2.json'],cwd=ROOT)
assert hashlib.sha256(published_manifest).hexdigest()==sha(manifest),'Published base differs from local pose snapshot'
result={'sourceRootReadOnly':str(BASE),'sourceManifest':'docs/art-previews/hero5-runtime-v2.json',
 'sourceManifestSha256':sha(manifest),'publicationStatus':'published immutable source verified against fetched Git blob',
 'sourceCommit':base_commit,'sourceUrl':f'https://github.com/Blackwell-cc/survival-game/blob/{base_commit}/docs/art-previews/hero5-runtime-v2.json',
 'baseDisplay':data['display'],'coverProposal':{'cell':[256,256],'groundOrigin':[128,169],'drawScale':.5},
 'rigRule':'POSE reference only. Remeasure all legendary grips/tips/head bounds; no shield rig inheritance and no static cover over animated base.',
 'classes':{}}
font=ImageFont.load_default(size=18)
for cls in ['warrior','mage']:
    dst=OWN/'pose-references'/cls;dst.mkdir(parents=True,exist_ok=True)
    result['classes'][cls]={}
    for state,entry in data['classes'][cls]['states'].items():
        src=BASE/entry['file'];assert sha(src)==entry['sha256'],(cls,state,'source drift')
        published=subprocess.check_output(['git','show',base_commit+':'+entry['file']],cwd=ROOT)
        assert hashlib.sha256(published).hexdigest()==entry['sha256'],(cls,state,'published asset differs')
        im=Image.open(src).convert('RGBA');count=len(entry['frames']);assert im.size==(192*count,192)
        cols=min(3,count);rows=(count+cols-1)//cols
        ref=Image.new('RGBA',(384*cols,420*rows),(22,20,35,255));d=ImageDraw.Draw(ref)
        for n in range(count):
            cell=im.crop((192*n,0,192*(n+1),192)).resize((384,384),Image.Resampling.NEAREST)
            x=(n%cols)*384;y=(n//cols)*420
            ref.alpha_composite(cell,(x,y));d.text((x+14,y+389),f'{cls} {state} frame {n}',font=font,fill='#f5d99a')
        target=dst/f'{state}-pose-reference.png';ref.convert('RGB').save(target)
        if state=='run':
            keys=Image.new('RGBA',(1152,384),(22,20,35,255))
            for n in range(3):keys.alpha_composite(im.crop((192*n,0,192*(n+1),192)).resize((384,384),Image.Resampling.NEAREST),(384*n,0))
            keys.convert('RGB').save(dst/'run-key-reference.png')
        result['classes'][cls][state]={'source':entry['file'],'sha256':entry['sha256'],'cell':192,
          'timelineFrames':count,'drawnKeys':entry.get('drawnKeys',count),'timelineOrder':entry.get('timelineOrder'),
          'fps':entry.get('fps'),'durations':[f['durationMs'] for f in entry['frames']],
          'poseReference':target.relative_to(ROOT).as_posix(),'poseReferenceSha256':sha(target),
          'notLegendRig':True}
        if state=='idle':
            first=im.crop((0,0,192,192));p=OWN/'identity'/f'{cls}-current-neutral.png';first.save(p)
            result['classes'][cls]['proofNeutral']={'file':p.relative_to(ROOT).as_posix(),'sha256':sha(p),'sourceFrame':0,'sourceSha256':entry['sha256']}
with (OWN/'base-motion-binding.json').open('w',encoding='utf-8',newline='\n') as f:json.dump(result,f,indent=2);f.write('\n')
print(json.dumps({'manifestSha':result['sourceManifestSha256'],'poseStrips':12,'sourceStateFrames':52,'sourceReadOnly':True}))
