"""Measured selected-neutral landmarks only. Never used as all-pose fallback."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,math,hashlib
OWN=Path(__file__).resolve().parent;OUT=OWN.parents[3]/'docs/art-previews'
spec={
 'warrior':dict(headBoundsIncludingDiadem=[92,20,159,78],headIncludesHat=True,brim=49,brimPoint=[141,49],
    grip=[89,111],fist=[82,103,98,117],offhandFist=[150,103,162,117],weaponTip=[19,166],weaponAxisPoint=[19,166],
    weaponRole='greatsword; no shield',effectAnchor=[57,140]),
 'mage':dict(headBoundsIncludingHat=[76,20,159,84],headIncludesHat=True,brim=53,brimPoint=[142,53],
    grip=[165,94],fist=[158,86,173,102],offhandFist=[88,103,103,119],weaponTip=[178,18],weaponAxisPoint=[179,42],
    gemLightCenter=[179,42],bookPoint=[210,91],weaponRole='ring staff; floating book is independent layer',effectAnchor=[179,42])}
def snap(im,p):
    if im.getpixel(tuple(p))[3]:return p
    points=[(x,y) for y in range(max(0,p[1]-5),min(256,p[1]+6)) for x in range(max(0,p[0]-5),min(256,p[0]+6)) if im.getpixel((x,y))[3]]
    assert points,('No opaque landmark near',p)
    return list(min(points,key=lambda q:(q[0]-p[0])**2+(q[1]-p[1])**2))
combined=Image.new('RGB',(2048,1080),(24,21,37));font=ImageFont.load_default(size=17);records={}
for col,(cls,r) in enumerate(spec.items()):
    p=OWN/f'{cls}-static-cover.png';im=Image.open(p).convert('RGBA')
    for key in ['grip','weaponTip','weaponAxisPoint','brimPoint','gemLightCenter']:
        if key in r:r[key]=snap(im,r[key])
    g=r['grip'];tip=r['weaponAxisPoint'];r['weaponAngleDegrees']=round(math.degrees(math.atan2(tip[0]-g[0],-(tip[1]-g[1])))%360,2)
    box=r['fist'];assert box[0]<=g[0]<box[2] and box[1]<=g[1]<box[3]
    r.update(cell=[256,256],groundOrigin=[128,169],footPixelRow=168,angleConvention='0 up,90 right,clockwise',
      boxConvention='maxima exclusive',state='neutral static only',bodyAnimationRig=False,sourceSha256=hashlib.sha256(p.read_bytes()).hexdigest())
    # Detail overlay has a coordinate grid, and marker colours have an explicit legend below.
    canvas=Image.new('RGBA',(1024,1024),(24,21,37,255));canvas.alpha_composite(im.resize((1024,1024),Image.Resampling.NEAREST))
    d=ImageDraw.Draw(canvas)
    for c in range(0,256,16):
        d.line((c*4,0,c*4,1024),fill=(170,150,210,45));d.line((0,c*4,1024,c*4),fill=(170,150,210,45))
        d.text((c*4+2,2),str(c),font=font,fill='#bca9cc');d.text((2,c*4+2),str(c),font=font,fill='#bca9cc')
    for key,colour in [('fist','#67ef8f'),('offhandFist','#42c6ff'),('headBoundsIncludingHat','#e4b95f'),('headBoundsIncludingDiadem','#e4b95f')]:
        if key in r:d.rectangle(tuple(v*4 for v in r[key]),outline=colour,width=2)
    for key,colour in [('grip','#67ef8f'),('weaponTip','#ff7264'),('weaponAxisPoint','#f0ef65'),('brimPoint','#f9b8f8'),('groundOrigin','#e9e9ff')]:
        x,y=r[key];d.ellipse((x*4-5,y*4-5,x*4+5,y*4+5),fill=colour)
    combined.paste(canvas.convert('RGB'),(col*1024,0));records[cls]=r
d=ImageDraw.Draw(combined);d.text((24,1035),'Neutral-only measured rig | green: weapon grip/fist | blue: free hand | red: tip | yellow: axis/gem | pink: brim | white: ground',font=font,fill='#efdba8')
combined.save(OUT/'n54-legend-hero-neutral-rig.png')
with (OWN/'neutral-rig.json').open('w',encoding='utf-8',newline='\n') as f:json.dump({'scope':'selected static neutral only; all animation poses must be remeasured','classes':records},f,indent=2);f.write('\n')
print(json.dumps({k:{'grip':v['grip'],'axis':v['weaponAxisPoint'],'angle':v['weaponAngleDegrees']} for k,v in records.items()}))
