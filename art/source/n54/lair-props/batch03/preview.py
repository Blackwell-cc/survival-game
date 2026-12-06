"""Final13-piece art proof, using only exact generated sources/unchanged actors."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageSequence
import json,hashlib,shutil
O=Path(__file__).resolve().parent;R=O.parents[4];OUT=R/'docs/art-previews';P='n54-lair-props-batch03';m=json.loads((O/'manifest.json').read_text('utf8'));p1=json.loads((O.parent/'batch01/manifest.json').read_text('utf8'));p2=json.loads((O.parent/'batch02/manifest.json').read_text('utf8'));ALL=p1['records']+p2['records']+m['records'];statics=[r for r in ALL if not r.get('frameCount')];fire=next(r for r in m['records'] if r.get('frameCount'));rr={r['file']:r for r in ALL};images={r['file']:Image.open(R/r['nativePath']).convert('RGBA') for r in statics};FIRE=[Image.open(R/f['png']['path']).convert('RGBA') for f in fire['frames']]
FONT=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',17);SM=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',13);TITLE=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',24)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def bind(p):return {'path':Path(p).relative_to(R).as_posix(),'sha256':sha(p)}
floorp=O/'references/w1-lair-tile-a-preview-snapshot.png'
if not floorp.exists():shutil.copyfile(O.parent/'batch01/references/w1-lair-tile-a-preview-snapshot.png',floorp)
floor=Image.open(floorp).convert('RGBA');base=rr['lair_prop_brazier_base.png'];BASE=images[base['file']];point=base['fireAttachment']['native'];assert sha(R/base['nativePath'])==fire['unchangedBase']['sha256'];FOREGROUND=Image.new('RGBA',BASE.size);FOREGROUND.paste(BASE.crop((0,44,128,160)),(0,44));mask=Image.new('L',BASE.size);md=ImageDraw.Draw(mask);md.polygon([tuple(x) for x in fire['foregroundOcclusionProposal']['centralProngNativePolygon']],fill=255);extra=BASE.copy();extra.putalpha(Image.composite(BASE.getchannel('A'),Image.new('L',BASE.size),mask));FOREGROUND.alpha_composite(extra)
herop=R/'art/incoming/hero_mage_legendary_idle_2f.png';HERO=Image.open(herop).convert('RGBA').crop((0,0,256,256));foep=R/'art/incoming/mon_lair_axe_idle_2f.png';FOE=Image.open(foep).convert('RGBA').crop((0,0,256,256));bossp=R/'art/source/n54/boss-contract-study/dragon-a-384-neutral.png';BOSS=Image.open(bossp).convert('RGBA')
atlas=Image.new('RGBA',(1800,1160),'#3b354b');d=ImageDraw.Draw(atlas);d.text((16,12),'N54 LAIR PROPS COMPLETE13 / NATIVE1x / 12STATIC + ONE4-PHASE FIRE / SOURCE ART ONLY',font=TITLE,fill='#e7d5ae')
for i,r in enumerate(statics):
 col=i%6;row=i//6;x=col*300+22;y=392+row*410-r['nativeSize'][1];atlas.alpha_composite(images[r['file']],(x,y));d.text((col*300+8,45+row*410),r['file'].replace('lair_prop_',''),font=SM,fill='#d8cee8');d.text((col*300+8,400+row*410),str(r['nativeSize'])+' / '+str(r['paletteRGBCount'])+'RGB',font=SM,fill='#d8cee8')
for i,f in enumerate(FIRE):
 atlas.alpha_composite(f,(22+i*160,895));d.text((22+i*160,1040),'fire phase'+str(i)+' /128',font=SM,fill='#d8cee8')
atlas.alpha_composite(HERO,(860,1065-192));d.text((805,1090),'unchanged legend Mage body150 / native256',font=SM,fill='#e1d1b2');d.text((18,1130),'Current batch adds rubble/tree/fire only; earlier10 props unchanged. No extra canonical count from repeated proof placements.',font=FONT,fill='#e1d1b2');atlas.convert('RGB').save(OUT/f'{P}-native.png')
anchors=Image.new('RGBA',(1000,460),'#3b354b');d=ImageDraw.Draw(anchors);d.text((12,10),'Last2 static anchors + actual bowl attachment / native1x',font=TITLE,fill='#e7d5ae')
for i,r in enumerate(m['records'][:2]):
 x=15+i*300;y=350-r['nativeSize'][1];im=images[r['file']];anchors.alpha_composite(im,(x,y));bb=r['bodyBounds'];d.rectangle((x+bb[0],y+bb[1],x+bb[2]-1,y+bb[3]-1),outline='#df8de5');pp=[(x+a,y+b) for a,b in r['blockingFootprint']];d.line(pp+[pp[0]],fill='#4be5e1');gx,gy=r['groundOrigin'];d.ellipse((x+gx-2,y+gy-2,x+gx+2,y+gy+2),outline='#87ff71');d.text((x,380),r['file'].replace('lair_prop_',''),font=SM,fill='#ded0e5')
anchors.alpha_composite(BASE,(720,190));anchors.alpha_composite(FIRE[2],(720+point[0]-64,190+point[1]-112));anchors.alpha_composite(FOREGROUND,(720,190));d.ellipse((720+point[0]-2,190+point[1]-2,720+point[0]+2,190+point[1]+2),outline='#87ff71');d.text((650,380),'base unchanged / bowl[64,41] / fire origin[64,112]',font=SM,fill='#ded0e5');anchors.convert('RGB').save(OUT/f'{P}-anchors.png')
def bg(size,grass=False):
 im=Image.new('RGBA',size,'#171322')
 if grass:
  gp=R/'art/incoming/tile_town_grass_a.png';tile=Image.open(gp).convert('RGBA').resize((64,64),Image.Resampling.BILINEAR)
  for y in range(0,size[1],64):
   for x in range(0,size[0],64):im.alpha_composite(tile,(x,y))
 return im
details=[]
for phase in range(4):
 im=Image.new('RGBA',(960,450),'#171322');d=ImageDraw.Draw(im);d.text((12,10),'AUTHORED TEAL FIRE4 / NATIVE1x / UNCHANGED BASE + ACTUAL MAGE',font=TITLE,fill='#e7d5ae')
 for panel in range(2):
  tile=bg((480,370),bool(panel));tile.alpha_composite(BASE,(90,190));tile.alpha_composite(FIRE[phase],(90+point[0]-64,190+point[1]-112));tile.alpha_composite(FOREGROUND,(90,190));tile.alpha_composite(HERO,(225,350-192));im.alpha_composite(tile,(panel*480,65));d.text((panel*480+12,42),('grass' if panel else 'dark')+f' / phase{phase} /160ms / actual body bytes',font=SM,fill='#ded0e5')
 details.append(im.convert('RGB'))
details[0].save(OUT/f'{P}-fire.gif',save_all=True,append_images=details[1:],duration=160,loop=0,disposal=2,optimize=False)
CAM=1.6875;SC=.5*CAM;tile=floor.resize((108,108),Image.Resampling.BILINEAR);positions={
'lair_prop_broken_pillar_tall.png':[[190,450],[1730,450]],'lair_prop_broken_pillar_stump.png':[[130,790],[1780,810]],'lair_prop_dragon_statue_ruined.png':[[170,1020],[1760,1020]],'lair_prop_fallen_statue_wing.png':[[450,1040],[1450,1040]],'lair_prop_treasure_gold_pile.png':[[370,815],[1550,840]],'lair_prop_treasure_chest_open.png':[[360,675],[1545,695]],'lair_prop_brazier_base.png':[[120,600],[1790,600],[500,380],[1420,380]],'lair_prop_charred_banner.png':[[390,430],[1510,440]],'lair_prop_rubble_heap.png':[[400,920],[1520,925]],'lair_prop_burnt_tree_stump.png':[[470,590],[1460,590]]}
gateLeft=960-544*SC/2;positions['lair_prop_broken_arch_left.png']=[[round(gateLeft+rr['lair_prop_broken_arch_left.png']['groundOrigin'][0]*SC),410]];positions['lair_prop_broken_arch_right.png']=[[round(gateLeft+(352+rr['lair_prop_broken_arch_right.png']['groundOrigin'][0])*SC),410]]
worlds=[];proof=[]
for phase in range(4):
 im=Image.new('RGBA',(1920,1080),'#242036')
 for y in range(0,1080,108):
  for x in range(0,1920,108):im.alpha_composite(tile,(x,y))
 placements=[]
 def at(src,origin,p,scale):
  f=src.resize((round(src.width*scale),round(src.height*scale)),Image.Resampling.BILINEAR);pos=[round(p[j]-origin[j]*scale) for j in range(2)];im.alpha_composite(f,tuple(pos));return {'screenAnchor':p,'nativeOrigin':origin,'screenDrawScale':scale,'screenTopLeft':pos}
 for r in statics:
  for p in positions[r['file']]:
   placements.append(dict(file=r['file'],**at(images[r['file']],r['groundOrigin'],p,SC),scope='perimeter-art-specimen'))
   if r['file']==base['file']:
    socket=[p[j]+(point[j]-base['groundOrigin'][j])*SC for j in range(2)];placement=at(FIRE[phase],[64,112],socket,SC);at(FOREGROUND,base['groundOrigin'],p,SC);placements.append(dict(file=fire['file'],phase=phase,**placement,targetPropGroundScreen=p,targetNativeSocket=point,baseSHAUnchanged=base['nativeSHA256'],worldAnchorMode='prop-socket-world',foregroundOriginalBaseRGBAOnly=True))
 placements.append(dict(file=bossp.name,**at(BOSS,[192,352],[960,840],CAM),scope='selected neutral study, not delivered boss animation'));placements.append(dict(file=herop.name,**at(HERO,[128,192],[780,972],SC),scope='unchanged actual legend Mage'));placements.append(dict(file=foep.name,**at(FOE,[128,224],[1130,960],SC),scope='unchanged actual minion'))
 d=ImageDraw.Draw(im);d.rectangle((0,0,1920,92),fill='#171322');d.text((20,12),'N54 LAIR EDGE KIT13/13 / 12STATIC +4-AUTHORED-PHASE TEAL FIRE / ART ONLY',font=TITLE,fill='#e8d5a5');d.text((20,48),'Actual Mage127px / selected dragon neutral558px / W1 floor source snapshot / perimeter detail, calm playable middle.',font=FONT,fill='#d9cee7');d.rectangle((0,1048,1920,1080),fill='#171322');d.text((20,1053),f'Fire phase{phase}/4 at160ms. No gameplay/map activation, live collision, new interactions or balance claim.',font=FONT,fill='#dfcca4');proof.append(im.convert('RGB'));worlds.append({'index':phase,'durationMs':160,'placements':placements})
proof[2].save(OUT/f'{P}-gameview.png');proof[0].save(OUT/f'{P}-gameview.gif',save_all=True,append_images=proof[1:],duration=160,loop=0,disposal=2,optimize=False)
decoded={}
for suffix in ['fire.gif','gameview.gif']:
 p=OUT/f'{P}-{suffix}';g=Image.open(p);assert g.n_frames==4;cols=Image.new('RGB',(960,1800) if suffix=='fire.gif' else (1920,1080),'#171322');hh=[];duration=[]
 for i,f in enumerate(ImageSequence.Iterator(g)):
  rgb=f.convert('RGB');hh.append(rgba(f));duration.append(f.info['duration']);assert f.convert('RGBA').getchannel('A').getextrema()==(255,255)
  if suffix=='fire.gif':cols.paste(rgb,(0,i*450))
  else:cols.paste(rgb.resize((960,540),Image.Resampling.BILINEAR),(i%2*960,i//2*540))
 cols.save(OUT/f"{P}-{suffix.replace('.gif','')}-decoded.png");decoded[suffix]={'frames':4,'durationMs':duration,'size':list(g.size),'sha256':sha(p),'frameRGBA':hh}
report={'task':'N54-LAIR-PROPS','batch':'03','createdCandidates':3,'cumulativeCandidates':13,'expectedProps':13,'sourceOnly':True,'HeadAccepted':False,'CodeAcknowledged':False,'runtimeIntegrated':False,'newCanonical':0,'manifest':bind(O/'manifest.json'),'compositor':bind(Path(__file__)),'preview':{'camera':CAM,'drawScale':.5,'heroBodyNative':150,'heroBodyScreen':126.5625,'bossBodyWorld':330.9,'bossBodyScreen':558.39375,'floorSnapshot':bind(floorp),'unchangedSourceBindings':[bind(herop),bind(foep),bind(bossp),bind(R/base['nativePath']),bind(R/'art/incoming/tile_town_grass_a.png')],'allStaticReadOnlyBindings':[bind(R/r['nativePath']) for r in statics],'bodyStaticInFireProof':True,'filter':'native1x crisp; FHD BILINEAR, no body/source edits','worldTimeline':worlds,'actualDecodedGIFs':decoded,'fireMode':'NORMAL teal body; no opaque grey plate or broad additive fog','centreReservationScreen':[570,220,1350,1020],'notGameplay':True},'records':m['records'],'all13Snapshot':[{'file':r['file'],'nativePath':r['nativePath'],'nativeSHA256':r['nativeSHA256'],'candidateIncomingPath':r['candidateIncomingPath'],'candidateIncomingSHA256':r['candidateIncomingSHA256']} for r in ALL]};(OUT/f'{P}.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n');print(json.dumps({'allCandidates':13,'newCandidates':3,'fireAuthoredFrames':4,'actualGIFFrames':[4,4]}))
