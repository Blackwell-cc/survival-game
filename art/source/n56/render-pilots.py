"""N56 PartA: technical, NORMAL-only composition of generated colour-edit pilots.
No artwork is drawn here. Existing Mage, floors and authored crack geometry stay intact.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,math,hashlib,subprocess,argparse
R=Path(__file__).resolve().parents[3];O=Path(__file__).parent;D=R/'docs/art-previews'
CAM=1.6875;SIZE=(1920,1080);FF='C:/Users/Phanu/AppData/Local/Microsoft/WinGet/Links/ffmpeg.exe'
def sha(p):
 p=Path(p);b=p.read_bytes()
 if p.suffix in ['.json','.md','.txt','.py']:b=b.decode('utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode()
 return hashlib.sha256(b).hexdigest()
def read(p):return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def write(p,v):Path(p).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
def clamp(v):return max(0,min(1,v))
def ease(v):v=clamp(v);return v*v*(3-2*v)
font=lambda n:ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',n)
bodyRT=read(D/'n54-legend-runtime.json')['classes']['mage']['states']
body={}
for name in ['idle','cast','run']:
 s=Image.open(R/bodyRT[name]['file']).convert('RGBA')
 body[name]=[s.crop((i*256,0,(i+1)*256,256)) for i in range(bodyRT[name]['frameCount'])]
backgrounds={}
for name,path,world in [('dark','art/source/n54/lair-ground/native/lair_tile_scorched_stone_a.png',64),('grass','public/assets/tile_grass_a.png',64)]:
 im=Image.open(R/path).convert('RGBA');out=Image.new('RGBA',SIZE,(24,20,35,255));step=round(world*CAM)
 tile=im.resize((step,step),Image.Resampling.BILINEAR)
 for y in range(0,SIZE[1],step):
  for x in range(0,SIZE[0],step):out.alpha_composite(tile,(x,y))
 backgrounds[name]=out

def put(dst,im,p,origin,scale,alpha=1):
 if alpha<=.001:return
 scale=scale*CAM;size=(max(1,round(im.width*scale)),max(1,round(im.height*scale)))
 out=im.convert('RGBa').resize(size,Image.Resampling.BILINEAR).convert('RGBA')
 if alpha<1:out.putalpha(out.getchannel('A').point(lambda v:round(v*clamp(alpha))))
 dst.alpha_composite(out,(round(p[0]-origin[0]*scale),round(p[1]-origin[1]*scale)))

class Pilot:
 def __init__(self,option):
  self.option=option;self.manifestPath=O/f'style-v2/palettes/manifest-{option}.json';self.manifest=read(self.manifestPath)
  assert self.manifest.get('option')==option
  self.records={a['part']:a for a in self.manifest['records']};assert set(self.records)=={'warning','fall','impact'}
  self.fx={}
  for part,r in self.records.items():
   sheet=Image.open(R/r['nativePath']).convert('RGBA');assert sheet.size==(1024,256)
   self.fx[part]=[sheet.crop((i*256,0,(i+1)*256,256)) for i in range(4)]
  cracks=read(O/'compositor/ground-crack-concepts.json')['records'];self.crack=next(a for a in cracks if a['option']==option)
  self.scar=Image.open(R/self.crack['path']).convert('RGBA')
  self.scales={'warning':.8,'fall':.8,'impact':.75};self.events=dict(warning=0,release=.64,hit=1.12,impactEnd=1.76,scarEnd=3.42)

 def feature(self,part,index):
  f=self.records[part]['frames'][index]
  if part=='fall':
   assert f.get('leadingTipLowerEdge') is not None,('Measured leading tip required',self.option,index)
   return f['leadingTipLowerEdge']
  return f['nativeOrigin']

 def sequence(self,out,part,age,interval,point,alpha=1):
  # Four authored phases, short NORMAL crossfade. No extra authored phase is claimed.
  value=max(0,age/interval);i=min(3,int(value));blend=ease((value-int(value)-.65)/.35) if i<3 else 0
  if blend<=0:put(out,self.fx[part][i],point,self.feature(part,i),self.scales[part],alpha)
  else:
   # Blend premultiplied samples once; two half-alpha overlays would dim the midpoint.
   a=Image.new('RGBA',SIZE);b=Image.new('RGBA',SIZE)
   put(a,self.fx[part][i],point,self.feature(part,i),self.scales[part])
   put(b,self.fx[part][i+1],point,self.feature(part,i+1),self.scales[part])
   layer=Image.blend(a.convert('RGBa'),b.convert('RGBa'),blend).convert('RGBA')
   if alpha<1:layer.putalpha(layer.getchannel('A').point(lambda x:round(x*clamp(alpha))))
   out.alpha_composite(layer)

 def render(self,t):
  cycle=0 if t<4 else 1;age=t-cycle*4;floor='dark' if cycle==0 else 'grass';out=backgrounds[floor].copy()
  ground=(650,730);target=(1180,730)
  if age>=self.events['hit']:
   scarAge=age-self.events['hit'];sa=ease(scarAge/.18)*(1-ease((scarAge-.7)/1.6))
   put(out,self.scar,target,(256,256),.18+.62*ease(scarAge/.4),sa)
  if age<.64:self.sequence(out,'warning',age,.16,target,ease(age/.1)*(1-ease((age-.5)/.14)))
  elif age<1.12:
   u=clamp((age-.64)/.48);tip=(target[0],target[1]-540*(1-u*u))
   self.sequence(out,'fall',age-.64,.12,tip,ease((age-.64)/.06))
  elif age<1.76:self.sequence(out,'impact',age-1.12,.16,target,1-ease((age-1.62)/.14))
  if .1<=age<.502:state='cast';frame=min(5,int((age-.1)/.067))
  elif 1.85<=age<2.65:state='run';frame=int((age-1.85)/.16)%4
  else:state='idle';frame=0
  ground=(ground[0]-105*ease((age-1.85)/.8),ground[1])
  # Approved actor pixels and frame samples, no VFX filter applied to character identity.
  im=body[state][frame].resize((216,216),Image.Resampling.NEAREST)
  out.alpha_composite(im,(round(ground[0]-108),round(ground[1]-162)))
  d=ImageDraw.Draw(out);d.rectangle((0,0,1920,92),fill=(19,14,31,255))
  title='ELEMENT NEON' if self.option=='a' else 'UNIFIED PINK / MAGENTA / VIOLET'
  d.text((28,9),f'N56 OPTION {self.option.upper()} / {title} / NORMAL / '+floor.upper(),font=font(28),fill='white')
  d.text((28,49),'LATEST BORDERLESS LIGHT / broad rounded cores / warning -> fall -> impact -> world-locked cracks fade.',font=font(21),fill='#f2cfea')
  d.rectangle((0,1025,1920,1080),fill=(19,14,31,255))
  d.text((28,1036),'PART A PILOT / owner choice pending / unchanged Mage 126.56px / no ADD / not a runtime capture.',font=font(22),fill='#f2cfea')
  return out

 def build(self):
  video=D/f'n56-meteor-{self.option}-motion.mp4';gif=D/f'n56-meteor-{self.option}.gif'
  enc=subprocess.Popen([FF,'-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1920x1080','-r','25','-i','-','-an','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',str(video)],stdin=subprocess.PIPE)
  for i in range(200):enc.stdin.write(self.render(i/25).convert('RGB').tobytes())
  enc.stdin.close();assert enc.wait()==0
  subprocess.run([FF,'-hide_banner','-loglevel','error','-y','-i',str(video),'-vf','split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=none','-loop','0',str(gif)],check=True)
  g=Image.open(gif);assert 0<g.n_frames<=200
  times=[];elapsed=0
  for i in range(g.n_frames):
   g.seek(i);times.append(elapsed);elapsed+=g.info.get('duration',40)
  assert elapsed==8000
  # True decoded images are saved at game scale; a compact atlas is a viewing derivative only.
  atlas=Image.new('RGB',(3840,1080));inspections=[]
  for k,t in enumerate([.4,.92,1.4,3.8,4.4,4.92,5.4,7.8]):
   index=max(i for i,start in enumerate(times) if start<=round(t*1000));g.seek(index);im=g.convert('RGBA');p=D/f'n56-meteor-{self.option}-decoded-{index:03d}.png';im.save(p)
   atlas.paste(im.convert('RGB').resize((960,540),Image.Resampling.BILINEAR),((k%4)*960,(k//4)*540))
   inspections.append(dict(time=t,frame=index,path=p.relative_to(R).as_posix(),sha256=sha(p),originalDecodedSize=[1920,1080]))
  atlasPath=D/f'n56-meteor-{self.option}-timeline.png';atlas.save(atlasPath)
  comparison=Image.new('RGB',(1920,2160));comparison.paste(self.render(1.32).convert('RGB'),(0,0));comparison.paste(self.render(5.32).convert('RGB'),(0,1080));p=D/f'n56-meteor-{self.option}-peak-normal.png';comparison.save(p)
  return dict(option=self.option,sourceManifest=dict(path=self.manifestPath.relative_to(R).as_posix(),sha256=sha(self.manifestPath),hashEncoding='sha256-utf8-lf'),video=dict(path=video.relative_to(R).as_posix(),sha256=sha(video),fps=25,frames=200,durationSeconds=8),gif=dict(path=gif.relative_to(R).as_posix(),sha256=sha(gif),frames=g.n_frames,durationSeconds=8),inspection=inspections,timeline=dict(path=atlasPath.relative_to(R).as_posix(),sha256=sha(atlasPath)),peakComparison=dict(path=p.relative_to(R).as_posix(),sha256=sha(p),timeSeconds=1.32),events=self.events,bodyScreenPx=126.5625,actorDrawScale=.5,camera=CAM,FXDrawScaleProposals=self.scales,blend='NORMAL ONLY',phaseTransition='NORMAL crossfade of neighbouring authored phases',authoredPhases=12,generatedAnimationPosesNotIncreasedByRendering=True,selected=False,runtimeIntegrated=False)

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--option',choices=['a','b','both'],default='both');args=p.parse_args()
 options=['a','b'] if args.option=='both' else [args.option]
 rows=[Pilot(o).build() for o in options]
 write(D/'n56-pilot-motion.json',dict(task='N56-PartA',options=rows,ownerChoice=None,PartBAllowed=False,canonicalChanged=False,codeIntegrated=False,bodyBindings={s:dict(path=bodyRT[s]['file'],sha256=sha(R/bodyRT[s]['file'])) for s in body},floorBindings=[dict(path=p,sha256=sha(R/p)) for p in ['public/assets/tile_grass_a.png','art/source/n54/lair-ground/native/lair_tile_scorched_stone_a.png']],humanReviewCompleted=False))
 print(json.dumps(dict(options=options,clips=len(rows),runtime=False,ownerChoice=None)))
