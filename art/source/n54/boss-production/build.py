"""Technical alpha/palette/affine packing and actual-asset art proofs, never body painting."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib,math,subprocess
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[3];OUT=ROOT/'docs/art-previews';PREFIX='n54-boss-production'
INS=OWN/'inspection';INS.mkdir(exist_ok=True)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def rel(p):return Path(p).relative_to(ROOT).as_posix()
def bind(p):return {'path':rel(p),'sha256':sha(p)}
def dump(p,x):Path(p).write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
def clean(im):
 a=np.array(im.convert('RGBA'));r,g,b,alpha=[a[:,:,i].astype(np.int16) for i in range(4)]
 bad=((r>190)&(g<65)&(b<85))|((b>220)&(r<30)&(g<30));visible=alpha>=128
 counts={'rawAlphaBelow128Cleared':int(((alpha>0)&(alpha<128)).sum()),'saturatedRedBlueArtifactAlpha128PlusCleared':int((bad&visible).sum())}
 a[:,:,3]=np.where(visible&~bad,255,0);black=(a[:,:,3]>0)&np.all(a[:,:,:3]==0,axis=2);a[black,:3]=[24,14,34];counts['pureBlackMaterialRemapped']=int(black.sum());a[a[:,:,3]==0]=0
 return Image.fromarray(a),counts
# A fixed anatomy-density transform, NOT fit-to-bbox. Four-pose source has half
# the raw anatomy sampling of the single-pose identity reference (0.6 vs0.3).
# Move Y translations align measured planted claws; scale never follows bounds.
SPEC={'hover':[("hover",n,.6,4,4) for n in range(4)],
      'move':[(key,0,.3,4.5,y) for key,y in [('move-contact-a',15.1),('move-passing-a',17.5),('move-opposite-contact',13.6),('move-passing-b',13.0)]]}
RAW={};GEN=json.loads((OWN/'generation-movement.json').read_text(encoding='utf-8'))
for e in GEN:
 p=ROOT/e['rawPath'];assert sha(p)==e['originalSHA256']==e['rawSHA256'];RAW[e['key']]=Image.open(p).convert('RGBA')
PRE={};records=[]
for state,poses in SPEC.items():
 fs=[];rows=[]
 for index,(key,n,s,dx,dy) in enumerate(poses):
  im=RAW[key];c=im.width//2 if key in ['hover','move'] else im.width;rect=[n%2*c,n//2*c,(n%2+1)*c,(n//2+1)*c] if key in ['hover','move'] else [0,0,im.width,im.height]
  crop,counts=clean(im.crop(rect));bounds=crop.getbbox();projected=[bounds[0]*s+dx,bounds[1]*s+dy,bounds[2]*s+dx,bounds[3]*s+dy]
  assert min(projected[:2])>=2 and max(projected[2:])<=382,(state,index,'pose cannot fit at fixed anatomy scale',projected)
  inverse=[1/s,0,-dx/s,0,1/s,-dy/s];f=crop.transform((384,384),Image.Transform.AFFINE,inverse,resample=Image.Resampling.BICUBIC);f.putalpha(f.getchannel('A').point(lambda v:255 if v>=128 else 0));fs.append(f)
  rows.append({'index':index,'authoredSourceKey':key,'raw':bind(OWN/'raw'/f'{key}.raw.png'),'rawCrop':rect,'rawBoundsAfterCleanup':bounds,'rawToNativeScale':s,'translation':[dx,dy],'inverseAffine':inverse,'projectedRawBounds':projected,'cleanupCounts':counts,'groundOrigin':[192,352],'normalization':'Fixed sampling scale keyed by original anatomy density, not changing silhouette size. Move translation aligns actual claw contact. No geometry painting/stretching.'})
 PRE[state]=(fs,rows)
palpath=OWN/'shared-palette.json'
if palpath.exists():
 colours=json.loads(palpath.read_text())['RGB'];palette=Image.new('P',(1,1));palette.putpalette(sum(colours,[])+colours[-1]*(256-len(colours)))
else:
 samples=[]
 for fs,_ in PRE.values():
  for f in fs:
   a=np.array(f);samples.append(a[a[:,:,3]>0,:3][::3])
 # Preserve scarce teal eye/mouth facets, along with gold and the purple body.
 sample=np.concatenate(samples);teal=sample[(sample[:,1]>sample[:,0]*1.25)&(sample[:,1]>sample[:,2]*.9)];sample=np.concatenate([sample,np.tile(teal,(4,1))]);w=1024;pad=(-len(sample))%w
 sample=np.concatenate([sample,np.repeat(sample[-1:],pad,axis=0)]);train=Image.fromarray(sample.reshape((-1,w,3)))
 palette=train.quantize(colors=64,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE);colours=[palette.getpalette()[i:i+3] for i in range(0,192,3)];assert [0,0,0] not in colours;dump(palpath,{'scope':'All40 boss body frames; frozen after first8, later states map to same64RGB','RGB':colours})
FRAMES={};allcolours=set()
for state,(fs,rows) in PRE.items():
 ready=[]
 for f,m in zip(fs,rows):
  alpha=f.getchannel('A');f=f.convert('RGB').quantize(palette=palette,dither=Image.Dither.NONE).convert('RGBA');f.putalpha(alpha);a=np.array(f);a[a[:,:,3]==0]=0;f=Image.fromarray(a);b=f.getbbox();assert b and min(b[0],b[1],384-b[2],384-b[3])>=2
  allcolours.update(v[:3] for v in f.get_flattened_data() if v[3]);assert set(f.getchannel('A').get_flattened_data())=={0,255};m.update(bounds=b,rgbaSHA256=rgba(f),opaquePixels=int(np.count_nonzero(a[:,:,3])),visibleRGB=len({v[:3] for v in f.get_flattened_data() if v[3]}));ready.append(f)
  f.save(INS/f'{state}-{m["index"]}.png')
 assert len({m['rgbaSHA256'] for m in rows})==len(rows)
 sheet=Image.new('RGBA',(384*len(ready),384));[sheet.paste(f,(n*384,0)) for n,f in enumerate(ready)];p=INS/f'boss_lair_dragon_{state}_{len(ready)}f.png';sheet.save(p);FRAMES[state]=ready;records.append({'state':state,'file':bind(p),'cell':384,'frameCount':len(ready),'drawScale':1,'groundOrigin':[192,352],'origin':[.5,11/12],'frames':rows,'artEventProposals':{'externalFXIncluded':False,'actualDamageVerified':False}})
assert len(allcolours)<=64
from rig import build_rigs
rigchecks=build_rigs(OWN,OUT,records)
for r in records:
 r['artEventProposals'].update(contactFrames=[0,2] if r['state']=='move' else [],releaseFrames=[],activeDamageFrames=[],intendedFeature='alternating planted foreclaws for locomotion only' if r['state']=='move' else 'wingbeat with stable world ground; no attack')
font=ImageFont.load_default(size=18);small=ImageFont.load_default(size=14)
atlas=Image.new('RGB',(1536,828),'#211b2c');d=ImageDraw.Draw(atlas)
for row,(state,fs) in enumerate(FRAMES.items()):
 for n,f in enumerate(fs):
  x=n*384;y=row*414;d.text((x+8,y+8),f'{state} {n} / native384 / ART candidate',font=small,fill='#e5cca3');atlas.paste(f,(x,y+30),f)
atlas.save(OUT/f'{PREFIX}-movement-native.png')
grasspath=ROOT/'art/incoming/tile_town_grass_a.png';grass=Image.open(grasspath).convert('RGBA').resize((108,108),Image.Resampling.BILINEAR)
def background():
 im=Image.new('RGBA',(1920,1080),'#1a1723')
 for y in range(0,1080,108):
  for x in range(0,1920,108):im.alpha_composite(grass,(x,y))
 im.alpha_composite(Image.new('RGBA',im.size,(9,7,18,95)));return im
R=json.loads((OUT/'n54-legend-runtime.json').read_text());M=json.loads((OUT/'n54-minions-runtime.json').read_text());bindings=[]
hero=R['classes']['warrior']['states']['idle'];p=ROOT/hero['file'];assert sha(p)==hero['sha256'];heroim=Image.open(p).convert('RGBA').crop((0,0,256,256));bindings.append(bind(p))
actors=[]
for key in ['axe','caster','mounted','brute']:
 e=M['characters'][key]['states']['move'];p=ROOT/e['file'];assert sha(p)==e['sha256'];im=Image.open(p).convert('RGBA').crop((0,0,256,256));actors.append((key,im));bindings.append(bind(p))
def paste_actor(out,im,ground,pivot,scale):
 size=(round(im.width*scale),round(im.height*scale));im=im.resize(size,Image.Resampling.BILINEAR);xy=(round(ground[0]-pivot[0]*scale),round(ground[1]-pivot[1]*scale));out.alpha_composite(im,xy);return {'ground':ground,'pivot':pivot,'screenScale':scale,'topLeft':xy}
timeline=[];proof=[]
for state,fs in FRAMES.items():
 for n,f in enumerate(fs):
  im=background();d=ImageDraw.Draw(im);d.text((24,15),f'N54 boss {state}:{n} |384 native x1 x camera1.6875 | independent ART proof / NOT runtime capture',font=font,fill='#ebd3a3')
  # Preview-only black low-opacity footprint, not baked into any source actor.
  shadow=Image.new('RGBA',im.size);sd=ImageDraw.Draw(shadow);sd.ellipse((690,798,1140,868),fill=(0,0,0,51));im.alpha_composite(shadow)
  placement=paste_actor(im,f,[920,850],[192,352],1.6875);hp=paste_actor(im,heroim,[370,845],[128,192],.84375)
  minions=[]
  for j,(key,a) in enumerate(actors):minions.append({'id':key,**paste_actor(im,a,[1280+j*140,850],[128,224],.84375)})
  d=ImageDraw.Draw(im);d.text((250,930),'actual legend hero body150 x0.5 =126.5625 screenpx',font=small,fill='#dccbe6');d.text((700,930),'selected boss neutral reference331world =558.56 screenpx',font=small,fill='#dccbe6');proof.append(im.convert('RGB'));timeline.append({'state':state,'frame':n,'durationMs':160,'bossPlacement':placement,'heroPlacement':hp,'minions':minions})
proof[0].save(OUT/f'{PREFIX}-movement-game-scale.png');gp=OUT/f'{PREFIX}-movement-game-scale.gif';proof[0].save(gp,save_all=True,append_images=proof[1:],duration=160,loop=0,disposal=2,optimize=False)
native=[]
for state,fs in FRAMES.items():
 for f in fs:
  a=Image.new('RGB',(384,384),'#211b2c');a.paste(f,(0,0),f);native.append(a)
ng=OUT/f'{PREFIX}-movement-native.gif';native[0].save(ng,save_all=True,append_images=native[1:],duration=160,loop=0,disposal=2,optimize=False)
decoded=[]
for p in [gp,ng]:
 with Image.open(p) as g:
  frames=[]
  for i in range(g.n_frames):g.seek(i);frames.append({'index':i,'durationMs':g.info.get('duration'),'decodedRGBA_SHA256':rgba(g)})
  assert g.n_frames==8;decoded.append(dict(bind(p),size=list(g.size),frames=frames))
cmd=['npm.cmd','run','art','--','--out='+str(OWN/'scratch/pipeline')]+[str(ROOT/r['file']['path']) for r in records]
probe=subprocess.run(cmd,cwd=ROOT,capture_output=True,text=True,encoding='utf-8',errors='replace');pipeline={'command':cmd,'returnCode':probe.returncode,'stdout':probe.stdout,'stderr':probe.stderr,'status':'PASS' if probe.returncode==0 else 'PENDING upstream converter384; correct source size preserved, tools unchanged'}
dump(OWN/'pipeline-check.json',pipeline)
dump(OUT/f'{PREFIX}-movement.json',{'task':'N54-BOSS-PROD','status':'first8 source candidate; Head review pending','expectedFrames':40,'availableAuthoredFrames':8,'expectedSheets':10,'availableSheets':2,'cell':384,'drawScale':1,'groundOrigin':[192,352],'sharedPalette':bind(palpath),'visibleRGBUnion':len(allcolours),'alpha':[0,255],'rawProvenance':bind(OWN/'generation-movement.json'),'builder':bind(__file__),'rigSource':bind(OWN/'rig.py'),'records':records,'rigFeatureChecks':rigchecks,'proofBodyBindings':bindings,'grass':bind(grasspath),'timeline':timeline,'actualEncodedGIFs':decoded,'runtimeCapture':False,'codeIntegrated':False,'HeadAccepted':False,'rigStatus':'manual candidate measurements on actual384frames, logical apertures distinct from opaque lips; no old rig fallback','npm384':pipeline})
(OUT/f'{PREFIX}-movement.md').write_text('# Dragon production — first8 authored frames\n\nSOURCE candidate: hover4 + move4,2of10sheets /8of40bodyframes. Three-head selectedA identity. Not game capture or runtime integration evidence.\n\n- Native384square,draw1,logical ground[192,352],origin[0.5,11/12]. Fixed sampling0.6for half-resolution quadrant sources and0.3for full-resolution individual poses; no bbox-based scaling.\n- Move uses four individually authored registered keys after rejecting the first four-pose draft for torso pop/repeated contact. Original six generator outputs and literal prompts remain byte-exact. MoveY translations15.1/17.5/13.6/13 align measured planted-claw loweredges to352, with no anatomical stretching.\n- Shared boss64RGBpalette frozen for subsequent states. Alpha0/255 and2pxmargins. Red/blue fringe cleanup and counts recorded per frame; no body painting.\n- Head face boxes,3stable mouth IDs,logical apertures/alpha vs opaque lip measurements,feet(null when occluded),wings and tail points are provisional measured art contracts. No damage/cooldown/range assigned. Amber=logicalmouth,cyan=visiblefeature,purple=facebox,green=worldground in anchor overlay.\n- npm384 currently '+pipeline['status']+'. Actual log is in movementJSON and source pipeline-check.json. No tools change or downsizing workaround.\n\n[Native8](n54-boss-production-movement-native.png) · [NativeGIF](n54-boss-production-movement-native.gif) · [FHDproof](n54-boss-production-movement-game-scale.png) · [Actualencoded8-frameGIF](n54-boss-production-movement-game-scale.gif) · [Anchors](n54-boss-production-movement-anchors.png) · [Fullcontract/provenance](n54-boss-production-movement.json)\n',encoding='utf-8',newline='\n')
print(json.dumps({'candidateSheets':2,'authoredFrames':8,'RGB':len(allcolours),'native':'1536x828','FHDframes':8}))
