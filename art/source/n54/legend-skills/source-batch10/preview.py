"""Compose unchanged Mage and generated ice art; no FX/body painting."""
from build import *
grasspath=ROOT/'art/incoming/tile_town_grass_a.png';tile=Image.open(grasspath).convert('RGBA').resize((108,108),Image.Resampling.BILINEAR)
def bg(size,grassOn=True):
 im=Image.new('RGBA',size,'#171423')
 if grassOn:
  for y in range(0,size[1],108):
   for x in range(0,size[0],108):im.alpha_composite(tile,(x,y))
  im.alpha_composite(Image.new('RGBA',size,(7,10,20,60)))
 return im
native=Image.new('RGBA',(2048,972),'#14111e');d=ImageDraw.Draw(native);d.text((16,12),'N54-LSKILL-10 | THREE SOURCE SHEETS / 12 AUTHORED PHASES | ART ONLY',font=TITLE,fill='#e9d8ad')
for row,key in enumerate(FX):
 for i,f in enumerate(FX[key]):
  x=i*512;y=56+row*304
  for n in range(2):
   c=bg((256,256),bool(n));c.alpha_composite(f);native.alpha_composite(c,(x+n*256,y+33))
  d.text((x+6,y+2),key.replace('mage-','')+' / '+PHASES[key][i],font=SM,fill='#ddd5ee')
native.convert('RGB').save(OUT/f'{PREFIX}-phases.png')
effects=[]
for phase in range(4):
 im=Image.new('RGBA',(960,365),'#171322');d=ImageDraw.Draw(im);d.text((16,8),'FOUR AUTHORED PHASES / ONE ICE LANCE + TRAIL + SHATTER / ART ONLY',font=FONT,fill='#e6d4a4')
 for col,key in enumerate(FX):
  c=bg((320,288));c.alpha_composite(FX[key][phase],(32,16));im.alpha_composite(c,(col*320,54));d.text((col*320+5,32),key.replace('mage-',''),font=SM,fill='#d7d0eb');d.text((col*320+5,345),PHASES[key][phase],font=SM,fill='#d7d0eb')
 effects.append(im.convert('RGB'))
effects[0].save(OUT/f'{PREFIX}-effects.gif',save_all=True,append_images=effects[1:],duration=160,loop=0,disposal=2,optimize=False)
runtimepath=ROOT/'docs/art-previews/n54-legend-runtime.json';runtime=json.loads(runtimepath.read_text('utf8'));entry=runtime['classes']['mage']['states']['cast'];bodypath=ROOT/entry['file'];assert sha(bodypath)==entry['sha256'];sheet=Image.open(bodypath).convert('RGBA');BODY=[sheet.crop((i*256,0,(i+1)*256,256)) for i in range(6)]
foepath=ROOT/'art/incoming/mon_lair_axe_idle_2f.png';FOE=Image.open(foepath).convert('RGBA').crop((0,0,256,256)).transpose(Image.Transpose.FLIP_LEFT_RIGHT);CAMERA=1.6875;BODYSCREEN=.5*CAMERA
SCALES={'mage-icelance-flight':.55,'mage-icelance-trail':.45,'mage-icelance-shatter':.60};G=[190,520];TG=[780,520];releaseRig=entry['frames'][2];PALM=[G[j]+(releaseRig['freePalmCentre'][j]-[128,192][j])*BODYSCREEN for j in range(2)]
# Sample a genuinely opaque point on the actual left-facing foe, level with palm.
a=np.asarray(FOE);ys,xs=np.where(a[:,:,3]>=192);desiredY=224+(PALM[1]-TG[1])/BODYSCREEN;j=int(np.argmin((xs-128)**2+(ys-desiredY)**2));TARGET_NATIVE=[int(xs[j]),int(ys[j])];IMPACT=[TG[j]+(TARGET_NATIVE[j]-[128,224][j])*BODYSCREEN for j in range(2)]
FLIGHT_ORIGIN=ORIGINS['mage-icelance-flight'];FLIGHT_SOCKETS=next(r for r in records if r['key'].endswith('flight'))['nativeSockets'];TIP_DELTA=[(FLIGHT_SOCKETS['tip'][j]-FLIGHT_ORIGIN[j])*SCALES['mage-icelance-flight']*CAMERA for j in range(2)];END_CORE=[IMPACT[j]-TIP_DELTA[j] for j in range(2)];assert abs(END_CORE[1]-PALM[1])<=3,'Keep +X lance axis level with actual contact'
def draw_at(c,im,origin,point,scale):
 f=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.BILINEAR);pos=[round(point[j]-origin[j]*scale) for j in range(2)];c.alpha_composite(f,tuple(pos));return {'point':list(point),'nativeOrigin':origin,'drawScreenScale':scale,'topLeft':pos}
ma=Image.new('RGBA',(960,880));mb=ma.copy();draw_at(ma,FX['mage-icelance-flight'][0],FLIGHT_ORIGIN,END_CORE,SCALES['mage-icelance-flight']*CAMERA);draw_at(mb,FOE,[128,224],TG,BODYSCREEN);a=np.asarray(ImageChops.multiply(ma.getchannel('A').point(lambda v:255 if v>=128 else 0),mb.getchannel('A').point(lambda v:255 if v>=128 else 0)));ys,xs=np.where(a>0);assert len(xs)>0,'No actual projectile/target contact';CONTACT_PIXELS=int(len(xs))
def scene(t,grassOn):
 c=bg((960,880),grassOn);p=[];local=t%1600;bi=min(local//160,5);rig=entry['frames'][bi];draw_at(c,FOE,[128,224],TG,BODYSCREEN)
 if 320<=local<=960:
  u=(local-320)/640;core=[PALM[j]+(END_CORE[j]-PALM[j])*u for j in range(2)];phase=((local-320)//80)%4
  tail=[core[j]+(FLIGHT_SOCKETS['tail'][j]-FLIGHT_ORIGIN[j])*SCALES['mage-icelance-flight']*CAMERA for j in range(2)]
  if local>=400:
   key='mage-icelance-trail';phaseT=((local-400)//100)%4;p.append(dict(effect=key,phase=phaseT,**draw_at(c,FX[key][phaseT],ORIGINS[key],tail,SCALES[key]*CAMERA),worldAnchorMode='projectile-tail-world',attachment='actual measured flight tail',eventMs=400))
  key='mage-icelance-flight';p.append(dict(effect=key,phase=phase,**draw_at(c,FX[key][phase],FLIGHT_ORIGIN,core,SCALES[key]*CAMERA),worldAnchorMode='projectile-world',travelProgress=u,actualNativeSockets=FLIGHT_SOCKETS,screenTip=[core[j]+TIP_DELTA[j] for j in range(2)],screenTail=tail,eventMs=320,oneLanceOnly=True))
 if 960<=local<1360:
  key='mage-icelance-shatter';phase=min((local-960)//100,3);p.append(dict(effect=key,phase=phase,**draw_at(c,FX[key][phase],ORIGINS[key],IMPACT,SCALES[key]*CAMERA),worldAnchorMode='impact-world',eventMs=960))
 # The actual body occludes its own source on release, preserving face/hand clarity.
 draw_at(c,BODY[bi],[128,192],G,BODYSCREEN)
 return c,{'skillId':'iceLance','bodyFrame':bi,'actualRig':rig,'heroGroundScreenWithinPanel':G,'targetGroundScreenWithinPanel':TG,'releasePalmScreen':PALM,'actualOpaqueTargetNativePoint':TARGET_NATIVE,'impactScreen':IMPACT,'placements':p,'simulationImplemented':False}
proof=[];timeline=[]
for tick in range(24):
 t=tick*80;im=Image.new('RGBA',(1920,1080),'#171322');d=ImageDraw.Draw(im);d.text((20,12),'LEGENDARY ICE LANCE / ART COMPOSITION, NOT GAMEPLAY',font=TITLE,fill='#e9d8ad');d.text((20,45),'Actual Mage150 x0.5 x1.6875 =126.56 screenpx. ONE lance; independent crystal/trail/travel/contact clocks.',font=FONT,fill='#d8d2e5');details=[]
 for col in range(2):
  content,meta=scene(t,bool(col));flip=bool(col)
  if flip:content=content.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
  im.alpha_composite(content,(col*960,100));d.text((col*960+12,78),'LEFT on GRASS' if flip else 'RIGHT on DARK',font=SM,fill='#e5d4ef');meta.update({'facing':'left' if flip else 'right','background':'grass' if col else 'dark','wholePanelMirrorBeforeLabels':flip,'panelOffsetScreen':[col*960,100],'pointTransform':'Pre-mirror panel geometry. Edge origins:960-x; sampled pixel indices:959-x. Add panelOffset after mirror.'});details.append(meta)
 d.text((20,1005),f'Inspection{tick+1}/24 at80ms | core loop80 / trail100 / contact100 | release320/contact960 are art proposals only.',font=FONT,fill='#dbcda8');d.text((20,1032),'Code owns projectile count, authoritative motion/aim/collision, damage and timing. Body is never rotated or regenerated.',font=FONT,fill='#dbcda8');proof.append(im.convert('RGB'));timeline.append({'index':tick,'timeMs':t,'inspectionDurationMs':80,'panels':details})
proof[8].save(OUT/f'{PREFIX}-game-scale.png');proof[12].save(OUT/f'{PREFIX}-contact.png');proof[0].save(OUT/f'{PREFIX}-game-scale.gif',save_all=True,append_images=proof[1:],duration=80,loop=0,disposal=2,optimize=False)
decoded={}
for suffix,count in [('effects.gif',4),('game-scale.gif',24)]:
 p=OUT/f'{PREFIX}-{suffix}';g=Image.open(p);assert g.n_frames==count;dur=[];hashes=[];tiles=Image.new('RGB',(960,1460) if count==4 else (2560,2160),'#15121e')
 for i,f in enumerate(ImageSequence.Iterator(g)):
  assert f.convert('RGBA').getchannel('A').getextrema()==(255,255);dur.append(f.info['duration']);hashes.append(rgba(f));v=f.convert('RGB') if count==4 else f.convert('RGB').resize((640,360),Image.Resampling.BILINEAR);tiles.paste(v,(0,i*365) if count==4 else (i%4*640,i//4*360))
 tiles.save(OUT/f'{PREFIX}-{suffix.replace(".gif","")}-decoded.png');decoded[suffix]={'frames':g.n_frames,'durationsMs':dur,'size':list(g.size),'sha256':sha(p),'frameRGBA':hashes}
report={'task':'N54-LSKILL-10','sourceOnly':True,'createdSourceSheets':3,'authoredFXPhases':12,'builtInCallsIncludingRejected':4,'newCanonicalAssets':0,'HeadAccepted':False,'CodeAcknowledged':False,'runtimeIntegrated':False,'gameplayCapture':False,'generation':bind(OWN/'generation.json'),'builder':bind(OWN/'build.py'),'compositor':bind(Path(__file__)),'sourceReadOnlyBindings':[bind(p) for p in [runtimepath,ROOT/'art/source/n54/owner-selected-legendary.png',grasspath,foepath,ROOT/'art/incoming/fx_frost_halo_max_8f.png']],'bodyBindings':[dict(bind(bodypath),classId='mage',state='cast',frameRGBA=[rgba(f) for f in BODY],rigFrames=entry['frames'])],'preview':{'camera':CAMERA,'heroDrawScale':.5,'heroBodyNative':150,'heroBodyScreen':126.5625,'bodyCell':256,'groundOrigin':[128,192],'filter':'BILINEAR runtime-style composition; unchanged crisp native source','FXDrawScaleProposals':SCALES,'blend':'NORMAL','compositeTimeline':timeline,'actualDecodedGIFs':decoded,'flightContactLayoutCheck':{'impactScreenPoint':IMPACT,'actualOpaqueTargetNativePoint':TARGET_NATIVE,'tipAtTravelEndpoint':[END_CORE[j]+TIP_DELTA[j] for j in range(2)],'sharedOpaquePixels':CONTACT_PIXELS,'alphaThreshold':128,'layoutOnlyNotGameCollision':True},'clocks':{'lanceInternalMs':80,'trailMs':100,'shatterMs':100,'releaseInspectionMs':320,'travelInspectionMs':640,'contactInspectionMs':960},'oneProjectileOnly':True},'knownLimits':['Source art only; no incoming/registry/body changes, Code acknowledgement or gameplay claim.','Flight source core/tip/tail remain fixed in all four phases with one common scale, not per-frame fit.','Trail target edit replaces rejected fog source; original and literal prompt retained as labelled history.','Actor afterimages not generated. Actual body bytes/rig used; body never rotated.','Code controls actual projectile count/aim/speed/collision/damage/lifetime. No balance numbers invented.','Both facing art specimens are not two gameplay viewports or performance tests.'],'records':[{k:r[k] for k in r if k in ['key','skillId','raw','inspectionSheet','inspectionCell','paletteRGBCount','frames','proposedWorldAnchorMode','targetBodyAnchor','attachmentOffsetNativeProposal','nativeSockets','nativeSocketsPerFrame','nativeForwardAxis','singleProjectileOnly']} for r in records]}
write(OUT/f'{PREFIX}.json',report);print(json.dumps({'source':3,'authoredPhases':12,'newCanonical':0,'decodedFrames':{k:v['frames'] for k,v in decoded.items()},'impact':IMPACT,'sharedOpaquePixels':CONTACT_PIXELS}))
