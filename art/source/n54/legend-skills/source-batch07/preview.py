"""Art composition from generated source FX and unchanged actual actors only."""
from build import *
grasspath=ROOT/'art/incoming/tile_town_grass_a.png';tile=Image.open(grasspath).convert('RGBA').resize((108,108),Image.Resampling.BILINEAR)
def bg(size,grassOn=True):
 im=Image.new('RGBA',size,'#171423')
 if grassOn:
  for y in range(0,size[1],108):
   for x in range(0,size[0],108):im.alpha_composite(tile,(x,y))
  im.alpha_composite(Image.new('RGBA',size,(7,10,20,60)))
 return im
native=Image.new('RGBA',(2048,1884),'#14111e');d=ImageDraw.Draw(native);d.text((16,12),'N54-LSKILL-07 | SIX SOURCE SHEETS / 24 AUTHORED PHASES | ART ONLY',font=TITLE,fill='#e9d8ad')
for row,key in enumerate(FX):
 for i,f in enumerate(FX[key]):
  x=i*512;y=56+row*304
  for n in range(2):
   c=bg((256,256),bool(n));c.alpha_composite(f);native.alpha_composite(c,(x+n*256,y+33))
  d.text((x+6,y+2),key.replace('mage-','')+' / '+PHASES[key][i],font=SM,fill='#ddd5ee')
native.convert('RGB').save(OUT/f'{PREFIX}-phases.png')
effects=[]
for phase in range(4):
 im=Image.new('RGBA',(1920,365),'#171322');d=ImageDraw.Draw(im);d.text((16,8),'FOUR AUTHORED PHASES / MANA BARRIER + BLINK / ART ONLY',font=FONT,fill='#e6d4a4')
 for col,key in enumerate(FX):
  c=bg((320,288));c.alpha_composite(FX[key][phase],(32,16));im.alpha_composite(c,(col*320,54));d.text((col*320+5,32),key.replace('mage-',''),font=SM,fill='#d7d0eb');d.text((col*320+5,345),PHASES[key][phase],font=SM,fill='#d7d0eb')
 effects.append(im.convert('RGB'))
effects[0].save(OUT/f'{PREFIX}-effects.gif',save_all=True,append_images=effects[1:],duration=160,loop=0,disposal=2,optimize=False)
runtimepath=ROOT/'docs/art-previews/n54-legend-runtime.json';runtime=json.loads(runtimepath.read_text('utf8'));entry=runtime['classes']['mage']['states']['cast'];bodypath=ROOT/entry['file'];assert sha(bodypath)==entry['sha256'];sheet=Image.open(bodypath).convert('RGBA');BODY=[sheet.crop((i*256,0,(i+1)*256,256)) for i in range(6)]
foepath=ROOT/'art/incoming/mon_lair_axe_idle_2f.png';FOE=Image.open(foepath).convert('RGBA').crop((0,0,256,256));CAMERA=1.6875;BODYSCREEN=.5*CAMERA
SCALES={'mage-manashield-loop':.62,'mage-manashield-hit':.38,'mage-manashield-break':.62,'mage-blink-depart':.58,'mage-blink-trail':.45,'mage-blink-arrive':.58}
def draw_at(c,im,origin,point,scale,flip=False):
 if flip:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT);origin=[im.width-origin[0],origin[1]]
 f=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.BILINEAR);pos=[round(point[j]-origin[j]*scale) for j in range(2)];c.alpha_composite(f,tuple(pos));return {'point':list(point),'nativeOrigin':origin,'drawScreenScale':scale,'topLeft':pos,'flipped':flip}
SHIELD_G=[330,400];ENEMY_G=[450,400];DEPART_G=[230,400];ARRIVE_G=[720,400]
ma=Image.new('RGBA',(960,480));mb=ma.copy();draw_at(ma,FX['mage-manashield-loop'][2],ORIGINS['mage-manashield-loop'],SHIELD_G,SCALES['mage-manashield-loop']*CAMERA);draw_at(mb,FOE,[128,224],ENEMY_G,BODYSCREEN,True)
intersection=ImageChops.multiply(ma.getchannel('A').point(lambda v:255 if v>=128 else 0),mb.getchannel('A').point(lambda v:255 if v>=128 else 0));a=np.asarray(intersection);ys,xs=np.where(a>0);assert len(xs)>0,'Move attacker to actual barrier contact';j=int(np.argmin((xs-(SHIELD_G[0]+92))**2+(ys-(SHIELD_G[1]-95))**2));CONTACT=[int(xs[j]),int(ys[j])]
def trace(c,phase,p0,p1):
 r=next(r for r in records if r['key']=='mage-blink-trail');s=r['frames'][phase]['nativeSockets'];a=np.array(s['from']);b=np.array(s['to']);p=np.array(p0);q=np.array(p1);u=(b-a)/np.linalg.norm(b-a);v=np.array([-u[1],u[0]]);U=(q-p)/np.linalg.norm(q-p);V=np.array([-U[1],U[0]]);sx=np.linalg.norm(q-p)/np.linalg.norm(b-a);sy=SCALES['mage-blink-trail']*CAMERA;inv=np.outer(u,U)/sx+np.outer(v,V)/sy;off=a-inv@p;out=FX['mage-blink-trail'][phase].transform(c.size,Image.Transform.AFFINE,(float(inv[0,0]),float(inv[0,1]),float(off[0]),float(inv[1,0]),float(inv[1,1]),float(off[1])),resample=Image.Resampling.BILINEAR);c.alpha_composite(out);return {'effect':'mage-blink-trail','phase':phase,'nativeSockets':s,'screenEndpoints':{'from':p0,'to':p1},'linkAxisScale':float(sx),'perpendicularScale':float(sy),'mode':'travel-world','layoutOnly':True}
def scene(kind,t,grassOn):
 c=bg((960,480),grassOn);p=[];local=t%1600;bi=min(local//160,5);rig=entry['frames'][bi]
 if kind=='manaShield':
  draw_at(c,FOE,[128,224],ENEMY_G,BODYSCREEN,True);draw_at(c,BODY[bi],[128,192],SHIELD_G,BODYSCREEN)
  if local<960:
   key='mage-manashield-loop';phase=(local//160)%4;p.append(dict(effect=key,phase=phase,**draw_at(c,FX[key][phase],ORIGINS[key],SHIELD_G,SCALES[key]*CAMERA),worldAnchorMode='actor-ground',targetBodyAnchor='groundOrigin',attachmentOffsetNativeProposal=[0,0]))
   event=max([e for e in [320,640] if e<=local],default=None)
   if event is not None and 0<=local-event<400:
    key='mage-manashield-hit';phase=min((local-event)//100,3);p.append(dict(effect=key,phase=phase,**draw_at(c,FX[key][phase],ORIGINS[key],CONTACT,SCALES[key]*CAMERA),eventMs=event,worldAnchorMode='impact-world'))
  elif local<1360:
   key='mage-manashield-break';phase=min((local-960)//100,3);p.append(dict(effect=key,phase=phase,**draw_at(c,FX[key][phase],ORIGINS[key],SHIELD_G,SCALES[key]*CAMERA),eventMs=960,worldAnchorMode='actor-ground',targetBodyAnchor='groundOrigin',attachmentOffsetNativeProposal=[0,0]))
  else:pass
  ground=SHIELD_G;visible=True
 else:
  if local<640:
   key='mage-blink-depart';phase=min(local//160,3);p.append(dict(effect=key,phase=phase,**draw_at(c,FX[key][phase],ORIGINS[key],DEPART_G,SCALES[key]*CAMERA),worldAnchorMode='departure-world',eventMs=0))
  if 240<=local<640:p.append(trace(c,min((local-240)//100,3),DEPART_G,ARRIVE_G))
  if 640<=local<1280:
   key='mage-blink-arrive';phase=min((local-640)//160,3);p.append(dict(effect=key,phase=phase,**draw_at(c,FX[key][phase],ORIGINS[key],ARRIVE_G,SCALES[key]*CAMERA),worldAnchorMode='arrival-world',eventMs=640))
  visible=local<240 or local>=640;ground=DEPART_G if local<640 else ARRIVE_G
  if visible:draw_at(c,BODY[bi],[128,192],ground,BODYSCREEN)
 return c,{'skillId':kind,'bodyFrame':bi,'actualRig':rig,'heroVisibleInArtSpecimen':visible,'heroGroundScreenWithinPanel':ground,'placements':p,'simulationImplemented':False}
proof=[];timeline=[]
for tick in range(24):
 t=tick*80;im=Image.new('RGBA',(1920,1080),'#171322');d=ImageDraw.Draw(im);d.text((20,12),'LEGENDARY MANA SHIELD + BLINK / ART COMPOSITION, NOT GAMEPLAY',font=TITLE,fill='#e9d8ad');d.text((20,45),'Actual selected Mage150 x0.5 x1.6875 =126.56 screenpx. Independent barrier/hit/break/depart/travel/arrival clocks.',font=FONT,fill='#d8d2e5');details=[]
 for row,kind in enumerate(['manaShield','blink']):
  for col in range(2):
   content,meta=scene(kind,t,bool(col));flip=bool(col)
   if flip:content=content.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
   im.alpha_composite(content,(col*960,90+row*490));d.text((col*960+12,75+row*490),f'{kind} / '+('LEFT on GRASS' if flip else 'RIGHT on DARK'),font=SM,fill='#e5d4ef');meta.update({'facing':'left' if flip else 'right','background':'grass' if col else 'dark','wholePanelMirrorBeforeLabels':flip,'panelOffsetScreen':[col*960,90+row*490],'pointTransform':'Pre-mirror panel geometry. Edge origins:960-x; sampled pixels:959-x. Add panelOffset after mirroring.'});details.append(meta)
 d.text((20,1034),f'Inspection{tick+1}/24 at80ms | Shield loop160/hit100/break100; blink depart160/travel100/arrive160 | Code owns actual events.',font=FONT,fill='#dbcda8');proof.append(im.convert('RGB'));timeline.append({'index':tick,'timeMs':t,'inspectionDurationMs':80,'panels':details})
proof[10].save(OUT/f'{PREFIX}-game-scale.png');proof[0].save(OUT/f'{PREFIX}-game-scale.gif',save_all=True,append_images=proof[1:],duration=80,loop=0,disposal=2,optimize=False)
decoded={}
for suffix,count in [('effects.gif',4),('game-scale.gif',24)]:
 p=OUT/f'{PREFIX}-{suffix}';g=Image.open(p);assert g.n_frames==count;dur=[];hashes=[];tiles=Image.new('RGB',(1920,1460) if count==4 else (2560,2160),'#15121e')
 for i,f in enumerate(ImageSequence.Iterator(g)):
  assert f.convert('RGBA').getchannel('A').getextrema()==(255,255);dur.append(f.info['duration']);hashes.append(rgba(f));v=f.convert('RGB') if count==4 else f.convert('RGB').resize((640,360),Image.Resampling.BILINEAR);tiles.paste(v,(0,i*365) if count==4 else (i%4*640,i//4*360))
 tiles.save(OUT/f'{PREFIX}-{suffix.replace(".gif","")}-decoded.png');decoded[suffix]={'frames':g.n_frames,'durationsMs':dur,'size':list(g.size),'sha256':sha(p),'frameRGBA':hashes}
bodybinding=dict(bind(bodypath),classId='mage',state='cast',frameRGBA=[rgba(f) for f in BODY],rigFrames=entry['frames'])
report={'task':'N54-LSKILL-07','sourceOnly':True,'createdSourceSheets':6,'authoredFXPhases':24,'newCanonicalAssets':0,'HeadAccepted':False,'CodeAcknowledged':False,'runtimeIntegrated':False,'gameplayCapture':False,'generation':bind(OWN/'generation.json'),'builder':bind(OWN/'build.py'),'compositor':bind(Path(__file__)),'sourceReadOnlyBindings':[bind(p) for p in [runtimepath,ROOT/'art/source/n54/owner-selected-legendary.png',grasspath,foepath]],'bodyBindings':[bodybinding],'preview':{'camera':CAMERA,'heroDrawScale':.5,'heroBodyNative':150,'heroBodyScreen':126.5625,'bodyCell':256,'groundOrigin':[128,192],'filter':'BILINEAR runtime-style composition, unchanged crisp native source','FXDrawScaleProposals':SCALES,'blend':'NORMAL','compositeTimeline':timeline,'actualDecodedGIFs':decoded,'shieldContactLayoutCheck':{'screenPoint':CONTACT,'sharedOpaquePixels':int(len(xs)),'alphaThreshold':128,'loopPhase':2,'layoutOnlyNotGameCollision':True},'clocks':{'shieldLoopMs':160,'shieldHitMs':100,'shieldBreakMs':100,'blinkDepartMs':160,'blinkTraceMs':100,'blinkArriveMs':160},'blinkTimelineProposal':{'departWorld':DEPART_G,'arriveWorld':ARRIVE_G,'vanishMs':240,'arriveMs':640,'notAuthoritativeGameTiming':True}},'knownLimits':['Source art candidates, no canonical/incoming/registry/body changes.','No actor afterimages generated or painted; compositor uses byte-unchanged actual Mage.','Shield centre is transparent; break pieces intentionally fragment outward.','All clocks/scale/world positions are art proposals. Code owns actual shield amount, invulnerability, blink distance/collision/cooldowns and lifetime.','Both facing specimens are not multiple gameplay viewports or performance tests.'],'records':[{k:r[k] for k in r if k in ['key','skillId','raw','inspectionSheet','inspectionCell','paletteRGBCount','frames','proposedWorldAnchorMode','targetBodyAnchor','attachmentOffsetNativeProposal','nativeSockets','nativeSocketsPerFrame']} for r in records]}
write(OUT/f'{PREFIX}.json',report);print(json.dumps({'source':6,'authoredPhases':24,'newCanonical':0,'decodedFrames':{k:v['frames'] for k,v in decoded.items()},'shieldContact':CONTACT,'sharedOpaquePixels':len(xs)}))
