"""Head composition of the four owner-selected monsters, not runtime footage."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib,subprocess
R=Path(__file__).resolve().parents[4];O=R/'docs/art-previews';B={}
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def bind(p,role):
 q=R/p;b=q.read_bytes();policy='sha256-bytes'
 if q.suffix in ['.json','.py']:b=b.decode('utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode('utf8');policy='sha256-utf8-lf'
 B[p]={'file':p,'sha256':hashlib.sha256(b).hexdigest(),'hashPolicy':policy,'role':role};return q
def read(p,role):return json.loads(bind(p,role).read_text(encoding='utf-8-sig'))
def pic(p,role):return Image.open(bind(p,role)).convert('RGBA')
def font(size):return ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',size)
F=font(23);SM=font(17);OUT=Image.new('RGBA',(1920,1400),'#1d192b');D=ImageDraw.Draw(OUT)
M1=read('docs/art-previews/n54-selected-monsters-m1-neutral.json','axe/brute neutral snapshot measures')
M2=read('docs/art-previews/n54-selected-monsters-m2-neutral.json','caster/mounted neutral candidates and transforms')
RT=read('docs/art-previews/hero5-runtime-v2.json','current player reference and scale')
bind('art/source/n54/owner-selected-stage-monsters.png','owner explicitly selected only lower four characters')
roles=['axe','caster','mounted','brute'];names=['AXE BERSERKER','HOODED FLAME CASTER','MOUNTED HORSE KNIGHT','HEAVY BRUTE'];records=[];art={};details={}
for role in roles:
 if role in ['axe','brute']:
  a=next(x for x in M1['measurements'] if x['id']==role);p=f'art/source/n54/selected-monsters/{role}/neutral.raw.png';im=pic(p,'original generated selected '+role+' neutral identity, flames included for review');im.putalpha(im.getchannel('A').point(lambda v:0 if v<=8 else v));scale=a['bodyWorldProposal']/(a['bodyBoundsHandAnnotated'][3]-a['bodyBoundsHandAnnotated'][1])*1.6875;origin=a['groundAnchorRaw'];world=a['bodyWorldProposal'];details[role]=im
 else:
  a=next(x for x in M2['assets'] if '/'+role+'/' in x['path'] and x['path'].endswith('neutral-body.png'));p=a['path'];im=pic(p,'normalized selected '+role+' neutral body candidate');scale=.84375;origin=a['groundOrigin'];world=a['worldBodyHeight']
  if role=='caster':im.alpha_composite(pic('art/source/n54/selected-monsters/caster/checkpoint/neutral-flames.png','separate authored caster purple/teal fire, static checkpoint only'))
  raw=pic(f'art/source/n54/selected-monsters/{role}/raw/neutral-original.png','original generated '+role+' detail; caster raw is body-only');raw.putalpha(raw.getchannel('A').point(lambda v:0 if v<=8 else v));details[role]=raw
 art[role]=(im,scale,origin);records.append({'role':role,'source':p,'sourceSHA256':sha(R/p),'worldBodyProposal':world,'FHDProposedBodyPixels':world*1.6875,'groundOriginSource':origin,'sourceToScreen':scale})
D.text((25,15),'N54 | FOUR CHARACTERS SELECTED BY OWNER | REPLACES REJECTED GUARDIAN OPTIONS',font=F,fill='#f6d799');D.text((25,53),'Neutral identity checkpoint. New movement / attacks / separate animated FX in production. No runtime claim.',font=SM,fill='#c9bfd6')
for i,role in enumerate(roles):
 im=details[role];bb=im.getbbox();im=im.crop(bb);s=min(440/im.width,490/im.height);size=(round(im.width*s),round(im.height*s));im=im.resize(size,Image.Resampling.NEAREST);OUT.alpha_composite(im,(i*480+(480-size[0])//2,105+490-size[1]));D.text((i*480+20,610),names[i],font=SM,fill='#efd6ae')
D.text((25,655),'RAW DETAIL FIT ABOVE / not game scale; caster fire is separate. BELOW: proposed actual FHD scale.',font=SM,fill='#c6c0d3')
tile=pic('art/incoming/tile_town_grass_a.png','existing selected grass contrast test').resize((128,128),Image.Resampling.NEAREST).resize((108,108),Image.Resampling.BILINEAR)
for y in range(1030,1400,108):
 for x in range(0,1920,108):OUT.alpha_composite(tile,(x,y))
hero=RT['classes']['mage']['states']['idle'];hi=pic(hero['file'],'actual current Mage idle0 comparison').crop((0,0,192,192));assert sha(R/hero['file'])==hero['sha256']
def put(im,scale,origin,point):
 out=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.BILINEAR);pos=[round(point[j]-origin[j]*scale) for j in [0,1]];bb=out.getbbox();assert bb and pos[0]+bb[0]>=0 and pos[1]+bb[1]>=0 and pos[0]+bb[2]<=1920 and pos[1]+bb[3]<=1400;OUT.alpha_composite(out,tuple(pos))
for row in range(2):
 ground=965+row*365;put(hi,.84375,[96,169],[200,ground]);D.text((95,ground+20),'HERO5 / body126.56px',font=SM,fill='#efe1ba')
 for i,role in enumerate(roles):
  im,s,origin=art[role];x=550+i*365;put(im,s,origin,[x,ground]);D.text((x-90,ground+20),role.upper()+f" / {records[i]['FHDProposedBodyPixels']:.2f}px",font=SM,fill='#efe1ba')
 D.line((30,ground+2,1890,ground+2),fill='#9d8ba8',width=1)
path=O/'n54-selected-monsters-identity.png';OUT.convert('RGB').save(path);bind('art/source/n54/selected-monsters/preview.py','frozen Head compositor')
report={'task':'N54 owner-selected four monster neutral identities','ownerDragonChoice':'A','ownerArenaChoice':'A','oldEightGuardians':'rejected/superseded','ownerReferenceSHA256':sha(R/'art/source/n54/owner-selected-stage-monsters.png'),'sourceCodeCommit':subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip(),'records':records,'sourceBindings':list(B.values()),'output':{'file':path.relative_to(R).as_posix(),'sha256':sha(path)},'canonicalFiles':0,'movementProduced':False,'runtimeIntegrated':False,'headVisualPass':None,'notes':['Only lower-row four characters are selected. Poster names and five-headed upper dragon are not new instructions.','Axe/brute external flames remain in identity raw and are being separated by imagegen edits. Caster has independently authored separate fire; horse remains one complete rider/horse/banner body.','World52/52/80/80 and native cell proposals are Head implementation choices, not owner-selected balance.','Top detail-fit display is not game scale. Lower panels use actual hero126.56screen and declared uniform raw/world or native.84375 transform.']}
(O/'n54-selected-monsters-identity.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n');print(json.dumps({'characters':4,'sourceBindings':len(B),'canonical':0,'visualPending':True}))
