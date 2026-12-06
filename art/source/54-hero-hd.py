#!/usr/bin/env python3
"""N47 original pose-guide normalization and review artifacts. Requires free Pillow."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from functools import lru_cache
import json,hashlib,math,sys,os
R=Path(__file__).resolve().parents[2];DEST=R/'art/style-test/n47';O=R/'docs/art-previews';DEST.mkdir(parents=True,exist_ok=True)
C=json.loads((R/'art/source/n47-generation-inputs.json').read_text(encoding='utf-8'));S={s['role']:s for s in C['sources']};N=Image.Resampling.NEAREST
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def guides(key):
    s=S[key];im=Image.open(s['file']).convert('RGBA');out=[]
    for row in range(s['rows']):
        for col in range(s['cols']):
            f=im.crop((round(col*im.width/s['cols']),round(row*im.height/s['rows']),round((col+1)*im.width/s['cols']),round((row+1)*im.height/s['rows'])));f.putalpha(f.getchannel('A').point(lambda v:255 if v>=240 else 0));b=f.getbbox();assert b
            f=f.crop(b);f.putdata([p if p[3] else (0,0,0,0) for p in f.getdata()]);out.append(f)
    return out
def fit(f,h,cell=128,feet=108):
    w=round(f.width*h/f.height);im=Image.new('RGBA',(cell,cell));f=f.resize((w,h),N);im.alpha_composite(f,((cell-w)//2,feet+1-h));return im
def mage_fit(f):
    # The existing showcase has a tall hat. Fold its vertical rise to 12 art px while retaining
    # the entire face/costume and a 92 px hair-to-sole body, rather than shrinking the body to fit it.
    pix=f.load();ys=[]
    for y in range(f.height//2):
        for x in range(round(f.width*.3),round(f.width*.8)):
            p=pix[x,y]
            if p[3] and p[0]>140 and p[2]>150 and p[2]>=p[0]*.98 and max(p[:3])-min(p[:3])<60:ys.append(y)
    assert ys;split=min(ys);bodyh=f.height-split;w=round(f.width*92/bodyh);assert w<124,(f.size,split,w)
    top=f.crop((0,0,f.width,split)).resize((w,12),N);body=f.crop((0,split,f.width,f.height)).resize((w,92),N)
    out=Image.new('RGBA',(128,128));x=(128-w)//2;out.alpha_composite(top,(x,5));out.alpha_composite(body,(x,17));return out,{'sourceHairRow':split,'bodyHeight':92,'hatRise':12,'horizontalScale':92/bodyh}
master=fit(guides('warriorShowcase')[0],176,192,183)
warrior0=fit(master.crop(master.getbbox()),92)
warrior1=Image.new('RGBA',(128,128))
for y in range(128):
    for x in range(128):
        sx=round(64+(x-64)/1.03) if 51<=y<=80 else x
        if x<46 and 76<=y<=99:sx=x+1
        if 0<=sx<128:warrior1.putpixel((x,y),warrior0.getpixel((sx,y)))
raw={'warriorShowcase':[master],'warriorIdle':[warrior0,warrior1],'warriorRun':[fit(f,92) for f in guides('warriorRun')]};mage_info={}
for role in ['mageIdle','mageRun']:
    raw[role]=[];mage_info[role]=[]
    for f in guides(role):
        im,info=mage_fit(f);raw[role].append(im);mage_info[role].append(info)
mage0=raw['mageIdle'][0];mage1=mage0.copy()
for y in range(41,90):
    for x in range(30,100):
        p=mage0.getpixel((x,y))
        if p[3] and p[2]>p[0]*1.1 and p[2]>p[1]*1.1:
            mage1.putpixel((x+(-1 if x<64 else 1),y),p)
raw['mageIdle'][1]=mage1;mage_info['mageIdle'][1]=dict(mage_info['mageIdle'][0],method='Controlled1pxcloth breath from idle0; face, hat, hands and soles fixed')
palettes={}
for hero in ['warrior','mage']:
    pixels=[p[:3] for key,frames in raw.items() if key.startswith(hero) for im in frames for p in im.getdata() if p[3]]
    swatch=Image.new('RGB',(len(pixels),1));swatch.putdata(pixels);q=swatch.quantize(colors=32,method=Image.Quantize.MEDIANCUT);pal=q.getpalette();palettes[hero]=[tuple(pal[i:i+3]) for i in range(0,96,3)]
@lru_cache(None)
def mapped(c,hero):return min(palettes[hero],key=lambda p:sum((p[i]-c[i])**2 for i in range(3)))
specs=[('warriorShowcase','hero_warrior_default_showcase.png',192,5),('warriorIdle','hero_warrior_default_idle_2f.png',128,1),('warriorRun','hero_warrior_default_run_4f.png',128,1),('mageIdle','hero_mage_default_idle_2f.png',128,1),('mageRun','hero_mage_default_run_4f.png',128,1)]
assets=[];native={}
for role,file,cell,scale in specs:
    frames=raw[role];hero='warrior' if role.startswith('warrior') else 'mage';out=Image.new('RGBA',(cell*len(frames),cell));fm=[]
    for i,im in enumerate(frames):
        im.putdata([mapped(p[:3],hero)+(255,) if p[3] else (0,0,0,0) for p in im.getdata()]);out.alpha_composite(im,(i*cell,0));b=im.getbbox();assert b and b[3]-1==(183 if cell==192 else 108),(role,i,b)
        fm.append({'index':i,'bounds':[b[0],b[1],b[2]-1,b[3]-1],'lowestOpaqueRow':b[3]-1,'rgbaSha256':hashlib.sha256(im.tobytes()).hexdigest()})
    native[role]=out;target=DEST/file;out.resize((out.width*scale,out.height*scale),N).save(target)
    colours=sorted(set(p[:3] for p in out.getdata() if p[3]));assets.append({'file':file,'path':str(target.relative_to(R)).replace('\\','/'),'grid':[cell,cell],'size':[out.width*scale,out.height*scale],'scale':scale,'cell':cell,'frameCount':len(frames),'frames':fm,'colors':len(colours),'palette':['#%02x%02x%02x'%p for p in colours],'sha256':digest(target)})
    print('N47',file,out.size,'x'+str(scale),len(colours),'colors')
manifest={'task':'N47','date':'2026-12-05','status':'pilot; owner approval pending','selected':False,'integrated':False,'assets':assets,'paletteScope':'Shared 32-colour palette per hero, showcase/idle/run together','sourceRecipe':'art/source/54-hero-hd.py','sourceInputs':'art/source/n47-generation-inputs.json','sourceHashes':{s['role']:digest(Path(s['file'])) for s in C['sources']},'mageHatNormalization':mage_info,'idleWarriorMethod':'Frame0 is the new 176px showcase resampled to a 92px native body. Frame1 widens the chest at most1px and shifts a cape region1px; head/soles unchanged.'}
manifest.update(json.loads((R/'art/source/n47-anchors.json').read_text(encoding='utf-8')))
manifest['rigSource']='art/source/n47-anchors.json'
manifest['idleMageMethod']='First newly drawn showcase-based pose, with a controlled1px purple-cloth expansion for frame1; face, hat, staff, hands and soles fixed to avoid pose-guide texture flicker.'
manifest['status']='pilot approved as reported in queue; Warrior run revision required in N51'
manifest['approval']={'status':'approved-pilot-with-Warrior-run-revision','reportedBy':'Claude main queue','reportedAt':'2026-12-05 20:20','evidenceRevision':'251c5ce','evidenceFile':'coord/codex-queue.md','acceptedForN51':['warrior idle','mage idle','mage run'],'revisionRequired':'Warrior run: wider stride, clearer raised knees,1-2px body bob and stronger cape swing','showcaseImport':'Warrior showcase imported by Claude according to queue; no complete128px sheet integration asserted here'}
(O/'n47-hero-hd-pilot.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
try:font=ImageFont.truetype('C:/Windows/Fonts/consola.ttf',14)
except OSError:font=ImageFont.load_default()
QA=Path(os.environ.get('UPCLASS_ART_QA_DIR',Path.home()/'.codex/n47-work'));QA.mkdir(parents=True,exist_ok=True)
for role in ['warriorIdle','warriorRun','mageIdle','mageRun']:
    im=native[role];bg=Image.new('RGB',(im.width*3,im.height*3),'#241d38');big=im.resize(bg.size,N);bg.paste(big,(0,0),big);bg.save(QA/(role+'-check.png'))
