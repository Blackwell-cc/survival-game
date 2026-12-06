"""Prompt63 PartA only. Normalize isolated originals, then compose real-scale views.
No scene-photo crops, reference pixels, runtime files, registry or PartB/C layout.
"""
from pathlib import Path
import json, hashlib, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT=Path(__file__).resolve().parents[4]
OWN=ROOT/'art/source/town-v5'; PILOT=OWN/'pilot'; WORK=OWN/'modular-work'
PRE=ROOT/'docs/art-previews'; INCOMING=ROOT/'art/incoming'
NATIVE=PILOT/'native'; NATIVE.mkdir(exist_ok=True)
NEAR=Image.Resampling.NEAREST
def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def write(p,v): p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
def relative(p): return Path(p).relative_to(ROOT).as_posix()
civic={a['id']:a for a in json.loads((WORK/'civic/pilot/generation-manifest.json').read_text())['assets']}
shops={a['id']:a for a in json.loads((WORK/'shops/generation-manifest.json').read_text())['assets']}
JOBS=[]
def add(id,src,grid,ground,palette=24,**kw):
    JOBS.append(dict(id=id,source=src,grid=grid,ground=ground,palette=palette,**kw))
add('fountain',PILOT/'fountain.raw.png',[592,660],[630,1205],48,
    ellipse=[630,990,565,170], water=[[630,520],[391,689],[862,690]])
g=civic['guild-pilot-tall']
add('guild_hall',WORK/'civic/pilot/guild-pilot-tall.raw.png',[1560,976],g['groundFoot'],48,
    polygon=g['blockingFootprint'],door=g['doorBase'],doorTop=g['doorTop'],
    lights=[[595,822],[867,822]],approach=[733,947])
add('guild_stairs',WORK/'civic/pilot/guild_stairs.raw.png',[640,300],[807,741],48,floor=True)
for id,grid in [('banner_pole',[192,400]),('flower_bed_curved',[384,192])]:
    a=civic[id];add(id,WORK/('civic/pilot/'+a['rawFile']),grid,a['groundFoot'],
        polygon=a['blockingFootprint'],**({'banner':[a['bannerAttachment']]} if id=='banner_pole' else {}))
for id,grid in [('lamp_post',[160,384]),('bench',[256,160]),('oak_green',[448,448]),('planter',[384,256])]:
    a=shops[id]; lm=a['approximateSourceLandmarks']
    kw={};poly=lm.get('physicalCore',{}).get('polygon')
    if poly: kw['polygon']=poly
    if id=='lamp_post':kw['lights']=[[538,391]]
    if id=='bench':kw['footPads']=[[[247,817],[326,818],[337,846],[293,862],[240,850]],[[1021,842],[1097,841],[1118,866],[1075,883],[1015,870]],[[411,723],[477,721],[492,742],[446,758],[404,747]],[[1183,748],[1248,745],[1265,768],[1218,784],[1176,772]]]
    if id=='oak_green':kw['polygon']=[[454,1128],[492,1086],[646,1087],[697,1142],[786,1207],[796,1226],[708,1215],[741,1258],[675,1257],[629,1239],[613,1270],[573,1253],[545,1277],[503,1263],[457,1268],[406,1261],[444,1224],[334,1231],[351,1199],[416,1161]]
    add('round_tree' if id=='oak_green' else id,WORK/('shops/'+id+'.raw.png'),grid,lm['groundFoot'],48 if id=='oak_green' else 24,**kw)
add('plaza_ring',PILOT/'plaza_ring.raw.png',[2160,960],None,32,floor=True)
add('plaza_star',PILOT/'plaza_star.raw.png',[384,256],None,32,floor=True)

assets=[];images={}
for j in JOBS:
    raw=Image.open(j['source']).convert('RGBA'); arr=np.array(raw)
    arr[:,:,3]=np.where(arr[:,:,3]>=250,255,0)
    # Visible red matte only on a transparent boundary, never legitimate gold material.
    m=arr[:,:,3]>0; adjacent=np.zeros(m.shape,bool)
    adjacent[1:]|=~m[:-1];adjacent[:-1]|=~m[1:];adjacent[:,1:]|=~m[:,:-1];adjacent[:,:-1]|=~m[:,1:]
    red=(arr[:,:,0]>240)&(arr[:,:,1]<35)&(arr[:,:,2]<35)&adjacent&m
    arr[red,3]=0;arr[arr[:,:,3]==0]=0
    raw=Image.fromarray(arr);box=raw.getbbox();crop=raw.crop(box); w,h=j['grid']
    bottom=16 if j.get('floor') else 32
    scale=min((w-32)/crop.width,(h-16-bottom)/crop.height)
    nw,nh=round(crop.width*scale),round(crop.height*scale)
    # One scale for both axes. Rounding only final sample dimensions (<1 native px).
    x=(w-nw)//2;y=h-bottom-nh
    body=Image.new('RGBA',(w,h));body.alpha_composite(crop.resize((nw,nh),NEAR),(x,y))
    alpha=body.getchannel('A')
    q=body.convert('RGB').quantize(colors=j['palette']-1,method=Image.Quantize.MEDIANCUT).convert('RGB')
    b=np.array(Image.merge('RGBA',(*q.split(),alpha)))
    pure=np.all(b[:,:,:3]==0,axis=2)&(b[:,:,3]>0);b[pure,:3]=[20,23,31]
    b[b[:,:,3]==0]=0;body=Image.fromarray(b)
    def pt(p):return [round(x+(p[0]-box[0])*nw/crop.width,3),round(y+(p[1]-box[1])*nh/crop.height,3)]
    origin=[w/2,h/2] if j['ground'] is None else pt(j['ground'])
    anchors={'units':'nativePixels','origin':origin}
    for k in ['door','doorTop','approach']:
        if j.get(k):anchors[k]=pt(j[k])
    for k in ['polygon','lights','water','banner']:
        if j.get(k):anchors[k]=[pt(v) for v in j[k]]
    if j.get('footPads'):anchors['footPads']=[[pt(p) for p in poly] for poly in j['footPads']]
    if j.get('ellipse'):
        cx,cy,rx,ry=j['ellipse'];anchors['blockingEllipse']=[*pt([cx,cy]),rx*nw/crop.width,ry*nh/crop.height]
    shadow=Image.new('RGBA',(w,h))
    if not j.get('floor'):
        # Shadow is a shallow projected physical base, not the silhouette of the roof/canopy.
        sd=ImageDraw.Draw(shadow); ox,oy=origin
        footprint=anchors.get('polygon')
        if footprint:
            sd.polygon([(min(w-3,p[0]+10),min(h-3,p[1]+12)) for p in footprint],fill=(0,0,0,255))
        elif anchors.get('footPads'):
            for pad in anchors['footPads']:sd.polygon([(min(w-3,p[0]+8),min(h-3,p[1]+10)) for p in pad],fill=(0,0,0,255))
        else:
            rx=(anchors['blockingEllipse'][2] if 'blockingEllipse' in anchors else max(8,nw*.12))
            sd.ellipse((max(2,ox-rx*.8+10),oy-12,min(w-3,ox+rx*.8+16),min(h-3,oy+14)),fill=(0,0,0,255))
    shadow.alpha_composite(body);native=shadow
    name=('town5_' if j['id'].startswith('plaza_') else 'prop_town5_')+j['id']+'.png'
    native.save(NATIVE/name); dest=INCOMING/name
    native.resize((w*2,h*2),NEAR).save(dest)
    pixels=np.array(native);colors=np.unique(pixels[pixels[:,:,3]>0,:3],axis=0)
    assert len(colors)<=j['palette'],(name,len(colors))
    assert set(np.unique(pixels[:,:,3]))=={0,255}
    a=dict(id=j['id'],file=relative(dest),nativeFile=relative(NATIVE/name),grid=[w,h],worldSize=[w/2,h/2],inputScale=2,drawScale=.5,
        layer='flatGround' if j.get('floor') else 'standing',anchors=anchors,bodyBounds=list(body.getbbox()),
        source=relative(j['source']),sourceSha256=sha(j['source']),prompt=relative(j['source']).replace('.raw.png','.prompt.txt'),
        sourceSize=list(raw.size),sourceCrop=list(box),sourceToNative={'uniformFitScale':scale,'roundedOutputSize':[nw,nh],'offset':[x,y]},
        sourceAlphaThreshold=250,redMatteBoundaryRemoved=int(red.sum()),sha256=sha(dest),nativeRgbaSha256=hashlib.sha256(native.tobytes()).hexdigest(),
        colors=len(colors),paletteMax=j['palette'],alpha=[0,255],shadowColor='#000000',shadowRuntimeOpacity=.22,
        smoke=[],runtimeIntegrated=False)
    a['promptSha256']=sha(ROOT/a['prompt'])
    if a['id']=='guild_hall':a['doorHeightWorld']=(anchors['door'][1]-anchors['doorTop'][1])*.5
    if a['id']=='guild_stairs':
        anchors['walkableTopPolygon']=[pt(p) for p in [[170,154],[1535,154],[1535,725],[170,725]]]
        a['blockingPolicy']='Walkable ground, retain side cheeks as optional edge blockers at layout stage.'
    assets.append(a);images[j['id']]=native

# Measured placements are pilot-only, not a premature PartC layout.
placements=[('plaza_ring',1546,924),('plaza_star',1534,1146),('guild_stairs',1540,646),('guild_hall',1540,496),
 ('fountain',1556,1006),('flower_bed_curved',1556,1078),
 ('bench',1300,1080),('bench',1800,1080),('bench',1285,835),('bench',1805,835),
 ('lamp_post',1210,1035),('lamp_post',1880,1035),('lamp_post',1275,760),('lamp_post',1800,760),
 ('banner_pole',1180,925),('banner_pole',1910,925),('banner_pole',1340,625),('banner_pole',1760,625),
 ('round_tree',1050,1060),('round_tree',2020,1060),('round_tree',1120,630),('round_tree',1980,630),
 ('planter',1310,648),('planter',1750,648)]
amap={a['id']:a for a in assets}
actorFiles=['hero_mage_default_idle_2f.png','npc_guard_idle_2f.png','npc_merchant_idle_2f.png']
actors=[]
for f,pos in zip(actorFiles,[[1546,1100],[1360,1000],[1725,1100]]):
    im=Image.open(INCOMING/f).convert('RGBA');assert im.size==(384,192),(f,im.size)
    frame=im.crop((0,0,192,192))
    actors.append(dict(file='art/incoming/'+f,sha256=sha(INCOMING/f),frameIndex=0,origin=[96,169],world=pos,im=frame))
tiles={};bindings=[]
for f in ['tile_town_cobble_a.png','tile_town_cobble_b.png','tile_town_grass_a.png']:
    im=Image.open(INCOMING/f).convert('RGBA'); assert im.width==im.height
    factor=im.width//128;assert factor>=1
    tile=im.resize((128,128),NEAR)
    assert tile.resize(im.size,NEAR).tobytes()==im.tobytes(),f
    tiles[f]=tile;bindings.append(dict(file='art/incoming/'+f,sha256=sha(INCOMING/f),nativeGrid=[128,128],worldSize=[64,64]))

def runtimeShadow(im):
    v=np.array(im);m=(v[:,:,3]>0)&np.all(v[:,:,:3]==0,axis=2);v[m,3]=56;return Image.fromarray(v)

def render(size,zoom,center,path):
    width,height=size; left=center[0]-width/zoom/2;top=center[1]-height/zoom/2
    canvas=Image.new('RGBA',size,(86,104,65,255))
    # Tile placements use shared world-edge rounding to avoid artificial screen seams.
    for gy in range(math.floor(top/64),math.ceil((top+height/zoom)/64)):
        for gx in range(math.floor(left/64),math.ceil((left+width/zoom)/64)):
            x0=round((gx*64-left)*zoom);x1=round(((gx+1)*64-left)*zoom)
            y0=round((gy*64-top)*zoom);y1=round(((gy+1)*64-top)*zoom)
            inPlaza=(((gx+.5)*64-1546)/650)**2+(((gy+.5)*64-924)/440)**2<1.15
            f=('tile_town_cobble_a.png' if (gx+gy)%3 else 'tile_town_cobble_b.png') if inPlaza or abs((gx+.5)*64-1540)<165 else 'tile_town_grass_a.png'
            canvas.alpha_composite(tiles[f].resize((x1-x0,y1-y0),NEAR),(x0,y0))
    def draw(im,origin,wx,wy):
        factor=.5*zoom; w=round(im.width*factor);h=round(im.height*factor)
        x=round((wx-left)*zoom-origin[0]*factor);y=round((wy-top)*zoom-origin[1]*factor)
        canvas.alpha_composite(runtimeShadow(im).resize((w,h),NEAR),(x,y))
    for id,x,y in placements:
        if amap[id]['layer']=='flatGround':draw(images[id],amap[id]['anchors']['origin'],x,y)
    ordered=[(y,0,id,x) for id,x,y in placements if amap[id]['layer']=='standing']
    ordered.extend((a['world'][1],1,i,a['world'][0]) for i,a in enumerate(actors))
    for y,kind,id,x in sorted(ordered):
        if kind:draw(actors[id]['im'],actors[id]['origin'],x,y)
        else:draw(images[id],amap[id]['anchors']['origin'],x,y)
    canvas.save(path)
    return dict(file=relative(path),size=list(size),cameraZoom=zoom,cameraCenterWorld=center,
        visibleWorld=[width/zoom,height/zoom],worldRect=[left,top,width/zoom,height/zoom],
        heroNativeBody150ScreenPixels=150*.5*zoom,sha256=sha(path),hud=False,runtimeCapture=False)

views=[render((1920,1080),1.6875,[1546,900],PRE/'town-v5-pilot-gameview-1920.png'),
    render((390,844),390/440,[1546,900],PRE/'town-v5-pilot-gameview-phone.png'),
    render((1920,1080),1.6875,[1540,690],PRE/'town-v5-pilot-gameview-north-1920.png')]
# Separate object atlas is evidence of modular pieces, not a zoomed-out gameplay image.
atlas=Image.new('RGBA',(1920,1440),(42,46,49,255));d=ImageDraw.Draw(atlas)
for i,a in enumerate(assets):
    col=i%4;row=i//4;im=runtimeShadow(images[a['id']]);s=min(440/im.width,400/im.height)
    thumb=im.resize((round(im.width*s),round(im.height*s)),NEAR)
    x=col*480+(480-thumb.width)//2;y=row*480+30
    atlas.alpha_composite(thumb,(x,y));d.text((col*480+12,row*480+446),a['id']+'  '+str(a['grid']),fill='white')
atlas.save(PRE/'town-v5-pilot-pieces.png')
overlay=Image.new('RGBA',(1920,1440),(42,46,49,255));d=ImageDraw.Draw(overlay)
for i,a in enumerate(assets):
    col=i%4;row=i//4;im=images[a['id']];s=min(440/im.width,400/im.height)
    x=col*480+(480-round(im.width*s))//2;y=row*480+30
    overlay.alpha_composite(im.resize((round(im.width*s),round(im.height*s)),NEAR),(x,y))
    def pp(p):return (x+p[0]*s,y+p[1]*s)
    ox,oy=pp(a['anchors']['origin']);d.line((ox-8,oy,ox+8,oy),fill='#00ffff',width=2);d.line((ox,oy-8,ox,oy+8),fill='#00ffff',width=2)
    if a['anchors'].get('polygon'):d.line([pp(p) for p in a['anchors']['polygon']]+[pp(a['anchors']['polygon'][0])],fill='#ff8888',width=2)
    for key,color in [('door','#00ff00'),('doorTop','#00ff00')]:
        if a['anchors'].get(key):
            px,py=pp(a['anchors'][key]);d.ellipse((px-4,py-4,px+4,py+4),fill=color)
    d.text((col*480+12,row*480+446),a['id'],fill='white')
overlay.save(PRE/'town-v5-pilot-anchors.png')
report=dict(task='TOWN-V5 prompt63 PartA',date='2026-12-06',status='pilot-art-awaiting-owner-review',
    artDensity=2,world=[3072,2048],sourceStructure='art/source/town-v5/structure.json',sourceStructureSha256=sha(OWN/'structure.json'),
    assets=assets,pilotPlacements=[dict(id=id,footWorld=[x,y]) for id,x,y in placements],
    actors=[{k:v for k,v in a.items() if k!='im'} for a in actors],reusedTiles=bindings,views=views,
    fullPartBAndC='HELD until queue records owner approval of PartA',runtimeIntegrated=False,
    notes=['Main and north views share exact stage camera; no zoomout to force whole district on screen.',
    'Guild/fountain/star original front anchors span650world; one640world view cannot include the entire north facade and south star.',
    'All native assets generated in isolation and uniformly fitted. Full reference pixels are never sampled.',
    'Body pureblack remapped to dark nonblack. Exactly black is reserved for code-opacity floor shadow.',
    'Native origins are measured physical foot points, never normalized to a guessed canvas centre.'])
write(PRE/'town-v5-pilot-assets.json',report)
print(json.dumps({'assets':len(assets),'views':views,'guildDoorHeightWorld':amap['guild_hall']['doorHeightWorld']},indent=2))
