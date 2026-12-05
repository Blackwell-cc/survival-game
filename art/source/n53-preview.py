"""Skill previews using generated textures and actual HERO5 idle rig. No VFX body drawing."""
from PIL import Image,ImageDraw,ImageChops,ImageFont
from pathlib import Path
import json,math,hashlib,subprocess,sys
ROOT=Path(__file__).resolve().parents[2];skill=sys.argv[1];P=ROOT/'docs/art-previews'
mp=P/('n53-'+skill+'-manifest.json');m=json.loads(mp.read_text(encoding='utf-8'));assets={a['file']:a for a in m['assets']};loaded={n:Image.open(ROOT/a['path']).convert('RGBA') for n,a in assets.items()}
HD=.84375;WORLD=1.6875;FPS=20;N=96
heroPath=ROOT/'art/incoming/hero_mage_default_idle_4f.png';hero=Image.open(heroPath).convert('RGBA');rig=json.loads((ROOT/'art/source/hero5/mage/idle-finishing.json').read_text(encoding='utf-8'))
assert hero.height==192 and hashlib.sha256(heroPath.read_bytes()).hexdigest()==rig['sha256']
slimePath=ROOT/'public/assets/mon_slime_green_hop_8f.png';slime=Image.open(slimePath).convert('RGBA')
grassPath=ROOT/'public/assets/tile_grass_a.png';grass=Image.open(grassPath).convert('RGB').resize((108,108),Image.Resampling.BILINEAR)
background=Image.new('RGB',(1920,1080),'#1a1526')
for y in range(0,1080,108):
 for x in range(0,1920,108):background.paste(grass,(x,y))
font=ImageFont.load_default(size=28);small=ImageFont.load_default(size=20)
def fx(n,t=0):
 a=assets[n];c=a['cell'];i=t%a['frameCount'];return loaded[n].crop((i*c,0,(i+1)*c,c))
def place(p,src,x,y,scale=1,light=False,opacity=1,anchor=(.5,.5),angle=0):
 if opacity<=0:return
 src=src.resize((max(1,round(src.width*scale)),max(1,round(src.height*scale))),Image.Resampling.BICUBIC)
 if angle:src=src.rotate(angle,Image.Resampling.BICUBIC,expand=True)
 if opacity<1:src.putalpha(src.getchannel('A').point(lambda a:round(a*opacity)))
 x=round(x-src.width*anchor[0]);y=round(y-src.height*anchor[1]);w,h=src.size
 assert 0<=x and 0<=y and x+w<=p.width and y+h<=p.height,(skill,x,y,w,h)
 if light:
  energy=ImageChops.multiply(src.convert('RGB'),src.getchannel('A').convert('RGB'));p.paste(ImageChops.add(p.crop((x,y,x+w,y+h)),energy),(x,y))
 else:p.paste(src,(x,y),src)
def drawbolt(p,t,j,origin,target):
 ox,oy=origin;tx,ty=target
 if t<16:place(p,fx('fx_cast_orb_arcane_8f.png',t//2),ox,oy,HD*(1+j*.12),True,min(1,(t+1)/8,(18-t)/5))
 if 16<=t<43:
  u=(t-16)/27;x=ox+(tx-ox)*u;y=oy+(ty-oy)*u
  name='fx_bolt_max_8f.png' if j==2 else 'fx_bolt_8f.png';scale=HD*(1.15 if j==1 else 1)
  if j==1:
   for lag in [5,3]:
    v=max(0,(t-16-lag)/27);place(p,fx(name,t-lag),ox+(tx-ox)*v,oy+(ty-oy)*v,scale,True,.22)
  place(p,fx(name,t),x,y,scale,True,angle=-math.degrees(math.atan2(ty-oy,tx-ox)))
 if 43<=t<67:place(p,fx('fx_bolt_hit_12f.png',(t-43)//2),tx,ty,HD*(1+j*.25),True)
def drawchain(p,t,j,origin,targets):
 ox,oy=origin
 if t<16:place(p,fx('fx_cast_orb_storm_8f.png',t//2),ox,oy,HD,True,min(1,(t+1)/8,(18-t)/5))
 count=[1,3,5][j]
 for k,(tx,ty) in enumerate(targets[:count]):
  trigger=24+k*5;dt=t-trigger
  if 0<=dt<24:
   if dt<5:
    # Chain connecting filaments are engine/code-drawn per prompt; impact bodies are textures.
    start=origin if k==0 else targets[k-1];line=Image.new('RGBA',p.size);d=ImageDraw.Draw(line)
    pts=[start]+[(start[0]+(tx-start[0])*q/8+math.sin(q*3+t)*10,start[1]+(ty-start[1])*q/8+math.cos(q*2+t)*13) for q in range(1,8)]+[(tx,ty)]
    rgb=(185,130,255) if j==2 else (255,211,77);width=[3,5,7][j]
    d.line(pts,fill=rgb+(64,),width=width+6);d.line(pts,fill=rgb+(128,),width=width+2);d.line(pts,fill=(255,250,235,255),width=max(1,width-2))
    for q in [2,5]:
     x,y=pts[q];d.line([(x,y),(x+12,y-15),(x+9,y-23)],fill=rgb+(128,),width=2)
    p.paste(ImageChops.add(p,ImageChops.multiply(line.convert('RGB'),line.getchannel('A').convert('RGB'))))
   name='fx_spark_hit_max_12f.png' if j==2 else 'fx_spark_hit_12f.png';place(p,fx(name,dt//2),tx,ty,HD*(1.15 if j==1 else 1),True)
def render(t):
 p=background.copy();d=ImageDraw.Draw(p)
 for j in range(3):
  offset=j*640;cx=offset+145;feet=645;hi=(t//4)%4;h=hero.crop((hi*192,0,(hi+1)*192,192));rr=rig['frames'][hi]
  place(p,h,cx,feet+(96-168)*HD,HD)
  emitter=rr['emitter'];origin=(cx+(emitter[0]-96)*HD,feet+(emitter[1]-168)*HD)
  targets=[];count=[1,3,5][j] if skill=='chain' else 1
  for k in range(count):
   sx=offset+490+(k%2)*45;sy=feet+(k-(count-1)/2)*75
   sc=slime.height;si=(t//4+k)%8;sp=slime.crop((si*sc,0,(si+1)*sc,sc));place(p,sp,sx,sy+(24-45)*WORLD,WORLD);targets.append((sx,sy+(24-45)*WORLD))
  if skill=='bolt':drawbolt(p,t,j,origin,targets[0])
  elif skill=='chain':drawchain(p,t,j,origin,targets)
  else:raise ValueError('Preview not yet implemented: '+skill)
  d.rectangle((offset,0,offset+640,62),fill='#1a1526');d.text((offset+20,18),['LV 1','LV 3','MAX FORM'][j]+' / '+skill.upper(),font=font,fill='#e8ddff');d.line((offset,0,offset,1080),fill='#756486',width=2)
 d.rectangle((0,1026,1920,1080),fill='#1a1526');d.text((24,1044),'N53 / actual HERO5 192px idle rig / CHARGE > RELEASE > IMPACT > CLEAR',font=small,fill='#e8ddff')
 return p
work=ROOT/'art/.scratch/n53-preview'/skill;work.mkdir(parents=True,exist_ok=True)
for t in range(N):render(t).resize((960,540),Image.Resampling.LANCZOS).save(work/f'{t:03}.png')
gif=P/('n53-'+skill+'.gif')
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate',str(FPS),'-i',str(work/'%03d.png'),'-filter_complex','[0:v]split[a][b];[a]palettegen=max_colors=256:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=3','-loop','0',str(gif)],check=True)
assert gif.stat().st_size<=8*1024*1024
render(51 if skill=='bolt' else 34).save(P/('n53-'+skill+'.png'))
g=Image.open(gif);indices=[10,25,42,51,64,88];contact=Image.new('RGB',(1920,1620),'#1a1526')
for k,i in enumerate(indices):g.seek(i);contact.paste(g.convert('RGB'),((k%2)*960,(k//2)*540))
contact.save(P/('n53-'+skill+'-decoded.png'))
m['preview']=dict(gif=str(gif.relative_to(ROOT)).replace('\\','/'),gifSize=[960,540],composeSize=[1920,1080],frames=N,fps=FPS,bytes=gif.stat().st_size,hdScale=HD,worldScale=WORLD,heroCell=192,heroGroundPivot=[96,168],heroRig='art/source/hero5/mage/idle-finishing.json',sourceHashes={str(p.relative_to(ROOT)).replace('\\','/'):hashlib.sha256(p.read_bytes()).hexdigest() for p in [heroPath,slimePath,grassPath]},decodedFrames=indices,chainConnectors='code drawn per prompt; all impact and charge bodies are generated textures',timeline=dict(charge=[0,15],release=[16,42] if skill=='bolt' else [24,48],impact=[43,66] if skill=='bolt' else [24,71],clear=[72,95]))
mp.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(json.dumps(m['preview'],indent=2))
