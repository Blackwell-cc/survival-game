"""Compose generated textures in game view. No VFX body geometry is drawn by this renderer."""
from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageEnhance
import math,json,pathlib,sys,subprocess
ROOT=pathlib.Path('.')
OUT=ROOT/'art/.scratch/n52b/frost-frames';OUT.mkdir(parents=True,exist_ok=True)
manifestpath=ROOT/'docs/art-previews/n52-mage-vfx.json';m=json.loads(manifestpath.read_text(encoding='utf-8'))
assets={a['file']:a for a in m['assets']};loaded={f:Image.open(ROOT/a['path']).convert('RGBA') for f,a in assets.items()}
WORLD=1.6875;HD=.84375;EXPORT=.5;FPS=20;N=72 if 'fx_cast_burst_frost_12f.png' in assets else 48
font=ImageFont.load_default(size=25);small=ImageFont.load_default(size=20)
def fx(name,frame=0):
    a=assets[name];c=a['cell'];k=frame%a['frameCount'];return loaded[name].crop((k*c,0,(k+1)*c,c))
mage=Image.open('public/assets/hero_mage_default_idle_2f.png').convert('RGBA');assert mage.height==128
mage=mage.crop((0,0,128,128))
slime={s:Image.open('public/assets/mon_slime_'+s+'_hop_8f.png').convert('RGBA') for s in ['green','poison']}
grass=Image.open('public/assets/tile_grass_a.png').convert('RGB').resize((108,108),Image.Resampling.BILINEAR)
bg=Image.new('RGB',(1920,1080))
for y in range(0,1080,108):
    for x in range(0,1920,108):bg.paste(grass,(x,y))
def place(dst,src,cx,cy,scale=1,angle=0,light=False,opacity=1,yscale=1):
    if opacity<=0:return
    size=(max(1,round(src.width*scale)),max(1,round(src.height*scale*yscale)))
    src=src.resize(size,Image.Resampling.BICUBIC)
    if angle:src=src.rotate(angle,Image.Resampling.BICUBIC,expand=True)
    if opacity<1:src.putalpha(src.getchannel('A').point(lambda a:round(a*opacity)))
    x=round(cx-src.width/2);y=round(cy-src.height/2)
    if x<0 or y<0 or x+src.width>dst.width or y+src.height>dst.height:raise ValueError('preview texture clipped')
    if light:
        roi=dst.crop((x,y,x+src.width,y+src.height)).convert('RGB')
        energy=ImageChops.multiply(src.convert('RGB'),src.getchannel('A').convert('RGB'))
        dst.paste(ImageChops.add(roi,energy),(x,y))
    else:dst.paste(src,(x,y),src)
def render(t):
    p=bg.copy();d=ImageDraw.Draw(p)
    # Neutral headers only; the playfield is actual meadow tile texture and own canonical sprites.
    for j,label in enumerate(['LV 1 - 3 SHARDS','LV 3 - 6 SHARDS','MAX - 8 LANCES + 10 SHARDS']):
        x=j*640;d.rectangle((x,0,x+639,70),fill='#1a1526');d.text((x+24,22),label,font=font,fill='#effbff')
        if j:d.line((x,0,x,1080),fill='#3d4e47',width=2)
    sec=t/FPS
    for j,cx in enumerate([320,960,1600]):
        cy=610;feet=650
        # Actual slimes remain readable around the orbit rather than being replaced by new mock sprites.
        for si,(dx,dy) in enumerate([(-160,-110),(160,95),(-140,160)]):
            sp='green' if si%2==0 else 'poison';sheet=slime[sp];k=(t+si*2)%8
            sprite=sheet.crop((k*48,0,(k+1)*48,48))
            place(p,sprite,cx+dx,cy+dy,WORLD)
        charge=max(0,min(1,t/3,(12-t)/6))
        place(p,fx('fx_cast_circle_frost_1f.png'),cx,feet+4,HD*(.86+.1*math.sin(t*.4)),light=True,opacity=charge*.85,yscale=.55)
        if 'fx_cast_orb_frost_8f.png' in assets and t<8:
            place(p,fx('fx_cast_orb_frost_8f.png',t),cx+(32-64)*HD,feet+(42-108)*HD,HD,light=True)
        if 'fx_cast_burst_frost_12f.png' in assets and 8<=t<20:
            place(p,fx('fx_cast_burst_frost_12f.png',t-8),cx+(32-64)*HD,feet+(42-108)*HD,HD,light=True,opacity=[.72,.86,1][j])
        appear=12 if 'fx_cast_burst_frost_12f.png' in assets else 3
        fade=max(0,min(1,(t-appear)/7,(N-1-t)/6))
        place(p,fx('fx_frost_aura_8f.png',t),cx,cy+8,HD,light=True,opacity=fade*[.26,.42,.62][j])
        count=[3,6,8][j];r=[60,75,68][j]*WORLD
        name=['fx_frost_shard_8f.png','fx_frost_shard_big_8f.png','fx_frost_lance_max_8f.png'][j]
        draw=[]
        for k in range(count):
            theta=sec*1.35+k*math.tau/count
            draw.append((cy+math.sin(theta)*r,name,cx+math.cos(theta)*r,theta+math.pi/2))
        if j==2:
            for k in range(10):
                theta=-sec*1.03+k*math.tau/10
                draw.append((cy+math.sin(theta)*95*WORLD,'fx_frost_shard_big_8f.png',cx+math.cos(theta)*95*WORLD,theta-math.pi/2))
        # Back-half/front-half ordering matches an orbit in the playfield.
        def projectile(y,name,x,angle):
            if j>=1 and 'fx_frost_trail_8f.png' in assets:
                place(p,fx('fx_frost_trail_8f.png',t),x-math.cos(angle)*24*WORLD,y-math.sin(angle)*24*WORLD,HD,angle=-math.degrees(angle),light=True,opacity=fade*(.50 if j==1 else .34))
            place(p,fx(name,t),x,y,HD,angle=-math.degrees(angle),opacity=fade)
        for y,name,x,angle in sorted(draw):
            if y<cy:projectile(y,name,x,angle)
        place(p,mage,cx,feet+(64-108)*HD,HD)
        for y,name,x,angle in sorted(draw):
            if y>=cy:projectile(y,name,x,angle)
    d=ImageDraw.Draw(p);d.rectangle((0,1036,1920,1080),fill='#1a1526')
    label=f"N52b {len(assets)} / 25 - CHARGE / RELEASE / CRYSTAL ORBIT"+(' / TRAILS - HALO / SUMMON / HITS FOLLOW' if len(assets)<16 else ' / SUMMON / IMPACT')
    d.text((24,1046),label,font=small,fill='#d8eff5')
    return p.resize((960,540),Image.Resampling.LANCZOS)
for t in range(N):render(t).save(OUT/f'{t:03}.png')
gif=ROOT/'docs/art-previews/n52-mage-vfx-frost.gif'
cmd=['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate',str(FPS),'-i',str(OUT/'%03d.png'),'-filter_complex','[0:v]split[a][b];[a]palettegen=max_colors=256:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=3','-loop','0',str(gif)]
subprocess.run(cmd,check=True);assert gif.stat().st_size<=8*1024*1024
# Inspectable frames are decoded from the actual delivered GIF, not the pre-encoding source frames.
g=Image.open(gif);decoded=Image.new('RGB',(1920,1080),'#1a1526')
decoded_indices=[5,10,24,36] if 'fx_cast_burst_frost_12f.png' in assets else [0,12,24,36]
for k,idx in enumerate(decoded_indices):
    g.seek(idx);frame=g.convert('RGB');decoded.paste(frame,((k%2)*960,(k//2)*540))
decoded.save('docs/art-previews/n52-mage-vfx-frost-decoded.png')
height=sum(a['cell']+32 for a in m['assets'])+580;width=max(1536,max(a['cell']*a['frameCount'] for a in m['assets']))
atlas=Image.new('RGB',(width,height),'#1a1526');ad=ImageDraw.Draw(atlas);y=0
for a in m['assets']:
    ad.text((8,y+4),f"{a['file']} | {a['cell']}px x{a['frameCount']} | RGB {a['colors']} | {a['kind']}",font=ImageFont.load_default(size=15),fill='#e6fbff')
    sheet=loaded[a['file']];atlas.paste(sheet,(0,y+28),sheet);y+=a['cell']+32
atlas.paste(render(24),(0,y+24));atlas.save('docs/art-previews/n52-mage-vfx-frost.png')
m['preview']=dict(status=f'{len(assets)}/25 partial; only available generated textures rendered',frostGif=str(gif).replace('\\','/'),size=[960,540],composeSize=[1920,1080],worldRenderScale=WORLD,hdRenderScale=HD,exportScale=EXPORT,exportFilter='Lanczos smooth game view; sprite native PNGs remain crisp',fps=FPS,frames=N,actualMage='public/assets/hero_mage_default_idle_2f.png frame0 128x128',orbitCounts=[3,6,dict(inner=8,outer=10)],orbitRadiiWorld=[60,75,dict(inner=68,outer=95)],lightBlend='additive RGB multiplied by texture alpha',decodedFrames=decoded_indices,decodedContact='docs/art-previews/n52-mage-vfx-frost-decoded.png',gifBytes=gif.stat().st_size)
manifestpath.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(m['preview'],indent=2))
