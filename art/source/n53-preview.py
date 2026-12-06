"""Skill previews using generated textures and actual HERO5 idle rig. No VFX body drawing."""
from PIL import Image,ImageDraw,ImageChops,ImageFont
from pathlib import Path
import json,math,hashlib,subprocess,sys
ROOT=Path(__file__).resolve().parents[2];skill=sys.argv[1];P=ROOT/'docs/art-previews'
mp=P/('n53-'+skill+'-manifest.json');m=json.loads(mp.read_text(encoding='utf-8'));assets={a['file']:a for a in m['assets']};loaded={n:Image.open(ROOT/a['path']).convert('RGBA') for n,a in assets.items()}
HD=.84375;WORLD=1.6875;FPS=20;N=128 if skill in ('meteor','shield','blink','lance','storm','moments') else 96
runtimePath=ROOT/'docs/art-previews/hero5-runtime-v2.json';runtime=json.loads(runtimePath.read_text(encoding='utf-8-sig'))
assert runtime['display']['cell']==192 and runtime['display']['groundOrigin']==[96,169] and runtime['display']['drawScale']==.5
def portable_text_sha(path):return hashlib.sha256(path.read_text(encoding='utf-8-sig').encode('utf-8')).hexdigest()
rig=runtime['classes']['mage']['states']['idle'];heroPath=ROOT/rig['file'];hero=Image.open(heroPath).convert('RGBA')
assert hero.height==192 and hashlib.sha256(heroPath.read_bytes()).hexdigest()==rig['sha256']
castRig=runtime['classes']['mage']['states']['cast'];castPath=ROOT/castRig['file'];castHero=Image.open(castPath).convert('RGBA');assert hashlib.sha256(castPath.read_bytes()).hexdigest()==castRig['sha256']
dependencies=[]
if skill in ('meteor','shield','blink','lance','storm'):
 names=['fx_cast_orb_fire_8f.png'] if skill=='meteor' else ['fx_cast_orb_frost_8f.png','fx_bolt_hit_12f.png'] if skill=='shield' else ['fx_cast_orb_frost_8f.png','fx_frost_shard_8f.png','fx_frost_shatter_12f.png'] if skill=='lance' else ['fx_cast_orb_storm_8f.png'] if skill=='storm' else ['fx_cast_orb_arcane_8f.png','fx_cast_circle_frost_1f.png']
 for n in names:
  path=ROOT/'art/incoming'/n;dependencies.append(path);loaded[n]=Image.open(path).convert('RGBA');im=loaded[n];assert im.width%im.height==0;assets[n]=dict(cell=im.height,frameCount=im.width//im.height,element='fire' if 'fire' in n else 'ice' if 'frost' in n else 'arcane')
slimePath=ROOT/'public/assets/mon_slime_green_hop_8f.png';slime=Image.open(slimePath).convert('RGBA')
grassPath=ROOT/'public/assets/tile_grass_a.png';grass=Image.open(grassPath).convert('RGB').resize((108,108),Image.Resampling.BILINEAR)
background=Image.new('RGB',(1920,1080),'#1a1526')
for y in range(0,1080,108):
 for x in range(0,1920,108):background.paste(grass,(x,y))
font=ImageFont.load_default(size=28);small=ImageFont.load_default(size=20)
def fx(n,t=0):
 a=assets[n];c=a['cell'];i=t%a['frameCount'];f=loaded[n].crop((i*c,0,(i+1)*c,c));f.info['element']=a.get('element');return f

def groundAnchor(n,fallback):
 a=assets[n];return tuple(v/a['cell'] for v in a['nativeGroundAnchor']) if 'nativeGroundAnchor' in a else fallback
def place(p,src,x,y,scale=1,light=False,opacity=1,anchor=(.5,.5),angle=0):
 if opacity<=0:return
 coldNormal=light and (src.info.get('element') in ('arcane','arcane-ice','ice','storm-max') or (skill=='moments' and src.info.get('element')=='gold'))
 if coldNormal:light=False
 src=src.resize((max(1,round(src.width*scale)),max(1,round(src.height*scale))),Image.Resampling.BICUBIC)
 if angle:src=src.rotate(angle,Image.Resampling.BICUBIC,expand=True)
 if opacity<1:src.putalpha(src.getchannel('A').point(lambda a:round(a*opacity)))
 x=round(x-src.width*anchor[0]);y=round(y-src.height*anchor[1]);w,h=src.size
 assert 0<=x and 0<=y and x+w<=p.width and y+h<=p.height,(skill,x,y,w,h)
 if light:
  energy=ImageChops.multiply(src.convert('RGB'),src.getchannel('A').convert('RGB'));p.paste(ImageChops.add(p.crop((x,y,x+w,y+h)),energy),(x,y))
 else:
  p.paste(src,(x,y),src)
  if coldNormal:
   core=Image.new('RGB',src.size);core.putdata([(round(r*a/255*.25),round(g*a/255*.25),round(b*a/255*.25)) if a>=192 and min(r,g,b)>=235 else (0,0,0) for r,g,b,a in src.get_flattened_data()])
   p.paste(ImageChops.add(p.crop((x,y,x+w,y+h)),core),(x,y))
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
def meteorTargets(offset,j):
 targets=[(offset+420,645)]
 if j==2:targets.extend([(offset+355,680),(offset+485,660),(offset+435,580)])
 return targets
def meteorGround(p,t,j,offset):
 tx,fy=meteorTargets(offset,j)[0]
 if t<40:place(p,fx('fx_meteor_target_1f.png'),tx,fy,HD*[.85,1.1,1.45][j],True,(.6+.25*math.sin(t*.5))*min(1,(40-t)/6))
 if t>=64:place(p,fx('fx_meteor_crater_1f.png'),tx,fy,HD*[1,1.2,1.5][j],opacity=min(1,(t-64)/12))
 if j==2:
  for k,(x,y) in enumerate(meteorTargets(offset,j)[1:]):
   impact=50+k*7
   if impact-20<=t<impact:place(p,fx('fx_meteor_target_1f.png'),x,y,HD*.45,True,.45)
   if t>=impact+24:place(p,fx('fx_meteor_crater_1f.png'),x,y,HD*.5,opacity=.65)
def drawmeteor(p,t,j,origin,offset,palm=None):
 if t<16:place(p,fx('fx_cast_orb_fire_8f.png',t//2),*origin,HD,True,min(1,(t+1)/8))
 if palm and 16<=t<24:place(p,fx('fx_cast_orb_fire_8f.png',t),*palm,HD*.7,True,(24-t)/8)
 tx,fy=meteorTargets(offset,j)[0];large=j==2
 if 18<=t<40:
  u=(t-18)/22;name='fx_meteor_max_8f.png' if large else 'fx_meteor_8f.png'
  place(p,fx(name,t),tx+85*(1-u),fy-320*(1-u),HD*(1.2 if j==1 else 1),anchor=(.25,.8))
 dt=t-40;name='fx_meteor_max_impact_16f.png' if large else 'fx_meteor_impact_12f.png';count=16 if large else 12
 if 0<=dt<count*2:place(p,fx(name,dt//2),tx,fy,HD*[1,1.2,1.45][j],opacity=min(1,(count*2-dt)/5),anchor=(.5,.86))
 if large:
  for k,(x,y) in enumerate(meteorTargets(offset,j)[1:]):
   impact=50+k*7;launch=impact-18
   if launch<=t<impact:
    u=(t-launch)/18;place(p,fx('fx_meteor_max_8f.png',t+k),x+55*(1-u),y-240*(1-u),HD*.42,anchor=(.25,.8))
   dt=t-impact
   if 0<=dt<32:place(p,fx('fx_meteor_max_impact_16f.png',dt//2),x,y,HD*.48,opacity=min(1,(32-dt)/5),anchor=(.5,.86))
def shieldPiece(t,j,ground):
 f=fx('fx_shield_max_8f.png' if j==2 else 'fx_shield_bubble_8f.png',t//2)
 # Split only the generated texture's lower ground band; no new geometry.
 alpha=f.getchannel('A');alpha.putdata([a if (i//192>=146)==ground else 0 for i,a in enumerate(alpha.get_flattened_data())]);f.putalpha(alpha)
 return f
def shieldGround(p,t,j,cx,feet):
 if 16<=t<72:place(p,shieldPiece(t,j,True),cx,feet,HD*[1.18,1.3,1.3][j],j<2,min(1,(t-16)/8),anchor=(.5,156/192))
def drawshield(p,t,j,cx,feet,origin,palm=None):
 if t<16:place(p,fx('fx_cast_orb_frost_8f.png',t//2),*origin,HD,True,min(1,(t+1)/8))
 if palm and 16<=t<24:place(p,fx('fx_cast_orb_frost_8f.png',t),*palm,HD*.7,True,(24-t)/8)
 if 16<=t<72:place(p,shieldPiece(t,j,False),cx,feet,HD*[1.18,1.3,1.3][j],j<2,min(1,(t-16)/8),anchor=(.5,156/192))
 for hit in [36,48,60]:
  dt=t-hit
  if 0<=dt<12:place(p,fx('fx_bolt_hit_12f.png',dt),cx+82,feet-60,HD*.45,True,.7)
 if 72<=t<96:place(p,fx('fx_shield_break_12f.png',(t-72)//2),cx,feet,HD*[1.18,1.3,1.3][j],opacity=min(1,(96-t)/5),anchor=(.5,160/192))
def blinkPositions(offset,j):return offset+145,offset+145+[230,245,260][j]
def blinkGround(p,t,j,offset,feet):
 old,new=blinkPositions(offset,j)
 if j>=1:
  for x,start in [(old,16),(new,34)]:
   if start<=t<start+24:place(p,fx('fx_cast_circle_frost_1f.png'),x,feet,HD*(1.3 if j==1 else 1.5),True,.65*min(1,(start+24-t)/5))
 if j==2 and 32<=t<82:
  i=((t-32)//7)%3 if t<64 else min(11,3+(t-64)//2)
  place(p,fx('fx_blink_ghost_max_12f.png',i),old,feet,HD*1.45,opacity=min(1,(t-32)/6,(82-t)/4),anchor=(.5,112/128))
def drawblink(p,t,j,origin,offset,feet,palm=None):
 old,new=blinkPositions(offset,j)
 if t<16:place(p,fx('fx_cast_orb_arcane_8f.png',t//2),*origin,HD,True,min(1,(t+1)/8))
 if palm and 16<=t<24:place(p,fx('fx_cast_orb_arcane_8f.png',t),*palm,HD*.7,True,(24-t)/8)
 for n,start,x in [('fx_blink_out_12f.png',16,old),('fx_blink_in_12f.png',34,new)]:
  dt=t-start
  if 0<=dt<24:place(p,fx(n,dt//2),x,feet,HD*(1.45 if j==0 else 1.6),True,anchor=(.5,106/128))
 if j==1:
  for x,start in [(old,32),(new,46)]:
   dt=t-start
   if 0<=dt<20:place(p,fx('fx_blink_ghost_max_12f.png',7+dt//4),x,feet,HD*1.35,opacity=min(.9,(20-dt)/5),anchor=(.5,112/128))
 if j==2 and 84<=t<104:place(p,fx('fx_blink_ghost_max_12f.png',7+(t-84)//4),old,feet,HD*1.6,opacity=min(1,(104-t)/5),anchor=(.5,112/128))
def lanceRelease(offset,feet):
 rr=castRig['frames'][2];palm=next(e['point'] for e in rr['emitters'] if e['kind']=='palm')
 return offset+145+(palm[0]-96)*HD,feet+(palm[1]-169)*HD

def lanceGround(p,t,j,offset,feet):
 if j==0:return
 ox,oy=lanceRelease(offset,feet);end=offset+560
 for k in range(10):
  born=20+k*3
  if born<=t<born+34:
   x=ox+(end-ox)*(k+1)/11
   place(p,fx('fx_icelance_trail_1f.png'),x,feet+3,HD*(1 if j==1 else 1.25),opacity=min(.8,(t-born+1)/4,(born+34-t)/10))

def drawlance(p,t,j,origin,offset,feet,palm=None):
 if t<16:place(p,fx('fx_cast_orb_frost_8f.png',t//2),*origin,HD,True,min(1,(t+1)/8))
 ox,oy=lanceRelease(offset,feet);end=offset+560;ey=feet-34
 if 16<=t<52:
  u=(t-16)/36;x=ox+(end-ox)*u;y=oy+(ey-oy)*u
  place(p,fx('fx_icelance_max_8f.png' if j==2 else 'fx_icelance_8f.png',t//2),x,y,HD*(1.08 if j==1 else 1),anchor=(.86,.5))
 for k,x in enumerate([offset+365,offset+445,offset+525][:1 if j==0 else 3]):
  hit=round(16+36*(x-ox)/(end-ox));dt=t-hit
  if 0<=dt<24:place(p,fx('fx_frost_shatter_12f.png',dt//2),x,ey,HD*.55,True,min(.85,(24-dt)/6))
 if j==2 and 52<=t<76:
  u=(t-52)/24
  for k in range(4):
   angle=-75+k*50;rad=math.radians(angle)
   place(p,fx('fx_frost_shard_8f.png',t+k),offset+515+math.cos(rad)*u*65,ey+math.sin(rad)*u*80,HD*.7,opacity=min(1,(76-t)/6),angle=-angle)

def stormTargets(offset,j):
 return [(offset+425,645),(offset+500,675),(offset+500,605),(offset+375,690),(offset+390,590)][:1 if j==0 else 3 if j==1 else 5]

def drawstorm(p,t,j,origin,offset,feet,palm=None):
 if t<16:place(p,fx('fx_cast_orb_storm_8f.png',t//2),*origin,HD,True,min(1,(t+1)/8))
 for k,(x,y) in enumerate(stormTargets(offset,j)):
  start=32+k*6
  for birth in [start,start+44] if j else [start]:
   dt=t-birth
   name='fx_storm_strike_max_12f.png' if j==2 else 'fx_storm_strike_12f.png'
   if 0<=dt<24:place(p,fx(name,dt//2),x,y,HD*(1 if j<2 else 1.1),True,min(1,(24-dt)/5),anchor=groundAnchor(name,(.5,.9)))
 if 16<=t<113:
  place(p,fx('fx_storm_cloud_8f.png',t//3),offset+440,feet-225,HD*[1,1.35,1.65][j],opacity=min(1,(t-16)/10,(113-t)/12))

def momentsGround(p,t,j,cx,feet):
 start=20;dt=t-start
 if 0<=dt<36:place(p,fx('fx_levelup_ring_12f.png',dt//3),cx,feet,HD*[1,1.3,1.45][j],True,anchor=groundAnchor('fx_levelup_ring_12f.png',(.5,.5)))

def drawmoments(p,t,j,cx,feet):
 if j==2 and 20<=t<56:place(p,fx('fx_maxform_pillar_12f.png',(t-20)//3),cx,feet,HD*1.25,True,anchor=groundAnchor('fx_maxform_pillar_12f.png',(.5,.89)))

def render(t):
 p=background.copy();d=ImageDraw.Draw(p)
 for j in range(3):
  offset=j*640;cx=offset+145;feet=645;hi=0;h=hero.crop((hi*192,0,(hi+1)*192,192));rr=rig['frames'][hi]
  if skill=='moments':cx=offset+300;momentsGround(p,t,j,cx,feet)
  if skill in ('meteor','shield','blink','lance','storm'):
   if skill=='meteor':meteorGround(p,t,j,offset)
   elif skill=='shield':shieldGround(p,t,j,cx,feet)
   elif skill=='lance':lanceGround(p,t,j,offset,feet)
   elif skill=='storm':pass
   else:
    blinkGround(p,t,j,offset,feet)
    if t>=34:cx=blinkPositions(offset,j)[1]
   if t<34:
    ci=0 if t<8 else 1 if t<16 else 2 if t<21 else 3 if t<26 else 4 if t<30 else 5
    h=castHero.crop((ci*192,0,(ci+1)*192,192));rr=castRig['frames'][ci]
  heroOpacity=1 if skill!='blink' or t<22 or t>=46 else max(0,(30-t)/8) if t<30 else min(1,max(0,(t-38)/8))
  place(p,h,cx,feet+(96-169)*HD,HD,opacity=heroOpacity)
  emitter=next(e['point'] for e in rr['emitters'] if e['kind']=='staffGem');assert emitter==rr['gemCentre'];origin=(cx+(emitter[0]-96)*HD,feet+(emitter[1]-169)*HD)
  palm=next((e['point'] for e in rr['emitters'] if e['kind']=='palm'),None)
  palm=(cx+(palm[0]-96)*HD,feet+(palm[1]-169)*HD) if palm else None
  targets=[];count=0 if skill=='moments' else len(stormTargets(offset,j)) if skill=='storm' else [1,3,5][j] if skill=='chain' else 4 if skill=='meteor' and j==2 else 3 if skill=='lance' and j>=1 else 1
  for k in range(count):
   sx=offset+490+(k%2)*45;sy=feet+(k-(count-1)/2)*75
   if skill=='meteor':sx,sy=meteorTargets(offset,j)[k]
   if skill=='shield':
    sx=cx+115+45*abs(math.sin((t-36)*math.pi/12)) if 28<=t<72 else offset+420-(121*t/28) if t<28 else min(offset+420,cx+115+(t-72)*4)
    sy=feet
   if skill=='blink':sx=offset+535;sy=feet
   if skill=='lance':sx=offset+365+k*80;sy=feet
   if skill=='storm':sx,sy=stormTargets(offset,j)[k]
   sc=slime.height;si=(t//4+k)%8;sp=slime.crop((si*sc,0,(si+1)*sc,sc));place(p,sp,sx,sy+(24-45)*WORLD,WORLD);targets.append((sx,sy+(24-45)*WORLD))
  if skill=='bolt':drawbolt(p,t,j,origin,targets[0])
  elif skill=='chain':drawchain(p,t,j,origin,targets)
  elif skill=='meteor':drawmeteor(p,t,j,origin,offset,palm)
  elif skill=='shield':drawshield(p,t,j,cx,feet,origin,palm)
  elif skill=='blink':drawblink(p,t,j,origin,offset,feet,palm)
  elif skill=='lance':drawlance(p,t,j,origin,offset,feet,palm)
  elif skill=='storm':drawstorm(p,t,j,origin,offset,feet,palm)
  elif skill=='moments':drawmoments(p,t,j,cx,feet)
  else:raise ValueError('Preview not yet implemented: '+skill)
  d.rectangle((offset,0,offset+640,62),fill='#1a1526');d.text((offset+20,18),['LV 1','LV 3','MAX FORM'][j]+' / '+skill.upper(),font=font,fill='#e8ddff');d.line((offset,0,offset,1080),fill='#756486',width=2)
 d.rectangle((0,1026,1920,1080),fill='#1a1526');d.text((24,1044),'N53 / actual HERO5 192px rig / '+('WARNING > FALL > IMPACT > CRATER' if skill=='meteor' else 'CHARGE > SHIELD LOOP > CONTACT TEST > SHATTER' if skill=='shield' else 'CHARGE > VANISH > ARRIVE > ICE AFTERIMAGE' if skill=='blink' else 'SKILL LEVEL UP > RING > MAX FORM PILLAR > CLEAR' if skill=='moments' else 'CHARGE > CLOUD > STRIKES > CLEAR' if skill=='storm' else 'CHARGE > RELEASE > IMPACT > CLEAR'),font=small,fill='#e8ddff')
 return p
work=ROOT/'art/.scratch/n53-preview'/skill;work.mkdir(parents=True,exist_ok=True)
for t in range(N):render(t).resize((960,540),Image.Resampling.LANCZOS).save(work/f'{t:03}.png')
gif=P/('n53-'+skill+'.gif')
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate',str(FPS),'-i',str(work/'%03d.png'),'-filter_complex','[0:v]split[a][b];[a]palettegen=max_colors=256:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=3','-loop','0',str(gif)],check=True)
assert gif.stat().st_size<=8*1024*1024
render(51 if skill=='bolt' else 50 if skill in ('meteor','blink') else 48 if skill=='shield' else 34).save(P/('n53-'+skill+'.png'))
g=Image.open(gif);indices=[18,28,44,58,74,96,110,124] if skill=='blink' else [20,26,32,38,44,50,56,88] if skill=='moments' else [10,25,42,51,64,88];contact=Image.new('RGB',(1920,540*math.ceil(len(indices)/2)),'#1a1526')
for k,i in enumerate(indices):g.seek(i);contact.paste(g.convert('RGB'),((k%2)*960,(k//2)*540))
contact.save(P/('n53-'+skill+'-decoded.png'))
m['preview']=dict(gif=str(gif.relative_to(ROOT)).replace('\\','/'),gifSize=[960,540],composeSize=[1920,1080],frames=N,fps=FPS,bytes=gif.stat().st_size,hdScale=HD,worldScale=WORLD,heroCell=192,heroGroundPivot=[96,169],heroRig='art/source/hero5/mage/idle-finishing.json',sourceHashes={str(p.relative_to(ROOT)).replace('\\','/'):hashlib.sha256(p.read_bytes()).hexdigest() for p in [heroPath,slimePath,grassPath]},decodedFrames=indices,chainConnectors='code drawn per prompt; all impact and charge bodies are generated textures',timeline=dict(charge=[0,15],release=[16,42] if skill=='bolt' else [24,48],impact=[43,66] if skill=='bolt' else [24,71],clear=[72,95]))
m['preview']['heroRig']='docs/art-previews/hero5-runtime-v2.json'
m['preview']['heroIdleFrame']=0
m['preview']['motionNote']='Composition uses neutral idle0 and actual cast6 rig; no new idle/run motion proposal or runtime claim. Base v2 walk is owner approved; this proof holds current quietidle0 and uses measured cast6 without proposing motion.'
m['preview']['blendPolicy']=dict(grass='Violet/arcane/cyan light textures NORMAL; ADD only source pure-white hot-core pixels at25%. Fire/gold may use ADD. Solid/mixed bodies NORMAL.',darkAudit='Cold-colour pieces checked with ADD over dark to expose interior fog; main grass scene uses NORMAL.')
m['preview']['heroEmitterKinds']=['staffGem','palm'] if skill in ('meteor','shield','blink','lance','storm') else [] if skill=='moments' else ['staffGem']
m['preview']['sourceHashes'][str(runtimePath.relative_to(ROOT)).replace('\\','/')]=portable_text_sha(runtimePath)
m['preview']['sourceHashPolicies']={path:('sha256-utf8-lf' if path==str(runtimePath.relative_to(ROOT)).replace('\\','/') else 'sha256-bytes') for path in m['preview']['sourceHashes']}
m['preview']['baseMotionRevision']='e449650b97f074054edd8bc33ee315d51faedf5c'
if skill in ('meteor','shield','blink','lance','storm'):
 for p in [castPath]+dependencies:m['preview']['sourceHashes'][str(p.relative_to(ROOT)).replace('\\','/')]=hashlib.sha256(p.read_bytes()).hexdigest()
 m['preview']['heroStatesUsed']=['idle','cast']
 if skill=='meteor':
  m['preview']['timeline']=dict(warning=[0,39],fall=[18,39],primaryImpact=[40,71],maxFollowupImpacts=[50,57,64],flamesClear=[96,127],craterAftermath=[64,127])
  m['preview']['anchors']=dict(meteorHead=[.25,.8],impactGround=[.5,.86],craterCentre=[.5,.5],maxFollowupScale=.42)
 elif skill=='shield':
  m['preview']['timeline']=dict(charge=[0,15],shieldLoop=[16,71],contactTests=[36,48,60],shatter=[72,95],clear=[96,127])
  m['preview']['anchors']=dict(bubbleGround=[96,156],maxGround=[96,156],breakGround=[96,160],loopScales=[1.18,1.3,1.3],breakScales=[1.18,1.3,1.3],groundSplitRow=146)
 elif skill=='lance':
  m['preview']['timeline']=dict(charge=[0,15],releasePierce=[16,51],maxShards=[52,75],trailsFade=[20,80],clear=[81,127])
  m['preview']['anchors']=dict(lanceHead=[.86,.5],releaseCastFrame=2,trailCentre=[.5,.5],maxFollowupShards=4)
 elif skill=='storm':
  m['preview']['timeline']=dict(charge=[0,15],cloud=[16,112],strikeStart=32,strikeStagger=6,secondWaveDelay=44,clear=[120,127])
  m['preview']['anchors']=dict(groundStrike=groundAnchor('fx_storm_strike_12f.png',(.5,.9)),maxGroundStrike=groundAnchor('fx_storm_strike_max_12f.png',(.5,.9)),cloudCentre=[.5,.5],targetCount=[1,3,5])
 else:
  m['preview']['timeline']=dict(charge=[0,15],out=[16,39],heroFadeOut=[22,30],inBurst=[34,57],heroFadeIn=[38,46],maxGhostHold=[32,63],maxGhostCrackShatter=[64,81],maxSecondBurst=[84,103],clear=[104,127])
  m['preview']['iceBurstSourceFrames']=[7,8,9,10,11]
  m['preview']['anchors']=dict(outInGround=[64,106],ghostGround=[64,112],ghostScale=1.45,outInScales=[1.45,1.6,1.6],teleportDistance=[230,245,260])
if skill=='moments':
 m['preview']['heroStatesUsed']=['idle'];m['preview']['motionNote']='Neutral HERO5 idle0 held; milestone effects only, no new hero motion proposal or runtime claim.'
 m['preview']['blendPolicy']=dict(grass='Gold milestone bodies NORMAL, plus only pure-white hot-core pixels ADD25%; keeps warm gold over green.',darkAudit='All24 native gold frames ADD over dark; NORMAL over grass.')
 m['preview']['timeline']=dict(ring=[20,55],maxPillar=[20,55],clear=[56,127]);m['preview']['anchors']=dict(groundRing=groundAnchor('fx_levelup_ring_12f.png',(.5,.5)),pillarGround=groundAnchor('fx_maxform_pillar_12f.png',(.5,.89)))
m['preview']['sourceHashPolicies'].update({path:'sha256-bytes' for path in m['preview']['sourceHashes'] if path not in m['preview']['sourceHashPolicies']})
mp.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(json.dumps(m['preview'],indent=2))
