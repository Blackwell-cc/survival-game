"""Planning estimate only: project selected weapon extents onto published base poses.
This is not artwork, not a substitute rig, and never a final pixel-bound guarantee.
"""
from pathlib import Path
import json,subprocess,math,hashlib
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[3]
binding=json.loads((OWN/'base-motion-binding.json').read_text(encoding='utf-8'))
raw=subprocess.check_output(['git','show',binding['sourceCommit']+':'+binding['sourceManifest']],cwd=ROOT)
assert hashlib.sha256(raw).hexdigest()==binding['sourceManifestSha256']
base=json.loads(raw);rig=json.loads((OWN/'neutral-rig.json').read_text(encoding='utf-8'))['classes']
# Measured coarse envelopes from own selected native neutral art, not another game's reference.
outlines={
 'warrior':[[17,168],[41,137],[57,123],[53,109],[69,104],[74,94],[84,99],[90,108],[104,105],[98,117],[88,128],[76,130],[51,153]],
 'mage':[[176,18],[185,26],[197,33],[198,52],[186,67],[173,76],[166,105],[163,143],[157,164],[151,151],[157,112],[162,76],[160,64],[153,53],[155,34],[165,27]]}
records=[];warnings=[]
for cls in ['warrior','mage']:
    neutral=rig[cls];g=neutral['grip'];old=math.radians(neutral['weaponAngleDegrees'])
    bg=base['classes'][cls]['states']['idle']['frames'][0]['grip']
    delta=[g[0]-(bg[0]+32),g[1]-bg[1]]
    for state,data in base['classes'][cls]['states'].items():
        for f in data['frames']:
            angle=math.radians(f['weaponAngleDegrees'])-old;c=math.cos(angle);s=math.sin(angle)
            target=[f['grip'][0]+32+delta[0],f['grip'][1]+23+delta[1]]
            projected=[]
            for p in outlines[cls]:
                x=p[0]-g[0];y=p[1]-g[1]
                projected.append([target[0]+c*x-s*y,target[1]+s*x+c*y])
            box=[math.floor(min(p[0] for p in projected)),math.floor(min(p[1] for p in projected)),math.ceil(max(p[0] for p in projected)),math.ceil(max(p[1] for p in projected))]
            needs=box[0]<2 or box[1]<2 or box[2]>254 or box[3]>254
            entry={'class':cls,'state':state,'frame':f['index'],'projectedWeaponBounds':box,'needsPoseExtentReview':needs}
            records.append(entry)
            if needs:warnings.append(entry)
out={'scope':'planning projection only; actual generated pixel margins still require QA','cell':[256,256],'groundOrigin':[128,192],
 'baseCommit':binding['sourceCommit'],'baseSha256':binding['sourceManifestSha256'],'bodyScaleChanges':False,
 'method':'coarse selected-neutral weapon envelope rotated at published base weapon angle; neutral grip delta retained; not a generated-frame rig',
 'projectedPoses':records,'warnings':warnings,'finalArtPassClaimed':False}
with (OWN/'projected-bounds.json').open('w',encoding='utf-8',newline='\n') as f:json.dump(out,f,indent=2);f.write('\n')
print(json.dumps({'poses':len(records),'warnings':warnings,'actualArtPassClaimed':False}))
