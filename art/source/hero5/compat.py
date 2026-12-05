"""Prepare old 2/4/3/1-frame file-name candidates from approved new artwork.
They stay outside art/incoming until the code lead has bound the new rig/scale.
No new poses are created or counted. Requires a hash-bound motion review.
"""
import argparse, hashlib, json
from pathlib import Path
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('--review',required=True);p.add_argument('--out',default='art/source/hero5/compat-candidates');a=p.parse_args()
root=Path.cwd();review=json.loads((root/a.review).read_text('utf8'));approved={x['file']:x for x in review['assets']};out=root/a.out;out.mkdir(parents=True,exist_ok=True)
mapping={'idle':('2f',[0,2]),'run':('4f',[0,2,4,6]),'attack':('3f',[0,2,5]),'hurt':('1f',[0])};modern={'idle':4,'run':8,'attack':6,'hurt':2};assets=[]
for cls in ['warrior','mage']:
    for state,(suffix,indices) in mapping.items():
        name=f'hero_{cls}_default_{state}_{modern[state]}f.png';src=root/'art/incoming'/name;data=src.read_bytes();digest=hashlib.sha256(data).hexdigest()
        if approved.get(name,{}).get('sha256')!=digest or approved[name].get('motionPass') is not True:raise ValueError('Source motion not reviewed: '+name)
        image=Image.open(src).convert('RGBA');result=Image.new('RGBA',(len(indices)*192,192))
        for i,k in enumerate(indices):result.paste(image.crop((k*192,0,(k+1)*192,192)),(i*192,0))
        target=out/f'hero_{cls}_default_{state}_{suffix}.png';result.save(target)
        assets.append({'candidate':str(target.relative_to(root)).replace('\\','/'),'intendedCanonical':'art/incoming/'+target.name,'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'derivedFrom':'art/incoming/'+name,'sourceSha256':digest,'sourceFrameIndices':indices,'cell':192,'drawScale':.5,'groundPivot':[96,168],'newArtPosesAdded':0})
manifest={'task':'HERO5','status':'checked-name-compatibility candidates, not selected or activated','reason':'Current renderer needs new0.5draw scale and measured192rig first;64/cell would violate the selected larger size.','assets':assets,'warning':'Use modern4/8/6/6/2/6 sheets when code support is ready. These aliases are a bridge only, not extra authored animation.'}
(out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf8',newline='\n');print(json.dumps({'candidates':len(assets),'path':str(out),'activated':False}))
