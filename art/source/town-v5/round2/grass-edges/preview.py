from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib,random
ROOT=Path(__file__).resolve().parents[5];OWN=Path(__file__).resolve().parent;DOC=ROOT/'docs/art-previews';m=json.loads((OWN/'manifest.json').read_text(encoding='utf8'))
font=lambda n:ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',n)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rel(p):return Path(p).relative_to(ROOT).as_posix()
grass=Image.open(OWN/'references/shared-grass-a.png').convert('RGBA');stone=Image.open(ROOT/'art/incoming/tile_town_cobble_warm_a.png').convert('RGBA').resize((128,128),Image.Resampling.NEAREST)
strips={r['id']:Image.open(ROOT/r['nativePath']).convert('RGBA') for r in m['records'] if r['id'] in ['fringe_a','fringe_b','fringe_c']};keys=list(strips)
def ground(size,line):
    o=Image.new('RGBA',size)
    for y in range(0,size[1],128):
        for x in range(0,size[0],128):o.alpha_composite(stone,(x,y))
    g=Image.new('RGBA',(size[0],line))
    for y in range(0,line,128):
        for x in range(0,size[0],128):g.alpha_composite(grass,(x,y))
    o.alpha_composite(g,(0,0));return o
previews=[]
def save(name,im,**data):
    p=DOC/('town-v5-r2-grass-'+name+'.png');im.convert('RGB').save(p);previews.append(dict(path=rel(p),sha256=sha(p),size=list(im.size),**data))
atlas=Image.new('RGBA',(1024,590),(25,29,33,255));d=ImageDraw.Draw(atlas);d.text((18,9),'GRASS FRINGES / native256x80 / generated leaves + shared grass inside band',font=font(24),fill='white')
for row,k in enumerate(keys):
    tile=ground((768,150),32)
    for n in range(3):tile.alpha_composite(strips[k],(n*256,32))
    atlas.alpha_composite(tile,(240,58+row*172));d.text((12,95+row*172),k,font=font(22),fill='#d9e9c8')
save('fringes-native',atlas,native1x=True)
allpairs=Image.new('RGBA',(1536,510),(25,29,33,255));d=ImageDraw.Draw(allpairs);d.text((18,9),'ALL NINE ORDERED END JOINS / native1x / actual shared grass + old warm cobble context',font=font(25),fill='white')
for iy,left in enumerate(keys):
    for ix,right in enumerate(keys):
        q=ground((512,144),32);q.alpha_composite(strips[left],(0,32));q.alpha_composite(strips[right],(256,32));allpairs.alpha_composite(q,(ix*512,70+iy*144));d.text((ix*512+8,46+iy*144),left+' + '+right,font=font(16),fill='white')
save('all-nine-joins',allpairs,native1x=True,orderedPairs=9)
seeds=[2701,5707,9109];rnd=Image.new('RGBA',(2304,510),(25,29,33,255));rd=ImageDraw.Draw(rnd);arrangements=[]
for si,seed in enumerate(seeds):
    rng=random.Random(seed);rows=[]
    for row in range(3):
        choices=[rng.choice(keys) for _ in range(3)];rows.append(choices);q=ground((768,144),32)
        for col,k in enumerate(choices):q.alpha_composite(strips[k],(col*256,32))
        rnd.alpha_composite(q,(si*768,62+row*144))
    rd.text((si*768+16,14),'seed'+str(seed)+' / three separate 3-strip native boundaries',font=font(22),fill='white');arrangements.append(dict(seed=seed,rows=rows))
save('random-three-seeds',rnd,native1x=True,arrangements=arrangements,verticalFringeTilingNotClaimed=True)
rot=Image.new('RGBA',(1280,1020),(25,29,33,255));d=ImageDraw.Draw(rot);d.text((18,9),'OVERHEAD ROTATION CHECK / 0,90,180,270 degrees / native scale, no directional shadow',font=font(24),fill='white')
for row,k in enumerate(keys):
    q=ground((256,160),40);q.alpha_composite(strips[k],(0,40))
    for col,deg in enumerate([0,90,180,270]):
        t=q.rotate(deg,expand=True,resample=Image.Resampling.NEAREST);x=col*320+(320-t.width)//2;y=65+row*310+(280-t.height)//2;rot.alpha_composite(t,(x,y));d.text((col*320+8,48+row*310),k+' '+str(deg)+'deg',font=font(17),fill='white')
save('rotate90',rot,native1x=True,angles=[0,90,180,270])
CAM=1.6875;SC=.5*CAM;view=Image.new('RGBA',(1920,1080));gt=grass.resize((108,108),Image.Resampling.BILINEAR);st=stone.resize((108,108),Image.Resampling.BILINEAR)
for y in range(0,1080,108):
    for x in range(0,1920,108):view.alpha_composite(gt if y<540 else st,(x,y))
rng=random.Random(27111);placements=[]
for i,x in enumerate(range(0,1920,216)):
    k=rng.choice(keys);q=strips[k].resize((216,round(80*SC)),Image.Resampling.BILINEAR);view.alpha_composite(q,(x,540));placements.append(dict(id=k,screen=[x,540],drawScaleWorld=.5,camera=CAM))
actorpath=ROOT/'art/incoming/hero_mage_default_idle_2f.png';actor=Image.open(actorpath).convert('RGBA').crop((0,0,192,192));actor=actor.resize((162,162),Image.Resampling.BILINEAR);view.alpha_composite(actor,(round(960-96*SC),round(725-169*SC)));vd=ImageDraw.Draw(view);vd.rectangle((0,0,1920,100),fill=(25,29,33,255));vd.text((24,12),'GRASS-EDGE MATERIAL PROOF / actual new shared grass + three fringe variants',font=font(28),fill='white');vd.text((24,55),'Actual Mage nominal body150 x0.5 x1.6875 =126.56screenpx. Old warm cobble is context only; deputy owns final town views.',font=font(21),fill='#dbe6d1')
save('game-scale',view,placements=placements,actor=dict(path=rel(actorpath),sha256=sha(actorpath),camera=CAM,bodyDrawScale=.5,nominalBodyScreen=126.5625),layoutOrRuntimeClaim=False)
m['previews']=previews;m['producerVisualInspectionComplete']=False
(OWN/'manifest.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n');(DOC/'town-v5-r2-grass-manifest.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
print(json.dumps([p['path'] for p in previews]))
