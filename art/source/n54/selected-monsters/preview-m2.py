"""Inspect finalized minion body + authored FX, including mirrored attachments; not gameplay."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageSequence
import argparse,json,hashlib,functools,subprocess
R=Path(__file__).resolve().parents[4];O=R/'docs/art-previews'
ap=argparse.ArgumentParser();ap.add_argument('--batch',choices=['M1','M2'],default='M2');args=ap.parse_args();prefix=f'n54-minions-batch{args.batch}';S=R/'scratch'/prefix;S.mkdir(parents=True,exist_ok=True);B={}
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def bind(p,role):
 q=R/p;b=q.read_bytes();policy='sha256-bytes'
 if q.suffix in ['.json','.py']:b=b.decode('utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode('utf8');policy='sha256-utf8-lf'
 B[p]={'file':p,'sha256':hashlib.sha256(b).hexdigest(),'hashPolicy':policy,'role':role};return q
def read(p,role):return json.loads(bind(p,role).read_text(encoding='utf-8-sig'))
def pic(p,role):return Image.open(bind(p,role)).convert('RGBA')
M=read(f'docs/art-previews/{prefix}.json','finalized canonical batch and measured actual anchors');RT=read('docs/art-previews/hero5-runtime-v2.json','actual unchanged player scale')
BODY={};FX={};GROUND=[256,400];C=512;HD=.84375;ATTACH={}
for role,d in M['characters'].items():
 for state,s in d['states'].items():
  im=pic(s['file'],'selected canonical '+role+' '+state);assert sha(R/s['file'])==s['sha256'];BODY[role,state]=[im.crop((i*256,0,(i+1)*256,256)) for i in range(s['frameCount'])]
for key,e in M['effects'].items():
 im=pic(e['file'],'selected canonical '+key);assert sha(R/e['file'])==e['sha256'];c=e['cell'];FX[key]=[im.crop((i*c,0,(i+1)*c,c)) for i in range(4)]
def place(canvas,im,point,origin):
 pos=[round(point[j]-origin[j]) for j in [0,1]];b=im.getbbox();assert b and pos[0]+b[0]>=0 and pos[1]+b[1]>=0 and pos[0]+b[2]<=C and pos[1]+b[3]<=C,('clipped composite',pos,b);canvas.alpha_composite(im,tuple(pos))
@functools.lru_cache(None)
def composite(role,state,bi,fi,eventPhase=None):
 im=Image.new('RGBA',(C,C));frame=M['characters'][role]['states'][state]['frames'][bi];layers=[]
 for key,e in M['effects'].items():
  if not key.startswith(role+'-'):continue
  mode=e['attachmentMode'];anchor=None;ep=fi;offset=[0,0]
  if mode=='local':anchor=frame['anchors'][e['targetBodyAnchor']]
  elif state=='attack' and eventPhase is not None and bi>=2:
   ep=eventPhase;release=M['characters'][role]['states']['attack']['frames'][2];anchor=release['anchors'][e['targetBodyAnchor']]
   if mode=='projectile':
    tail=e['measuredRearTailByFrame'][0];offset=[e['sourceOrigin'][0]-tail[0]+12*eventPhase,e['sourceOrigin'][1]-tail[1]]
  if anchor is None:continue
  point=[GROUND[0]+anchor[0]-128+offset[0],GROUND[1]+anchor[1]-224+offset[1]];layers.append((e['drawOrder'],key,e,point,ep))
  ATTACH[role,state,bi,key,eventPhase]={'monster':role,'state':state,'bodyFrame':bi,'effect':key,'mode':mode,'targetBodyAnchor':e['targetBodyAnchor'],'actualBodyAnchorNative':anchor,'FXOrigin':e['sourceOrigin'],'placementRelativeToWorldGround':[anchor[0]-128+offset[0],anchor[1]-224+offset[1]],'effectPhase':ep,'spawnBodyFrame':2 if mode!='local' else None,'blend':'NORMAL','inspectionProjectileAdvanceNative':12*eventPhase if mode=='projectile' else None}
 for order,key,e,point,ep in layers:
  if order=='before-body':place(im,FX[key][ep],point,e['sourceOrigin'])
 place(im,BODY[role,state][bi],GROUND,[128,224])
 for order,key,e,point,ep in layers:
  if order=='after-body':place(im,FX[key][ep],point,e['sourceOrigin'])
 return im
for role,d in M['characters'].items():
 for state,st in d['states'].items():
  for i in range(st['frameCount']):
   for f in range(4):composite(role,state,i,f,f if state=='attack' and i>=2 else None)
def font(n):return ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',n)
F=font(18);SM=font(13);tile=pic('art/incoming/tile_town_grass_a.png','existing grass contrast test').resize((128,128),Image.Resampling.NEAREST).resize((108,108),Image.Resampling.BILINEAR)
hero=RT['classes']['mage']['states']['idle'];hi=pic(hero['file'],'actual current Mage127screen reference').crop((0,0,192,192)).resize((162,162),Image.Resampling.BILINEAR)
roles=list(M['characters']);assert len(roles)==2
def proof(phase):
 out=Image.new('RGBA',(1920,1080),'#1d192b');dr=ImageDraw.Draw(out)
 for row,(role,state) in enumerate((r,s) for r in roles for s in ['move','attack']):
  for col in range(4):
   x0=col*480;y0=row*270;grass=col>=2;flip=bool(col%2)
   if grass:
    for y in range(y0+43,y0+270,108):
     for x in range(x0,x0+480,108):
      w=min(108,x0+480-x);h=min(108,y0+270-y);out.alpha_composite(tile.crop((0,0,w,h)),(x,y))
   ground=[x0+320,y0+220];bi=phase%4 if state=='move' else min(phase,3);eventPhase=phase-2 if state=='attack' and 2<=phase<=5 else None;im=composite(role,state,bi,phase%4,eventPhase)
   if flip:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
   im=im.resize((432,432),Image.Resampling.BILINEAR);pos=[ground[0]-216,round(ground[1]-400*HD)];bb=im.getbbox();assert bb and x0<=pos[0]+bb[0] and pos[0]+bb[2]<=x0+480 and y0+43<=pos[1]+bb[1] and pos[1]+bb[3]<=y0+270,(role,state,phase,col,pos,bb);out.alpha_composite(im,tuple(pos));out.alpha_composite(hi,(x0+100-81,round(y0+220-169*HD)))
   dr.rectangle((x0,y0,x0+479,y0+42),fill='#171323');dr.text((x0+10,y0+7),f'{role.upper()} {state} f{bi} tick{phase} / '+('GRASS' if grass else 'DARK')+(' LEFT' if flip else ' RIGHT'),font=F,fill='#f3d9a9');dr.text((x0+8,y0+249),'Hero126.56px / canonical pixels + NORMAL FX / art proof only',font=SM,fill='#e9ddc7')
 return out.convert('RGB')
for i in range(8):
 im=proof(i);im.save(S/f'input-{i}.png')
 if i==0:im.save(O/f'{prefix}-gameproof.png')
gif=O/f'{prefix}-gameproof.gif';subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate','50/7','-i',str(S/'input-%d.png'),'-frames:v','8','-filter_complex','[0:v]split[a][b];[a]palettegen=max_colors=256:stats_mode=full[p];[b][p]paletteuse=dither=none','-loop','0',str(gif)],check=True)
g=Image.open(gif);assert g.n_frames==8;contact=Image.new('RGBA',(1920*2,1080*4));actual=[]
for i,f in enumerate(ImageSequence.Iterator(g)):
 a=f.convert('RGBA');assert f.info['duration']==140;contact.alpha_composite(a,(i%2*1920,i//2*1080));actual.append({'index':i,'durationMs':140,'rgbaSHA256':hashlib.sha256(a.tobytes()).hexdigest()})
contact.convert('RGB').resize((1920,2160),Image.Resampling.LANCZOS).save(O/f'{prefix}-decoded.png');bind('art/source/n54/selected-monsters/preview-m2.py','frozen measured compositor source')
report={'task':prefix+' canonical body/FX proof','canonicalInputs':len(M['assets']),'bodyTimelineFramesContainmentTested':sum(s['frameCount'] for d in M['characters'].values() for s in d['states'].values()),'allBodyPoseTimesFourFXPhasesTested':True,'flips':'Whole grounded native512 composite mirrored before filtering; body and effect offsets remain coupled.','blend':'NORMAL for coloured FX on both dark and grass; this preserves purple/teal source art.','timing':'8inspection ticks at140ms. Move4 repeats; attack0,1,release2,recover3 held. Ambient clocks continue. Projectile/wake spawn ONLY on release2 then four event FX phases2..5; wake fixed at measured release WORLDpoint, projectile core advances12native per inspection tick (not gameplay speed). Brazier behind body rim. Code owns actual timings and projectile velocity.','attachments':list(ATTACH.values()),'sources':list(B.values()),'gif':{'file':gif.relative_to(R).as_posix(),'sha256':sha(gif),'actualFrames':actual,'durationMs':1120},'visualPass':None,'runtimeIntegrated':False,'CodeAdapterAcknowledged':False}
(O/f'{prefix}-gameproof.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n');print(json.dumps({'canonical':len(M['assets']),'attachments':len(ATTACH),'actualGIFFrames':8,'gifBytes':gif.stat().st_size,'visualPass':None}))
