"""Transform actually measured selected-art landmarks through saved packing registration."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,math,copy
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[3];OUT=ROOT/'docs/art-previews'
meta=json.loads((OUT/'n54-legend-hero-combat.json').read_text(encoding='utf-8'));points=json.loads((OWN/'combat-landmarks.json').read_text(encoding='utf-8'))['classes']
groups=[]
def snap(im,p):
    if im.getpixel(tuple(p))[3]:return p
    candidates=[(x,y) for y in range(max(0,p[1]-5),min(256,p[1]+6)) for x in range(max(0,p[0]-5),min(256,p[0]+6)) if im.getpixel((x,y))[3]]
    assert candidates,('No opaque measured landmark near',p)
    return list(min(candidates,key=lambda q:(q[0]-p[0])**2+(q[1]-p[1])**2))
for cls,cm in meta['classes'].items():
    for state,sm in cm['states'].items():
        sheet=Image.open(ROOT/sm['file']).convert('RGBA');rigs=[];frames=[]
        for n,cal in enumerate(sm['registration']):
            im=sheet.crop((n*256,0,(n+1)*256,256));raw=points[cls][state][n];scale=cal['uniformScale'];pos=cal['placement'];crop=cal['crop']
            def transform(p):return [round((p[0]-crop[0])*scale)+pos[0],round((p[1]-crop[1])*scale)+pos[1]]
            r={};adjust=[]
            for key in ['grip','weaponTip','offhand','brimPoint','gemLightCenter']:
                if key not in raw:continue
                if raw[key] is None:r[key]=None;continue
                proposed=transform(raw[key]);r[key]=snap(im,proposed)
                if proposed!=r[key]:adjust.append({'point':key,'before':proposed,'after':r[key]})
            r['headBoundsIncludingHat']=transform(raw['headBox'][:2])+transform(raw['headBox'][2:])
            r['headBoundsIncludingHat'][1]=max(2,r['headBoundsIncludingHat'][1]-3)
            g=r['grip'];r['fist']=[g[0]-6,g[1]-6,g[0]+7,g[1]+7]
            o=r['offhand'];r['offhandFist']=[o[0]-7,o[1]-7,o[0]+8,o[1]+8] if o else None
            if o is None:r['offhandReason']='Free hand fully concealed under torso/robe in this resting pose; no invented anchor.'
            r['freePalmCentre']=r['offhand'];axis=r.get('gemLightCenter',r['weaponTip'])
            r['weaponAxisPoint']=axis;r['weaponAngleDegrees']=round(math.degrees(math.atan2(axis[0]-g[0],-(axis[1]-g[1])))%360,2)
            r.update(index=n,groundOrigin=[128,192],footPixelRow=191,cell=[256,256],bodyBounds=im.getbbox(),
               brim=r['brimPoint'][1],headIncludesHat=True,emitter=axis,emitterRole='staff gem' if cls=='mage' else 'sword tip',
               release=n in sm['releaseFrames'],durationMs=sm['durations'][n],measuredPointAdjustments=adjust,
               sourceSha256=sm['sha256'],frameSha256=sm['frameSha256'][n],
               angleConvention='0 up,90 right,clockwise',boxConvention='maxima exclusive')
            if cls=='mage' and state=='cast':
                assert o is not None;r['emitter']=o;r['emitterRole']='free palm';r['chargePoint']=o
            if state=='death':r['supportContactPixelRow']=191;r['groundRegistrationNote']='Support contact/body-weapon floor plane; fallen boots need not be the lowest pixel.'
            rigs.append(r);frames.append(im)
        sm['rig']=rigs;sm['rigStatus']='measured on actual selected sprites; visual overlay review pending';groups.append((cls,state,frames,rigs))
overlay=Image.new('RGBA',(1536,len(groups)*1100),(22,18,35,255));font=ImageFont.load_default(size=18);d=ImageDraw.Draw(overlay)
for group,(cls,state,frames,rigs) in enumerate(groups):
    for n,(im,r) in enumerate(zip(frames,rigs)):
        pic=im.resize((512,512),Image.Resampling.NEAREST);pd=ImageDraw.Draw(pic)
        for k,c in [('fist','#66ed8e'),('offhandFist','#44cbff'),('headBoundsIncludingHat','#f2bd66')]:
            if r.get(k) is not None:pd.rectangle(tuple(v*2 for v in r[k]),outline=c,width=2)
        for k,c in [('grip','#66ed8e'),('weaponTip','#ff7764'),('weaponAxisPoint','#f1ef65'),('freePalmCentre','#44cbff'),('brimPoint','#f39cec'),('groundOrigin','#ffffff')]:
            if r.get(k) is None:continue
            x,y=r[k];pd.ellipse((x*2-3,y*2-3,x*2+3,y*2+3),fill=c)
        x=(n%3)*512;y=group*1100+(n//3)*550;overlay.alpha_composite(pic,(x,y));d.text((x+16,y+519),f'{cls} {state} {n}',font=font,fill='#efd99e')
overlay.convert('RGB').save(OUT/'n54-legend-hero-combat-anchors.png')
for state in sorted(set(g[1] for g in groups)):
    selected=[i for i,g in enumerate(groups) if g[1]==state]
    page=Image.new('RGB',(1536,1100*len(selected)),(22,18,35))
    for j,i in enumerate(selected):page.paste(overlay.crop((0,i*1100,1536,(i+1)*1100)).convert('RGB'),(0,j*1100))
    page.save(OUT/f'n54-legend-hero-combat-{state}-anchors.png')
with (OUT/'n54-legend-hero-combat.json').open('w',encoding='utf-8',newline='\n') as f:json.dump(meta,f,indent=2);f.write('\n')
print(json.dumps({'rigFrames':sum(len(g[3]) for g in groups),'baseRigFallback':False}))
