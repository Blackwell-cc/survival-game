"""Additional body-state technical packing; original movement8 outputs remain frozen."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib,math,subprocess,argparse
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[3];OUT=ROOT/'docs/art-previews';INS=OWN/'inspection'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def rel(p):return Path(p).relative_to(ROOT).as_posix()
def bind(p):return {'path':rel(p),'sha256':sha(p)}
def dump(p,x):Path(p).write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
def clean(im):
 a=np.array(im.convert('RGBA'));r,g,b,alpha=[a[:,:,i].astype(np.int16) for i in range(4)];bad=((r>190)&(g<65)&(b<85))|((b>220)&(r<30)&(g<30));v=alpha>=128
 counts={'alphaBelow128Cleared':int(((alpha>0)&(alpha<128)).sum()),'redBlueArtifactOpaqueCleared':int((bad&v).sum())};a[:,:,3]=np.where(v&~bad,255,0);black=(a[:,:,3]>0)&np.all(a[:,:,:3]==0,axis=2);a[black,:3]=[24,14,34];counts['pureBlackRemapped']=int(black.sum());a[a[:,:,3]==0]=0;return Image.fromarray(a),counts
ap=argparse.ArgumentParser();ap.add_argument('group');args=ap.parse_args();plan=json.loads((OWN/f'pack-{args.group}.json').read_text(encoding='utf-8'));prefix='n54-boss-production-'+args.group
gen=json.loads((OWN/'generation.json').read_text(encoding='utf-8'));G={e['key']:e for e in gen};palpath=OWN/'shared-palette.json';colours=json.loads(palpath.read_text(encoding='utf-8'))['RGB'];pal=Image.new('P',(1,1));pal.putpalette(sum(colours,[])+colours[-1]*(256-len(colours)));records=[];FRAMES={};union=set()
frozen={p.name:sha(p) for p in [INS/'boss_lair_dragon_hover_4f.png',INS/'boss_lair_dragon_move_4f.png']}
for state,spec in plan['states'].items():
 frames=[];rows=[]
 for n,cfg in enumerate(spec['poses']):
  key=cfg['key'];e=G[key];p=ROOT/e['rawPath'];assert sha(p)==e['rawSHA256']==e['originalSHA256'];raw=Image.open(p).convert('RGBA');cols,rs=cfg.get('grid',[1,1]);index=cfg.get('index',0);cw=raw.width//cols;ch=raw.height//rs;rect=[index%cols*cw,index//cols*ch,(index%cols+1)*cw,(index//cols+1)*ch];crop,counts=clean(raw.crop(rect));b=crop.getbbox();assert b
  assert b[0]>0 and b[1]>0 and b[2]<crop.width and b[3]<crop.height,(state,n,'generator source subject touches cell edge; targeted edit required',b)
  s=cfg['scale'];dx,dy=cfg['translation'];projected=[b[0]*s+dx,b[1]*s+dy,b[2]*s+dx,b[3]*s+dy];assert min(projected[:2])>=2 and max(projected[2:])<=382,(state,n,'fixed anatomy scale cannot fit; do not shrink',projected)
  inv=[1/s,0,-dx/s,0,1/s,-dy/s];f=crop.transform((384,384),Image.Transform.AFFINE,inv,resample=Image.Resampling.BICUBIC);alpha=f.getchannel('A').point(lambda v:255 if v>=128 else 0);f=f.convert('RGB').quantize(palette=pal,dither=Image.Dither.NONE).convert('RGBA');f.putalpha(alpha);a=np.array(f);a[a[:,:,3]==0]=0;f=Image.fromarray(a);bounds=f.getbbox();assert min(bounds[0],bounds[1],384-bounds[2],384-bounds[3])>=2;assert set(f.getchannel('A').get_flattened_data())=={0,255}
  union.update(v[:3] for v in f.get_flattened_data() if v[3]);frames.append(f);f.save(INS/f'{state}-{n}.png');rows.append({'index':n,'phase':spec['phases'][n],'sourceKey':key,'raw':bind(p),'rawCrop':rect,'rawBoundsAfterCleanup':b,'rawToNativeScale':s,'translation':[dx,dy],'inverseAffine':inv,'bounds':bounds,'RGBA_SHA256':rgba(f),'cleanupCounts':counts,'groundOrigin':[192,352]})
 assert len({r['RGBA_SHA256'] for r in rows})==len(rows);sheet=Image.new('RGBA',(384*len(frames),384));[sheet.paste(f,(n*384,0)) for n,f in enumerate(frames)];p=INS/f'boss_lair_dragon_{state}_{len(frames)}f.png';sheet.save(p);FRAMES[state]=frames;records.append({'state':state,'file':bind(p),'cell':384,'frameCount':len(frames),'drawScale':1,'groundOrigin':[192,352],'origin':[.5,11/12],'frames':rows,'artEventProposals':spec['events']})
assert union<=set(map(tuple,colours)) and (0,0,0) not in union
font=ImageFont.load_default(size=16);small=ImageFont.load_default(size=12);width=max(4,max(map(len,FRAMES.values())))*384;atlas=Image.new('RGB',(width,len(FRAMES)*414),'#211b2c');d=ImageDraw.Draw(atlas)
for row,(state,fs) in enumerate(FRAMES.items()):
 for n,f in enumerate(fs):x=n*384;y=row*414;d.text((x+7,y+7),f'{state}:{n} / native384 / source candidate',font=small,fill='#e8cda5');atlas.paste(f,(x,y+30),f)
atlas.save(OUT/f'{prefix}-native.png')
rigpath=OWN/f'rig-{args.group}.json';rigsummary=[]
if rigpath.exists():
 rigdata=json.loads(rigpath.read_text(encoding='utf-8'));overlay=atlas.copy();od=ImageDraw.Draw(overlay)
 for row,rec in enumerate(records):
  state=rec['state']
  for m in rec['frames']:
   n=m['index'];im=FRAMES[state][n];a=im.getchannel('A');r=rigdata[state][n];points=[]
   def point(p,role):
    if p is None:return {'point':None,'visibility':'occluded','reason':r.get('occlusionReasons',{}).get(role,'Feature occluded by body/wing in this authored pose; no guessed opaque point')}
    cand=[(x,y) for y in range(max(0,p[1]-3),min(384,p[1]+4)) for x in range(max(0,p[0]-3),min(384,p[0]+4)) if a.getpixel((x,y))==255];assert cand,(state,n,role,p,'manual measurement needs correction');q=min(cand,key=lambda q:math.dist(q,p));points.append((q,'#6ed4ed'));return {'point':q,'visibility':'visible','alpha':255,'manualProposal':p,'snapDelta':[q[0]-p[0],q[1]-p[1]],'maxSnapRadius':3}
   heads=[]
   for j,h in enumerate(r['mouths']):
    aperture=h['aperture'];forward=h['forward'];angle=math.degrees(math.atan2(forward[0]-aperture[0],-(forward[1]-aperture[1])))%360
    heads.append({'id':['upper','nearLower','farLower'][j],'logicalAperture':{'point':aperture,'alphaAtPoint':a.getpixel(tuple(aperture)),'opaqueClaim':False},'opaqueLip':point(h['lip'],'mouthLip'+str(j)),'opaqueNose':point(h['nose'],'mouthNose'+str(j)),'forwardPoint':forward,'forwardPointIsLogicalDirectionNotHitbox':True,'angleDegreesCW0Up':angle,'faceBox':h['faceBox']});points.append((aperture,'#ffc65b'));od.line((n*384+aperture[0],row*414+30+aperture[1],n*384+forward[0],row*414+30+forward[1]),fill='#ffc65b')
   m['rig']={'mouths':heads,'feet':{k:point(p,k) for k,p in r['feet'].items()},'wings':{k:{f:point(p,k+f) for f,p in wing.items()} for k,wing in r['wings'].items()},'tail':{k:point(p,'tail'+k) for k,p in r['tail'].items()},'activeClaw':point(r.get('activeClaw'),'activeClaw') if 'activeClaw' in r else None,'groundOrigin':[192,352],'bodyBounds':m['bounds'],'boundsNotCollider':True,'angleConvention':'0 up,90 right clockwise; Y down','mirrorPixelPoint':'[383-x,y]','mirrorContinuousPoint':'[384-x,y]','mirrorBox':'[384-x1,y0,384-x0,y1]','mirrorAngle':'(360-angle)%360','stableAnatomicalIDsPreserved':True,'measurementStatus':'manual actual384 candidate features with narrow3px documented opaque snap; Head pending'}
   for p,c in points:x=n*384+p[0];y=row*414+30+p[1];od.line((x-3,y,x+3,y),fill=c);od.line((x,y-3,x,y+3),fill=c)
   rigsummary.append({'state':state,'index':n,'mouths':3,'measuredFeatures':len(points)})
 overlay.save(OUT/f'{prefix}-anchors.png')
grasspath=ROOT/'art/incoming/tile_town_grass_a.png';grass=Image.open(grasspath).convert('RGBA').resize((108,108),Image.Resampling.BILINEAR)
def bg():
 im=Image.new('RGBA',(1920,1080),'#211b2c')
 for y in range(0,1080,108):
  for x in range(0,1920,108):im.alpha_composite(grass,(x,y))
 im.alpha_composite(Image.new('RGBA',im.size,(9,7,18,95)));return im
R=json.loads((OUT/'n54-legend-runtime.json').read_text(encoding='utf-8'));M=json.loads((OUT/'n54-minions-runtime.json').read_text(encoding='utf-8'));bindings=[]
he=R['classes']['warrior']['states']['idle'];p=ROOT/he['file'];assert sha(p)==he['sha256'];hero=Image.open(p).convert('RGBA').crop((0,0,256,256));bindings.append(bind(p));minions=[]
for key in ['axe','caster','mounted','brute']:
 e=M['characters'][key]['states']['move'];p=ROOT/e['file'];assert sha(p)==e['sha256'];minions.append(Image.open(p).convert('RGBA').crop((0,0,256,256)));bindings.append(bind(p))
def actor(im,f,g,pivot,scale):
 f=f.resize((round(f.width*scale),round(f.height*scale)),Image.Resampling.BILINEAR);xy=[round(g[0]-pivot[0]*scale),round(g[1]-pivot[1]*scale)];im.alpha_composite(f,xy);return {'ground':g,'pivot':pivot,'screenScale':scale,'topLeft':xy}
proof=[];native=[];timeline=[]
for rec in records:
 for n,f in enumerate(FRAMES[rec['state']]):
  im=bg();d=ImageDraw.Draw(im);d.text((20,14),f'N54 {rec["state"]}:{n} / BODY ONLY / independent ART proof, not runtime capture / hero126.56px',font=font,fill='#e8cda5');sh=Image.new('RGBA',im.size);ImageDraw.Draw(sh).ellipse((690,800,1140,865),fill=(0,0,0,51));im.alpha_composite(sh);bp=actor(im,f,[920,850],[192,352],1.6875);hp=actor(im,hero,[370,845],[128,192],.84375)
  for j,mi in enumerate(minions):actor(im,mi,[1280+j*140,850],[128,224],.84375)
  proof.append(im.convert('RGB'));ni=Image.new('RGB',(384,384),'#211b2c');ni.paste(f,(0,0),f);native.append(ni);timeline.append({'state':rec['state'],'frame':n,'phase':rec['frames'][n]['phase'],'durationMs':160,'bossPlacement':bp,'heroPlacement':hp})
proof[0].save(OUT/f'{prefix}-game-scale.png');decoded=[]
for name,frames in [('game-scale',proof),('native',native)]:
 p=OUT/f'{prefix}-{name}.gif';frames[0].save(p,save_all=True,append_images=frames[1:],duration=160,loop=0,disposal=2,optimize=False)
 with Image.open(p) as g:
  entries=[]
  for n in range(g.n_frames):g.seek(n);entries.append({'index':n,'durationMs':g.info.get('duration'),'RGBA_SHA256':rgba(g)})
  assert len(entries)==len(timeline);decoded.append(dict(bind(p),size=list(g.size),frames=entries))
cmd=['npm.cmd','run','art','--','--out='+str(OWN/f'scratch/{args.group}')]+[str(ROOT/r['file']['path']) for r in records];pr=subprocess.run(cmd,cwd=ROOT,capture_output=True,text=True,encoding='utf-8',errors='replace');pipeline={'command':cmd,'returnCode':pr.returncode,'stdout':pr.stdout,'stderr':pr.stderr,'status':'PASS' if pr.returncode==0 else 'PENDING upstream384 converter; source size not changed'}
assert all(sha(INS/key)==value for key,value in frozen.items()),'Frozen first8 movement bytes changed'
used={cfg['key'] for state in plan['states'].values() for cfg in state['poses']};snapshot=OWN/f'generation-{args.group}.json';dump(snapshot,[e for e in gen if e['key'] in used or any(e['key'].startswith(key.replace('_charge','')) for key in plan['states'])])
report={'task':'N54-BOSS-PROD','group':args.group,'status':'SOURCE candidate, Head review pending','cell':384,'drawScale':1,'groundOrigin':[192,352],'origin':[.5,11/12],'bodyFramesThisBatch':len(timeline),'sharedPalette':bind(palpath),'visibleRGB':len(union),'binaryAlpha':True,'margin2':True,'records':records,'rigStatus':'actual manual measurements' if rigsummary else 'PENDING manual measurement, no placeholder anchors exported','rigSummary':rigsummary,'rigSource':bind(rigpath) if rigsummary else None,'generation':bind(snapshot),'plan':bind(OWN/f'pack-{args.group}.json'),'packer':bind(__file__),'bodyProofBindings':bindings,'grass':bind(grasspath),'timeline':timeline,'actualEncodedGIFs':decoded,'pipeline':pipeline,'frozenMovement8PNG':frozen,'HeadAccepted':False,'canonicalIncomingWritten':0,'runtimeCapture':False,'CodeIntegrated':False}
dump(OUT/f'{prefix}.json',report);(OUT/f'{prefix}.md').write_text(f'# Dragon {args.group} source\n\n{len(records)}body sheets /{len(timeline)}authored frames, selected3-headA. Native384/draw1/ground192352; fixed anatomy sampling.64sharedbossRGB/binaryalpha/margins2. No externalfire/VFX baked in.\n\n[Native]({prefix}-native.png) · [ActualnativeGIF]({prefix}-native.gif) · [FHD]({prefix}-game-scale.png) · [ActualFHDGIF]({prefix}-game-scale.gif) · [Contract/actualframeSHA/provenance]({prefix}.json)\n\nArt candidates only, not runtime capture/activation or balance assignment. Rig: {report["rigStatus"]}. npm384: {pipeline["status"]}. First8movement sheet bytes unchanged.\n',encoding='utf-8',newline='\n');print(json.dumps({'group':args.group,'frames':len(timeline),'RGB':len(union),'rig':report['rigStatus'],'pipeline':pipeline['status']}))
