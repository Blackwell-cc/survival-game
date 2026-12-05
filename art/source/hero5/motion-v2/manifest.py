"""Bind the current35 HERO5 images, measured movement rig and unchanged25 evidence."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib,copy,math
ROOT=Path(__file__).resolve().parents[4];BASE=Path(__file__).resolve().parent
CLASSES=['warrior','archer','assassin','cleric','mage'];ORDER=[0,1,2,1]
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def read(p):return json.loads(Path(p).read_text('utf-8'))
def write(p,v):Path(p).write_text(json.dumps(v,indent=2)+'\n',encoding='utf-8',newline='\n')
delivery=read(BASE/'delivery.json');landmarks=read(BASE/'landmarks.json');prior=read(ROOT/'docs/art-previews/hero5-runtime.json')
priorEvidence={x['file']:x for x in read(ROOT/'docs/art-previews/hero5-deputy-qa.json')['assets']}
runtime=copy.deepcopy(prior);runtime.update({'schemaVersion':3,'revision':'owner-approved-walk-v2-rollout','runtimeIntegrationClaimed':False,'locomotionSourceManifest':'art/source/hero5/motion-v2/baseline.json','locomotionSourceManifestSha256':sha(BASE/'baseline.json'),'ownerApproval':delivery['ownerApproval'],'display':{'cell':192,'bodyHeight':150,'footPixelRow':168,'groundOrigin':[96,169],'origin':[.5,169/192],'drawScale':.5,'cameraScale':1.6875,'screenBodyHeight':126.5625},'groundConvention':'groundPivot/groundOrigin is lower pixel edge169; last contact foot pixel row168. Legacy source rigs recorded168 as pixel-row convention.'})
assets=[];adjustments=[];snapErrors=[];font=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',12);overlay=Image.new('RGBA',(1152,1920),(29,34,48,255))
def snap(im,p,label):
 if p is None:return None
 x,y=p
 if im.getpixel((x,y))[3]:return [x,y]
 candidates=[(xx,yy) for yy in range(max(0,y-3),min(192,y+4)) for xx in range(max(0,x-3),min(192,x+4)) if im.getpixel((xx,yy))[3]]
 if not candidates:snapErrors.append(label+':'+str(p));return [x,y]
 q=min(candidates,key=lambda q:(q[0]-x)**2+(q[1]-y)**2)
 adjustments.append({'point':label,'seed':p,'actualOpaquePoint':q,'distance':round(math.hypot(q[0]-x,q[1]-y),3)})
 return list(q)
for row,cls in enumerate(CLASSES):
 c=runtime['classes'][cls];c['sourceManifestScope']='Original source manifest binds unchanged attack/cast/hurt/death. idle/run are overridden by locomotionSourceManifest.';c['locomotionSourceManifest']=f'art/source/hero5/motion-v2/{cls}/packing.json';c['locomotionSourceManifestSha256']=sha(BASE/cls/'packing.json')
 runpath=ROOT/f'art/incoming/hero_{cls}_default_run_4f.png';idlepath=ROOT/f'art/incoming/hero_{cls}_default_idle_2f.png';sheet=Image.open(runpath).convert('RGBA');keys=[sheet.crop((i*192,0,(i+1)*192,192)) for i in range(3)];lm=landmarks[cls];rigkeys=[]
 for k,im in enumerate(keys):
  points={name:snap(im,lm['keys'][k].get(name),f'{cls}.{k}.{name}') for name in ['grip','offhand','weaponTip','weaponAxisPoint','secondaryWeaponTip','gemCentre','bookPoint']}
  grip=points['grip'];axis=points['weaponAxisPoint'] or points['weaponTip'];fist=[grip[0]-5,grip[1]-6,grip[0]+6,grip[1]+7]
  candidates=[];hb=lm['head']
  for y in range(hb[1],hb[3]):
   for x in range(hb[0],hb[2]):
    r,g,b,a=im.getpixel((x,y))
    if a and r>g*1.06 and g>b*1.25 and g>65:candidates.append((x,y))
  assert candidates,(cls,k,'no gold brim')
  brim=min(candidates,key=lambda p:abs(p[1]-lm['brim'])*4+abs(p[0]-102));angle=math.degrees(math.atan2(axis[0]-grip[0],grip[1]-axis[1]))%360
  f={'index':k,'durationMs':160,'groundPivot':[96,169],'footPixelRow':168,'bodyBounds':list(im.getbbox()),'headBoundsIncludingHat':hb,'brim':brim[1],'brimPoint':list(brim),'grip':grip,'fist':fist,'offhand':points['offhand'],'weaponTip':points['weaponTip'],'weaponAxisPoint':axis,'emitter':points['gemCentre'] or points['weaponTip'],'weaponAngleDegrees':round(angle,2),'release':False,'angleConvention':'0 up,90 right,clockwise','boxConvention':'right/bottom exclusive'}
  if points['offhand']:
   x,y=points['offhand'];f['offhandFist']=[x-5,y-6,x+6,y+7]
  else:f['offhandReason']='Shield hand fully occluded by shield; no invented visible palm anchor.'
  for name in ['secondaryWeaponTip','gemCentre','bookPoint']:
   if points[name] is not None:f[name]=points[name]
  if cls=='assassin':f['secondaryGrip']=points['offhand'];f['secondaryFist']=f['offhandFist']
  if points['gemCentre']:f['emitters']=[{'kind':'staffGem','point':points['gemCentre'],'onOpaquePixel':True}]
  f['emitterOnOpaquePixel']=True
  rigkeys.append(f)
  # Annotated source overlay: actor PNGs remain clean.
  panel=im.resize((384,384),Image.Resampling.NEAREST);d=ImageDraw.Draw(panel)
  d.rectangle(tuple(v*2 for v in hb),outline=(130,200,255,255),width=1);d.rectangle(tuple(v*2 for v in fist),outline=(255,200,80,255),width=1)
  for name,colour in [('grip',(255,210,20,255)),('offhand',(80,255,180,255)),('weaponTip',(255,80,100,255)),('weaponAxisPoint',(220,80,255,255)),('gemCentre',(100,230,255,255))]:
   p=points[name]
   if p:x,y=p;d.ellipse((2*x-3,2*y-3,2*x+3,2*y+3),outline=colour,width=2);d.text((2*x+4,2*y-12),name,font=font,fill=colour)
  overlay.alpha_composite(panel,(k*384,row*384))
 frames=[]
 for i,k in enumerate(ORDER):f=copy.deepcopy(rigkeys[k]);f['index']=i;f['sourceKey']=k;frames.append(f)
 c['states']['run']={'file':runpath.relative_to(ROOT).as_posix(),'sha256':sha(runpath),'cell':192,'frames':frames,'fps':6.25,'loop':True,'holdLast':False,'releaseFrames':[],'drawnKeys':3,'timelineOrder':ORDER,'sourceMetadataFieldsPreserved':True}
 idleframe=copy.deepcopy(prior['classes'][cls]['states']['idle']['frames'][0]);idleframe.update({'durationMs':1000,'groundPivot':[96,169],'footPixelRow':168,'release':False});idleframes=[]
 for i in range(2):f=copy.deepcopy(idleframe);f['index']=i;idleframes.append(f)
 c['states']['idle']={'file':idlepath.relative_to(ROOT).as_posix(),'sha256':sha(idlepath),'cell':192,'frames':idleframes,'fps':1,'loop':True,'holdLast':False,'releaseFrames':[],'static':True,'drawnKeys':1,'sourceMetadataFieldsPreserved':True}
 # All other state coordinates stay exactly as previously checked; normalize only origin convention.
 for state in ['attack','cast','hurt','death']:
  for f in c['states'][state]['frames']:f['groundPivot']=[96,169];f['footPixelRow']=168
 colours=set()
 for state,n in [('idle',2),('run',4),('attack',6),('cast',6),('hurt',2),('death',6),('showcase',1)]:
  file=f'art/incoming/hero_{cls}_default_'+('showcase.png' if state=='showcase' else f'{state}_{n}f.png');p=ROOT/file;im=Image.open(p).convert('RGBA');actual=sha(p)
  if state not in ['idle','run']:assert priorEvidence[file]['sha256']==actual and priorEvidence[file]['pipelineExactRGBA'],('Unchanged25 evidence mismatch',file)
  assert all(v in (0,255) for v in im.getchannel('A').get_flattened_data());colours.update(c[:3] for c in im.get_flattened_data() if c[3])
  assets.append({'classId':cls,'state':state,'file':file,'sha256':actual,'cell':192,'frames':n,'fps':1 if state in ['idle','showcase'] else 6.25 if state=='run' else 15 if state in ['attack','cast'] else 10,'newLocomotion':state in ['idle','run'],'reusedPriorPipelineEvidence':state not in ['idle','run']})
 assert len(colours)<=64,(cls,len(colours));c['paletteUnion']=len(colours)
assert not snapErrors,('Point seeds must be remeasured, not snapped to unrelated pixels',snapErrors)
for cls in CLASSES:
 for state in ['idle','run']:
  s=runtime['classes'][cls]['states'][state];im=Image.open(ROOT/s['file']).convert('RGBA');out=ROOT/'art/.scratch/hero5-motion-v2/converted'/Path(s['file']).name
  assert out.read_bytes()==(ROOT/s['file']).read_bytes();assert Image.open(out).convert('RGBA').tobytes()==im.tobytes()
  assert (im.width,im.height)==(len(s['frames'])*192,192)
  for i,f in enumerate(s['frames']):
   frame=im.crop((i*192,0,(i+1)*192,192));assert list(frame.getbbox())==f['bodyBounds'];x,y=f['grip'];assert frame.getpixel((x,y))[3]==255;assert f['fist'][0]<=x<f['fist'][2] and f['fist'][1]<=y<f['fist'][3]
  if state=='idle':assert im.crop((0,0,192,192)).tobytes()==im.crop((192,0,384,192)).tobytes()
runtime['assets']=assets;runtime['metadataPass']=True;runtime['errors']=[];runtime['allFiveClassesPresent']=True;runtime['metadataNotes']='Measured15 new walking key anchors and copied exact existing neutral idle anchors. Nonmovement25 SHA/previous pipeline evidence unchanged. No old128 rig/masks applied.';runtime['measuredPointAdjustments']=adjustments
runtime['measuredLandmarksSource']={'file':'art/source/hero5/motion-v2/landmarks.json','sha256':sha(BASE/'landmarks.json')}
runtime['counts']={'png':35,'newLocomotionPNG':10,'unchangedPNG':25,'timelineAnimationSlots':130,'distinctAnimationPoses':120,'showcases':5,'note':'Idle2 contains1heldpose; run4 contains3keys with repeated passing. Other20poses/class unchanged.'}
runtime['notAssessed']=['Runtime/deployment integration, which is assigned to code lead','New equipment/recolour masks for the192px bodies']
overlay.save(ROOT/'docs/art-previews/hero5-walk-v2-anchors.png')
runtime['locomotionDiagnosticOverlay']={'file':'docs/art-previews/hero5-walk-v2-anchors.png','sha256':sha(ROOT/'docs/art-previews/hero5-walk-v2-anchors.png')}
write(ROOT/'docs/art-previews/hero5-runtime-v2.json',runtime)
registry={'schemaVersion':1,'runtimeManifest':{'file':'docs/art-previews/hero5-runtime-v2.json','sha256':sha(ROOT/'docs/art-previews/hero5-runtime-v2.json')},'assets':[{'file':Path(a['file']).name,'grid':[192*(a['frames'] if a['state']!='showcase' else 1),192],'scale':5 if a['state']=='showcase' else 1,'cell':192,'frames':list(range(a['frames']))} for a in assets]}
write(BASE/'registry.json',registry)
delivery['pipeline']={'passed':True,'freshPngCount':10,'mode':'COPY192','pngBytesExact':True,'rgbaPixelsExact':192*192*6*5,'unchangedEvidencePng':25,'unchangedShaVerified':True};delivery['runtimeManifest']={'file':'docs/art-previews/hero5-runtime-v2.json','sha256':sha(ROOT/'docs/art-previews/hero5-runtime-v2.json')};delivery['measuredAnchorKeys']=15;delivery['measuredPointAdjustments']=adjustments;delivery['manifestBuilderSha256']=sha(__file__);write(BASE/'delivery.json',delivery)
print(json.dumps({'canonicalAssets':35,'freshLocomotionPNG':10,'unchangedEvidence':25,'walkingAnchorKeys':15,'convertedExactPixels':192*192*6*5,'paletteUnion':[runtime['classes'][c]['paletteUnion'] for c in CLASSES],'adjustments':adjustments}))
