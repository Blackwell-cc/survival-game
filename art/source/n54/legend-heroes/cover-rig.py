"""Selected-cover landmarks, measured on actual cover pixels; no base/shield rig fallback."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,math,hashlib,copy
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[3];OUT=ROOT/'docs/art-previews'
meta=json.loads((OUT/'n54-legend-hero-cover.json').read_text(encoding='utf-8'))
neutral=json.loads((OWN/'neutral-rig.json').read_text(encoding='utf-8'))['classes']
walk={
 'warrior':[
  dict(grip=[96,132],fist=[89,125,104,141],offhandFist=[151,120,164,136],weaponTip=[34,192],headBoundsIncludingHat=[88,41,157,99],brim=70,brimPoint=[140,70]),
  dict(grip=[96,131],fist=[89,124,104,140],offhandFist=[153,117,167,132],weaponTip=[34,192],headBoundsIncludingHat=[88,41,157,99],brim=70,brimPoint=[140,70]),
  dict(grip=[96,132],fist=[89,125,104,141],offhandFist=[150,120,165,136],weaponTip=[33,193],headBoundsIncludingHat=[87,41,157,99],brim=70,brimPoint=[140,70])],
 'mage':[
  dict(grip=[165,115],fist=[158,107,173,124],offhandFist=[80,130,96,145],weaponTip=[176,40],headBoundsIncludingHat=[73,41,160,106],brim=75,brimPoint=[140,75]),
  dict(grip=[165,115],fist=[158,107,173,124],offhandFist=[92,131,107,147],weaponTip=[176,40],headBoundsIncludingHat=[73,41,160,106],brim=75,brimPoint=[140,75]),
  dict(grip=[165,116],fist=[158,108,173,125],offhandFist=[78,130,98,145],weaponTip=[177,40],headBoundsIncludingHat=[73,41,160,106],brim=75,brimPoint=[140,75])]
}
def snap(im,p,r=4):
    if im.getpixel(tuple(p))[3]:return p
    options=[(x,y) for y in range(max(0,p[1]-r),min(256,p[1]+r+1)) for x in range(max(0,p[0]-r),min(256,p[0]+r+1)) if im.getpixel((x,y))[3]]
    assert options,('No opaque point',p)
    return list(min(options,key=lambda q:(q[0]-p[0])**2+(q[1]-p[1])**2))
def gem(im):
    points=[(x,y) for y in range(50,80) for x in range(163,191) if (lambda p:p[3] and p[0]>p[1]*1.4 and p[2]>p[1]*1.3 and p[2]>90)(im.getpixel((x,y)))]
    assert points
    centre=[round(sum(p[0] for p in points)/len(points)),round(sum(p[1] for p in points)/len(points))]
    return snap(im,centre)
overlay=Image.new('RGBA',(2048,1100),(22,19,36,255));font=ImageFont.load_default(size=17)
for row,(cls,cm) in enumerate(meta['classes'].items()):
    for state,sm in cm['states'].items():
        sheet=Image.open(ROOT/sm['file']).convert('RGBA');out=[]
        for n in range(sm['frames']):
            im=sheet.crop((n*256,0,(n+1)*256,256))
            if state=='idle':
                r=copy.deepcopy(neutral[cls]);r['headBoundsIncludingHat']=r.pop('headBoundsIncludingDiadem',r.get('headBoundsIncludingHat'))
                for key in ['grip','weaponTip','weaponAxisPoint','brimPoint','gemLightCenter','bookPoint','effectAnchor']:
                    if key in r:r[key][1]+=23
                for key in ['fist','offhandFist','headBoundsIncludingHat']:
                    if key in r:r[key][1]+=23;r[key][3]+=23
                r['brim']+=23
            else:r=copy.deepcopy(walk[cls][[0,1,2,1][n]])
            adjustments=[]
            for key in ['grip','weaponTip','brimPoint']:
                before=r[key];r[key]=snap(im,before)
                if before!=r[key]:adjustments.append({'point':key,'before':before,'after':r[key]})
            r['weaponAxisPoint']=gem(im) if cls=='mage' else r['weaponTip']
            if cls=='mage':r['gemLightCenter']=r['weaponAxisPoint'];r['bookPoint']=[210,114]
            g=r['grip'];b=r['fist'];assert b[0]<=g[0]<b[2] and b[1]<=g[1]<b[3],(cls,state,n,'fist excludes grip')
            axis=r['weaponAxisPoint'];r['weaponAngleDegrees']=round(math.degrees(math.atan2(axis[0]-g[0],-(axis[1]-g[1])))%360,2)
            r.update(index=n,groundOrigin=[128,192],footPixelRow=191,cell=[256,256],bodyBounds=im.getbbox(),
              sourceSha256=sm['sha256'],frameSha256=sm['frameSha256'][n],sourceState=state,bodyAnimationRig=True,
              angleConvention='0 up,90 right,clockwise',boxConvention='maxima exclusive',release=False,
              emitter=axis,emitterRole='staff gem' if cls=='mage' else 'sword tip',measuredPointAdjustments=adjustments)
            out.append(r)
            if state=='idle' and n>0:continue
            if state=='run' and n==3:continue
            col=0 if state=='idle' else n+1
            large=im.resize((512,512),Image.Resampling.NEAREST);d=ImageDraw.Draw(large)
            for k,c in [('fist','#67ef8f'),('offhandFist','#43c9ff'),('headBoundsIncludingHat','#f1bd66')]:
                if k in r:d.rectangle(tuple(v*2 for v in r[k]),outline=c,width=2)
            for k,c in [('grip','#67ef8f'),('weaponTip','#ff7764'),('weaponAxisPoint','#f2ed6b'),('brimPoint','#ef9cea'),('groundOrigin','#ffffff')]:
                x,y=r[k];d.ellipse((x*2-3,y*2-3,x*2+3,y*2+3),fill=c)
            overlay.alpha_composite(large,(col*512,row*550));d=ImageDraw.Draw(overlay)
            d.text((col*512+15,row*550+518),cls+' '+state+' '+str(n),font=font,fill='#efd99e')
        sm['rig']=out
meta['rigScope']='Actual selected idle/run only; other states absent, never filled from base'
meta['rigMeasuredOnSelectedCoverPixels']=True
with (OUT/'n54-legend-hero-cover.json').open('w',encoding='utf-8',newline='\n') as f:json.dump(meta,f,indent=2);f.write('\n')
overlay.convert('RGB').save(OUT/'n54-legend-hero-cover-anchors.png')
print(json.dumps({'rigTimelineFrames':12,'baseRigFallback':False,'CodeAcknowledged':False}))
