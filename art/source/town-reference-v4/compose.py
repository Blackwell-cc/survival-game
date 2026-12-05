"""Build the new reference-based plate + measured-scale actor proof and UI layers.
Raster edits: source crops/masks requested by owner; no redraw of visible UI pixels.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib,math,random
ROOT=Path.cwd();OWN=ROOT/'art/source/town-reference-v4';OUT=ROOT/'docs/art-previews'
M=json.loads((OUT/'town-reference-v4.json').read_text(encoding='utf-8'))
REF=Image.open(OWN/'reference.png').convert('RGBA');CITY=Image.open(OWN/'city-clean.generated.png').convert('RGBA')
assert CITY.size==REF.size==(1536,1024)
RUNTIME=OWN/'runtime-ui';RUNTIME.mkdir(exist_ok=True)
def sha(b):return hashlib.sha256(b).hexdigest()
def write(p,d):p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
def font(n):return ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',n)
R={a['id']:a for a in M['uiCrops']}
MASKS={
 'player-hud':dict(poly=[[71,4],[272,4],[278,10],[278,80],[272,87],[71,87]],circles=[[1,1,91,91]]),
 'top-notification':dict(roundRect=[1183,6,1225,49],radius=7),
 'top-mail':dict(roundRect=[1229,6,1270,49],radius=7),
 'top-social':dict(roundRect=[1275,6,1316,49],radius=7),
 'top-menu':dict(roundRect=[1319,5,1359,49],radius=7),
 'town-name':dict(poly=[[1380,6],[1526,6],[1533,13],[1533,40],[1380,44],[1374,37],[1374,13]]),
 'channel':dict(roundRect=[1469,34,1535,59],radius=8),
 'minimap':dict(circles=[[1367,54,1536,225]]),
 'chat-full':dict(poly=[[14,862],[97,862],[104,868],[265,865],[272,872],[272,890],[366,892],[374,899],[374,1009],[368,1016],[13,1016],[7,1010],[7,869]]),
 'skill-dock':dict(poly=[[523,936],[946,936],[960,944],[960,1010],[948,1017],[523,1017],[515,1009],[515,944]],extraPolys=[[[971,939],[1034,939],[1043,947],[1043,1008],[1035,1017],[968,1017],[959,1009],[959,947]]]),
 'menu-dock':dict(poly=[[1149,940],[1177,940],[1188,947],[1197,941],[1234,941],[1245,949],[1254,942],[1289,942],[1301,949],[1310,941],[1346,941],[1359,948],[1368,942],[1404,942],[1417,948],[1425,941],[1462,941],[1473,949],[1481,941],[1518,941],[1534,949],[1534,1009],[1526,1017],[1145,1017],[1134,1008],[1134,952]]),
 'label-guild':dict(roundRect=[697,87,858,126],radius=9),
 'label-training':dict(roundRect=[338,167,526,208],radius=9),
 'label-blacksmith':dict(roundRect=[1118,188,1281,226],radius=9),
 'label-potion':dict(roundRect=[332,356,482,397],radius=9),
 'label-quest':dict(roundRect=[1075,365,1262,409],radius=9)
}
STATIC={};CLEAN={};PROOF=Image.new('RGBA',REF.size);proof_records=[]
for name,spec in MASKS.items():
    a=R[name];x0,y0,x1,y1=a['rect'];mask=Image.new('L',REF.size);d=ImageDraw.Draw(mask)
    if spec.get('poly'):d.polygon([tuple(p) for p in spec['poly']],fill=255)
    for poly in spec.get('extraPolys',[]):d.polygon([tuple(p) for p in poly],fill=255)
    for box in spec.get('circles',[]):d.ellipse(tuple(box),fill=255)
    if spec.get('roundRect'):d.rounded_rectangle(tuple(spec['roundRect']),radius=spec['radius'],fill=255)
    raw=REF.crop((x0,y0,x1,y1));raw.putalpha(mask.crop((x0,y0,x1,y1)))
    raw.save(RUNTIME/(name+'-sample.png'));STATIC[name]=raw
    # All retained RGB values are original. Alpha mask only cuts the outside of the source art.
    assert raw.convert('RGB').tobytes()==REF.crop((x0,y0,x1,y1)).convert('RGB').tobytes()
    PROOF.alpha_composite(raw,(x0,y0))
    clean=raw.copy();ca=clean.getchannel('A');cd=ImageDraw.Draw(ca)
    dynamic=a.get('dynamic') or {}
    for box in dynamic.get('areas',[]):cd.rectangle((box[0]-x0,box[1]-y0,box[2]-x0,box[3]-y0),fill=0)
    if name=='player-hud':
        # The owner provided no portrait-free frame. This opening is a crop boundary, not a fabricated
        # claim to recover gold border pixels hidden by the original face/hat.
        cd.ellipse((7-x0,7-y0,85-x0,85-y0),fill=0)
    if name.startswith('label-'):
        # Preserve icon and outer frame; place real i18n text in the cutout over a dark DOM backing.
        left={'label-guild':738,'label-training':379,'label-blacksmith':1163,'label-potion':374,'label-quest':1117}[name]
        cd.rectangle((left-x0,10,x1-x0-12,y1-y0-10),fill=0)
    clean.putalpha(ca);clean.save(RUNTIME/(name+'-chrome.png'));CLEAN[name]=clean
    proof_records.append(dict(id=name,referenceRect=a['rect'],mask=spec,
        samplePath=(RUNTIME/(name+'-sample.png')).relative_to(ROOT).as_posix(),samplePngSha256=sha((RUNTIME/(name+'-sample.png')).read_bytes()),
        chromePath=(RUNTIME/(name+'-chrome.png')).relative_to(ROOT).as_posix(),chromePngSha256=sha((RUNTIME/(name+'-chrome.png')).read_bytes()),
        retainedRgbExact=True,alphaSteps=[0,255],sampleHasBakedData=True,
        chromeBacking='Dynamic cutouts must have DOM/Canvas dark backing or live bar/minimap/portrait beneath; never display sample values as live data',
        edgeCaveat='flattened source anti-alias edge is opaque, original scene RGB cannot be unmixed into perfect alpha; mask contour is manual +/-1px'))

# The reference UI is static sample-data art in this visual proof. Real game uses chrome + bindings.
NPC_FILES={
 'guard':'npc_guard_idle_2f.png','trainer':'npc_trainer_idle_2f.png','smith':'npc_blacksmith_idle_2f.png',
 'potion':'npc_apothecary_idle_2f.png','elder':'npc_elder_idle_2f.png','inn':'npc_innkeeper_idle_2f.png',
 'merchant':'npc_merchant_idle_2f.png','stylist':'npc_stylist_idle_2f.png'}
ACTORS=[]
def actor(id,role,x,y,target=38):
    file=NPC_FILES[role];path=ROOT/'art/incoming'/file;sheet=Image.open(path).convert('RGBA');cell=sheet.height;im=sheet.crop((0,0,cell,cell));box=im.getbbox();bodyh=box[3]-box[1]
    assert cell==192 and bodyh==150
    scale=.25;size=[round(cell*scale)]*2;render=im.resize(tuple(size),Image.Resampling.BILINEAR)
    pivot=[96,169];top=[round(x-pivot[0]*scale),round(y-pivot[1]*scale)]
    ACTORS.append(dict(id=id,semanticRole=role,file='art/incoming/'+file,sha256=sha(path.read_bytes()),cell=cell,frames=2,originNative=pivot,
        referenceGround=[x,y],worldGround=[x*2,y*2],sourceBodyHeight=bodyh,targetReferenceBodyHeight=37.5,worldDrawScale=.5,drawScaleAtReference=scale,previewBodyHeight=render.getbbox()[3]-render.getbbox()[1],topLeft=top))
    return render,top

NAMED=[('guard','guard',745,272),('trainer','trainer',482,305),('smith','smith',1079,311),('potion','potion',383,529),('quest-keeper','elder',1174,517),('elder','elder',664,391),('inn','inn',176,589),('stylist','stylist',281,640),('merchant','merchant',626,717)]
# Townfolk are ambient NPCs, not fake online players. Positions follow observed reference people.
AMBIENT=[(143,309),(212,300),(549,222),(808,235),(1055,312),(525,403),(515,348),(889,407),(552,540),(619,577),(977,525),(433,609),(431,537),(207,666),(306,672),(750,668),(799,715),(979,715),(1155,600),(1200,558),(1260,586),(1236,640),(1261,681),(1294,689),(1370,690),(1410,653),(1456,656),(1175,703)]
im=CITY.copy()
queue=[]
for id,role,x,y in NAMED:
    spr,top=actor(id,role,x,y);queue.append((y,spr,top))
roles=['guard','merchant','stylist','trainer','inn']
for i,(x,y) in enumerate(AMBIENT):
    spr,top=actor('townfolk-'+str(i),roles[i%len(roles)],x,y,36 if i%4==0 else 38);queue.append((y,spr,top))
rig=json.loads((ROOT/'docs/art-previews/hero5-runtime-v2.json').read_text(encoding='utf-8'))
h=rig['classes']['mage']['states']['idle'];hs=Image.open(ROOT/h['file']).convert('RGBA').crop((0,0,192,192));hero_scale=.25;hero=hs.resize((round(192*hero_scale),)*2,Image.Resampling.BILINEAR)
hero_ground=[844,387];hero_top=[round(hero_ground[0]-96*hero_scale),round(hero_ground[1]-169*hero_scale)]
queue.append((hero_ground[1],hero,hero_top))
for y,spr,top in sorted(queue,key=lambda a:a[0]):im.alpha_composite(spr,tuple(top))
im.alpha_composite(PROOF)
im.convert('RGB').save(OUT/'town-reference-v4-composite.png')
PROOF.save(OUT/'town-reference-v4-ui-layer-sample.png')

# A truthful side-by-side scale study: actual current source NPC at v3 scale and measured v4 size.
scale_card=Image.new('RGB',(1536,420),'#111722');d=ImageDraw.Draw(scale_card)
d.text((28,20),'NPC scale / reference38px at1536x1024 (FullHD uniform-fit ~40px)',font=font(24),fill='#f1d384')
for i,role in enumerate(['guard','trainer','smith','potion','elder','inn','merchant','stylist']):
    file=NPC_FILES[role];src=Image.open(ROOT/'art/incoming'/file).convert('RGBA').crop((0,0,192,192));body=src.getbbox();x=25+i*188
    # Cards enlarged x3 for inspection, labels show the real display size.
    target=.25;small=src.resize((48,48),Image.Resampling.BILINEAR)
    d.text((x,74),role,font=font(17),fill='#fff0d0');scale_card.paste(small.resize((small.width*3,small.height*3),Image.Resampling.NEAREST),(x,112),small.resize((small.width*3,small.height*3),Image.Resampling.NEAREST))
    d.text((x,310),f'{body[3]-body[1]} native -> 37.5 ref px',font=font(14),fill='#aee3d6')
    d.text((x,336),'detail enlarged x3',font=font(13),fill='#a6b5c5')
scale_card.save(OUT/'town-reference-v4-npc-scale.png')

# Navigation is specified in reference projection coordinates, never inferred from visible roofs.
NAV=[
 [[701,1009],[848,1009],[848,901],[856,842],[844,751],[808,707],[705,707],[695,751],[701,841]],
 [[478,334],[618,251],[903,251],[1034,336],[1057,512],[991,618],[877,665],[651,667],[518,610],[462,492]],
 [[489,335],[509,309],[505,295],[472,295],[440,300],[405,308],[391,327],[422,358]],
 [[462,491],[390,504],[321,528],[342,572],[409,553],[506,515]],
 [[518,610],[433,645],[377,699],[315,731],[103,728],[63,685],[57,591],[97,562],[207,592],[342,589],[392,563]],
 [[1034,336],[1111,355],[1270,355],[1300,338],[1278,325],[1120,323],[1095,296],[1046,289]],
 [[1050,438],[1136,493],[1251,494],[1305,518],[1275,555],[1178,564],[1088,526],[1038,501]],
 [[1042,548],[1114,555],[1200,566],[1309,545],[1413,552],[1475,594],[1485,675],[1411,721],[1236,726],[1168,697],[1083,629],[1011,614]],
 [[652,667],[705,699],[698,738],[623,741],[544,718],[530,684]],
 [[880,662],[854,706],[879,739],[1026,733],[1056,692],[1005,642]]]
BLOCKS=[dict(id='fountain',shape='ellipse',bounds=[664,411,890,513]),dict(id='guild-stepback',shape='rect',bounds=[645,0,920,235])]
navmask=Image.new('L',(1536,1024));d=ImageDraw.Draw(navmask)
for poly in NAV:d.polygon([tuple(p) for p in poly],fill=255)
for b in BLOCKS:
    if b['shape']=='ellipse':d.ellipse(tuple(b['bounds']),fill=0)
    else:d.rectangle(tuple(b['bounds']),fill=0)
navmask.save(OWN/'walkable-mask.png')
debug=CITY.copy();overlay=Image.new('RGBA',CITY.size);a=Image.new('RGBA',CITY.size,'#44d0bb');a.putalpha(navmask.point(lambda v:45 if v else 0));debug.alpha_composite(a);d=ImageDraw.Draw(debug)
for p in NAV:d.line([tuple(x) for x in p+[p[0]]],fill='#8bffeb',width=2)
for a in ACTORS:
    x,y=a['referenceGround'];d.ellipse((x-3,y-3,x+3,y+3),fill='#ffe894')
debug.convert('RGB').save(OUT/'town-reference-v4-navigation.png')

M['runtimeUiLayers']=proof_records
M['cityPlate']=dict(path='art/source/town-reference-v4/city-clean.generated.png',size=list(CITY.size),sha256=sha((OWN/'city-clean.generated.png').read_bytes()),
    method='built-in image_gen edit of owner flattened reference; removed HUD/sign text/people and restored occluded scenery',
    pixelExact=False,visuallyReviewed=True,claim='scene composition restored close to source; cannot assert pixel equality for newly reconstructed or regenerated content')
M['actors']=ACTORS
M['townHero']=dict(file=h['file'],sha256=h['sha256'],cell=192,originNative=[96,169],bodyNative=150,targetReferenceHeight=37.5,drawScaleAtReference=hero_scale,worldDrawScale=.5,referenceGround=hero_ground,worldGround=[x*2 for x in hero_ground],
    scope='Town reference-scale proof only; existing approved battle rig/locomotion source unchanged')
M['navigation']=dict(units='reference-projected ground pixels',walkablePolygons=NAV,blockers=BLOCKS,mask='art/source/town-reference-v4/walkable-mask.png',
    maskSha256=sha((OWN/'walkable-mask.png').read_bytes()),diagnosticOnly=True,
    requiredBeforeRuntime='Add foreground occlusion/water/rail/steps collision audit against restored scene; do not substitute roof rectangles for foot-space; no runtime pathfinding claim')
M['status'].update(sourcePixelExtraction='complete65',dynamicUiLayerSeparation='16 masked chrome/sample pairs; runtime bindings and portrait-frame occlusion restoration still require Code/art integration',
    cleanCityPlate='built-in edit complete, visually reviewed; not pixel-exact',runtime='not implemented or deployed',pixelExactWholeGame=False)
M['previews']={p.name:sha(p.read_bytes()) for p in OUT.glob('town-reference-v4-*.png')}
M['uiFixedPixelAudit']=dict(retainedUiPixelsExact=True,proofIsStaticSampleData=True,notWholeGamePixelExact=True)
M['sharedActorContract']=dict(ownerConfirmed='NPCs/PCs use same scale and style as main heroes',cell=192,bodyNative=150,origin=[96,169],footPixelRow=168,worldDrawScale=.5,
    worldUnitsPerReferencePixel=2,worldSize=[3072,2048],townCameraAtReference=.5,bodyReferencePixels=37.5,
    rule='NPC and player use exactly the same native/world/camera scale. Do not use old NPC64 sizing or adjust NPC separately to fit the scene.',npcManifest='docs/art-previews/town-reference-v4-npc.json',
    townPreviewSampling='same bilinear downsample for PC and NPC at small whole-city framing; native192 PNG alpha remains0/255 and pixels unchanged',
    referenceBodyRasterCoverage=dict(npc=[min(a['previewBodyHeight'] for a in ACTORS),max(a['previewBodyHeight'] for a in ACTORS)],player=hero.getbbox()[3]-hero.getbbox()[1]))
write(OUT/'town-reference-v4.json',M)
print(json.dumps(dict(maskedUiPairs=len(proof_records),actors=len(ACTORS),targetBody=38,citySize=list(CITY.size))))
