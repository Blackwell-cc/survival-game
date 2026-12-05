#!/usr/bin/env python3
"""N47 owner-review comparison: exact art grids and a separate Full HD game-size view."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib
R=Path(__file__).resolve().parents[2];O=R/'docs/art-previews';D=R/'art/style-test/n47';N=Image.Resampling.NEAREST
M=json.loads((O/'n47-hero-hd-pilot.json').read_text(encoding='utf-8'));REF={}
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def asset(path):
    p=R/path;REF[path]=digest(p);return Image.open(p).convert('RGBA')
def frame(hero,anim,index,new=True):
    n=2 if anim=='idle' else 4;cell=128 if new else 64;root='art/style-test/n47' if new else 'public/assets';im=asset(f'{root}/hero_{hero}_default_{anim}_{n}f.png');assert im.height==cell
    return im.crop((index*cell,0,(index+1)*cell,cell))
def font(size):
    try:return ImageFont.truetype('C:/Windows/Fonts/consola.ttf',size)
    except OSError:return ImageFont.load_default()
def stand(bg,im,cx,sole):
    bb=im.getbbox();assert bb;bg.alpha_composite(im,(round(cx-im.width/2),sole-bb[3]+1))
world=Image.new('RGBA',(1138,640));grass=asset('public/assets/tile_grass_a.png');cobble=asset('public/assets/tile_cobble_a.png')
for y in range(0,640,64):
    for x in range(0,1138,64):world.alpha_composite(cobble if 192<=y<448 else grass,(x,y))
game=world.resize((1920,1080),N);dr=ImageDraw.Draw(game);dr.rectangle((0,0,1919,70),fill='#241d38');dr.text((24,22),'N47 / FULL HD GAME-SIZE COMPARISON / COMPOSED ART, NOT A GAMEPLAY CAPTURE',font=font(22),fill='#f6e7c1')
variants=[('warrior',False,600,'OLD WARRIOR'),('warrior',True,960,'NEW WARRIOR'),('mage',True,1320,'NEW MAGE')]
for hero,new,cx,label in variants:
    im=frame(hero,'idle',1,new);scale=.84375 if new else 1.6875;im=im.resize((108,108),Image.Resampling.BILINEAR if new else N)
    shadow=Image.new('RGBA',game.size);ImageDraw.Draw(shadow).ellipse((cx-27,645,cx+27,655),fill=(32,44,40,65));game.alpha_composite(shadow);stand(game,im,cx,650)
    dr=ImageDraw.Draw(game);dr.rectangle((cx-100,676,cx+100,710),fill='#241d38');dr.text((cx-88,683),label,font=font(18),fill='#f6e7c1')
game.convert('RGB').save(O/'n47-hero-hd-game-view.png')
review=Image.new('RGBA',(1920,3540),'#241d38');dr=ImageDraw.Draw(review)
dr.text((24,15),'N47 / ART GRID: OLD IDLE FRAME 1 x2 NEAREST vs NEW FRAME 1 x1',font=font(24),fill='#f6e7c1')
for hero,new,cx,label in [('warrior',False,300,'OLD WARRIOR x2'),('warrior',True,700,'NEW WARRIOR x1'),('mage',False,1100,'OLD MAGE x2'),('mage',True,1500,'NEW MAGE x1')]:
    im=frame(hero,'idle',1,new)
    if not new:im=im.resize((128,128),N)
    stand(review,im,cx,220);dr.text((cx-95,254),label,font=font(20),fill='#f6e7c1')
y=300
for hero,anim,n in [('warrior','idle',2),('warrior','run',4),('mage','idle',2),('mage','run',4)]:
    im=asset(f'art/style-test/n47/hero_{hero}_default_{anim}_{n}f.png');big=im.resize((im.width*3,384),N);dr.text((24,y+4),f'{hero.upper()} {anim.upper()} / ALL {n} FRAMES x3 NEAREST',font=font(22),fill='#f6e7c1');review.alpha_composite(big,((1920-big.width)//2,y+34));y+=420
assert y==1980;review.alpha_composite(game,(0,y));y+=1080
dr=ImageDraw.Draw(review);dr.text((24,y+12),'SHOWCASE / NEW WARRIOR vs EXISTING MAGE / BOTH NATIVE192 x2',font=font(22),fill='#f6e7c1')
new_show=asset('art/style-test/n47/hero_warrior_default_showcase.png').resize((192,192),N);old_mage=asset('public/assets/hero_mage_default_showcase.png')
for im,cx in [(new_show,680),(old_mage,1240)]:stand(review,im.resize((384,384),N),cx,y+435)
review.convert('RGB').save(O/'n47-hero-hd-pilot.png')
# Optional animation proof, not a runtime file. The final game supplies its own playback speed.
gif=[]
for tick in range(8):
    im=Image.new('RGBA',(1024,300),'#241d38');d=ImageDraw.Draw(im)
    for hero,anim,cx in [('warrior','idle',128),('warrior','run',384),('mage','idle',640),('mage','run',896)]:
        n=2 if anim=='idle' else 4;f=frame(hero,anim,tick%n).resize((256,256),N);stand(im,f,cx,265);d.text((cx-85,12),hero+' '+anim,font=font(16),fill='#f6e7c1')
    gif.append(im.convert('RGB'))
gif[0].save(O/'n47-hero-hd-pilot.gif',save_all=True,append_images=gif[1:],duration=160,loop=0,disposal=2,optimize=False)
M['reviewRender']={'mainSize':[1920,3540],'gameViewSize':[1920,1080],'gameViewMethod':'Native current 64px town tiles scaled nearest to 1920x1080; old64px hero scaled1.6875 nearest, new128px heroes scaled0.84375 bilinear; lowest painted soles aligned at screenrow650. This is an art composition, not a gameplay capture.','newFrameTarget':[108,108],'referenceHashes':REF,'previewSha256':digest(O/'n47-hero-hd-pilot.png'),'gameViewSha256':digest(O/'n47-hero-hd-game-view.png')}
rig=Image.new('RGB',(1248,1728),'#241d38');rd=ImageDraw.Draw(rig);k=0
for hero in ['warrior','mage']:
    for anim,poses in M[hero].items():
        for i,p in enumerate(poses):
            im=frame(hero,anim,i);x=16+(k%3)*416;y=30+(k//3)*432;big=im.resize((384,384),N);rig.paste(big,(x,y),big);rd.text((x,y-23),f'{hero} {anim} {i}',font=font(16),fill='#f6e7c1')
            for key,color in [('fist','#ffdf61'),('head','#75e5ef')]:
                b=p[key];rd.rectangle((x+b[0]*3,y+b[1]*3,x+(b[2]+1)*3-1,y+(b[3]+1)*3-1),outline=color)
            gx=x+p['grip'][0]*3+1;gy=y+p['grip'][1]*3+1;rd.line((gx-8,gy,gx+8,gy),fill='#ffdf61');rd.line((gx,gy-8,gx,gy+8),fill='#ffdf61');rd.line((x+105,y+p['brim']*3,x+285,y+p['brim']*3),fill='#ed83ba')
            if 'offhand' in p:
                q=p['offhand'];gx=x+q[0]*3;gy=y+q[1]*3;rd.ellipse((gx-5,gy-5,gx+5,gy+5),outline='#75fa82')
            k+=1
rig.save(O/'n47-hero-hd-anchor-check.png')
M['reviewRender']['anchorCheckSha256']=digest(O/'n47-hero-hd-anchor-check.png')
(O/'n47-hero-hd-pilot.json').write_text(json.dumps(M,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('N47 preview1920x3540 / standalonegameview1920x1080 / reference hashes recorded')
