"""Town Hub design handoff, using current selected rasters only.
Run from repository root: py -3.11 art/source/town-layout-v3/build.py
Writes its own preview namespace; never writes runtime/canonical assets.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json, hashlib, math, random, sys

if '--historical-only' not in sys.argv:
    raise SystemExit('OWNER REJECTED town-layout-v3. Do not rebuild or activate. Current work: town-reference-v4. --historical-only permits an explicit historical reproduction only.')

ROOT = Path.cwd()
OWN = ROOT / 'art/source/town-layout-v3'
OUT = ROOT / 'docs/art-previews'
OUT.mkdir(parents=True, exist_ok=True)
def sha(data): return hashlib.sha256(data).hexdigest()
def read(path): return json.loads((ROOT / path).read_text(encoding='utf-8-sig'))
def write(path, data):
    (ROOT / path).write_text(json.dumps(data, ensure_ascii=False, indent=2)+'\n', encoding='utf-8', newline='\n')
SELECTED = {Path(a['file']).name:a for a in read('art/selected-assets.json')['assets']}
META = {}
for path in ['docs/art-previews/n50-village-kit.json', 'docs/art-previews/map-tex-kit.json', 'docs/art-previews/map-poi-kit.json']:
    META.update({a['file']:a for a in read(path)['assets']})
RIG = read('docs/art-previews/hero5-runtime-v2.json')
INPUTS = {}; CACHE = {}
def load(file):
    if file in CACHE: return CACHE[file]
    if file not in SELECTED and file in ['icon_skill_magic_bolt.png','icon_skill_frost_ring.png','icon_skill_fireball.png','icon_skill_blink.png']:
        path='public/assets/'+file;data=(ROOT/path).read_bytes();native=Image.open(ROOT/path).convert('RGBA')
        INPUTS[file]=dict(path=path,sha256=sha(data),nativeGrid=list(native.size),role='read-only existing runtime UI icon, not a newly selected asset')
        CACHE[file]=native;return native
    a = SELECTED[file]; path = a['file']; data = (ROOT/path).read_bytes()
    assert sha(data) == a['sha256'], 'Stale selected raster: '+file
    im = Image.open(ROOT/path).convert('RGBA'); grid = a['nativeGrid']
    native = im.resize(tuple(grid), Image.Resampling.NEAREST)
    # Exact grid downsampling: reject an antialiased/noninteger input.
    if im.width % native.width == 0 and im.height % native.height == 0:
        assert native.resize(im.size, Image.Resampling.NEAREST).tobytes() == im.tobytes(), file
    INPUTS[file] = dict(path=path, sha256=sha(data), nativeGrid=grid)
    CACHE[file] = native
    return native

def origin(file):
    a = META.get(file, {}); grid = SELECTED[file]['nativeGrid']
    return a.get('groundOrigin') or a.get('origin') or a.get('anchors', {}).get('origin') or [grid[0]/2, grid[1]-2]

P = []
def place(id, name, x, y, zone='garden', role='decoration', solid=True):
    file = name if name.endswith('.png') else 'prop_town_'+name+'.png'
    raw = load(file); o = origin(file)
    p = dict(id=id, file=file, worldAnchor=[x,y], originNative=o, drawScale=.5,
             zone=zone, role=role, layer='y-sort-ground', colliders=[])
    an = META.get(file, {}).get('anchors', {}); bf = an.get('blockingFootprint') or {}
    boxes = an.get('colliders')
    if boxes is None:
        boxes = bf.get('boxes') or ([bf.get('ellipse',bf)] if bf else [])
    if not solid: boxes=[];p['layer']='ground'
    for b in boxes:
        ox,oy=x-o[0]*.5,y-o[1]*.5
        if b.get('kind')=='ellipse':
            p['colliders'].append(dict(shape='ellipse',cx=ox+b['cx']*.5,cy=oy+b['cy']*.5,rx=b['rx']*.5,ry=b['ry']*.5))
        elif 'x' in b:
            p['colliders'].append(dict(shape='rect',x=ox+b['x']*.5,y=oy+b['y']*.5,w=b['width']*.5,h=b.get('height',b.get('depth',0))*.5))
    if an.get('doorBase'):
        pt=an['doorBase'];p['doorWorld']=[x+(pt[0]-o[0])*.5,y+(pt[1]-o[1])*.5]
    passage=an.get('gatePassage')
    if passage:
        p['walkableOpeningWorld']={k:passage[k]*.5 for k in ['width','height']}
        p['walkableOpeningWorld'].update(x=x+(passage['x']-o[0])*.5,y=y+(passage['y']-o[1])*.5)
    P.append(p)
    return p

# The 2400x2200 target was already selected in N48. This change replaces its old district arrangement.
# Building sizes remain native-grid/2; no fit-to-bounds scaling of individual buildings or heroes.
place('guild','guild_house',1200,650,'civic','locked guild hall, north landmark')
place('bell','bell_tower',1380,590,'civic','sun bell tower; existing red-orange material')
place('training','class_hall',710,690,'training','class training building')
place('smith','smithy',1720,690,'smith','blacksmith')
place('potion','potion_shop',640,990,'potion','apothecary')
place('quest','quest_board',1760,1010,'quest','quest board')
place('fountain','fountain',1200,983,'plaza','central landmark') # basin ground centre y960
place('inn','inn',650,1340,'social','inn and social garden')
place('wardrobe','wardrobe_tent',475,1450,'social','stylist tent')
place('portal','prop_env_waystone.png',1760,1330,'waystone','visual crystal landmark only; no teleport mechanic')
for id,n,x,y in [('market-west','stall_red',1010,1460),('market-west-blue','stall_blue',1110,1460),('market-east','stall_green',1330,1460),('market-east-red','stall_red',1430,1460)]:
    place(id,n,x,y,'market','market stall')
    place(id+'-rug','market_rug',x,y+20,'market','counter apron',False)
place('market-notice','market_board',1540,1460,'market','player market preview board; preserve existing coming-soon flow')
place('home-nw','house_red',480,610,'residential')
place('home-ne','house_blue',1940,610,'residential')
place('home-east','house_green',1960,1500,'residential')
place('well','well',1900,1370,'residential')
place('east-bridge','bridge',2165,1185,'river','east-west garden bridge')
place('dock','dock',2060,1480,'river')
place('north-gate','gate_north',1200,300,'boundary','north adventure gate -> existing world map')
place('south-gate','gate_south',1200,1700,'boundary','south entrance -> short forest path and spawn camp')
# Continuous authored wall pieces; gates retain two-pier colliders and clear centres.
for y in [300,1700]:
    for x in range(332,2090,64):
        if abs(x-1200)<135: continue
        place(f'wall-h-{x}-{y}','wall_h',x,y,'boundary')
for x in [300,2100]:
    for y in range(396,1700,96):
        if x==2100 and y==1260:continue # side garden bridge opening, not a wall across the deck
        place(f'wall-v-{x}-{y}','wall_v',x,y,'boundary')
for x in [300,2100]:
    for y in [300,1700]: place(f'corner-{x}-{y}','wall_corner',x,y,'boundary')

# Central islands: planting on the inside, seating/light on the outside of the clear ring.
for i in range(16):
    a=i*math.tau/16;x=1200+180*math.cos(a);y=960+115*math.sin(a)
    place('ring-flower-'+str(i),'flower_bed',round(x),round(y),'plaza','inner flower island',False)
for i in [0,2,4,6,8,10,12,14]:
    a=(i+.5)*math.tau/16;x=1200+395*math.cos(a);y=960+285*math.sin(a)
    if i==0:y-=90
    if i==2:x+=90
    place('ring-lamp-'+str(i),'lamp_post',round(x),round(y),'plaza')
    place('ring-seat-'+str(i),'bench',round(x+30),round(y+14),'plaza')
    place('ring-bed-'+str(i),'flower_bed',round(x+30),round(y+30),'plaza',solid=False)

# Structured local dressings; all front approach corridors remain separate.
for id,n,x,y,z in [
 ('training-dummy1','training_dummy',480,790,'training'),('training-dummy2','training_dummy',545,810,'training'),
 ('training-rack','weapon_rack',470,720,'training'),('training-fence','fence_h',480,855,'training'),
 ('smith-anvil','anvil',1850,725,'smith'),('smith-rack','weapon_rack',1910,710,'smith'),
 ('smith-barrels','barrel_group',1870,790,'smith'),('smith-cart','hand_cart',1940,810,'smith'),
 ('potion-herbs1','herb_garden_bed',460,1050,'potion'),('potion-herbs2','herb_garden_bed',530,1050,'potion'),
 ('social-table1','inn_table_set',480,1260,'social'),('social-table2','inn_table_set',480,1370,'social'),
 ('social-lantern','lantern_string',580,1250,'social'),('garden-cart','hand_cart',1630,1500,'market'),
 ('market-crates','crate_group',940,1470,'market'),('market-barrels','barrel_group',1505,1430,'market'),
 ('garden-coop','chicken_coop',2020,1530,'residential'),('garden-veg','vegetable_patch',1920,1570,'residential'),
 ('camp','camp_tent',1050,2050,'camp'),('camp-stall','camp_stall',1300,2050,'camp'),
 ('camp-sign','signpost',1350,1970,'camp')]:place(id,n,x,y,z)

# Small garden groups framing reference districts, not a uniform isolated prop grid.
groups=[(850,520),(1580,500),(450,950),(1920,960),(750,1250),(1570,1260),(450,1540),(1850,1630),(900,1600),(1510,1600)]
for i,(x,y) in enumerate(groups):
    place('garden-tree-'+str(i),'tree_oak' if i%3 else 'tree_mushroom',x,y)
    place('garden-planter-'+str(i),'planter',x+60,y+25)
    place('garden-flowers-'+str(i),'flower_bed',x+90,y+25,solid=False)
    place('garden-seat-'+str(i),'bench',x+95,y+5)
# North/east pockets have layered garden clusters while clear service lanes pass between them.
for i,(x,y) in enumerate([(430,430),(590,420),(780,440),(900,395),(1650,400),(1810,420),(1980,425),(1980,840),(440,1130),(1980,1140),(390,1290),(1960,1100),(830,1500),(1670,1580)]):
    place('pocket-oak-'+str(i),'tree_oak',x,y)
    place('pocket-planter-'+str(i),'planter',x+34,y+25)
    place('pocket-flower-'+str(i),'flower_bed',x+72,y+28,solid=False)
# Layered mature woodland outside the walls, never in the player routes.
rng=random.Random(64)
for i in range(100):
    if i<30:x=rng.randrange(70,260);y=rng.randrange(180,1800)
    elif i<60:x=rng.randrange(2240,2370);y=rng.randrange(180,1800)
    elif i<85:x=rng.randrange(80,2340);y=rng.randrange(120,210)
    else:x=rng.choice([rng.randrange(100,950),rng.randrange(1450,2340)]);y=rng.randrange(1900,2180)
    if x>2100 and 1120<y<1260:x=2360
    place('woodland-'+str(i),'tree_'+rng.choice(['oak','pine','mushroom']),x,y,'woodland')

RING=[[round(1200+300*math.cos(i*math.tau/64),3),round(960+210*math.sin(i*math.tau/64),3)] for i in range(65)]
ROUTES=[dict(id='plaza-ring',points=RING,width=90),
 dict(id='south-entry',points=[[1200,2080],[1200,1700],[1200,1170]],width=90),
 dict(id='guild-front',points=[[1200,750],[1200,700]],width=90),
 dict(id='north-west',points=[[1100,750],[1000,660],[1000,430],[1200,370],[1200,230]],width=80),
 dict(id='north-east',points=[[1300,750],[1490,650],[1490,430],[1200,370]],width=80),
 dict(id='training-link',points=[[985,810],[850,775],[710,740]],width=90),
 dict(id='smith-link',points=[[1415,810],[1570,775],[1720,740]],width=90),
 dict(id='potion-link',points=[[900,960],[760,1035],[640,1045]],width=90),
 dict(id='quest-link',points=[[1500,960],[1640,1060],[1760,1060]],width=90),
 dict(id='social-link',points=[[985,1110],[850,1340],[650,1390]],width=90),
 dict(id='wardrobe-link',points=[[650,1390],[630,1495],[475,1495]],width=72),
 dict(id='crystal-link',points=[[1415,1110],[1600,1380],[1760,1380]],width=90),
 dict(id='west-market',points=[[1200,1530],[1010,1530],[1010,1510]],width=80),
 dict(id='east-market',points=[[1200,1530],[1430,1530],[1430,1510],[1540,1510]],width=80),
 dict(id='east-garden-bridge',points=[[1760,1380],[1960,1320],[2040,1185],[2290,1185]],width=68)]

SPOTS=[dict(id=id,worldAnchor=[x,y],file=file,reach=reach) for id,x,y,file,reach in [
 ('guard',1120,350,'npc_guard_idle_2f.png',64),('trainer',710,735,'npc_trainer_idle_2f.png',70),
 ('smith',1720,735,'npc_blacksmith_idle_2f.png',70),('potion',640,1035,'npc_apothecary_idle_2f.png',70),
 ('elder',1080,1180,'npc_elder_idle_2f.png',66),('inn',650,1380,'npc_innkeeper_idle_2f.png',60),
 ('wardrobe',475,1490,'npc_stylist_idle_2f.png',66),('merchant',1010,1500,'npc_merchant_idle_2f.png',74)]]
SPOTS += [dict(id='quest',worldAnchor=[1760,1060],reach=66),dict(id='market',worldAnchor=[1540,1510],reach=64)]
HERO = dict(file=Path(RIG['classes']['mage']['states']['idle']['file']).name,worldAnchor=[1200,1130],originNative=[96,169],drawScale=.5)
load(HERO['file'])
for a in SPOTS:
    if a.get('file'):
        load(a['file']);a.update(cell=64,drawScale=1,originNative=[32,55],frame=0)

REF='art/source/town-layout-v3/references/owner-town-layout-ui.png'
DECISIONS=dict(date='2026-12-06',project='UP Class Online / town Hub only',reference=dict(path=REF,sha256=sha((ROOT/REF).read_bytes()),shippingAsset=False),
 ownerExplicit=['Use this placement/layout as the main guide for the town interior','Reuse existing textures/assets','Decorate with gardens and landmarks','Aim for the elevated three-quarter camera feel, adapt to current scale','Use this image as the main UI reference','Make the change; no additional concept-selection round requested'],
 assistantImplementation=['Keep existing front-three-quarter 2D assets and ground-foot y-sort; no synthetic isometric reprojection','Use N48 target world 2400x2200 / inner town 1800x1400; current code is still older 3000x3400 and must migrate atomically','Current HERO5 body remains 150 native * 0.5 draw * 1.6875 camera = 126.5625 screen pixels','Full-town overview is zoom-to-fit, not actual playing scale','Keep current asset materials, colors and dimensions; north guild + bell form the civic skyline','Use existing waystone as a visual crystal landmark; preserve north gate as world-map interaction','No available waterfall/statue asset is fabricated by copying reference pixels'],
 notSelected=['Town of Asterion name','Reference level/HP/MP values','Reference characters or building pixels','New chat/party/guild/mail/teleport game mechanics','N54 dragon arena or other projects'],
 status=dict(ownerDirection='selected',designArtifacts='concrete layout and HUD handoff',runtime='pending Claude Code implementation and deployed proof'))

def font(n):
    return ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',n)
def panel(im,box):
    d=ImageDraw.Draw(im);d.rounded_rectangle(box,6,fill='#111722',outline='#614329',width=5)
    b=[box[0]+2,box[1]+2,box[2]-2,box[3]-2];d.rounded_rectangle(b,4,outline='#e9b851',width=2)
    d.line((box[0]+9,box[1]+6,box[2]-9,box[1]+6),fill='#ffdc8c',width=1)
    for x,y in [(box[0]+7,box[1]+7),(box[2]-7,box[1]+7),(box[0]+7,box[3]-7),(box[2]-7,box[3]-7)]:
        d.polygon([(x,y-3),(x+3,y),(x,y+3),(x-3,y)],fill='#ffda7c')
def text(im,xy,s,n=22,color='#fff0d0',anchor=None):ImageDraw.Draw(im).text(xy,s,font=font(n),fill=color,anchor=anchor,stroke_width=1,stroke_fill='#10121c')
def split_shadow(im):
    body=im.copy(); shadow=Image.new('RGBA',im.size)
    bp=body.load();sp=shadow.load()
    for y in range(im.height):
        for x in range(im.width):
            r,g,b,a=bp[x,y]
            if a and (r,g,b)==(0,0,0):bp[x,y]=(0,0,0,0);sp[x,y]=(0,0,0,51)
    return body,shadow
PARTS={}
def parts(file):
    if file not in PARTS:PARTS[file]=split_shadow(load(file))
    return PARTS[file]

CAMERAS={
 'overview':dict(size=[1920,1440],center=[1200,1070],zoom=.70,actualGameScale=False),
 'gameplay':dict(size=[1920,1080],center=[1200,990],zoom=1.6875,actualGameScale=True),
 'south':dict(size=[1920,1080],center=[1200,1470],zoom=1.6875,actualGameScale=True)}
def transform(c,p):return [round((p[i]-c['center'][i])*c['zoom']+c['size'][i]/2) for i in range(2)]
def paste(im,raw,x,y,scale):
    if scale!=1:raw=raw.resize((max(1,round(raw.width*scale)),max(1,round(raw.height*scale))),Image.Resampling.NEAREST)
    im.alpha_composite(raw,(round(x),round(y)))
def ground(c,kind,mask=None):
    im=Image.new('RGBA',tuple(c['size']));z=c['zoom'];worldtile=64
    left=c['center'][0]-c['size'][0]/(2*z);top=c['center'][1]-c['size'][1]/(2*z)
    for ty in range(math.floor(top/64),math.ceil((top+c['size'][1]/z)/64)):
        for tx in range(math.floor(left/64),math.ceil((left+c['size'][0]/z)/64)):
            variant='abc'[(tx*7919+ty*104729)%3] if kind in ['grass','cobble'] else 'ab'[(tx+ty)%2]
            file=f'tile_town_{kind}_{variant}.png'
            raw=load(file) if kind!='water' else load('tile_town_water_3f.png').crop((0,0,128,128))
            x0,y0=transform(c,[tx*64,ty*64]);x1,y1=transform(c,[(tx+1)*64,(ty+1)*64])
            im.alpha_composite(raw.resize((x1-x0,y1-y0),Image.Resampling.NEAREST),(x0,y0))
    return im
def ellipse(d,c,box,fill,outline=None,width=1):
    a=transform(c,box[:2]);b=transform(c,box[2:]);d.ellipse((*a,*b),fill=fill,outline=outline,width=width)
def floor(c):
    im=ground(c,'grass');mask=Image.new('L',tuple(c['size']));d=ImageDraw.Draw(mask)
    # U-shaped river with the south stone causeway left dry; no collider over a bridge deck.
    for box in [[175,300,265,1800],[2135,300,2225,1800],[175,1740,2225,1840]]:
        a=transform(c,box[:2]);b=transform(c,box[2:]);d.rectangle((*a,*b),fill=255)
    a=transform(c,[1135,1720]);b=transform(c,[1265,1860]);d.rectangle((*a,*b),fill=0)
    im=Image.composite(ground(c,'water'),im,mask)
    # Actual cobble texture in ellipse + connected routes, with a subdued edging.
    mask=Image.new('L',tuple(c['size']));d=ImageDraw.Draw(mask)
    ellipse(d,c,[810,665,1590,1255],255)
    for r in ROUTES:d.line([tuple(transform(c,p)) for p in r['points']],fill=255,width=round(r['width']*c['zoom']),joint='curve')
    # Broad local aprons are flooring, not oversized building raster replacements.
    for box in [[550,660,860,790],[1540,650,1880,800],[525,970,750,1090],[1650,980,1840,1110],[450,1300,800,1450],[930,1420,1550,1565],[1650,1280,1860,1430],[1090,600,1310,730]]:
        a=transform(c,box[:2]);b=transform(c,box[2:]);d.rounded_rectangle((*a,*b),radius=max(1,round(24*c['zoom'])),fill=255)
    im=Image.composite(ground(c,'cobble'),im,mask)
    # Central inner garden has a shallow stone plinth, preserving the three-quarter ground reading.
    inner=Image.new('L',tuple(c['size']));d=ImageDraw.Draw(inner);ellipse(d,c,[980,810,1420,1110],255)
    im=Image.composite(ground(c,'grass'),im,inner)
    # Actual moss/leaf rasters soften garden islands; their existing alpha is kept, no new painted foliage.
    for p in P:
        if not p['file'].startswith('prop_town_tree_') or p['zone']=='woodland':continue
        x,y=transform(c,p['worldAnchor'])
        for file,dx,dy in [('tile_town_patch_shade.png',0,0),('tile_town_patch_leaf_litter.png',20,5)]:
            raw=load(file);paste(im,raw,x+(dx-raw.width*.25)*c['zoom'],y+(dy-raw.height*.25)*c['zoom'],.5*c['zoom'])
    plinth=Image.new('L',tuple(c['size']));ellipse(ImageDraw.Draw(plinth),c,[1090,905,1310,1015],255)
    im=Image.composite(ground(c,'cobble'),im,plinth)
    return im

def minimap(im,box,camera):
    x,y,w,h=box;mini=Image.new('RGBA',(w,h),'#18312a');d=ImageDraw.Draw(mini)
    def pt(a):return (round((a[0]-240)/1920*w),round((a[1]-240)/1540*h))
    d.rectangle((*pt([300,300]),*pt([2100,1700])),fill='#627248',outline='#beb690',width=3)
    for r in ROUTES:d.line([pt(p) for p in r['points']],fill='#c7c6a0',width=4)
    for p in P:
        if p['zone'] in ['boundary','woodland','garden','camp']:continue
        px,py=pt(p['worldAnchor']);d.rectangle((px-3,py-3,px+3,py+3),fill='#6c4456' if p['id']=='potion' else '#9c6347')
    hero=pt(HERO['worldAnchor']);d.ellipse((hero[0]-4,hero[1]-4,hero[0]+4,hero[1]+4),fill='#55dcff',outline='white')
    z=camera['zoom'];cx,cy=camera['center'];ww,hh=camera['size'];a=pt([cx-ww/2/z,cy-hh/2/z]);b=pt([cx+ww/2/z,cy+hh/2/z]);d.rectangle((*a,*b),outline='#fff0bf',width=1)
    m=Image.new('L',(w,h));ImageDraw.Draw(m).ellipse((5,5,w-5,h-5),fill=255);im.paste(mini,(x,y),m)
    d=ImageDraw.Draw(im);d.ellipse((x+4,y+4,x+w-4,y+h-4),outline='#5e432a',width=9);d.ellipse((x+7,y+7,x+w-7,y+h-7),outline='#edc86d',width=3)

def hud(im,c):
    # Code-native preview chrome; existing art icons, current hero portrait and current mechanics.
    # Values below are explicitly sample data, never a new stat schema or player record.
    panel(im,(20,20,380,130));panel(im,(1530,20,1900,77))
    head=load(HERO['file']).crop((37,18,129,94));paste(im,head,27,24,1.15)
    text(im,(145,31),'Lv. 5   จอมเวท',24)
    d=ImageDraw.Draw(im)
    for y,col,label in [(68,'#b53133','HP  180 / 180'),(94,'#24699a','EXP  240 / 600')]:
        d.rounded_rectangle((145,y,360,y+19),5,fill='#171e28',outline='#a59065',width=1)
        d.rounded_rectangle((147,y+2,358 if y==68 else 232,y+17),4,fill=col)
        text(im,(252,y+9),label,14,anchor='mm')
    text(im,(1715,48),'หมู่บ้านรุ่งอรุณ',23,anchor='mm')
    minimap(im,(1660,90,240,240),c)
    # Existing map/settings actions only; reference mail/social buttons are gated by real capability.
    for i,(file,label) in enumerate([('worldmap','แผนที่'),('settings','ตั้งค่า')]):
        x=1400+i*60;panel(im,(x,20,x+52,72));paste(im,load('icon_menu_'+file+'.png'),x+10,30,1)
    panel(im,(20,892,410,1056));text(im,(39,907),'ระบบ',21,'#f9c86b')
    text(im,(39,946),'ยินดีต้อนรับสู่หมู่บ้านรุ่งอรุณ',19)
    text(im,(39,978),'ประตูเหนือเปิดแผนที่ผจญภัย',17,'#c0c9cc')
    text(im,(39,1020),'ข้อความระบบ • ย่อเก็บได้',16,'#a3afb7')
    panel(im,(490,956,1150,1056))
    skills=['magic_bolt','frost_ring','fireball','blink','thunder_storm']
    for i,name in enumerate(skills):
        x=507+i*98;panel(im,(x,972,x+80,1044));icon=load('icon_skill_'+name+'.png');paste(im,icon,x+16,984,48/icon.width)
        text(im,(x+9,976),str(i+1),16)
    panel(im,(1006,972,1086,1044));paste(im,load('icon_item_potion.png'),1022,982,1.5);text(im,(1015,976),'Q',16)
    text(im,(1117,1005),'เมือง',14,anchor='mm')
    panel(im,(1200,956,1900,1056))
    menu=[('character','ตัวละคร'),('bag','กระเป๋า'),('skills','สกิล'),('worldmap','แผนที่'),('settings','ตั้งค่า')]
    for i,(name,label) in enumerate(menu):
        x=1220+i*137;paste(im,load('icon_menu_'+name+'.png'),x+28,970,1.15);text(im,(x+45,1026),label,18,anchor='mm')
    text(im,(960,155),'แบบจัดวาง UI • ข้อมูลตัวอย่าง • ยังไม่ใช่ภาพจากเกม',18,'#fff0c1',anchor='mm')
    return im

LABELS=[('guild','กิลด์ · ล็อกตามระบบเดิม'),('training','หอฝึกอาชีพ'),('smith','โรงตีเหล็ก'),('potion','ร้านยา'),('quest','บอร์ดเควส'),('fountain','ลานน้ำพุ'),('inn','โรงเตี๊ยม / สวนพักผ่อน'),('portal','คริสตัลบอกทาง'),('market-west','ตลาด')]
def render(name,with_hud=False):
    c=CAMERAS[name];im=floor(c);z=c['zoom']
    # Shadow-only layer (black RGB, opacity .2) is separated from solid bodies at display time.
    for p in P:
        raw=parts(p['file'])[1];x,y=transform(c,p['worldAnchor']);o=p['originNative'];paste(im,raw,x-o[0]*z*.5,y-o[1]*z*.5,z*.5)
    queue=[]
    for p in P:
        if p['layer']=='ground':
            raw=load(p['file']);x,y=transform(c,p['worldAnchor']);o=p['originNative'];paste(im,raw,x-o[0]*z*.5,y-o[1]*z*.5,z*.5)
        else:queue.append((p['worldAnchor'][1],p,'prop'))
    for p in SPOTS:
        if p.get('file'):queue.append((p['worldAnchor'][1],p,'npc'))
    queue.append((HERO['worldAnchor'][1],HERO,'hero'))
    for _,p,kind in sorted(queue,key=lambda a:a[0]):
        x,y=transform(c,p['worldAnchor'])
        if kind=='prop':raw=parts(p['file'])[0];o=p['originNative'];s=.5
        elif kind=='hero':raw=load(p['file']).crop((0,0,192,192));o=[96,169];s=.5
        else:
            sheet=load(p['file']);cell=sheet.height;raw=sheet.crop((0,0,cell,cell));o=p['originNative'];s=p['drawScale']
        paste(im,raw,x-o[0]*z*s,y-o[1]*z*s,z*s)
        if kind=='prop' and p['id']=='fountain':
            water=load('prop_town_fountain_water_3f.png').crop((0,0,128,128))
            paste(im,water,x+(136-o[0])*z*.5,y+(64-o[1])*z*.5,z*.5)
        if kind=='prop' and p['id']=='portal':
            fx=load('fx_env_waystone_8f.png').crop((0,0,128,128))
            # NORMAL preview of the authored glow; runtime ADD glint is specified in the handoff.
            paste(im,fx,x+(3-o[0])*z*.5,y+(-5-o[1])*z*.5,z*.5)
    if name=='overview':
        for id,label in LABELS:
            p=next(p for p in P if p['id']==id);x,y=transform(c,p['worldAnchor']);raw=load(p['file']);y-=round(raw.height*z*.5)+6
            if id=='fountain':y+=35
            w=round(font(18).getlength(label))+24;panel(im,(x-w//2,y-20,x+w//2,y+10));text(im,(x,y-5),label,18,anchor='mm')
        panel(im,(22,18,980,92));text(im,(42,32),'HUB v3 · ผังตามเรฟเจ้าของ / ประกอบจากชิ้นจริง',25)
        text(im,(42,66),'ภาพรวมย่อ 0.70× · ไม่ใช่ขนาดขณะเล่น · สีและขนาดตึกคงตามชิ้นเดิม',18,'#c2c9ca')
        # Actual gameplay camera viewport in world coordinates, clearly separated from overview zoom.
        gc=CAMERAS['gameplay'];cx,cy=gc['center'];w,h=gc['size'];a=transform(c,[cx-w/2/gc['zoom'],cy-h/2/gc['zoom']]);b=transform(c,[cx+w/2/gc['zoom'],cy+h/2/gc['zoom']])
        ImageDraw.Draw(im).rectangle((*a,*b),outline='#fff3ba',width=2)
        text(im,(a[0]+9,b[1]-29),'กรอบมุมเล่นจริง · ตัวละครสูงประมาณ 127 px บน Full HD',17)
    elif with_hud:im=hud(im,c)
    else:
        panel(im,(20,20,1030,70));text(im,(40,34),'มุมเล่นจริงฝั่งตลาด / ประตูใต้ · กล้อง 1.6875× · ไม่ใช่ runtime capture',20)
    im.convert('RGB').save(OUT/f'town-layout-v3-{name}.png')
    return im

def distance(pt,b):
    x,y=pt
    if b['shape']=='rect':
        if b['x']<=x<=b['x']+b['w'] and b['y']<=y<=b['y']+b['h']:return -1
        return math.hypot(max(b['x']-x,0,x-b['x']-b['w']),max(b['y']-y,0,y-b['y']-b['h']))
    # Conservative ellipse enclosing rectangle, sufficient to avoid an accidentally blocked handoff lane.
    return distance(pt,dict(shape='rect',x=b['cx']-b['rx'],y=b['cy']-b['ry'],w=2*b['rx'],h=2*b['ry']))

def audit():
    blocks=[dict(b,placement=p['id']) for p in P for b in p['colliders']]
    violations=[]
    for r in ROUTES:
        # Check the movement centre plus the actual 12-world-unit actor clearance. Road visual width is
        # intentionally wider; street furniture may occupy its outer edge, never the movement corridor.
        for aa,bb in zip(r['points'],r['points'][1:]):
            n=max(1,math.ceil(math.dist(aa,bb)/3))
            for i in range(n+1):
                pt=[aa[k]+(bb[k]-aa[k])*i/n for k in [0,1]]
                for b in blocks:
                    if distance(pt,b)<12:
                        key=(r['id'],b['placement'])
                        if not any((v['route'],v['placement'])==key for v in violations):violations.append(dict(route=r['id'],placement=b['placement'],point=pt))
    checks=[]
    for s in SPOTS+[dict(id='player',worldAnchor=HERO['worldAnchor'])]:
        hits=[b['placement'] for b in blocks if distance(s['worldAnchor'],b)<12]
        checks.append(dict(id=s['id'],clearRadius12=not hits,hits=hits))
    return dict(routeClearanceWorld=12,colliderPolicy='authored physical ground core; no roof/shadow/foliage boxes; gate two piers, no middle collider',routeViolations=violations,actorChecks=checks,
        notRuntimePhysicsTest=True,allSelectedInputsMatchSelectedSha=True,legacyRuntimeIcons='read-only runtime files hash-bound separately; not new canonical selections')

if __name__=='__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    write('art/source/town-layout-v3/owner-decisions.json',DECISIONS)
    for name in CAMERAS:render(name,name=='gameplay')
    geometry=audit()
    # Diagnostic overlay is derived from the same placement records; no second hand-drawn collider map.
    debug=Image.open(OUT/'town-layout-v3-overview.png').convert('RGBA');d=ImageDraw.Draw(debug);c=CAMERAS['overview']
    for p in P:
        for b in p['colliders']:
            if b['shape']=='rect':a=transform(c,[b['x'],b['y']]);bb=transform(c,[b['x']+b['w'],b['y']+b['h']]);d.rectangle((*a,*bb),outline='#ff816c',width=1)
            else:ellipse(d,c,[b['cx']-b['rx'],b['cy']-b['ry'],b['cx']+b['rx'],b['cy']+b['ry']],None,'#ff816c',1)
    for r in ROUTES:d.line([tuple(transform(c,p)) for p in r['points']],fill='#74e6fa',width=2)
    for s in SPOTS:
        x,y=transform(c,s['worldAnchor']);d.ellipse((x-6,y-6,x+6,y+6),outline='#fff080',width=2)
    debug.convert('RGB').save(OUT/'town-layout-v3-geometry.png')
    terrain=dict(tileWorldSize=64,grassVariants=['a','b','c'],cobbleVariants=['a','b','c'],
        deterministicVariant='abc[(floor(worldX/64)*7919 + floor(worldY/64)*104729) modulo 3]',
        waterRects=[[175,300,90,1500],[2135,300,90,1500],[175,1740,2050,100]],
        dryCausewayRect=[1135,1720,130,140],
        materialOrder=['grass','water clipped by waterRects minus dryCausewayRect','cobble: plaza outer ellipse, route strokes and aprons','grass: inner garden ellipse','cobble: shallow central plinth ellipse'],
        centralPlinthEllipse=[1090,905,1310,1015],
        cobbleAprons=[[550,660,310,130],[1540,650,340,150],[525,970,225,120],[1650,980,190,130],[450,1300,350,150],[930,1420,620,145],[1650,1280,210,150],[1090,600,220,130]],
        riverCollision='block water rectangles except south dry causeway and east bridge ground corridor; do not reuse a single filled water rectangle across crossings',
        eastBridge=dict(physicalGroundRect=[2087,1167,156,36],physicalCenterline=[[2087,1185],[2243,1185]],
            drawHeightProfile=[[2087,12],[2110,32],[2136,46.5],[2161.5,47.5],[2187.5,46.5],[2213.5,32],[2243,12]],
            contract='ground movement remains horizontal y1185; interpolate draw-only rise from profile; sprite feet drawn at worldY-rise; no actor scaling. Existing authored walkableDeck/rails are projected drawing coordinates, not a filled world collider.',
            sourceAnchors='n50-village-kit assets[prop_town_bridge.png].anchors',
            runtimeVerificationRequired='walk both directions with feet on deck, bank entry/exit and opaque foreground rail occlusion; do not claim this compositor tests height-aware movement'))
    layout=dict(schemaVersion=1,task='HUB-LAYOUT-UI-v3',ownerDate='2026-12-06',status='design-handoff-not-integrated',
        world=dict(width=2400,height=2200,town=dict(left=300,right=2100,top=300,bottom=1700),forestSpawn=[1200,2070],
            priorRuntimeWorld=[3000,3400],migration='update world, bounds, ground, props, spots, gates, collisions, minimap and spawns atomically; no old-coordinate overlays'),
        scale=dict(nativePixelToWorld=.5,gameCamera=1.6875,heroNativeBody=150,heroScreenBody=126.5625,baseGroundOrigin=[96,169],baseCell=192,nearestNeighbor=True),
        cameras=CAMERAS,plaza=dict(center=[1200,960],outerRadii=[390,295],innerGardenRadii=[220,150],ringCenterRadii=[300,210]),
        terrain=terrain,routes=ROUTES,placements=P,spots=SPOTS,playerPreview=HERO,
        effects=[dict(parent='fountain',file='prop_town_fountain_water_3f.png',cell=128,frames=3,durationsMs=[120]*3,bodyLocalTopLeft=[136,64],blend='NORMAL',depth='attached to fountain body'),
                 dict(parent='portal',file='fx_env_waystone_8f.png',cell=128,frames=8,durationsMs=[150]*8,bodyLocalTopLeft=[3,-5],blend='ADD light only; NORMAL body',depth='above own waystone, below actors')],
        gates=dict(north=dict(anchor=[1200,300],trigger=dict(x1=1154,x2=1246,y1=230,y2=308),action='existing world-map flow'),
                   south=dict(anchor=[1200,1700],action='walkable causeway to existing new-character camp; returnSpawn=[1200,1580]')),
        hud=dict(referenceSize=[1920,1080],palette=dict(background='#111722',gold='#e9b851',text='#fff0d0',hp='#b53133',secondary='#24699a'),
                 font='existing Prompt, Thai + English via t()',portrait='current hero head including hat, no old N47 sprite fallback',
                 blocks=dict(player=[20,20,360,110],town=[1530,20,370,57],minimap=[1660,90,240,240],systemLog=[20,892,390,164],skillbar=[490,956,660,100],menu=[1200,956,700,100]),
                 statMapping='HP is real HP; blue secondary preview is explicitly EXP. Only show MP with actual mana data; no new mana mechanic',
                 capabilities=dict(activeMenu=['character','bag','skills','worldmap','settings'],deferredHidden=['mail','friends','party','guild-chat','channel-switch'],quest='existing board flow; no new quest subsystem',chat='existing system log; no fake user messages/input'),
                 responsive=dict(desktop='anchors at four corners + bottom centre; never scale entire HUD with world camera',tablet='collapse log, smaller minimap, overflow menu',mobile='one menu button, collapsible minimap/log, 44 CSS px controls, safe-area insets; keep movement joystick zone clear'),
                 accessibility=dict(minHitCssPx=44,gapCssPx=8,focusOutline='3px gold',reduceMotion='respect prefers-reduced-motion',worldPassthrough=True,domOrder='player -> minimap -> system log -> skills -> menu')),
        assets=sorted(INPUTS.values(),key=lambda a:a['path']),metadataInputs={p:sha((ROOT/p).read_bytes().replace(b'\r\n',b'\n')) for p in ['docs/art-previews/hero5-runtime-v2.json','docs/art-previews/n50-village-kit.json','docs/art-previews/map-poi-kit.json']},
        previewOutputs={f'town-layout-v3-{n}.png':sha((OUT/f'town-layout-v3-{n}.png').read_bytes()) for n in [*CAMERAS,'geometry']},
        validation=geometry,runtimeIntegrationClaimed=False)
    write('docs/art-previews/town-layout-v3.json',layout)
    print(json.dumps(dict(placements=len(P),sources=len(INPUTS),routeViolations=geometry['routeViolations'],actorFailures=[a for a in geometry['actorChecks'] if not a['clearRadius12']]),ensure_ascii=False,indent=2))
