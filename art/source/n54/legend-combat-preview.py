"""Compose the delivered legendary poses and measured FX rigs; never game footage."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageEnhance,ImageSequence
import json,hashlib,math,functools,subprocess
R=Path(__file__).resolve().parents[3];O=R/'docs/art-previews';S=R/'scratch/n54-legend-combat-proof';S.mkdir(parents=True,exist_ok=True)
BIND={};ATTACH={};C=512;GROUND=[256,400];SCALE=.84375;STEP=20
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def bind(p,role):
 q=R/p;b=q.read_bytes();policy='sha256-bytes'
 if q.suffix in ['.py','.json']:b=b.decode('utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode('utf8');policy='sha256-utf8-lf'
 BIND[p]={'file':p,'sha256':hashlib.sha256(b).hexdigest(),'hashPolicy':policy,'role':role};return q
def read(p,role):return json.loads(bind(p,role).read_text(encoding='utf-8-sig'))
def pic(p,role):return Image.open(bind(p,role)).convert('RGBA')
M=read('docs/art-previews/n54-legend-runtime.json','all20 checked canonical files and actual52 measured rigs')
assert M['complete'] and M['availableCanonical']==20 and not M['runtimeIntegrated']
BODY={};FX={}
for cls,d in M['classes'].items():
 for state,sm in d['states'].items():
  im=pic(sm['file'],cls+' '+state+' selected canonical body');assert sha(R/sm['file'])==sm['sha256'];BODY[cls,state]=[im.crop((i*256,0,(i+1)*256,256)) for i in range(sm['frameCount'])]
for key,sm in M['effects'].items():
 im=pic(sm['file'],'selected authored FX '+key);assert sha(R/sm['file'])==sm['sha256'];c=sm['cell'];FX[key]=[im.crop((i*c,0,(i+1)*c,c)) for i in range(4)]
def rel(p):return [p[0]-128,p[1]-192]
def rotate(p,angle):
 a=math.radians(angle);return [p[0]*math.cos(a)-p[1]*math.sin(a),p[0]*math.sin(a)+p[1]*math.cos(a)]
def attachment(cls,state,i,key):
 rr=M['classes'][cls]['states'][state]['frames'][i];neutral=M['classes'][cls]['states']['idle']['frames'][0]
 angle=(rr['weaponAngleDegrees']-neutral['weaponAngleDegrees']+180)%360-180
 def anchor(r):return rel([(r['grip'][0]+r['weaponTip'][0])/2,(r['grip'][1]+r['weaponTip'][1])/2]) if cls=='warrior' else rel(r['gemLightCenter'])
 now=anchor(rr);ref=anchor(neutral);d=M['effects'][key];offset=[d['actorRelativeNeutralPlacementNative'][j]-ref[j] for j in [0,1]];rot=rotate(offset,angle);point=[GROUND[j]+now[j]+rot[j] for j in [0,1]]
 ATTACH[cls,state,i]={'class':cls,'state':state,'frame':i,'FX':key,'anchorRelativeToGround':now,'angleDeltaClockwise':angle,'pointNativeCanvas':point,'sourceOrigin':d['sourceOrigin'],'emitter':rr.get('emitter'),'emitterRole':rr.get('emitterRole'),'release':rr.get('release',False)}
 return point,angle
def place(canvas,im,point,origin,angle=0,opacity=1):
 if opacity!=1:im=im.copy();im.putalpha(im.getchannel('A').point(lambda a:round(a*opacity)))
 if angle:
  rx=max(origin[0],im.width-origin[0]);ry=max(origin[1],im.height-origin[1]);pad=Image.new('RGBA',(round(rx*2),round(ry*2)));pad.alpha_composite(im,(round(rx-origin[0]),round(ry-origin[1])))
  im=pad.rotate(-angle,Image.Resampling.BICUBIC,expand=True);origin=[im.width/2,im.height/2]
 pos=[round(point[j]-origin[j]) for j in [0,1]];b=im.getbbox();assert b and pos[0]+b[0]>=0 and pos[1]+b[1]>=0 and pos[0]+b[2]<=C and pos[1]+b[3]<=C,('visible FX clipping',pos,b)
 canvas.alpha_composite(im,tuple(pos))
def layer(canvas,key,cls,state,bi,fi,opacity=1):
 d=M['effects'][key];point=[GROUND[j]+d['actorRelativeNeutralPlacementNative'][j] for j in [0,1]];angle=0
 if key in ['warrior-weapon-flame','mage-staff-flame']:
  point,angle=attachment(cls,state,bi,key)
  if cls=='mage':assert FX[key][fi].getpixel(tuple(d['sourceOrigin']))[3]==0
 place(canvas,FX[key][fi],point,d['sourceOrigin'],angle,opacity)
@functools.lru_cache(maxsize=256)
def compose(cls,state,bi,fi):
 im=Image.new('RGBA',(C,C));layer(im,'ground-fire',cls,state,bi,fi,.8);layer(im,'warrior-dragon-spirit' if cls=='warrior' else 'mage-halo-ribbons',cls,state,bi,fi,.88)
 if cls=='mage':layer(im,'mage-crystals',cls,state,bi,fi,.8)
 place(im,BODY[cls,state][bi],GROUND,[128,192]);layer(im,'warrior-weapon-flame' if cls=='warrior' else 'mage-staff-flame',cls,state,bi,fi,.78)
 if cls=='mage':layer(im,'mage-book',cls,state,bi,fi)
 layer(im,'embers',cls,state,bi,fi,.7);return im
def font(size):
 try:return ImageFont.truetype('C:/Windows/Fonts/arial.ttf',size)
 except OSError:return ImageFont.load_default(size=size)
FNT=font(24);SM=font(18);BG=Image.new('RGBA',(1920,1080),(20,16,32,255))
for row,name in enumerate(['tile_town_cobble_c.png','tile_town_grass_a.png']):
 tile=pic('art/incoming/'+name,'existing proof floor').resize((128,128),Image.Resampling.NEAREST).resize((108,108),Image.Resampling.BILINEAR)
 if row==0:tile=ImageEnhance.Brightness(tile).enhance(.36)
 for y in range(110+row*470,550+row*470,108):
  for x in range(0,1920,108):BG.alpha_composite(tile,(x,y))
d=ImageDraw.Draw(BG);d.rectangle((0,0,1920,108),fill='#141020');d.rectangle((0,1030,1920,1080),fill='#141020')
d.text((25,14),'N54 LEGEND | ALL DELIVERED STATES + MEASURED WEAPON / GEM FX',font=FNT,fill='#f7d99e');d.text((25,50),'Art composition, not runtime. Native256 / body150 / draw0.5 / FHD126.56px. NORMAL on dark + grass.',font=SM,fill='#cbbad8')
def screen(state,bi,fi):
 im=BG.copy();dr=ImageDraw.Draw(im);dr.text((25,78),f'{state.upper()} frame{bi} | body runtime67/100ms; FX140ms | GIF sampling20ms only',font=SM,fill='#ead7b5')
 for row in range(2):
  for col,cls in enumerate(['warrior','mage']):
   for facing,x in enumerate([365+960*col,665+960*col]):
    a=compose(cls,state,bi,fi)
    if facing:a=a.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    a=a.resize((432,432),Image.Resampling.BILINEAR);im.alpha_composite(a,(x-216,round(430+row*470-GROUND[1]*SCALE)))
 dr.text((25,1045),'Both facings mirror the whole grounded composition. No body/FX regeneration or runtime activation.',font=SM,fill='#cbbad8');return im.convert('RGB')
# Explicitly test every body pose against all4 authored FX phases, not only GIF samples.
for cls,d in M['classes'].items():
 for state,sm in d['states'].items():
  for i in range(sm['frameCount']):
   for fi in range(4):compose(cls,state,i,fi)
assert len(ATTACH)==52
segments=[];t=0
for state in ['attack','cast','hurt','death']:
 durations=[f['durationMs'] for f in M['classes']['warrior']['states'][state]['frames']];assert durations==[f['durationMs'] for f in M['classes']['mage']['states'][state]['frames']]
 for i,ms in enumerate(durations):segments.append((t,t+ms,state,i));t+=ms
segments.append((t,t+400,'death',5));t+=400;TOTAL=math.ceil(t/STEP)*STEP
for n,ms in enumerate(range(0,TOTAL,STEP)):
 seg=next((s for s in segments if s[0]<=ms<s[1]),segments[-1]);state,bi=seg[2:];im=screen(state,bi,ms//140%4)
 if n==0:im.save(O/'n54-legend-combat-gameproof.png')
 im.resize((960,540),Image.Resampling.LANCZOS).save(S/f'{n:03}.png')
gif=O/'n54-legend-combat-gameproof.gif';subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate','50','-i',str(S/'%03d.png'),'-frames:v',str(TOTAL//STEP),'-filter_complex','[0:v]split[a][b];[a]palettegen=max_colors=256:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=3','-loop','0',str(gif)],check=True)
g=Image.open(gif);frames=[];elapsed=0;targets=[0,134,268,402,536,670,804,904,1004,1204,1504,1804];contact=Image.new('RGB',(1920,540*6));hits=[]
for i,f in enumerate(ImageSequence.Iterator(g)):
 ms=f.info['duration'];a=f.convert('RGBA');frames.append({'index':i,'startMs':elapsed,'durationMs':ms,'rgbaSha256':hashlib.sha256(a.tobytes()).hexdigest()})
 for k,target in enumerate(targets):
  if elapsed<=target<elapsed+ms:contact.paste(a.convert('RGB'),(k%2*960,k//2*540));hits.append({'targetMs':target,'encodedIndex':i})
 elapsed+=ms
assert elapsed==TOTAL and len(hits)==len(targets) and gif.stat().st_size<8*1024*1024
contact.save(O/'n54-legend-combat-gameproof-decoded.png');bind('art/source/n54/legend-combat-preview.py','frozen measured compositor source')
report={'task':'N54-LEGEND complete body+FX combat art proof','runtimeIntegrated':False,'CodeAdapterAcknowledged':False,'canonicalInputs':20,'bodyPosesTested':52,'FXPhaseCombinationsTested':208,'attachments':list(ATTACH.values()),'sources':list(BIND.values()),'gif':{'file':gif.relative_to(R).as_posix(),'sha256':sha(gif),'bytes':gif.stat().st_size,'frames':frames,'durationMs':elapsed,'reviewTargets':hits},'timing':'Canonical body timings67/100ms unchanged; GIF visual sampling20ms approximates phase boundaries by less than20ms. FX clock140ms remains independent.','death':'Fallen pose holds final frame, body is not enlarged; aura visibility in actual game remains renderer responsibility.','visualPass':None,'limits':['Generated source art composition only; no code adapter, deployment or gameplay claim.','All52 poses and4FX phases pass visible-canvas containment. Mirrored proof is whole-composition flip, not newly authored directions.','Mage cast emitter remains freePalmCentre; staff corona follows gemLightCenter separately.']}
(O/'n54-legend-combat-gameproof.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n');print(json.dumps({'poses':52,'phaseCombinations':208,'encodedFrames':len(frames),'gifBytes':gif.stat().st_size,'durationMs':elapsed,'sources':len(BIND)}))
