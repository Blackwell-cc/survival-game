"""Native/gallery and separate-clock composition, using unchanged study dragon and actual hero."""
font=ImageFont.load_default(size=16);smallfont=ImageFont.load_default(size=13);title=ImageFont.load_default(size=24);floorpath=ROOT/'art/source/n54/lair-ground/native/lair_tile_scorched_stone_a.png';floor=Image.open(floorpath).convert('RGBA')
def bg(size,dark=False):
 out=Image.new('RGBA',size,'#171322')
 if not dark:
  for y in range(0,size[1],128):
   for x in range(0,size[0],128):out.paste(floor,(x,y))
 return out
W=6*512;atlas=Image.new('RGB',(W,1300),'#171322');d=ImageDraw.Draw(atlas);d.text((12,8),'N54 BOSS FIRE /20 AUTHORED PHASES / NATIVE1x DARK + LAIR / SOFT ALPHA',font=title,fill='#ead2e4')
for row,rec in enumerate(RECORDS):
 N=rec['nativeCell'];top=50+row*310
 for i,f in enumerate(FX[rec['part']]):
  for side in range(2):b=bg((256,256),bool(side==0));b.alpha_composite(f,(max(0,(256-N)//2),max(0,(256-N)//2)));atlas.paste(b.convert('RGB'),(i*512+side*256,top+28))
  d.text((i*512+8,top+5),rec['part']+':'+str(i)+' '+rec['frames'][i]['phase'],font=smallfont,fill='#e8d3e0')
atlas.save(OUT/f'{PREFIX}-native-phases.png');effectFrames=[]
for tick in range(12):
 out=Image.new('RGBA',(1280,390),'#171322');d=ImageDraw.Draw(out);d.text((12,8),'DRAGON FIRE / separate charge,stream,contact,particle clocks / art proof',font=font,fill='#e8d3e0')
 for col,rec in enumerate(RECORDS):
  part=rec['part'];count=rec['frameCount'];phase=min(tick,count-1) if part in ['charge','impact'] else tick%count;b=bg((320,300));f=FX[part][phase];N=f.width;b.alpha_composite(f,((320-N)//2,(300-N)//2));out.alpha_composite(b,(col*320,60));d.text((col*320+10,36),part+' /phase'+str(phase),font=font,fill='#e8d3e0')
 effectFrames.append(out.convert('RGB'))
effectFrames[0].save(OUT/f'{PREFIX}-effects.gif',save_all=True,append_images=effectFrames[1:],duration=100,loop=0,disposal=2,optimize=False)
bossPath=ROOT/'art/source/n54/boss-contract-study/dragon-a-384-neutral.png';boss=Image.open(bossPath).convert('RGBA');heroPath=ROOT/'art/incoming/hero_warrior_legendary_idle_2f.png';hero=Image.open(heroPath).convert('RGBA').crop((0,0,256,256));CAM=1.6875;BGROUND=[340,860];BOSSORIGIN=[192,352];MOUTH=[329,206];HEROGROUND=[855,665];HERORIGIN=[128,192];mouth=[BGROUND[0]+(MOUTH[0]-192)*CAM,BGROUND[1]+(MOUTH[1]-352)*CAM];SCALES={s['part']:s['drawScaleProposal'] for s in CFG};recmap={r['part']:r for r in RECORDS}
def draw(canvas,im,origin,point,scale,opacity=1):
 im=im.copy()
 if opacity!=1:im.putalpha(im.getchannel('A').point(lambda a:round(a*opacity)))
 im=im.resize((round(im.width*scale*CAM),round(im.height*scale*CAM)),Image.Resampling.BILINEAR);pos=[round(point[0]-origin[0]*scale*CAM),round(point[1]-origin[1]*scale*CAM)];canvas.alpha_composite(im,tuple(pos));return {'point':list(point),'topLeft':pos,'drawScale':scale,'camera':CAM,'opacityProposal':opacity}
fixedSocket=recmap['breath']['frames'][2]['nativeSockets']['leadingHotPoint'];FIXEDCONTACT=[mouth[0]+(fixedSocket[0]-34)*CAM,mouth[1]+(fixedSocket[1]-128)*CAM]
CONTACTS={};timeline=[];game=[]
for tick in range(32):
 t=tick*80;panel=bg((960,1080));draw(panel,boss,BOSSORIGIN,BGROUND,1);draw(panel,hero,HERORIGIN,HEROGROUND,.5);places=[]
 def fx(part,phase,point,event,opacity=1):
  r=recmap[part];entry=draw(panel,FX[part][phase],r['origin'],point,SCALES[part],opacity);places.append(dict(part=part,phase=phase,event=event,nativeSockets=r['frames'][phase]['nativeSockets'],**entry))
 if t<640:fx('charge',min(t//160,3),mouth,'one-shot gather at measured study mouth')
 if 480<=t<1440:
  phase=((t-480)//120)%6;fx('breath',phase,mouth,'loop while authoritative breath event alive; +X world, not damage per frame');socket=recmap['breath']['frames'][phase]['nativeSockets']['leadingHotPoint'];impact=[mouth[0]+(socket[0]-34)*CAM,mouth[1]+(socket[1]-128)*CAM];a=Image.new('RGBA',(960,1080));b=a.copy();draw(a,FX['breath'][phase],[34,128],mouth,1);draw(b,hero,HERORIGIN,HEROGROUND,.5);aa=np.asarray(a)[:,:,3];bb=np.asarray(b)[:,:,3];ys,xs=np.where((aa>=128)&(bb>=128));CONTACTS[str(phase)]={'leadingHotScreen':impact,'mouthScreen':mouth,'sharedAlpha128PixelsWithHero':int(len(xs)),'artContactOnlyNotGameCollision':True}
  if 720<=t<1120:fx('impact',min((t-720)//100,3),FIXEDCONTACT,'one-shot fixed-world contact at actual visible stream leading point',.85)
 if 1120<=t<1840:fx('embers',min((t-1120)//120,5),[mouth[0]+240,mouth[1]],'one particle-group lifetime; repeat spawn may be Code-owned')
 out=Image.new('RGBA',(1920,1080));out.alpha_composite(panel);out.alpha_composite(panel.transpose(Image.Transpose.FLIP_LEFT_RIGHT),(960,0));d=ImageDraw.Draw(out);d.rectangle((0,0,1919,133),fill='#171322');d.text((24,10),'N54 BOSS FIRE / OWNER LINE + LIGHT DIRECTION / ACTUAL-SCALE ART PROOF',font=title,fill='#ead2e4');d.text((24,48),'Selected384 boss NEUTRAL STUDY, body331world / draw1. Actual selected hero127screenpx / no body rotation or resizing.',font=font,fill='#d4c6e0');d.text((24,78),'RIGHT on lair / LEFT whole-panel mirror. FX draw scales independent from actor. Not gameplay capture, damage, CodeACK or final body sockets.',font=font,fill='#d4c6e0');d.text((24,103),f't{t}ms / charge160 / stream120 / contact100 / embers120 : ART clock proposals; Code owns attack events and lifetimes.',font=smallfont,fill='#d4c6e0');d.text((30,1000),'Study mouth: rightmost head / source+X. Impact scale0.5 + opacity0.85 keep hero readable, no actor shrink.',font=smallfont,fill='#e8d2e0');d.text((990,1000),'Mirror edge origins960-x; pixel samples959-x; add panelOffset960. No fake runtime integration.',font=smallfont,fill='#e8d2e0');game.append(out.convert('RGB'));timeline.append({'index':tick,'timeMs':t,'durationMs':80,'rightPanelPlacements':places,'leftPanelTransform':{'wholePanelMirror':True,'edgeX':'960-x','pixelX':'959-x','panelOffset':[960,0]},'gameplay':False})
game[10].save(OUT/f'{PREFIX}-game-scale.png');game[0].save(OUT/f'{PREFIX}-game-scale.gif',save_all=True,append_images=game[1:],duration=80,loop=0,disposal=2,optimize=False)
decoded={}
for suffix,expected in [('effects',12),('game-scale',32)]:
 p=OUT/f'{PREFIX}-{suffix}.gif';g=Image.open(p);rows=[];contact=Image.new('RGB',(1280,12*390) if suffix=='effects' else (1920,math.ceil(expected/3)*360))
 for i,f in enumerate(ImageSequence.Iterator(g)):
  z=f.convert('RGBA');assert z.getchannel('A').getextrema()==(255,255);rows.append({'index':i,'durationMs':f.info['duration'],'RGBA':rgba(z)});contact.paste(z.convert('RGB') if suffix=='effects' else z.convert('RGB').resize((640,360),Image.Resampling.BILINEAR),(0,i*390) if suffix=='effects' else (i%3*640,i//3*360))
 assert len(rows)==expected;contact.save(OUT/f'{PREFIX}-{suffix}-decoded.png');decoded[suffix]={'file':bind(p),'actualFrameCount':len(rows),'size':list(g.size),'frames':rows}
report={'task':'N54-BOSS-FIRE','sourceOnly':True,'candidateSheets':4,'authoredPhases':20,'newCanonical':0,'HeadAccepted':False,'CodeAcknowledged':False,'runtimeIntegrated':False,'deployed':False,'records':RECORDS,'generation':bind(OWN/'generation.json'),'builder':bind(OWN/'build.py'),'compositor':bind(OWN/'compose.py'),'bodyBindings':{'studyBoss':dict(bind(bossPath),cell384=True,drawScale=1,groundOrigin=BOSSORIGIN,bodyWorldHeight=331,productionBody=False),'actualHero':dict(bind(heroPath),drawScale=.5,groundOrigin=HERORIGIN,bodyScreenHeight=126.5625),'bossMouthStudy':{'rightmost':MOUTH,'allThreeVisibleMouthEdgePoints':{'upper':[250,78],'leftLower':[148,184],'rightLower':[329,206]},'alphaAtPoint':boss.getpixel(tuple(MOUTH))[3],'status':'Actual visible mouth-edge point of static neutral study only; bind production per-state mouth sockets later without regenerating bodies.'}},'floor':bind(floorpath),'presentation':{'camera':CAM,'FXDrawScaleProposals':SCALES,'scaleReason':'Start at draw1. Contact flare usesdraw0.5/opacity0.85 because full192 draw1 bloom overwhelms127px hero; preserve bright core without shrinking actor.','blend':'NORMAL source with optional separate light pass Code-owned','alpha':'Continuous8bit, no5level quantization','bodyUntouched':True,'bothFacings':True},'timingProposals':{'charge':{'frameMs':160,'oneShot':True,'lifetimeMs':640},'breath':{'frameMs':120,'loopWhileAttackAlive':True,'demoAttackWindow':[480,1440]},'impact':{'frameMs':100,'oneShot':True,'lifetimeMs':400},'embers':{'frameMs':120,'oneShotParticleGroupLifetime':True,'lifetimeMs':720,'repeatEmissionCodeOwned':True}},'timeline':timeline,'oneShotContactSpawn':{'timeMsProposal':720,'breathPhaseAtSpawn':2,'fixedWorldPointScreen':FIXEDCONTACT,'followsLaterBreathPhases':False},'measuredContactLayout':CONTACTS,'actualDecodedGIFs':decoded,'limits':['No reference characters/cat/runes/hexagram or original scene shapes copied.','No body generated/painted/rotated, no actual gameplay/Code activation or damage/range tuning.','Mouth is explicitly a static-study feature, not final production rig.','Glow/palette normalization and composition only; all authored shapes from built-in imagegen.']};write(OUT/f'{PREFIX}.json',report);print(json.dumps({'sheets':4,'phases':20,'contacts':CONTACTS,'GIFcounts':{k:v['actualFrameCount'] for k,v in decoded.items()}}))
