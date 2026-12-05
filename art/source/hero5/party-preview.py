"""HERO5 party compositor. Reads canonical artwork only; never generates poses.

py -3.11 art/source/hero5/party-preview.py --source-root D:/UPCLASS-SUPPORT --partial
py -3.11 art/source/hero5/party-preview.py --source-root D:/UPCLASS-SUPPORT --final
--final refuses missing/old/incorrect/hash-unbound or unreviewed artwork before writing.
The source repository is READ ONLY. Only party-prefixed preview outputs are written.
"""
from __future__ import annotations
import argparse,hashlib,io,json,math,subprocess,sys
from datetime import datetime,timezone,timedelta
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter,ImageFont

ROOT=Path(__file__).resolve().parents[3]
CLASSES=['warrior','archer','assassin','cleric','mage']
STATES={'idle':(4,6),'run':(8,12),'attack':(6,15),'cast':(6,15),'hurt':(2,10),'death':(6,10)}
SCREEN=(1920,1080);CELL=192;WORLD_SCALE=1.6875;DRAW_SCALE=.5;HD_SCALE=.84375
DETAIL_SIZE=(1920,460);DETAIL_TOP=44;DETAIL_BG=(39,43,64,255)
POSITIONS={cl:(440+260*i,700) for i,cl in enumerate(CLASSES)}
SHA=lambda b:hashlib.sha256(b).hexdigest()
def read_json(path):return json.loads(path.read_text(encoding='utf-8-sig'))
def digest(path):return SHA(path.read_bytes())
def source_records(doc):
 if isinstance(doc.get('states'),dict):return doc['states']
 return {s['state']:s for s in doc.get('sheets',[])}
def opaque_colours(im):return {p[:3] for p in im.get_flattened_data() if p[3]}
def audit(source:Path,final:bool):
 planfile=source/'art/source/hero5/plan.json';baselinefile=source/'art/source/hero5/original-baseline.json'
 plan=read_json(planfile);baseline=read_json(baselinefile)
 old={Path(x['file']).name:x['sha256'] for x in baseline['files']}
 expected={(x['classId'],x['state']):x for x in plan['assets']}
 required={(cl,st) for cl in CLASSES for st in [*STATES,'showcase']}
 errors=[];records=[];loaded={};snapshots={planfile:digest(planfile),baselinefile:digest(baselinefile)}
 if set(expected)!=required or plan.get('plannedCount')!=35:errors.append('PLAN_MUST_DECLARE_EXACT_35_MODERN_HERO5_ASSETS')
 if plan['pixelRules']['cell']!=192 or plan['pixelRules']['groundPivot']!=[96,168]:errors.append('PLAN_CELL_OR_PIVOT_MISMATCH')
 if plan['display']['artToScreenScale']!=HD_SCALE:errors.append('PLAN_DISPLAY_SCALE_MISMATCH')
 reviewfile=source/'docs/art-previews/hero5-visual-review.json'
 review=read_json(reviewfile) if reviewfile.exists() else {};approved={Path(x['file']).name:x for x in review.get('assets',[])}
 if reviewfile.exists():snapshots[reviewfile]=digest(reviewfile)
 for cl in CLASSES:
  meta_path=source/f'docs/art-previews/hero5-{cl}.json'
  try:metadata=read_json(meta_path);metas=source_records(metadata);snapshots[meta_path]=digest(meta_path)
  except (FileNotFoundError,ValueError) as e:metas={};errors.append(f'{cl}:MISSING_OR_INVALID_METADATA')
  class_colours=set()
  for st in [*STATES,'showcase']:
   spec=expected.get((cl,st));name=spec['file'] if spec else f'hero_{cl}_default_{st}.png';path=source/'art/incoming'/name
   r={'classId':cl,'state':st,'file':'art/incoming/'+name,'errors':[]};records.append(r)
   if not path.exists():r['errors'].append('MISSING');continue
   data=path.read_bytes();r['sha256']=SHA(data);snapshots[path]=r['sha256'];meta=metas.get(st,{})
   if old.get(name)==r['sha256']:r['errors'].append('UNCHANGED_PRE_HERO5_IDENTITY')
   if Path(meta.get('file','')).name!=name or meta.get('sha256')!=r['sha256']:r['errors'].append('METADATA_HASH_MISMATCH_OR_MISSING')
   im=Image.open(io.BytesIO(data)).convert('RGBA');r['dimensions']=list(im.size)
   if not spec or list(im.size)!=spec['output']:r['errors'].append('WRONG_DIMENSIONS');continue
   alpha=set(im.getchannel('A').get_flattened_data())
   if not alpha<={0,255}:r['errors'].append('NON_BINARY_SOURCE_ALPHA')
   if st=='showcase':
    native=im.resize((192,192),Image.Resampling.NEAREST)
    expanded=native.resize(im.size,Image.Resampling.NEAREST)
    if any(a!=b and (a[3] or b[3]) for a,b in zip(im.get_flattened_data(),expanded.get_flattened_data())):r['errors'].append('SHOWCASE_NOT_EXACT_5X')
    frames=[native]
   else:frames=[im.crop((i*192,0,(i+1)*192,192)) for i in range(STATES[st][0])]
   class_colours.update(opaque_colours(im));rig=meta.get('frames',[])
   if len(rig)!=len(frames):r['errors'].append('FRAME_RIG_COUNT')
   frame_rows=[];unique=[]
   for i,f in enumerate(frames):
    box=f.getchannel('A').getbbox();m=rig[i] if i<len(rig) else {};gp=[96,185] if st=='showcase' else [96,168]
    if not box or box[0]<2 or box[1]<2 or box[2]>190 or box[3]>190:r['errors'].append(f'FRAME_{i}_EMPTY_OR_CLIPPED')
    if list(box or [])!=m.get('bodyBounds'):r['errors'].append(f'FRAME_{i}_BOUNDS_MISMATCH')
    if m.get('groundPivot')!=gp:r['errors'].append(f'FRAME_{i}_PIVOT_MISMATCH')
    pix=SHA(f.tobytes());unique.append(pix)
    frame_rows.append({'index':i,'rgbaSha256':pix,'nativeBounds':list(box) if box else None,'groundPivot':gp,'durationMs':m.get('durationMs',0),'headBoxIncludingHat':m.get('headBoxIncludingBrim') or m.get('headBoxIncludingHat') or m.get('headBoxBrim'),'brim':m.get('brim',m.get('brimY'))})
   if len(set(unique))!=len(unique):r['errors'].append('DUPLICATE_POSES')
   v=approved.get(name,{})
   r['visualReviewHashBound']=v.get('sha256')==r['sha256'] and v.get('identityPass') is True and v.get('motionPass') is True
   if final and not r['visualReviewHashBound']:r['errors'].append('FINAL_VISUAL_REVIEW_HASH_NOT_BOUND')
   r['frames']=frame_rows;r['opaqueColours']=len(opaque_colours(im));r['metadata']=meta_path.relative_to(source).as_posix();r['metadataSha256']=snapshots.get(meta_path)
   r['valid']=not r['errors']
   if r['valid']:loaded[(cl,st)]={'frames':frames,'record':r,'rig':rig}
  if len(class_colours)>64:errors.append(f'{cl}:SHARED_PALETTE_EXCEEDS_64:{len(class_colours)}')
  for r in records:
   if r['classId']==cl:r['sharedClassOpaqueColours']=len(class_colours)
 for r in records:
  errors.extend(f"{r['classId']}/{r['state']}:{e}" for e in r['errors'])
 # A real selected N49 material, never a painted concept, runtime screenshot or placeholder.
 registry_path=source/'art/selected-assets.json';registry=read_json(registry_path);snapshots[registry_path]=digest(registry_path)
 entry=next((x for x in registry['assets'] if x['file']=='art/incoming/tile_town_grass_a.png'),None)
 grass_path=source/'art/incoming/tile_town_grass_a.png'
 ground={'file':'art/incoming/tile_town_grass_a.png','sha256':digest(grass_path),'nativeGrid':[128,128],'worldTile':[64,64],'screenTile':[108,108]}
 if not entry or entry.get('sha256')!=ground['sha256'] or entry.get('nativeGrid')!=[128,128]:errors.append('GROUND_REGISTRY_HASH_OR_GRID_MISMATCH')
 snapshots[grass_path]=ground['sha256'];grass=Image.open(grass_path).convert('RGBA');native=grass.resize((128,128),Image.Resampling.NEAREST)
 if grass.size!=(512,512) or native.resize(grass.size,Image.Resampling.NEAREST).tobytes()!=grass.tobytes():errors.append('GROUND_NOT_EXACT_4X_CANONICAL')
 if set(native.getchannel('A').get_flattened_data())!={255}:errors.append('GROUND_NOT_OPAQUE')
 return {'plan':plan,'records':records,'loaded':loaded,'errors':errors,'snapshots':snapshots,'ground':ground,'grass':native,'source':source}

def background(grass):
 tile=grass.resize((108,108),Image.Resampling.LANCZOS);bg=Image.new('RGBA',SCREEN)
 for y in range(0,1080,108):
  for x in range(0,1920,108):bg.paste(tile,(x,y))
 return bg
def sprite_frame(frame,gp,position):
 im=frame.resize((162,162),Image.Resampling.LANCZOS)
 xy=(round(position[0]-gp[0]*HD_SCALE),round(position[1]-gp[1]*HD_SCALE))
 b=im.getchannel('A').point(lambda a:255 if a>=128 else 0).getbbox()
 return im,xy,[b[0]+xy[0],b[1]+xy[1],b[2]+xy[0],b[3]+xy[1]]
def scene(data,bg,state,index):
 im=bg.copy();shadows=Image.new('RGBA',SCREEN);draw=ImageDraw.Draw(shadows);bodies=[];placements=[]
 for cl in CLASSES:
  item=data['loaded'].get((cl,state))
  if not item:continue
  frame=item['frames'][index];gp=item['record']['frames'][index]['groundPivot'];pos=POSITIONS[cl]
  sprite,xy,b=sprite_frame(frame,gp,pos);bodies.append((sprite,xy));placements.append({'classId':cl,'sourceFrame':index,'position':list(pos),'groundWorld':[v/WORLD_SCALE for v in pos],'pasteTopLeft':list(xy),'groundPivot':gp,'screenBodyBoundsAlpha128':b})
  width=56 if state!='death' or index<3 else max(56,round((b[2]-b[0])*.7))
  centre_x=pos[0] if state!='death' or index<3 else round((b[0]+b[2])/2)
  draw.ellipse((centre_x-width//2,pos[1]-5,centre_x+width//2,pos[1]+6),fill=(0,0,0,51))
 im=Image.alpha_composite(im,shadows.filter(ImageFilter.GaussianBlur(1.2)))
 for sprite,xy in bodies:im.alpha_composite(sprite,xy)
 assert im.getchannel('A').getextrema()==(255,255)
 return im,placements
def contact_sheet(data):
 # Each class band is 3 native rows x11 cells:32 animation poses +1 showcase.
 sheet=Image.new('RGBA',(11*192,15*192),(39,56,58,255));mapping=[]
 for ci,cl in enumerate(CLASSES):
  j=0
  for st in [*STATES,'showcase']:
   count=1 if st=='showcase' else STATES[st][0];item=data['loaded'].get((cl,st))
   for i in range(count):
    x=(j%11)*192;y=(ci*3+j//11)*192
    if item:sheet.alpha_composite(item['frames'][i],(x,y))
    mapping.append({'classId':cl,'state':st,'index':i,'box':[x,y,x+192,y+192],'rendered':bool(item)});j+=1
 return sheet,mapping
def detail_scene(data,state,index):
 # Presentation labels only: Pillow's bundled font, no downloaded/external font file.
 im=Image.new('RGBA',DETAIL_SIZE,DETAIL_BG);d=ImageDraw.Draw(im);font=ImageFont.load_default(size=18)
 for ci,cl in enumerate(CLASSES):
  x=ci*384
  if ci%2:d.rectangle((x,0,x+383,459),fill=(43,47,68,255))
  label=cl.upper();w=d.textbbox((0,0),label,font=font)[2];d.text((x+(384-w)//2,12),label,font=font,fill=(239,226,196,255))
  item=data['loaded'].get((cl,state))
  if item:im.alpha_composite(item['frames'][index].resize((384,384),Image.Resampling.NEAREST),(x,DETAIL_TOP))
  if ci:d.line((x,0,x,459),fill=(65,70,92,255))
 d.text((20,435),f'DETAIL x2 - NOT ACTUAL GAME SIZE   |   {state.upper()} {index+1}/{STATES[state][0]}',font=font,fill=(190,205,228,255))
 assert im.getchannel('A').getextrema()==(255,255)
 return im
def timeline(data):
 events=[];time=0.;deadline=0
 for st,(n,fps) in STATES.items():
  for cycle in range(2 if st in ['idle','run'] else 1):
   for i in range(n):
    time+=1000/fps;new=round(time/10)*10;events.append({'state':st,'cycle':cycle,'sourceFrame':i,'timeStartMs':deadline,'durationMs':new-deadline});deadline=new
  hold=1200 if st=='death' else 250 if st in ['attack','cast','hurt'] else 0
  if hold:events.append({'state':st,'sourceFrame':n-1,'cycle':0,'timeStartMs':deadline,'durationMs':hold,'holdLast':True});time+=hold;deadline+=hold
 return events
def gif_palette(data,detail=False):
 # One global display palette prevents per-frame palette flicker; canonical PNGs remain unchanged.
 pixels=list(detail_scene(data,'idle',0).convert('RGB').get_flattened_data()) if detail else list(data['grass'].convert('RGB').get_flattened_data())
 for item in data['loaded'].values():
  for frame in item['frames']:
   f=frame if detail else frame.resize((162,162),Image.Resampling.LANCZOS);bg=Image.new('RGB',f.size,DETAIL_BG[:3] if detail else (136,150,90));bg.paste(f,mask=f.getchannel('A'));pixels.extend(bg.get_flattened_data())
 w=1024;training=Image.new('RGB',(w,math.ceil(len(pixels)/w)));training.putdata(pixels)
 return training.quantize(colors=256,method=Image.Quantize.MEDIANCUT)
def render(data,final):
 out=ROOT/'docs/art-previews';out.mkdir(parents=True,exist_ok=True);prefix='hero5-party-'
 bg=background(data['grass']);still,still_places=scene(data,bg,'idle',0);atlas,atlasmap=contact_sheet(data)
 events=timeline(data);palette=gif_palette(data);detailpalette=gif_palette(data,detail=True);images=[];detailimages=[]
 for e in events:
  frame,places=scene(data,bg,e['state'],e['sourceFrame']);e['placements']=places
  images.append(frame.convert('RGB').quantize(palette=palette,dither=Image.Dither.NONE))
  detailimages.append(detail_scene(data,e['state'],e['sourceFrame']).convert('RGB').quantize(palette=detailpalette,dither=Image.Dither.NONE))
 # Abort a concurrent source update before replacing any output.
 changed=[str(p.relative_to(data['source'])) for p,h in data['snapshots'].items() if not p.exists() or digest(p)!=h]
 if changed:raise ValueError('SOURCE_CHANGED_DURING_COMPOSITION:'+','.join(changed))
 png=out/(prefix+'animations.png');gif=out/(prefix+'animations.gif');atlasfile=out/(prefix+'all-frames.png');detailpng=out/(prefix+'detail.png');detailgif=out/(prefix+'detail.gif')
 still.save(str(png)+'.tmp',format='PNG');atlas.save(str(atlasfile)+'.tmp',format='PNG')
 images[0].save(str(gif)+'.tmp',format='GIF',save_all=True,append_images=images[1:],duration=[e['durationMs'] for e in events],loop=0,disposal=1,optimize=False)
 detail_scene(data,'idle',0).save(str(detailpng)+'.tmp',format='PNG')
 detailimages[0].save(str(detailgif)+'.tmp',format='GIF',save_all=True,append_images=detailimages[1:],duration=[e['durationMs'] for e in events],loop=0,disposal=1,optimize=False)
 encoded=Image.open(str(gif)+'.tmp');actual=[]
 for i in range(encoded.n_frames):encoded.seek(i);actual.append(encoded.info.get('duration',0))
 encoded.close()  # Windows requires the GIF handle closed before atomic replacement.
 if sum(actual)!=sum(e['durationMs'] for e in events):raise ValueError('GIF_ENCODED_TIMING_CHANGED')
 with Image.open(str(detailgif)+'.tmp') as encoded_detail:
  detaildur=[]
  for i in range(encoded_detail.n_frames):encoded_detail.seek(i);detaildur.append(encoded_detail.info.get('duration',0))
 if detaildur!=actual:raise ValueError('DETAIL_GIF_TIMELINE_DIFFERS_FROM_FHD')
 try:head=subprocess.check_output(['git','-C',str(data['source']),'rev-parse','HEAD'],text=True,stderr=subprocess.DEVNULL).strip()
 except subprocess.SubprocessError:head=None
 report={'schemaVersion':1,'task':'HERO5 final party compositor','status':'final' if final else 'partial','final':final,'sourceRoot':str(data['source']),'sourceGitHead':head,'recordedAtBangkok':datetime.now(timezone(timedelta(hours=7))).isoformat(),'targetCanonicalPngs':35,'validCanonicalPngs':len(data['loaded']),'targetAnimationPoses':160,'validAnimationPoses':sum(len(v['frames']) for (cl,st),v in data['loaded'].items() if st!='showcase'),'missingOrInvalid':data['errors'],'sourceSnapshots':[{'file':p.relative_to(data['source']).as_posix(),'sha256':h} for p,h in data['snapshots'].items()],'inputs':data['records'],'ground':data['ground'],'display':{'screen':list(SCREEN),'nativeCell':192,'worldCameraHeight':640,'worldScale':WORLD_SCALE,'artDrawScale':DRAW_SCALE,'artToScreenScale':HD_SCALE,'renderedCell':[162,162],'neutralBodyNativeTarget':150,'neutralBodyScreenTarget':126.5625,'bodySampling':'Lanczos smooth alpha during display only; delivered source binary alpha remains untouched','shadow':{'colour':[0,0,0],'maxOpacity':.2,'layer':'separate flattened-ground ellipse behind body, never extracted from black costume pixels'},'outputAlpha':255},'static':{'state':'idle','frame':0,'placements':still_places},'presentation':{'notRuntimeCapture':True,'states':{st:{'frames':n,'fps':fps} for st,(n,fps) in STATES.items()},'timeline':events,'gifPalette':'one fixed256-colour presentation palette; PNG/contactsheet retain true source colours','encodedFrameCount':len(actual),'encodedDurationsMs':actual,'totalDurationMs':sum(actual),'deathHoldsLast':True},'nativeAtlas':{'dimensions':list(atlas.size),'nativeCell':192,'columns':11,'rowsPerClass':3,'order':CLASSES,'cells':atlasmap},'outputFiles':[]}
 report['compositorSha256']=digest(Path(__file__))
 report['detailPreview']={'dimensions':list(DETAIL_SIZE),'nativeCell':192,'integerScale':2,'renderedCell':[384,384],'cellTop':DETAIL_TOP,'neutralBodyHeight':300,'sampling':'exact nearest-neighbour x2','actualGameSize':False,'background':list(DETAIL_BG),'labels':'small class/phase labels using Pillow bundled default font','encodedFrameCount':len(detaildur),'encodedDurationsMs':detaildur,'usesSameTimelineAsFhd':True,'gifPalette':'separate fixed256-colour display palette; detail PNG preserves exact opaque source pixels'}
 prior=out/(prefix+'animations.json')
 if prior.exists():
  guards=read_json(prior).get('guardVerification',{})
  if guards.get('scriptSha256')==report['compositorSha256']:report['guardVerification']=guards
 for p in [png,gif,atlasfile,detailpng,detailgif]:Path(str(p)+'.tmp').replace(p);report['outputFiles'].append({'file':p.relative_to(ROOT).as_posix(),'sha256':digest(p)})
 (out/(prefix+'animations.json')).write_text(json.dumps(report,indent=2)+'\n',encoding='utf8',newline='\n')
 md=f'''# HERO5 party animation proof

Status: **{'FINAL' if final else 'PARTIAL — not a complete delivery'}**. Actual canonical PNGs{len(data['loaded'])}/35; animation poses{report['validAnimationPoses']}/160. No old N51 art, reference painting, legacy showcase, missing-art substitute, UI or runtime screenshot is rendered.

The Full HD still/GIF show Warrior, Archer, Assassin, Cleric and Mage left to right, on the actual selected N49 town grass. Native192 cells draw at0.5 world scale, camera1.6875, hence162px screen cells and about126.56px neutral bodies. Black ground shadows are separate opacity0.2 layers; output is opaque. GIF uses one shared256-colour display palette; source PNGs are unchanged.

The additional `hero5-party-detail.png/.gif` are explicitly **detail x2**, not actual game size:192-native cells enlarge by exact nearest-neighbour2x to384px, making neutral bodies300px tall. The1920x460 dark-indigo strip has five columns, small class/phase labels and the identical44-frame six-state timeline. It is for inspecting texture and animation in chat. The FHD game-scale proof stays at127px body height.

GIF sequence: idle(two loops), run(two loops), attack, cast, hurt, death with1.2-second last-frame hold. Timing uses cumulative10ms rounding to preserve the intended6/12/15/15/10/10fps cadence. JSON records every source frame, placement, duration, hash, metadata binding and input snapshot.

Native atlas: five class bands in the same order, each3rows x11cells. Read each band left-to-right: idle4, run8, attack6, cast6, hurt2, death6, showcase1. Each cell is original192px; showcases are reduced by their exact integer5 scale. It contains all160 animation poses and five showcases only when FINAL.

Run from this clone: `py -3.11 art/source/hero5/party-preview.py --source-root D:/UPCLASS-SUPPORT --final`. `--final --audit-only` performs the strict audit without writing. Default/`--partial` is explicit partial mode. Final refuses missing files, hash/rig mismatch, old identities, incorrect pixels/grids/palettes and missing hash-bound deputy visual reviews. The source repository is read-only; only party-prefixed previews are written here.

This is a composition proof, not gameplay capture, integration verification or playtest.
'''
 if data['errors']:md+='\nPending inputs:\n\n'+'\n'.join('- '+e for e in data['errors'])+'\n'
 (out/(prefix+'animations.md')).write_text(md,encoding='utf8',newline='\n')
 return {'status':report['status'],'canonical':len(data['loaded']),'poses':report['validAnimationPoses'],'gifFrames':len(actual),'durationMs':sum(actual),'files':[p['file'] for p in report['outputFiles']]}
def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--source-root',type=Path,default=Path('D:/UPCLASS-SUPPORT'));mode=p.add_mutually_exclusive_group();mode.add_argument('--final',action='store_true');mode.add_argument('--partial',action='store_true');p.add_argument('--audit-only',action='store_true');a=p.parse_args()
 data=audit(a.source_root.resolve(),a.final)
 if a.audit_only or (a.final and (data['errors'] or len(data['loaded'])!=35)):
  print(json.dumps({'status':'rejected' if data['errors'] else 'ready','finalRequested':a.final,'validCanonicalPngs':len(data['loaded']),'target':35,'errors':data['errors']}));return 2 if data['errors'] else 0
 print(json.dumps(render(data,a.final)));return 0
if __name__=='__main__':raise SystemExit(main())
