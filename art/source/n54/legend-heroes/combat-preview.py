"""Source animation inspection only; dynamic world/FX gameproof belongs to Head."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json
own=Path(__file__).resolve().parent;root=own.parents[3];out=root/'docs/art-previews'
meta=json.loads((out/'n54-legend-hero-combat.json').read_text(encoding='utf-8'))
font=ImageFont.load_default(size=19)
states=sorted(set(s for cm in meta['classes'].values() for s in cm['states']))
for state in states:
    classes=[c for c in ['warrior','mage'] if state in meta['classes'].get(c,{}).get('states',{})]
    count=meta['classes'][classes[0]]['states'][state]['frames'];frames=[]
    for n in range(count):
        canvas=Image.new('RGBA',(512*len(classes),570),(22,18,35,255));d=ImageDraw.Draw(canvas)
        for col,cls in enumerate(classes):
            e=meta['classes'][cls]['states'][state];im=Image.open(root/e['file']).convert('RGBA').crop((n*256,0,(n+1)*256,256))
            canvas.alpha_composite(im.resize((512,512),Image.Resampling.NEAREST),(col*512,35))
            d.text((col*512+18,8),f'{cls.upper()} {state.upper()} phase{n+1}/{count} | DETAILx2',font=font,fill='#f0d79f')
        d.text((18,546),'Source motion inspection 140ms/phase; runtime timing in manifest unchanged. No FX/runtime capture.',font=font,fill='#c9bad8')
        frames.append(canvas.convert('RGB'))
    p=out/f'n54-legend-hero-combat-{state}.gif';frames[0].save(p,save_all=True,append_images=frames[1:],duration=140,loop=0,disposal=2)
print(json.dumps({'inspectionStates':states,'previewFrameMs':140,'runtimeTimingChanged':False}))
