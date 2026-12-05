"""N54 A3: compose own generated backdrops and measured actor sources; PartA only."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib,math,subprocess
R=Path(__file__).resolve().parents[4];O=R/'docs/art-previews';S=Path(__file__).resolve().parent
WORLD=1.6875;HD=.84375;SIZE=(1920,1080);bindings={}
def sha(data):return hashlib.sha256(data).hexdigest()
def bind(path,role):
 path=Path(path);rel=path.relative_to(R).as_posix();b=path.read_bytes();policy='sha256-bytes'
 if path.suffix in ['.json','.py','.md','.txt']:
  b=b.decode('utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode('utf8');policy='sha256-utf8-lf'
 bindings[rel]={'path':rel,'sha256':sha(b),'hashPolicy':policy,'role':role};return path

def read(path,role):return json.loads(bind(R/path,role).read_text(encoding='utf-8-sig'))
def picture(path,role):return Image.open(bind(R/path,role)).convert('RGBA')
def font(size):
 for path in ['C:/Windows/Fonts/tahoma.ttf','C:/Windows/Fonts/arial.ttf']:
  try:return ImageFont.truetype(path,size)
  except OSError:pass
 return ImageFont.load_default(size=size)
F=font(26);SM=font(19);BG='#171224'
RT=read('docs/art-previews/hero5-runtime-v2.json','current default hero quietidle2 and measured ground convention')
DR=read('docs/art-previews/n54-dragon-manifest.json','original dragon concept scale, anatomy and raw ground anchors')
GU=read('docs/art-previews/n54-guardian-manifest.json','guardian concept body measures and roles')
FX=read('docs/art-previews/n54-legend-hero-fx.json','Head-reviewed source FX8; neutral preview placements, not runtime rig')
LC=read('docs/art-previews/n54-legend-runtime.json','Head-reviewed complete selected20canonical and final ground192')
assert RT['display']['groundOrigin']==[96,169] and RT['display']['drawScale']==.5
SCENES={
 'a':{'title':'A · Scorched City Court / ลานเมืองที่ถูกเผาทำลาย','backdrop':'art/source/n54/arena/lair-a-city-v2.raw.png','dragon':'A','class':'warrior','dragonGround':[1320,730],'heroGround':[800,865], 'guards':[('melee-a-captain',[440,595]),('melee-a',[540,815]),('swarm-a',[650,615]),('ranged-a',[1160,930])]},
 'b':{'title':'B · Fallen Skyward Ward / ย่านป้อมบนผาที่พังทลาย','backdrop':'art/source/n54/arena/lair-b-city-v2.raw.png','dragon':'B','class':'mage','dragonGround':[1300,755],'heroGround':[790,865], 'guards':[('melee-b-captain',[470,580]),('melee-b',[570,810]),('swarm-b',[650,625]),('ranged-b',[1150,930])]}
}
def put(canvas,im,ground,origin,scale,role,opacity=1):
 if opacity!=1:im=im.copy();im.putalpha(im.getchannel('A').point(lambda a:round(a*opacity)))
 out=im.resize((max(1,round(im.width*scale)),max(1,round(im.height*scale))),Image.Resampling.BILINEAR)
 pos=[round(ground[0]-origin[0]*scale),round(ground[1]-origin[1]*scale)]
 box=out.getbbox();assert box and pos[0]+box[0]>=0 and pos[1]+box[1]>=0 and pos[0]+box[2]<=1920 and pos[1]+box[3]<=1080,(role,pos,out.size,box)
 canvas.alpha_composite(out,tuple(pos));return {'role':role,'groundScreen':ground,'groundWorld':[v/WORLD for v in ground],'sourceOrigin':origin,'sourceToScreen':scale,'rasterTopLeft':pos,'rasterSize':list(out.size),'visibleScreenBounds':[pos[0]+box[0],pos[1]+box[1],pos[0]+box[2],pos[1]+box[3]],'transparentCanvasOverhangOnly':pos[0]<0 or pos[1]<0 or pos[0]+out.width>1920 or pos[1]+out.height>1080,'sampling':'BILINEAR; authored source bytes unchanged'}
def fx(canvas,key,point,phase,opacity=1):
 d=FX['layers'][key];canonical=LC['effects'][key];im=picture(canonical['file'],'selected canonical authored legendary FX '+key);assert sha((R/canonical['file']).read_bytes())==canonical['sha256'];c=d['cell'];im=im.crop((phase*c,0,(phase+1)*c,c));p=d['placement'];return put(canvas,im,[point[0]+p[0]*HD,point[1]+p[1]*HD],d['origin'],HD,key,opacity)

def shadow(canvas,point,width,height):
 layer=Image.new('RGBA',SIZE);d=ImageDraw.Draw(layer);w=width*WORLD;h=height*WORLD;d.ellipse((point[0]-w/2,point[1]-h/2,point[0]+w/2,point[1]+h/2),fill=(0,0,0,43));canvas.alpha_composite(layer)

def actor(canvas,cls,point):
 phase=2;placed=[]
 placed.append(fx(canvas,'ground-fire',point,phase,.8))
 placed.append(fx(canvas,'warrior-dragon-spirit' if cls=='warrior' else 'mage-halo-ribbons',point,phase,.88))
 if cls=='mage':placed.append(fx(canvas,'mage-crystals',point,phase,.9))
 body=LC['classes'][cls]['states']['idle'];im=picture(body['file'],'selected canonical legendary '+cls+' idle2 frame0');assert sha((R/body['file']).read_bytes())==body['sha256'];im=im.crop((0,0,256,256))
 placed.append(put(canvas,im,point,LC['display']['groundOrigin'],HD,'selected legendary '+cls+' canonical idle frame0'))
 placed.append(fx(canvas,'warrior-weapon-flame' if cls=='warrior' else 'mage-staff-flame',point,phase,.9))
 if cls=='mage':placed.append(fx(canvas,'mage-book',point,phase))
 placed.append(fx(canvas,'embers',point,phase,.8));return placed
records={};views=[]
for key,scene in SCENES.items():
 canvas=picture(scene['backdrop'],'own imagegen dark ruined-city mood backdrop; concept only').resize(SIZE,Image.Resampling.LANCZOS)
 placements=[];shadow(canvas,scene['dragonGround'],210,42);shadow(canvas,scene['heroGround'],38,10)
 for name,ground in scene['guards']:
  entry=next(d for d in GU['entries'] if d['key']==name);shadow(canvas,ground,entry['worldBody']*.7,entry['worldBody']*.16)
 boss=next(d for d in DR['options'] if d['label']==scene['dragon']);p='art/source/n54/dragons/'+boss['source'];im=picture(p,'original dragon '+boss['label']+' raw concept')
 # Only discard declared nearzero source alpha fringe; no silhouette painted or redrawn.
 im.putalpha(im.getchannel('A').point(lambda a:0 if a<=8 else a))
 placements.append(put(canvas,im,scene['dragonGround'],boss['groundAnchorRaw'],boss['worldPerRawPixel']*WORLD,'dragon '+boss['label']))
 for name,ground in scene['guards']:
  d=next(d for d in GU['entries'] if d['key']==name);im=picture(d['source'],'original guardian '+name+' raw concept');b=d['bodyMeasure'];scale=d['worldBody']*WORLD/b['height'];placements.append(put(canvas,im,ground,[b['groundX'],b['bottom']+1],scale,'guardian '+name))
 placements.extend(actor(canvas,scene['class'],scene['heroGround']))
 d=ImageDraw.Draw(canvas);d.rectangle((0,0,1920,76),fill=BG);d.text((24,10),scene['title'],font=F,fill='#f7dfab');d.text((25,47),'Camera640world | actual measured scale | selected legendary look + original concept enemies | NOT runtime footage',font=SM,fill='#c8bad5')
 # A true-sized actual default HERO5 reference proves scale without showing an old shield under the cover.
 d.rectangle((15,889,465,1068),fill=BG);d.text((28,897),'ACTUAL HERO5 v2 / SELECTED LEGEND',font=SM,fill='#e7cba0')
 state=RT['classes'][scene['class']]['states']['idle'];base=picture(state['file'],'actual default current v2 neutral0 scale reference');assert sha((R/state['file']).read_bytes())==state['sha256'];base=base.crop((0,0,192,192))
 put(canvas,base,[105,1050],[96,169],HD,'default neutral0 reference')
 body=LC['classes'][scene['class']]['states']['idle'];put(canvas,picture(body['file'],'selected canonical legendary reference').crop((0,0,256,256)),[315,1050],LC['display']['groundOrigin'],HD,'selected body150 reference')
 d.text((510,1014),'Body150 × draw0.5 × camera1.6875 =126.56screen px · legendary art20/20 ready; code pending',font=SM,fill='#f2e0b7')
 d.text((510,1046),'PartA art staging only · dragon/guardians/arena not selected · separate8 authored FX source layers',font=SM,fill='#d2bedc')
 path=O/f'n54-lair-{key}-gameview.png';canvas.convert('RGB').save(path);views.append(canvas.convert('RGB'))
 records[key]={'title':scene['title'],'file':path.relative_to(R).as_posix(),'sha256':sha(path.read_bytes()),'camera':{'screen':SIZE,'worldHeight':640,'worldScale':WORLD},'dragon':boss['label'],'dragonWorldPerRawPixel':boss['worldPerRawPixel'],'heroClass':scene['class'],'heroBodyHeightScreen':126.5625,'placements':placements,'ownerSelected':False,'runtimeIntegrated':False}
panel=Image.new('RGB',(1920,2160));panel.paste(views[0],(0,0));panel.paste(views[1],(0,1080));panel.save(O/'n54-lair-mood.png');panel.resize((960,1080),Image.Resampling.LANCZOS).save(O/'n54-lair-mood-phone.png')
bind(Path(__file__),'frozen compositor source');meta={'task':'N54-A3 PartA two moods','complete':True,'ownerChoice':None,'canonicalFiles':0,'runtimeIntegrated':False,'sourceCodeCommit':subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip(),'views':records,'sourceBindings':list(bindings.values()),'notes':['Own generated background2 + original dragonA/B/guardian8 sources composed at measured camera640world. DragonC is independently available; A/B pairings are staging, not a choice.','Default HERO5 neutral0 and selected legendary canonical idle0 are shown at126.56screen body height; no base/default pixels left under full-body cover.','Selected canonical20 delivery is complete, final cover256ground192 maps to identical world foot; these mood stills intentionally sample idle0.','FX placements here are neutral calibration. Dynamic measured52pose attachments are in separate legend-combat-gameproof; neither is code integration.','Simple low-opacity black floor projections are code-composited preview shadows only; no body artwork is scripted.','Creature/arena choices remain open; no PartB selection guessed.']}
(O/'n54-lair-mood.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n',encoding='utf8');print(json.dumps({'views':2,'sources':len(bindings),'runtime':False}))
