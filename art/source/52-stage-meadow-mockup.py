#!/usr/bin/env python3
"""N42 native-scale composed art comparison. Requires free Pillow; run from repo."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from functools import lru_cache
import json,hashlib,random,math,re
R=Path(__file__).resolve().parents[2];O=R/'docs/art-previews';N=Image.Resampling.NEAREST
M=json.loads((O/'n42-stage-kit.json').read_text(encoding='utf-8'));D={a['file']:a for a in M['assets']};REF={}
assert len(D)==30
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
        ImageDraw.Draw(bg).ellipse((pos[0]-rx,pos[1]-ry,pos[0]+rx,pos[1]+ry),fill='#355232')
    if tint!=1:im.putdata([tuple(round(v*tint) for v in p[:3])+(p[3],) for p in im.getdata()])
    bg.alpha_composite(im,(round(pos[0]-anchor[0]),round(pos[1]-anchor[1])))
def patch(bg,file,pos,alpha=1,flip=False):
    im=asset(file,True).copy()
    if flip:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    if alpha!=1:im.putalpha(im.getchannel('A').point(lambda v:round(v*alpha)))
    bg.alpha_composite(im,(round(pos[0]-im.width/2),round(pos[1]-im.height/2)))
def base(after,seed):
    rng=random.Random(seed);sq=Image.new('RGBA',(512,512))
    for y in range(0,512,64):
        for x in range(0,512,64):
            u=rng.random();key=('a' if u<.6 else 'b') if after else ('a' if u<.45 else 'b' if u<.8 else 'c')
            sq.alpha_composite(asset('tile_grass_'+key+'.png'),(x,y))
    if not after:
        for f,n in [('tile_decal_grass_tuft.png',7),('tile_decal_pebbles.png',2),('tile_decal_leaves.png',1)]:
            im=asset(f)
            for _ in range(n):
                x,y=rng.randrange(512),rng.randrange(512)
                for ox in [0,-512]:
                    for oy in [0,-512]:sq.alpha_composite(im,(x+ox,y+oy))
    bg=Image.new('RGBA',(960,540))
    for y in [0,512]:
        for x in [0,512]:bg.alpha_composite(sq,(x,y))
    return bg
def road_y(x):return 285+round(6*math.sin(x/140))
def road(bg,after):
    if not after:
        draw=ImageDraw.Draw(bg)
        for x in range(-20,960,34):draw.line((x,road_y(x),x+21,road_y(x+21)),fill='#b3a27b',width=3)
        return
    grass={tuple(bytes.fromhex(c[1:])) for c in M['roadComposite']['grassPalette']};stamps=[];rng=random.Random(5208)
    for i,x in enumerate(range(-32,993,36)):
        u=rng.random();key='a' if u<.35 else 'b' if u<.60 else 'c';im=asset('tile_road_md_'+key+'.png',True).copy()
        if rng.random()<.5:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        if rng.random()<.5:im=im.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        stamps.append((im,(x-32,road_y(x)-32+rng.choice([-2,0,2]))))
    for phase in [0,1]:
        for im,pos in stamps:
            part=Image.new('RGBA',im.size);part.putdata([p if p[3] and ((p[:3] in grass)==(phase==0)) else (0,0,0,0) for p in im.getdata()])
            bg.alpha_composite(part,pos)
def border(bg,after):
    dark=asset('tile_grass_dark.png')
    if not after:
        for y in range(0,540,64):bg.alpha_composite(dark.crop((0,0,55,64)),(0,y))
        for y in range(0,100,64):
            for x in range(0,448,64):bg.alpha_composite(dark.crop((0,0,64,min(64,100-y))),(x,y))
    if after:
        top=[(-65,105),(135,105),(335,105)];side=[(-65,y) for y in range(175,596,70)]
        for i,p in enumerate(top+side):
            f='prop_md_treeline_'+('a' if i%2==0 else 'b')+'.png';back=(p[0],p[1]-28) if i<3 else (p[0]-28,p[1])
            foot(bg,f,back,True,tint=.78)
        for i,p in enumerate(top+side):foot(bg,'prop_md_treeline_'+('a' if i%2==0 else 'b')+'.png',p,True,flip=i%2==1)
    else:
        for x in range(15,450,72):foot(bg,'prop_tree_pine_a.png',(x,103),shadow=True)
        for y in [213,323,433,543]:foot(bg,'prop_tree_pine_a.png',(-4,y),shadow=True)
FIELD_PATCHES=[('sungrass_a',300,220),('sungrass_b',680,180),('lushgrass_a',190,310),('clover_a',530,390),('flowers_a',480,150),('dirt_a',760,430),('dirt_b',280,470),('sungrass_a',860,330)]
ROAD_PATCHES=[('sungrass_b',200,180),('clover_a',480,145),('lushgrass_a',700,210),('dirt_b',260,445),('dirt_a',830,390),('flowers_a',540,435),('sungrass_a',100,390),('clover_a',900,130)]
FIELD_NEW=[('tree_oak',190,300),('bush_berry',145,325),('tall_grass',220,328),('stump',160,340),('boulders',760,400),('bush_flowering',710,418),('tall_grass',805,418),('log',785,450)]
FIELD_OLD=[('prop_tree_round.png',190,300),('prop_rock_big.png',760,400),('prop_bush.png',340,170),('prop_bush.png',600,470),('prop_rock_small.png',805,250),('prop_grass_tuft.png',300,460),('prop_grass_tuft.png',650,220),('prop_tree_round.png',70,410)]
ROAD_NEW=[('tree_birch',700,210),('bush_berry',745,235),('tall_grass',675,245),('boulders',850,430),('fence_broken',880,370),('hay_bale',800,420),('tall_grass',800,445),('signpost',280,350),('reeds',42,495),('reeds',194,498)]
ROAD_OLD=[('prop_tree_round.png',700,210),('prop_bush.png',745,180),('prop_grass_tuft.png',675,210),('prop_rock_big.png',850,430),('prop_fence.png',880,370),('prop_rock_small.png',800,430),('prop_grass_tuft.png',620,470),('prop_bush.png',280,370)]
ACTORS={'field':{'hero':(480,300),'slimes':[(360,290),(600,220),(580,360)],'gems':[(450,325),(470,323),(500,320),(525,338),(550,335)]},'road':{'hero':(420,315),'slimes':[(340,345),(610,330),(565,245)],'gems':[(450,325),(470,330),(490,320),(535,320),(565,345)],'wagon':(520,300)}}
GEM_SOURCE=(R/'src/render/textures.ts').read_text(encoding='utf-8')
GEM_ROWS=re.findall("'([^']+)'",re.search(r'const GEM_ROWS = \[(.*?)\];',GEM_SOURCE,re.S).group(1))
GEM_PALS=[dict(re.findall(r"(\w): '(#[0-9a-f]+)'",p)) for p in re.findall(r'makePixelTexture\(scene, TEX\.gem\w+, GEM_ROWS, \{([^}]+)\}',GEM_SOURCE)]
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
    items=[]
    if 'wagon' in data:items.append((data['wagon'][1],'prop_caravan_wagon_move_2f.png',data['wagon'],96))
    items.extend((p[1],'mon_slime_green_move_2f.png',p,48) for p in data['slimes']);items.append((data['hero'][1],'hero_warrior_default_idle_2f.png',data['hero'],64))
    for _,f,p,cell in sorted(items):foot(bg,f,p,cell=cell,shadow=True)
def render(scene,after):
    bg=base(after,5201 if scene=='field' else 5202)
    if after:
        for k,x,y in (FIELD_PATCHES if scene=='field' else ROAD_PATCHES):patch(bg,'tile_patch_md_'+k+'.png',(x,y))
    if scene=='field':border(bg,after)
    else:road(bg,after)
    if after:
        near=[(150,340),(220,340),(735,420),(805,433)] if scene=='field' else [(690,238),(745,250),(825,445),(290,350),(390,320),(690,321)]
        for i,p in enumerate(near):patch(bg,['tile_decal_md_twigs.png','tile_decal_md_daisies.png','tile_decal_md_pebbles_path.png'][i%3],p,flip=i%2==1)
        if scene=='field':patch(bg,'tile_decal_md_shrooms_tiny.png',(170,315))
    if scene=='road':foot(bg,'prop_pond.png',(125,500))
    objs=(FIELD_NEW if scene=='field' else ROAD_NEW) if after else (FIELD_OLD if scene=='field' else ROAD_OLD)
    for f,x,y in sorted(objs,key=lambda o:o[2]):foot(bg,'prop_md_'+f+'.png' if after else f,(x,y),new=after,shadow=not after)
    actors(bg,scene)
    if after:
        for p in [(320,70),(650,430)]:patch(bg,'tile_fx_md_cloud_shadow.png',p,alpha=.08)
    dr=ImageDraw.Draw(bg);dr.rectangle((0,0,959,24),fill='#203829')
    label=('AFTER / N42 / ' if after else 'BEFORE / CURRENT ASSET COMPOSITION / ')+('OPEN FIELD' if scene=='field' else 'ESCORT ROAD')+' / NATIVE x1'
    dr.text((10,5),label,font=F,fill='#f6e7c1')
    return bg.convert('RGB')
panels=[render('field',True),render('road',True),render('field',False),render('road',False)]
out=Image.new('RGB',(1920,1080))
for im,pos in zip(panels,[(0,0),(960,0),(0,540),(960,540)]):out.paste(im,pos)
target=O/'n42-stage-meadow-mockup.png';out.save(target)
spec=(R/'art/prompts/52-stage-environment-kit.md').read_text(encoding='utf-8').split('## Part A')[1].split('## Part B')[0]
expected=set(re.findall(chr(96)+r'((?:tile|prop)_[a-z0-9_]+\.png)'+chr(96),spec))
assert expected==set(D),(expected-set(D),set(D)-expected)
meta={'task':'N42','date':'2026-12-05','image':[1920,1080],'panel':[960,540],'scale':1,'method':'Composed comparison using native repository assets and the N42 placement guide; not a gameplay capture','newAssets':30,'baseWeightsBefore':[.45,.35,.2],'baseWeightsAfter':[.6,.4,0],'baseReason':'Exclude legacy bright flower specks in tile_grass_c from the new calm ground; new flowers obey luminance cap','actors':ACTORS,'fieldPatches':FIELD_PATCHES,'roadPatches':ROAD_PATCHES,'fieldProps':FIELD_NEW,'roadProps':ROAD_NEW,'treelineStride':200,'treelinePaintedOverlap':40,'treelineSideStride':70,'treelineSideAnchorX':-65,'treelineBackRingOffset':28,'treelineBackRingTint':.78,'cloudAlpha':.08,'roadComposite':M['roadComposite'],'referenceHashes':REF,'gemSource':{'file':'src/render/textures.ts','sha256':hashlib.sha256((R/'src/render/textures.ts').read_bytes()).hexdigest(),'rows':'GEM_ROWS','native':[7,9]},'outputSha256':hashlib.sha256(target.read_bytes()).hexdigest()}
(O/'n42-mockup-assembly.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('N42 mockup1920x1080: four960x540 native panels, same actors, exact30-file prompt coverage.')
