"""Exact rectangular pixel extraction requested by the owner, not generative replacement art.
Run from repo root. Crops are source studies; baked text/dynamic areas are explicitly recorded.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json, hashlib, math
ROOT=Path.cwd();OWN=ROOT/'art/source/town-reference-v4';OUT=ROOT/'docs/art-previews'
REF=Image.open(OWN/'reference.png').convert('RGBA');assert REF.size==(1536,1024)
def sha(b):return hashlib.sha256(b).hexdigest()
def savejson(path,obj):path.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
def font(n):return ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',n)
RECTS={
 'player-hud':[0,0,279,92], 'portrait':[1,1,92,90],
 'player-name-level':[92,12,264,36], 'hp-heart':[94,38,115,59], 'secondary-star':[94,58,114,79],
 'hp-bar':[117,37,265,58], 'secondary-bar':[117,58,265,79],
 'top-notification':[1181,4,1227,51], 'top-mail':[1227,4,1273,51],
 'top-social':[1273,4,1318,51], 'top-menu':[1317,3,1362,51],
 'town-name':[1372,4,1535,45], 'channel':[1467,31,1536,62],
 'minimap':[1365,52,1536,227],
 'chat-full':[6,860,375,1018], 'chat-tab-general':[7,861,104,899],
 'chat-tab-guild':[103,861,187,895], 'chat-tab-party':[186,861,271,895],
 'chat-messages':[8,891,373,1016], 'chat-input':[14,976,368,1011], 'chat-emote':[17,980,42,1006],
 'skill-dock':[515,933,1045,1018], 'potion-panel':[958,936,1045,1018],
 'menu-dock':[1133,937,1536,1020],
 'label-guild':[694,80,861,128], 'label-training':[332,162,529,212],
 'label-blacksmith':[1114,184,1284,230], 'label-potion':[328,351,484,401],
 'label-quest':[1071,359,1265,413],
}
for i in range(8):
    x=534+52*i;RECTS[f'skill-slot-{i+1}']=[x,949,x+46,1010]
    RECTS[f'skill-icon-{i+1}']=[x+5,955,x+40,991]
RECTS['potion-icon']=[980,955,1012,994]
for i,n in enumerate(['character','bag','skills','quests','guild','friends','settings']):
    x=1134+57*i;RECTS['menu-'+n]=[x,938,min(x+60,1536),1016]
    RECTS['menu-icon-'+n]=[x+14,947,min(x+49,1536),985]
for n,box in [('guild',[704,92,735,121]),('training',[345,172,377,202]),('blacksmith',[1128,192,1161,221]),('potion',[341,362,371,392]),('quest',[1084,370,1115,400])]:RECTS['label-icon-'+n]=box

DYNAMIC={
 'player-hud':dict(areas=[[94,15,261,35],[121,40,260,55],[121,62,260,76]],content='portrait/name/level/class/HP/secondary values must bind to live player; no new mana mechanic implied'),
 'town-name':dict(areas=[[1390,13,1521,34]],content='actual translated town name; reference name is sample'),
 'channel':dict(areas=[[1478,36,1514,55]],content='actual channel only if available; visually retain slot with unavailable state rather than omitting layout'),
 'minimap':dict(areas=[[1375,63,1528,215]],content='render current real world and marker inside circular frame; baked map is a reference sample'),
 'chat-full':dict(areas=[[21,901,363,976],[48,981,353,1005]],content='actual log/chat data, not baked Aster/Celica/Rin dialogue'),
 'skill-dock':dict(areas=[[543,990,940,1009],[997,987,1041,1007]],content='actual skill bindings/locks/cooldowns/inventory; reference eight slots remain visible'),
 'top-mail':dict(areas=[[1253,5,1270,25]],content='notification badge is real unread count only; no fake message'),
}
MAJOR=['player-hud','top-notification','top-mail','top-social','top-menu','town-name','channel','minimap','chat-full','skill-dock','menu-dock']
records=[]
for name,box in RECTS.items():
    im=REF.crop(tuple(box));path=OWN/'ui-crops'/f'{name}.png';im.save(path)
    records.append(dict(id=name,path=path.relative_to(ROOT).as_posix(),rect=box,size=list(im.size),
        sourcePixelSha256=sha(im.tobytes()),pngSha256=sha(path.read_bytes()),
        exactSourcePixels=True,hasScenePixelsAtOuterRectangleEdges=True,
        readyForRuntime=False,usage='source extraction; needs alpha edge separation and dynamic-content layering before runtime',
        dynamic=DYNAMIC.get(name)))

# This image proves actual extracted UI colours/art at reference coordinates on a neutral surface.
# It is deliberately labelled a static study, not an implemented game or an editable UI library.
plate=Image.new('RGBA',REF.size,'#242830')
for name in MAJOR:plate.alpha_composite(REF.crop(tuple(RECTS[name])),tuple(RECTS[name][:2]))
d=ImageDraw.Draw(plate);d.text((120,310),'EXACT SOURCE UI PIXELS',font=font(42),fill='#efd08a')
d.text((120,375),'1536 x 1024 reference coordinate canvas',font=font(25),fill='#e2e6eb')
d.text((120,430),'Static source extraction: text / minimap / sample data remain baked in.',font=font(21),fill='#aebac8')
d.text((120,470),'Not runtime, not a fake playable town. Dynamic areas are listed in JSON.',font=font(21),fill='#aebac8')
plate.convert('RGB').save(OUT/'town-reference-v4-ui-extracted.png')

card=Image.new('RGB',(1536,math.ceil(len(records)/6)*170),'#111722');d=ImageDraw.Draw(card)
for i,a in enumerate(records):
    x=i%6*256;y=i//6*170;im=Image.open(ROOT/a['path']).convert('RGBA');s=min(1,244/im.width,132/im.height)
    if s<1:im=im.resize((round(im.width*s),round(im.height*s)),Image.Resampling.NEAREST)
    card.paste(im,(x+6,y+28),im);d.text((x+6,y+7),a['id'],font=font(14),fill='#e7c16d')
    d.text((x+6,y+150),'EXACT CROP '+str(a['size']),font=font(12),fill='#adb9c5')
card.save(OUT/'town-reference-v4-ui-contact.png')

# Body rectangles manually observed in the reference, excluding speech bubbles, labels and shadows.
NPCS=[
 ('training-left',[132,269,153,310]),('training-centre',[202,260,222,301]),
 ('guild-step',[734,237,755,275]),('guild-right',[795,198,817,235]),
 ('smith-left',[1045,274,1068,312]),('smith-right',[1072,279,1092,315]),
 ('potion-front',[372,494,395,531]),('quest-front',[1162,480,1184,517]),
 ('plaza-west',[539,505,564,541]),('plaza-centre',[605,539,633,578]),
 ('plaza-east',[969,487,991,525]),('market-front',[788,674,809,713]),
 ('portal-west',[1224,602,1248,642]),('portal-east',[1398,615,1421,652]),
 ('south-market',[968,673,990,711])]
ns=sorted(b[3]-b[1] for _,b in NPCS);median=ns[len(ns)//2]
annotated=REF.copy();d=ImageDraw.Draw(annotated)
for id,b in NPCS:
    d.rectangle(tuple(b),outline='#54f0dd',width=1);d.text((b[2]+2,b[1]),str(b[3]-b[1]),font=font(11),fill='#54f0dd',stroke_width=1,stroke_fill='#111722')
annotated.convert('RGB').save(OUT/'town-reference-v4-npc-measurements.png')
layout={
 'schemaVersion':1,'task':'TOWN-REFERENCE-v4','reference':dict(path='art/source/town-reference-v4/reference.png',size=[1536,1024],sha256=sha((OWN/'reference.png').read_bytes())),
 'ownerCorrection':dict(date='2026-12-06',rejectedVersion='town-layout-v3 / c024604',direction='Match reference exactly: frame art, icons, crops, positions, city composition and NPC scale; do not reinterpret as an approximate old-asset plan',onlyFlattenedReferenceAvailable=True),
 'units':'referenceScreenPixels; NOT world coordinates',
 'uiCrops':records,'majorPanels':MAJOR,
 'referenceViewport':dict(width=1536,height=1024,aspect=1.5,baselineTolerancePx=0,
    otherAspect='uniform fit to reference canvas; no nonuniform stretch. 1920x1080 content1620x1080 atx150. Exact claim applies to reference-space fixed chrome only, never dynamic data or generated background'),
 'npcMeasurements':dict(method='manual body rectangles, integer extrema exclusive, approximately +/-2 reference px; exclude speech/name/shadow',bodies=[dict(id=id,rect=b,height=b[3]-b[1]) for id,b in NPCS],medianBodyHeight=median,
    target='body height approx38 reference px (observed range36..41); no global NPC scale shared with HERO5 battle sprites',
    scaleFormula='npcDrawScale = targetReferenceHeight * referenceCanvasFit / (sourceOpaqueBodyHeight * townCameraZoom)',
    existingBody46Example=dict(referenceHeight=median,referenceViewportScale=median/46,fullHdUniformFit=1080/1024,fullHdHeight=median*1080/1024,ifCamera1_6875ThenDrawScale=median*(1080/1024)/(46*1.6875))),
 'landmarks':[
  dict(id='guild',visibleRect=[575,0,961,258],groundFront=[770,248]),
  dict(id='training',visibleRect=[260,63,552,314],groundFront=[416,291]),
  dict(id='smith',visibleRect=[1027,103,1389,351],groundFront=[1204,325]),
  dict(id='potion',visibleRect=[230,304,514,533],groundFront=[378,507]),
  dict(id='quest',visibleRect=[1070,372,1265,502],groundFront=[1174,490]),
  dict(id='fountain',visibleRect=[650,298,899,537],groundFront=[778,503]),
  dict(id='social',visibleRect=[55,460,334,700],groundFront=[193,635]),
  dict(id='market-west',visibleRect=[525,607,709,746],groundFront=[621,714]),
  dict(id='market-east',visibleRect=[854,594,1062,745],groundFront=[968,716]),
  dict(id='crystal',visibleRect=[1273,512,1411,645],groundFront=[1341,625]),
  dict(id='south-gate',visibleRect=[599,716,949,898],groundFront=[777,872])],
 'cityProjection':dict(plazaOuterEllipse=[477,256,1051,660],fountainGroundCentre=[778,467],
   requirement='Match reference screen composition, building/actor ratios, blue civic roofs, purple potion/social tent, split markets, river cascades, density and elevation. Old N50 assets retained only if they actually match; no blanket preserve-old-roof-colours rule',
   visibleRectIsNotCollider=True,occludedGeometry='not supplied in this flattened image; generated restoration cannot be certified pixel-identical'),
 'status':dict(sourcePixelExtraction='complete',dynamicUiLayerSeparation='pending',cleanCityPlate='pending generation and comparison',runtime='not implemented or deployed',pixelExactWholeGame=False)}
savejson(OUT/'town-reference-v4.json',layout)
print(json.dumps(dict(crops=len(records),allExtractedPixelsExact=True,npcMedian=median,npcFullHdHeight=median*1080/1024)))
