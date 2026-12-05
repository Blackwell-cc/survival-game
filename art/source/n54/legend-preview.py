"""Measured moving-cover + authoredFX composition. Art proof only, never runtime footage."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageEnhance,ImageSequence
import json,hashlib,math,subprocess,functools
R=Path(__file__).resolve().parents[3];O=R/'docs/art-previews';S=R/'scratch/n54-legend-gameproof';S.mkdir(parents=True,exist_ok=True)
BIND={};NATIVE_ORIGIN=[192,300];HD=.84375;MS=20;TOTAL=4480

def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def bind(path,role):
 p=R/path;b=p.read_bytes();policy='sha256-bytes'
 if p.suffix in ['.py','.json']:
  b=b.decode('utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode('utf8');policy='sha256-utf8-lf'
 BIND[path]={'file':path,'sha256':hashlib.sha256(b).hexdigest(),'hashPolicy':policy,'role':role};return p

def read(p,role):return json.loads(bind(p,role).read_text(encoding='utf-8-sig'))
def pic(p,role):return Image.open(bind(p,role)).convert('RGBA')
M=read('docs/art-previews/n54-legend-hero-cover.json','Head-reviewed current movement sources and actual selected rig')
F=read('docs/art-previews/n54-legend-hero-fx.json','Head-reviewed authored FX loops and neutral calibration')
P=read('art/source/n54/legend-delivery-plan.json','owner-selected canonical names, bounds and timing contract')
assert M['groundOrigin']==[128,192] and M['drawScale']==.5 and M['bodyHeight']==150
BODY={};EFFECT={};ATTACH={}
for cls,cm in M['classes'].items():
 for state in ['idle','run']:
  sm=cm['states'][state];im=pic(sm['file'],cls+' '+state+' source cover, not yet canonical');assert sha(R/sm['file'])==sm['sha256'];BODY[cls,state]=[im.crop((i*256,0,(i+1)*256,256)) for i in range(sm['frames'])]
for key,d in F['layers'].items():
 item=next(a for a in P['assets'] if a.get('key')==key);path='art/incoming/'+item['file'];im=pic(path,'selected canonical FX '+key);assert sha(R/path)==d['sha256'];c=d['cell'];EFFECT[key]=[im.crop((i*c,0,(i+1)*c,c)) for i in range(4)]

def relative(point):return [point[0]-128,point[1]-192]
def turn(point,angle):
 a=math.radians(angle);return [point[0]*math.cos(a)-point[1]*math.sin(a),point[0]*math.sin(a)+point[1]*math.cos(a)]
def weapon_attachment(cls,index,key):
 rr=M['classes'][cls]['states']['run']['rig'][index];neutral=M['classes'][cls]['states']['idle']['rig'][0];angle=(rr['weaponAngleDegrees']-neutral['weaponAngleDegrees']+180)%360-180
 if cls=='warrior':
  now=relative([(rr['grip'][0]+rr['weaponTip'][0])/2,(rr['grip'][1]+rr['weaponTip'][1])/2]);reference=relative([(neutral['grip'][0]+neutral['weaponTip'][0])/2,(neutral['grip'][1]+neutral['weaponTip'][1])/2])
 else:
  now=relative(rr['gemLightCenter']);reference=relative(neutral['gemLightCenter']);assert BODY[cls,'run'][index].getpixel(tuple(rr['gemLightCenter']))[3]==255
 off=[F['layers'][key]['placement'][i]-reference[i] for i in [0,1]];offset=turn(off,angle);point=[NATIVE_ORIGIN[i]+now[i]+offset[i] for i in [0,1]]
 return point,angle,{'bodyFrame':index,'pointNativeCanvas':point,'weaponAngleDeltaClockwise':angle,'actualRigAnchorRelativeToGround':now,'neutralFXCalibrationOffset':off}

def place(canvas,im,point,origin,angle=0,opacity=1):
 if opacity!=1:im=im.copy();im.putalpha(im.getchannel('A').point(lambda a:round(a*opacity)))
 if angle:
  rx=max(origin[0],im.width-origin[0]);ry=max(origin[1],im.height-origin[1]);padded=Image.new('RGBA',(round(rx*2),round(ry*2)));padded.alpha_composite(im,(round(rx-origin[0]),round(ry-origin[1])))
  im=padded.rotate(-angle,Image.Resampling.BICUBIC,expand=True);origin=[im.width/2,im.height/2]
 pos=[round(point[i]-origin[i]) for i in [0,1]];b=im.getbbox();assert b and pos[0]+b[0]>=0 and pos[1]+b[1]>=0 and pos[0]+b[2]<=384 and pos[1]+b[3]<=384,('visible clipping',pos,b)
 canvas.alpha_composite(im,tuple(pos))

def layer(canvas,key,fi,cls,bi,opacity=1):
 d=F['layers'][key];point=[NATIVE_ORIGIN[i]+d['placement'][i] for i in [0,1]];angle=0
 if key in ['warrior-weapon-flame','mage-staff-flame']:
  point,angle,record=weapon_attachment(cls,bi,key);ATTACH[cls+'-'+str(bi)]={'class':cls,'FX':key,**record}
  if key=='mage-staff-flame':assert EFFECT[key][fi].getpixel(tuple(d['origin']))[3]==0
 place(canvas,EFFECT[key][fi],point,d['origin'],angle,opacity)

@functools.lru_cache(None)
def composite(cls,bi,fi,flip=False):
 im=Image.new('RGBA',(384,384));layer(im,'ground-fire',fi,cls,bi,.8);layer(im,'warrior-dragon-spirit' if cls=='warrior' else 'mage-halo-ribbons',fi,cls,bi,.88)
 if cls=='mage':layer(im,'mage-crystals',fi,cls,bi,.9)
 place(im,BODY[cls,'run'][bi],NATIVE_ORIGIN,[128,192]);layer(im,'warrior-weapon-flame' if cls=='warrior' else 'mage-staff-flame',fi,cls,bi,.9)
 if cls=='mage':layer(im,'mage-book',fi,cls,bi)
 layer(im,'embers',fi,cls,bi,.8)
 return im.transpose(Image.Transpose.FLIP_LEFT_RIGHT) if flip else im

def font(size):
 try:return ImageFont.truetype('C:/Windows/Fonts/arial.ttf',size)
 except OSError:return ImageFont.load_default(size=size)
FNT=font(24);SM=font(18)
def floor(grass):
 name='tile_town_grass_a.png' if grass else 'tile_town_cobble_c.png';tile=pic('art/incoming/'+name,'existing texture proof background').resize((128,128),Image.Resampling.NEAREST).convert('RGB').resize((108,108),Image.Resampling.BILINEAR)
 if not grass:tile=ImageEnhance.Brightness(tile).enhance(.36)
 im=Image.new('RGBA',(1920,1080),(20,16,32,255))
 for y in range(100 if not grass else 570,550 if not grass else 1030,108):
  for x in range(0,1920,108):im.alpha_composite(tile.convert('RGBA'),(x,y))
 return im
background=Image.new('RGBA',(1920,1080),(20,16,32,255))
for row,grass in enumerate([False,True]):background.alpha_composite(floor(grass).crop((0,100+row*470,1920,550+row*480)),(0,100+row*470))
d=ImageDraw.Draw(background);d.text((30,22),'N54 LEGEND | MOVING BODY + RIG-ATTACHED AUTHORED FX | BOTH FACINGS',font=FNT,fill='#f7d99e');d.text((30,59),'Body126.56px at FullHD | body4x160ms / FX4x140ms | source art composition; not runtime or deployment',font=SM,fill='#cbbad8')
for row in range(2):
 y=105+row*470;d.text((25,y),'DARK NORMAL' if row==0 else 'GRASS NORMAL',font=SM,fill='#ead7b5')
 for col,cls in enumerate(['warrior','mage']):d.text((300+col*960,y+407),cls.upper()+' | RIGHT / LEFT',font=SM,fill='#eedcb8')
for i,t in enumerate(range(0,TOTAL,MS)):
 bi=t//160%4;fi=t//140%4;im=background.copy()
 for row in range(2):
  for col,cls in enumerate(['warrior','mage']):
   for facing,x in enumerate([360+col*960,660+col*960]):
    c=composite(cls,bi,fi,bool(facing));c=c.resize((324,324),Image.Resampling.BILINEAR);ground=[x,430+row*470];im.alpha_composite(c,(ground[0]-162,round(ground[1]-300*HD)))
 im=im.convert('RGB')
 if i==0:im.save(O/'n54-legend-gameproof.png')
 im.resize((960,540),Image.Resampling.LANCZOS).save(S/f'{i:03}.png')
gif=O/'n54-legend-gameproof.gif';subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate','50','-i',str(S/'%03d.png'),'-filter_complex','[0:v]split[a][b];[a]palettegen=max_colors=256:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=3','-loop','0',str(gif)],check=True)
g=Image.open(gif);dur=[];encoded=[];elapsed=0;review=[];contact=Image.new('RGB',(1920,1620));targets=[0,140,160,280,320,420]
for n,frame in enumerate(ImageSequence.Iterator(g)):
 ms=frame.info['duration'];f=frame.convert('RGBA');dur.append(ms);encoded.append({'index':n,'startMs':elapsed,'durationMs':ms,'rgbaSha256':hashlib.sha256(f.tobytes()).hexdigest()})
 for k,target in enumerate(targets):
  if elapsed<=target<elapsed+ms:contact.paste(f.convert('RGB'),(k%2*960,k//2*540));review.append({'targetMs':target,'encodedIndex':n})
 elapsed+=ms
assert elapsed==TOTAL and gif.stat().st_size<8*1024*1024
contact.save(O/'n54-legend-gameproof-decoded.png');bind('art/source/n54/legend-preview.py','frozen measured compositor source')
report={'task':'N54 selected legendary moving FX proof','runtimeIntegrated':False,'CodeAdapterAcknowledged':False,'bodyInputs':'Head-approved idle/run source covers; not yet canonical body delivery','FXInputs':'8selected canonical FX sheets','camera':{'FHD':[1920,1080],'worldScale':1.6875,'bodyNative':150,'drawScale':.5,'bodyScreen':126.5625},'timing':{'bodyFrameMs':160,'FXFrameMs':140,'logicalStepMs':20,'totalMs':TOTAL,'bodyLoops':7,'FXLoops':8},'flip':'Mirror whole grounded composition; facing-specific actor source is not invented','attachments':list(ATTACH.values()),'sources':list(BIND.values()),'gif':{'file':gif.relative_to(R).as_posix(),'sha256':sha(gif),'encodedFrames':len(encoded),'size':g.size,'bytes':gif.stat().st_size,'frames':encoded,'reviewTargets':review},'visualPass':None,'limits':['This validates art composition and source anchor transforms, not renderer integration or combat.','Weapon flame follows measured current blade midpoint and angle relative to selected neutral. Mage aperture follows actual gemLightCenter and measured angle.','Run4 and heldidle2 only; attack/cast/hurt/death remain outside this proof until their sources are delivered.']}
(O/'n54-legend-gameproof.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n');print(json.dumps({'encodedFrames':len(encoded),'durationMs':elapsed,'bytes':gif.stat().st_size,'sources':len(BIND),'visualPass':None}))
