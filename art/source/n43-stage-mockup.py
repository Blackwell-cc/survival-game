#!/usr/bin/env python3
"""Compose N43 before/after at native world scale. Free dependency: Pillow."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageChops
from functools import lru_cache
import json, hashlib, random, math, re
R=Path(__file__).resolve().parents[2];O=R/'docs/art-previews';N=Image.Resampling.NEAREST
M=json.loads((O/'n43-stage-kit.json').read_text(encoding='utf-8'));D={a['file']:a for a in M['assets']};REF={}
assert len(D)==24
try:F=ImageFont.truetype('C:/Windows/Fonts/consola.ttf',14)
except OSError:F=ImageFont.load_default()
@lru_cache(None)
def asset(file,new=False,cell=0):
    p=R/('art/incoming' if new else 'public/assets')/file;REF[str(p.relative_to(R)).replace('\\','/')]=hashlib.sha256(p.read_bytes()).hexdigest()
    im=Image.open(p).convert('RGBA')
    if new:im=im.resize(tuple(D[file]['grid']),N)
    if cell:im=im.crop((0,0,cell,im.height))
    return im
def foot(bg,file,pos,new=False,cell=0,shadow=False,flip=False,tint=1):
    im=asset(file,new,cell).copy();bb=im.getbbox();anchor=D[file]['feet'] if new else [im.width//2,bb[3]-1]
    if flip:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    if shadow:
        rx=min(25,max(7,(bb[2]-bb[0])*.27));ry=max(2,rx*.23)
        ImageDraw.Draw(bg).ellipse((pos[0]-rx,pos[1]-ry,pos[0]+rx,pos[1]+ry),fill='#182d2b')
    if tint!=1:im.putdata([tuple(round(v*tint) for v in p[:3])+(p[3],) for p in im.getdata()])
    bg.alpha_composite(im,(round(pos[0]-anchor[0]),round(pos[1]-anchor[1])))
def patch(bg,file,pos,flip=False):
    im=asset(file,True).copy()
    if flip:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    bg.alpha_composite(im,(round(pos[0]-im.width/2),round(pos[1]-im.height/2)))
def beam(bg,pos):
    im=asset('tile_fx_mf_lightshaft.png',True);layer=Image.new('RGB',bg.size)
    pix=Image.new('RGBA',im.size);pix.putdata([tuple(round(v*.3) for v in p[:3])+(p[3],) if p[3] else (0,0,0,0) for p in im.getdata()])
    layer.paste(pix.convert('RGB'),pos,pix.getchannel('A'))
    bg.paste(ImageChops.add(bg.convert('RGB'),layer).convert('RGBA'),(0,0))
def base(seed):
    rng=random.Random(seed);bg=Image.new('RGBA',(960,540))
    for y in range(0,540,64):
        for x in range(0,960,64):bg.alpha_composite(asset('tile_forest_'+('a' if rng.random()<.6 else 'b')+'.png'),(x,y))
    return bg
def road_y(x,scene):return (294 if scene=='trail' else 296)+round(6*math.sin(x/140))
def road(bg,scene,after):
    if not after:
        draw=ImageDraw.Draw(bg)
        for x in range(-20,960,34):draw.line((x,road_y(x,scene),x+21,road_y(x+21,scene)),fill='#7d7764',width=3)
        return
    fringe={tuple(bytes.fromhex(c[1:])) for c in M['forestFringePalette']};stamps=[];rng=random.Random(5317 if scene=='trail' else 5318)
    for x in range(-32,993,36):
        u=rng.random();key='a' if u<.60 else 'b' if u<.85 else 'c';im=asset('tile_road_mf_'+key+'.png',True).copy()
        if rng.random()<.5:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        if rng.random()<.5:im=im.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        stamps.append((im,(x-32,road_y(x,scene)-32+rng.choice([-2,0,2]))))
    for phase in [0,1]:
        for im,pos in stamps:
            part=Image.new('RGBA',im.size);part.putdata([p if p[3] and ((p[:3] in fringe)==(phase==0)) else (0,0,0,0) for p in im.getdata()]);bg.alpha_composite(part,pos)
def border(bg,after,scene):
    if scene!='trail':return
    if after:
        top=[(-65,108),(135,108),(335,108)];side=[(-50,y) for y in range(158,599,50)]
        for i,p in enumerate(top+side):
            f='prop_mf_treeline_'+('a' if i%2==0 else 'b')+'.png';back=(p[0],p[1]-28) if i<3 else (p[0]-28,p[1]);foot(bg,f,back,True,tint=.78)
        for i,p in enumerate(top+side):foot(bg,'prop_mf_treeline_'+('a' if i%2==0 else 'b')+'.png',p,True,flip=i%2==1)
    else:
        for x in range(15,450,72):foot(bg,'prop_mf_tree_dark.png',(x,108),shadow=True)
        for y in [218,328,438,548]:foot(bg,'prop_mf_tree_dark.png',(-4,y),shadow=True)
TRAIL_PATCHES=[('moss_a',180,150),('moss_b',630,150),('leaves_a',350,430),('roots_a',800,405),('glowmoss_a',470,180),('puddle_a',130,430),('moss_a',680,470),('moss_b',900,230)]
POND_PATCHES=[('moss_b',200,160),('leaves_a',470,160),('glowmoss_a',710,205),('roots_a',790,430),('moss_a',220,445),('puddle_a',520,440),('leaves_a',900,130),('moss_b',90,330)]
TRAIL_NEW=[('root_arch',210,206),('shelf_stump',160,230),('bush_dark',255,235),('rocks',770,435),('shelf_stump',720,455),('bush_dark',820,462),('ruin_wall',765,490),('signpost',290,228)]
TRAIL_OLD=[('prop_mf_tree_dark.png',210,206),('prop_mf_rock_mossy.png',770,435),('prop_mf_fern.png',335,160),('prop_mf_stump.png',700,465),('prop_mf_log.png',835,205),('prop_mf_mushroom_cluster.png',320,465)]
POND_NEW=[('ruin_pillar',770,190),('ruin_wall',815,205),('bush_dark',725,220),('shelf_stump',775,235),('root_arch',740,445),('rocks',795,465),('bush_dark',695,465),('glow_reeds',98,430),('glow_reeds',150,448),('glow_reeds',236,430),('signpost',285,222)]
POND_OLD=[('prop_mf_tree_dark_b.png',770,190),('prop_mf_rock_mossy.png',815,205),('prop_mf_stump.png',725,220),('prop_mf_log.png',740,445),('prop_mf_fern.png',695,465),('prop_mf_fern.png',98,430),('prop_mf_fern.png',236,430),('prop_mf_mushroom_cluster.png',855,490)]
ACTORS={'trail':{'hero':(480,300),'mushrooms':[(360,278),(600,230),(580,360)],'gems':[(450,325),(470,323),(500,320),(525,338),(550,335)]},'pond':{'hero':(440,300),'mushrooms':[(340,345),(610,330),(565,245)],'gems':[(450,325),(470,330),(490,320),(535,320),(565,345)]}}
GEM_SOURCE=(R/'src/render/textures.ts').read_text(encoding='utf-8');GEM_ROWS=re.findall("'([^']+)'",re.search(r'const GEM_ROWS = \[(.*?)\];',GEM_SOURCE,re.S).group(1));GEM_PALS=[dict(re.findall(r"(\w): '(#[0-9a-f]+)'",p)) for p in re.findall(r'makePixelTexture\(scene, TEX\.gem\w+, GEM_ROWS, \{([^}]+)\}',GEM_SOURCE)]
assert len(GEM_ROWS)==9 and len(GEM_PALS)==3
def gem(i):
    pal=GEM_PALS[i%3];im=Image.new('RGBA',(7,9))
    for y,row in enumerate(GEM_ROWS):
        for x,c in enumerate(row):
            if c!='.':im.putpixel((x,y),tuple(bytes.fromhex(pal[c][1:]))+(255,))
    return im
def actors(bg,scene):
    data=ACTORS[scene]
    for i,(x,y) in enumerate(data['gems']):bg.alpha_composite(gem(i),(x-3,y-8))
    items=[(p[1],'mon_mushroom_move_2f.png',p,48) for p in data['mushrooms']]+[(data['hero'][1],'hero_warrior_default_idle_2f.png',data['hero'],64)]
    for _,f,p,cell in sorted(items):foot(bg,f,p,cell=cell,shadow=True)
def render(scene,after):
    bg=base(5301 if scene=='trail' else 5302)
    if after:
        for k,x,y in (TRAIL_PATCHES if scene=='trail' else POND_PATCHES):patch(bg,'tile_patch_mf_'+k+'.png',(x,y))
    road(bg,scene,after);border(bg,after,scene)
    if after:
        for i,p in enumerate([(155,242),(250,246),(722,466),(815,478)] if scene=='trail' else [(732,236),(812,219),(220,443),(695,477)]):patch(bg,['tile_decal_mf_twigs.png','tile_decal_mf_shrooms_tiny.png','tile_decal_mf_pebbles_moss.png','tile_decal_mf_spores.png'][i%4],p,flip=i%2==1)
    if scene=='pond':foot(bg,'prop_mf_glow_pond.png',(175,430))
    objs=(TRAIL_NEW if scene=='trail' else POND_NEW) if after else (TRAIL_OLD if scene=='trail' else POND_OLD)
    for f,x,y in sorted(objs,key=lambda o:o[2]):foot(bg,'prop_mf_'+f+'.png' if after else f,(x,y),new=after,shadow=not after)
    actors(bg,scene)
    if after:
        for pos in [(350,65),(630,110),(780,330)]:beam(bg,pos)
    dr=ImageDraw.Draw(bg);dr.rectangle((0,0,959,24),fill='#20352f');label=('AFTER / N43 / ' if after else 'BEFORE / CURRENT ASSET COMPOSITION / ')+('FOREST TRAIL' if scene=='trail' else 'GLOW POND AND RUINS')+' / NATIVE x1';dr.text((10,5),label,font=F,fill='#f6e7c1')
    return bg.convert('RGB')
for scene,objs in [('trail',TRAIL_NEW),('pond',POND_NEW)]:
    h=ACTORS[scene]['hero']
    for f,x,y in objs:
        assert math.hypot(x-h[0],y-h[1])>=120,(scene,f,'hero clear radius')
        assert abs(y-road_y(x,scene))>=48,(scene,f,'road centre clear radius')
panels=[render('trail',True),render('pond',True),render('trail',False),render('pond',False)];out=Image.new('RGB',(1920,1080))
for im,pos in zip(panels,[(0,0),(960,0),(0,540),(960,540)]):out.paste(im,pos)
target=O/'n43-stage-mushroom-mockup.png';out.save(target)
spec=(R/'art/prompts/52-stage-environment-kit.md').read_text(encoding='utf-8').split('## Part B')[1].split('## Placement guide')[0];expected=set(re.findall(chr(96)+r'((?:tile|prop)_[a-z0-9_]+\.png)'+chr(96),spec));assert expected==set(D)
meta={'task':'N43','date':'2026-12-05','image':[1920,1080],'panel':[960,540],'scale':1,'method':'Composed native repository-asset comparison, not a gameplay capture','newAssets':24,'baseWeights':[.6,.4],'actors':ACTORS,'trailPatches':TRAIL_PATCHES,'pondPatches':POND_PATCHES,'trailProps':TRAIL_NEW,'pondProps':POND_NEW,'treelineStride':200,'treelinePaintedOverlap':40,'treelineSideStride':50,'treelineSideAnchorX':-50,'treelineBackRingOffset':28,'treelineBackRingTint':.78,'lightshaftAlpha':.3,'lightshaftBlend':'ADD','lightshaftPositions':[(350,65),(630,110),(780,330)],'roadComposite':M['roadComposite'],'referenceHashes':REF,'gemSource':{'file':'src/render/textures.ts','sha256':hashlib.sha256((R/'src/render/textures.ts').read_bytes()).hexdigest(),'rows':'GEM_ROWS','native':[7,9]},'outputSha256':hashlib.sha256(target.read_bytes()).hexdigest(),'keepClearCheck':'all new prop foot positions >=120px from hero; >=48px from road centre'}
(O/'n43-mockup-assembly.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('N43 mockup1920x1080 four native panels, same actor coordinates and forest bases; exact24-file prompt coverage; keep-clear positions checked.')
