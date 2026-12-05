"""Compose image_gen fire textures only: no procedural flame/smoke bodies."""
from PIL import Image,ImageChops,ImageDraw,ImageFont
import pathlib,json,math,subprocess
ROOT=pathlib.Path('.');mp=ROOT/'docs/art-previews/n52-mage-vfx.json';m=json.loads(mp.read_text(encoding='utf-8'))
assets={a['file']:a for a in m['assets']};loaded={f:Image.open(ROOT/a['path']).convert('RGBA') for f,a in assets.items()}
WORLD=1.6875;HD=.84375;EXPORT=.5;FPS=20;N=112
OUT=ROOT/'art/.scratch/n52b/fire-frames';OUT.mkdir(parents=True,exist_ok=True)
font=ImageFont.load_default(size=25);small=ImageFont.load_default(size=20)
def fx(name,i=0):
 a=assets[name];c=a['cell'];k=i%a['frameCount'];return loaded[name].crop((k*c,0,(k+1)*c,c))
mage=Image.open('public/assets/hero_mage_default_idle_2f.png').convert('RGBA').crop((0,0,128,128))
slime={s:Image.open('public/assets/mon_slime_'+s+'_hop_8f.png').convert('RGBA') for s in ['green','poison']}
grass=Image.open('public/assets/tile_grass_a.png').convert('RGB').resize((108,108),Image.Resampling.BILINEAR)
bg=Image.new('RGB',(1920,1080))
for y in range(0,1080,108):
 for x in range(0,1920,108):bg.paste(grass,(x,y))
def place(dst,src,x,y,scale=1,angle=0,light=False,opacity=1,anchor=(.5,.5),yscale=1):
 if opacity<=0:return
 w=max(1,round(src.width*scale));h=max(1,round(src.height*scale*yscale));src=src.resize((w,h),Image.Resampling.BICUBIC)
 if angle:src=src.rotate(angle,Image.Resampling.BICUBIC,expand=True);w,h=src.size;anchor=(.5,.5)
 if opacity<1:src.putalpha(src.getchannel('A').point(lambda a:round(a*opacity)))
 x=round(x-w*anchor[0]);y=round(y-h*anchor[1])
 if x<0 or y<0 or x+w>dst.width or y+h>dst.height:raise ValueError('fire preview texture outside canvas')
 if light:
  roi=dst.crop((x,y,x+w,y+h)).convert('RGB');energy=ImageChops.multiply(src.convert('RGB'),src.getchannel('A').convert('RGB'));dst.paste(ImageChops.add(roi,energy),(x,y))
 else:dst.paste(src,(x,y),src)
def volley(j):return [[0],[-.22,0,.22],[-.40,-.20,0,.20,.40]][j]

def slime_floor(sprite,centreY):
 # Match place(): round the actual resized sprite's top before applying its native feet row.
 h=round(sprite.height*WORLD);top=round(centreY-h*.5);feetRow=sprite.getchannel('A').getbbox()[3]-1
 return top+feetRow*h/sprite.height

def cast_core(src):
 # R2 contract: NORMAL burst body, ADD only its separate source white-yellow central core.
 f=src.copy();pix=f.load()
 for y in range(f.height):
  for x in range(f.width):
   red,g,b,a=pix[x,y]
   if math.dist((x,y),(96,96))>24 or not(red>=245 and g>=225 and b>=150):pix[x,y]=(0,0,0,0)
   else:pix[x,y]=(red,g,b,round(a*.28))
 return f
def render(t,compose=False,scorch=True):
 p=bg.copy();d=ImageDraw.Draw(p)
 for j,label in enumerate(['LV 1 - 1 FIREBALL','LV 3 - 3 FIREBALLS','MAX - 5 INFERNO FIREBALLS']):
  px=j*640;d.rectangle((px,0,px+639,70),fill='#1a1526');d.text((px+20,22),label,font=font,fill='#fff3b0')
  if j:d.line((px,0,px,1080),fill='#3d4e47',width=2)
 for j in range(3):
  panel=j*640;cx=panel+155;feet=650;body=feet-40;origin=(cx+76,body-14);targetX=panel+490
  # Floor/decal pass happens before actors. Impact-centre coordinates remain unchanged.
  targets=[]
  for k,angle in enumerate(volley(j)):
   targetY=origin[1]+math.tan(angle)*(targetX-origin[0]);sp='poison' if k%2 else 'green';sheet=slime[sp];frame=(t+k*2)%8
   sprite=sheet.crop((frame*48,0,(frame+1)*48,48));floorY=slime_floor(sprite,targetY-12);targets.append((sprite,targetY,floorY))
   dt=t-(38+k);exname='fx_fireball_max_explode_16f.png' if j==2 else 'fx_fireball_explode_14f.png'
   if scorch and 'fx_fire_scorch_1f.png' in assets and j==2 and 20<=dt<60:
    place(p,fx('fx_fire_scorch_1f.png'),targetX,floorY,HD,opacity=min(.65,(60-dt)/12))
   if dt>=0 and dt//2<assets[exname]['frameCount'] and 'fx_fire_glow_8f.png' in assets:
    place(p,fx('fx_fire_glow_8f.png',t),targetX,floorY,HD*1.7,light=True,opacity=.35)
  # Actors cover ground decals; their opaque faces and bodies cannot be tinted by scorch.
  for sprite,targetY,floorY in targets:place(p,sprite,targetX,targetY-12,WORLD)
  place(p,mage,cx,feet+(64-108)*HD,HD)
  charge=max(0,min(1,t/3,(12-t)/6))
  place(p,fx('fx_cast_circle_fire_1f.png'),cx,feet+4,HD,light=True,opacity=charge*.8,yscale=.55)
  if t<8:place(p,fx('fx_cast_orb_fire_8f.png',t),cx+(32-64)*HD,feet+(42-108)*HD,HD,light=True)
  if 8<=t<20:
   burst=fx('fx_cast_burst_fire_12f.png',t-8);bx=cx+(32-64)*HD;by=feet+(42-108)*HD
   place(p,burst,bx,by,HD,opacity=.8)
   place(p,cast_core(burst),bx,by,HD,light=True,opacity=.8)
  for k,angle in enumerate(volley(j)):
   launch=12+k;impact=38+k;sprite,targetY,floorY=targets[k];name='fx_fireball_max_8f.png' if j==2 else 'fx_fireball_8f.png'
   if launch<=t<impact:
    u=(t-launch)/(impact-launch);x=origin[0]+(targetX-origin[0])*u;y=origin[1]+(targetY-origin[1])*u
    if 'fx_fire_glow_8f.png' in assets:place(p,fx('fx_fire_glow_8f.png',t),x,y+16,HD,light=True,opacity=.4)
    place(p,fx(name,t-launch),x,y,HD,angle=-math.degrees(angle))
    if 'fx_fire_ember_6f.png' in assets:
     for e in range(7):
      lag=(e+1)*1.7;v=max(0,(t-launch-lag)/(impact-launch));ex=origin[0]+(targetX-origin[0])*v;ey=origin[1]+(targetY-origin[1])*v+math.sin(e*2.8+t*.2)*6-e
      place(p,fx('fx_fire_ember_6f.png',t+e),ex,ey,HD,light=True,opacity=max(0,.8-e*.09))
   dt=t-impact
   if dt>=0:
    exname='fx_fireball_max_explode_16f.png' if j==2 else 'fx_fireball_explode_14f.png';count=assets[exname]['frameCount'];f=dt//2
    # Generated inferno sheet has a shared grounded base; anchor it to the actual target's ground.
    explosionAnchor=(.5,.9) if j==2 else (.5,.5)
    if 'fx_fire_ground_8f.png' in assets and j==2 and 10<=dt<48:
     place(p,fx('fx_fire_ground_8f.png',t),targetX,floorY,HD,opacity=min(1,(48-dt)/10),yscale=.8)
    if f<count:
     place(p,fx(exname,f),targetX,floorY if j==2 else targetY,HD*(1.12 if j==2 else 1),opacity=.87 if j<2 else .78,anchor=explosionAnchor)
    # Additional aftermath smoke is a real generated animated puff, moved upward and faded.
    if 18<=dt<50:
     sf=min(7,(dt-18)//4);opacity=min(.65,(50-dt)/16)
     place(p,fx('fx_fire_smoke_8f.png',sf),targetX,targetY-(dt-18)*1.3,HD*(1.1 if j<2 else 1.3),opacity=opacity)
    if 'fx_fire_ember_6f.png' in assets and 1<=dt<34:
     for e in range(15 if j==2 else 8):
      theta=e*2.39996;rr=(dt*1.9+e%4*4);ex=targetX+math.cos(theta)*rr;ey=targetY+math.sin(theta)*rr*.6-dt*.7
      place(p,fx('fx_fire_ember_6f.png',t+e),ex,ey,HD,light=True,opacity=max(0,.7-dt/50))
 d=ImageDraw.Draw(p);d.rectangle((0,1036,1920,1080),fill='#1a1526')
 d.text((24,1046),f'N52b {len(assets)} / 25 - CHARGE / RELEASE / VOLLEY 1 - 3 - 5 / EXPLOSIONS / RISING SMOKE FADE',font=small,fill='#ffe0aa')
 return p if compose else p.resize((960,540),Image.Resampling.LANCZOS)
for t in range(N):render(t).save(OUT/f'{t:03}.png')
gif=ROOT/'docs/art-previews/n52-mage-vfx-fire.gif'
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate',str(FPS),'-i',str(OUT/'%03d.png'),'-filter_complex','[0:v]split[a][b];[a]palettegen=max_colors=256:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=3','-loop','0',str(gif)],check=True)
assert gif.stat().st_size<=8*1024*1024
g=Image.open(gif);indices=[8,10,13,14,19,25,44,54,64,78,94,104] if len(assets)==25 else [6,10,25,44,54,64,78,100];contact=Image.new('RGB',(1920,540*math.ceil(len(indices)/2)),'#1a1526')
for k,idx in enumerate(indices):g.seek(idx);contact.paste(g.convert('RGB'),((k%2)*960,(k//2)*540))
contact.save('docs/art-previews/n52-mage-vfx-fire-decoded.png')
aa=[a for a in m['assets'] if a['file'].startswith(('fx_fire','fx_cast_')) and (a['element']=='fire')]
width=max(a['cell']*a['frameCount'] for a in aa);height=sum(a['cell']+32 for a in aa)+580
atlas=Image.new('RGB',(width,height),'#1a1526');ad=ImageDraw.Draw(atlas);y=0
for a in aa:
 ad.text((8,y+4),f"{a['file']} | {a['cell']}px x{a['frameCount']} | RGB {a['colors']} | {a['kind']}",font=ImageFont.load_default(size=15),fill='#fff3b0')
 s=loaded[a['file']];atlas.paste(s,(0,y+28),s);y+=a['cell']+32
atlas.paste(render(54),(0,y+24));atlas.save('docs/art-previews/n52-mage-vfx-fire.png')
m=json.loads(mp.read_text(encoding='utf-8'))
m['preview']['fire']=dict(gif=str(gif).replace('\\','/'),size=[960,540],composeSize=[1920,1080],worldRenderScale=WORLD,hdRenderScale=HD,exportScale=EXPORT,fps=FPS,frames=N,bytes=gif.stat().st_size,volleyCounts=[1,3,5],timeline=dict(charge=[0,7],castBurst=[8,19],volleyLaunch=[12,16],impact=[38,42],normalExplosionFrames=14,maxExplosionFrames=16,smokeAftermath=[56,91],lastClear=[100,111]),additive='real light texture RGB multiplied by alpha; fireburst body NORMAL plus source central r24 white-yellow core at28%alpha ADD separately; no procedural flame/smoke geometry',maxExplosionPreviewAnchor=[.5,.9],normalExplosionPreviewAnchor=[.5,.5],decodedFrames=indices,decodedContact='docs/art-previews/n52-mage-vfx-fire-decoded.png')
mp.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(json.dumps(m['preview']['fire'],indent=2))
