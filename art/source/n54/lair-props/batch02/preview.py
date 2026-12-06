"""Native/anchor and FHD diagnostic art proof using unchanged existing sources."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib,shutil
O=Path(__file__).resolve().parent;R=O.parents[4];OUT=R/'docs/art-previews';m=json.loads((O/'manifest.json').read_text('utf8'));B=m['batch'];P=f'n54-lair-props-batch{B}';FONT=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',17);SM=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',13);TITLE=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',24)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def bind(p):return {'path':Path(p).relative_to(R).as_posix(),'sha256':sha(p)}
actor=R/'art/incoming/hero_mage_legendary_idle_2f.png';HERO=Image.open(actor).convert('RGBA').crop((0,0,256,256));refs=O/'references';refs.mkdir(exist_ok=True)
floorPath=refs/'w1-lair-tile-a-preview-snapshot.png'
if not floorPath.exists():shutil.copyfile('D:/UPCLASS-W1/art/source/n54/lair-ground/native/lair_tile_scorched_stone_a.png',floorPath)
floor=Image.open(floorPath).convert('RGBA');images={r['file']:Image.open(R/r['nativePath']).convert('RGBA') for r in m['records']}
atlas=Image.new('RGBA',(1800,870),'#3b354b');d=ImageDraw.Draw(atlas);d.text((16,12),f'N54 LAIR PROPS BATCH{B} / NATIVE1x / '+str(len(m['records']))+' OF13 / SOURCE ART ONLY',font=TITLE,fill='#e6d5b0')
for i,r in enumerate(m['records']):
 x=i*300+22;y=395-r['nativeSize'][1];im=images[r['file']];atlas.alpha_composite(im,(x,y));d.text((i*300+10,42),r['file'].replace('lair_prop_',''),font=SM,fill='#ddd4ed');d.text((i*300+10,405),str(r['nativeSize'])+f" / {r['paletteRGBCount']}RGB / x3",font=SM,fill='#ddd4ed')
 atlas.alpha_composite(im,(x,y+430));b=r['bodyBounds'];d.rectangle((x+b[0],y+430+b[1],x+b[2]-1,y+430+b[3]-1),outline='#df8de5');s=r['shadowBounds']
 if s:d.rectangle((x+s[0],y+430+s[1],x+s[2]-1,y+430+s[3]-1),outline='#f0a74b')
 fp=[(x+a,y+430+b) for a,b in r['blockingFootprint']]
 if len(fp)>2:d.line(fp+[fp[0]],fill='#45e8e4',width=1)
 gx,gy=r['groundOrigin'];d.ellipse((x+gx-2,y+430+gy-2,x+gx+2,y+430+gy+2),outline='#87ff71');d.text((i*300+10,835),'body / shadow / footprint / ground',font=SM,fill='#ddd4ed')
atlas.alpha_composite(HERO,(1500,395-192));d.text((1510,42),'actual legend Mage native256',font=SM,fill='#ddd4ed');d.text((1510,405),'150body /draw.5 in world',font=SM,fill='#ddd4ed');atlas.convert('RGB').save(OUT/f'{P}-native.png')
CAM=1.6875;SC=.5*CAM;view=Image.new('RGBA',(1920,1080),'#242036');tile=floor.resize((108,108),Image.Resampling.BILINEAR)
for y in range(0,1080,108):
 for x in range(0,1920,108):view.alpha_composite(tile,(x,y))
placements=[]
def at(im,origin,point,scale,flip=False):
 if flip:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT);origin=[im.width-origin[0],origin[1]]
 f=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.BILINEAR);pos=[round(point[j]-origin[j]*scale) for j in range(2)];view.alpha_composite(f,tuple(pos));return {'screenGround':point,'nativeOrigin':origin,'screenDrawScale':scale,'screenTopLeft':pos,'flipped':flip}
prior=json.loads((O.parent/'batch01/manifest.json').read_text('utf8'));reused=[]
priorPositions=[[[220,450],[1710,460]],[[130,740],[1770,760]],[[180,1015],[1740,1015]],[[470,1040],[1450,1040]],[[370,790],[1535,810]]]
for i,r in enumerate(prior['records']):
 im=Image.open(R/r['nativePath']).convert('RGBA');reused.append(bind(R/r['nativePath']))
 for n,point in enumerate(priorPositions[i]):placements.append(dict(file=r['file'],**at(im,r['groundOrigin'],point,SC,bool(n)),scope='read-only reused first5 perimeter props'))
left=next(r for r in m['records'] if r['file']=='lair_prop_broken_arch_left.png');right=next(r for r in m['records'] if r['file']=='lair_prop_broken_arch_right.png');gateLeft=960-544*SC/2
positions=[[[370,680],[1535,700]],[[round(gateLeft+left['groundOrigin'][0]*SC),410]],[[round(gateLeft+(352+right['groundOrigin'][0])*SC),410]],[[150,620],[1770,630]],[[410,400],[1500,400]]]
for i,r in enumerate(m['records']):
 for n,point in enumerate(positions[i]):placements.append(dict(file=r['file'],**at(images[r['file']],r['groundOrigin'],point,SC,bool(n)),scope='perimeter-art-placement-only'))
bossPath=R/'art/source/n54/boss-contract-study/dragon-a-384-neutral.png';boss=Image.open(bossPath).convert('RGBA');placements.append(dict(file='selected dragon A neutral study',**at(boss,[192,352],[960,840],CAM),scope='scale reference, not delivered boss motion'))
placements.append(dict(file=actor.name,**at(HERO,[128,192],[780,972],SC),scope='unchanged actual legend Mage'))
foePath=R/'art/incoming/mon_lair_axe_idle_2f.png';foe=Image.open(foePath).convert('RGBA').crop((0,0,256,256));placements.append(dict(file=foePath.name,**at(foe,[128,224],[1130,960],SC,True),scope='unchanged actual minion'))
d=ImageDraw.Draw(view);d.rectangle((0,0,1920,92),fill='#171322');d.text((20,12),f'N54 LAIR EDGE PROPS / BATCH{B}: 5 NEW, TOTAL10 OF13 / ART COMPOSITION, NOT GAMEPLAY',font=TITLE,fill='#e8d5a5');d.text((20,48),'W1 scorched-stone source snapshot / actual Mage127screenpx / selected dragon neutral558screenpx / quiet middle preserved.',font=FONT,fill='#d9cee7');d.rectangle((0,1048,1920,1080),fill='#171322');d.text((20,1053),'No map activation, collision test, interaction or balance claim. Native source candidates only; Head review pending.',font=FONT,fill='#dfcca4');view.convert('RGB').save(OUT/f'{P}-gameview.png')
report={'task':'N54-LAIR-PROPS','batch':B,'sourceOnly':True,'createdCandidates':len(m['records']),'expectedProps':13,'HeadAccepted':False,'CodeAcknowledged':False,'runtimeIntegrated':False,'newCanonical':0,'manifest':bind(O/'manifest.json'),'compositor':bind(Path(__file__)),'nativePreview':bind(OUT/f'{P}-native.png'),'gameview':bind(OUT/f'{P}-gameview.png'),'preview':{'camera':CAM,'drawScale':.5,'heroBodyNative':150,'heroBodyScreen':126.5625,'bossBodyWorld':330.9,'bossBodyScreen':558.39375,'filter':'BILINEAR game-scale, native1x unchanged','floor':dict(bind(floorPath),role='W1 exact read-only native tile snapshot for this partial source proof; not a new prop/canonical floor',originalExternalReadPath='D:/UPCLASS-W1/art/source/n54/lair-ground/native/lair_tile_scorched_stone_a.png'),'sourceBindings':[bind(actor),bind(foePath),bind(bossPath)],'placements':placements,'centreReservationScreen':[570,220,1350,1020],'partialComposition':True,'notGameplay':True},'records':m['records']}
report['cumulativeCandidates']=10;report['preview']['reusedReadOnlyProps']=reused;report['archPairContract']=m['archPairContract'];report['archPassagePreview']=bind(OUT/f'{P}-arch-passage.png');report['bowlAttachmentPreview']=bind(OUT/f'{P}-bowl-attachment.png')
(OUT/f'{P}.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n');print(json.dumps({'batch':B,'candidates':len(m['records']),'bodyHashesUnchanged':True}))
