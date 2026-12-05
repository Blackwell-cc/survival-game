"""Pack generated short-step poses and compose owner test previews; no painted geometry.
The idle is an explicitly owner-permitted still, copied from approved neutral frame0.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json, hashlib, importlib.util, math

ROOT=Path(__file__).resolve().parents[5]
BASE=Path(__file__).resolve().parent
OUT=ROOT/'docs/art-previews'
CELL=192
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
spec=importlib.util.spec_from_file_location('mage_finish',ROOT/'art/source/hero5/mage/finish.py')
finish=importlib.util.module_from_spec(spec);spec.loader.exec_module(finish)
pal=json.loads((ROOT/'art/source/hero5/mage/palette.json').read_text('utf-8'))
palette=Image.new('P',(1,1));palette.putpalette(sum(pal,[])+pal[0]*(256-len(pal)))

def foreground(im):
 im=im.convert('RGBA');w,h=im.size;p=im.load()
 # First generation returned a near-white backing despite transparency request.
 # Key only border-connected near-white pixels; enclosed eye/gem highlights stay.
 if im.getchannel('A').getextrema()[0]>0:
  seen=set();queue=[]
  def white(x,y):
   c=p[x,y];return min(c[:3])>208 and max(c[:3])-min(c[:3])<32
  for y in range(h):
   for x in [0,w-1]:
    if white(x,y):seen.add((x,y));queue.append((x,y))
  for x in range(w):
   for y in [0,h-1]:
    if (x,y) not in seen and white(x,y):seen.add((x,y));queue.append((x,y))
  for x,y in queue:
   for xx,yy in [(x-1,y),(x+1,y),(x,y-1),(x,y+1)]:
    if 0<=xx<w and 0<=yy<h and (xx,yy) not in seen and white(xx,yy):seen.add((xx,yy));queue.append((xx,yy))
  for y in range(h):
   for x in range(w):p[x,y]=(0,0,0,0) if (x,y) in seen else (*p[x,y][:3],255)
 return finish.clean(im)

sources=[('final-eight.raw.png',4,2,0,150/344,100,36)]*8
frames=[];records=[]
for i,(name,cols,rows,unused,factor,hatleft,hattop) in enumerate(sources):
 raw=Image.open(BASE/name).convert('RGBA');j=i
 crop=[round(j%cols*raw.width/cols),round(j//cols*raw.height/rows),round((j%cols+1)*raw.width/cols),round((j//cols+1)*raw.height/rows)]
 im=foreground(raw.crop(crop));b=im.getbbox();piece=im.crop(b)
 piece=piece.resize((round(piece.width*factor),round(piece.height*factor)),Image.Resampling.LANCZOS)
 alpha=piece.getchannel('A').point(lambda a:255 if a>=128 else 0)
 rgb=piece.convert('RGB').quantize(palette=palette,dither=Image.Dither.NONE).convert('RGB')
 piece=Image.merge('RGBA',(*rgb.split(),alpha));piece.putdata([c if c[3] else (0,0,0,0) for c in piece.get_flattened_data()])
 # One locked scale per source half, upper silhouette registration, no per-pose bbox fit.
 x=round(35+(b[0]-hatleft)*factor);y=round(19+(b[1]-hattop)*factor)
 frame=Image.new('RGBA',(192,192));frame.alpha_composite(piece,(x,y));bb=frame.getbbox()
 assert bb[0]>=2 and bb[1]>=2 and bb[2]<=190 and bb[3]<=190
 frames.append(frame);records.append({'frame':i,'phase':['near-contact','near-settle','far-pass','far-advance','far-contact','far-settle','near-pass','near-advance'][i],'source':name,'sourceSha256':sha(BASE/name),'sourceCrop':crop,'uniformScale':factor,'placement':[x,y],'bounds':list(bb),'groundPivot':[96,168],'durationMs':100})

candidate=BASE/'candidate';candidate.mkdir(exist_ok=True)
runfile=candidate/'hero_mage_motiontest_shortstep_8f.png';idlefile=candidate/'hero_mage_motiontest_stillidle_4f.png'
run=Image.new('RGBA',(1536,192))
for i,f in enumerate(frames):run.paste(f,(i*192,0))
run.save(runfile)
oldidle=Image.open(ROOT/'art/incoming/hero_mage_default_idle_4f.png').convert('RGBA');neutral=oldidle.crop((0,0,192,192))
idle=Image.new('RGBA',(768,192))
for i in range(4):idle.paste(neutral,(i*192,0))
idle.save(idlefile)

font=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',24)
small=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',18)
oldrun=Image.open(ROOT/'art/incoming/hero_mage_default_run_8f.png').convert('RGBA')
bg=(29,34,48,255); oldframes=[oldrun.crop((i*192,0,(i+1)*192,192)) for i in range(8)]
def panels(a,b,title,subtitle):
 im=Image.new('RGBA',(960,480),bg);d=ImageDraw.Draw(im)
 d.text((32,12),'เดิม',font=font,fill=(228,170,145,255));d.text((512,12),title,font=font,fill=(167,228,183,255))
 d.line((480,0,480,480),fill=(67,76,96,255))
 for frame,x in [(a,48),(b,528)]:
  d.line((x+70,390,x+310,390),fill=(94,104,119,255))
  im.alpha_composite(frame.resize((384,384),Image.Resampling.NEAREST),(x,54))
 d.text((32,444),subtitle,font=small,fill=(210,217,229,255))
 return im

def savegif(path,images,durations):
 # Fixed presentation palette; the candidate PNG remains shared64 and binary-alpha.
 training=Image.new('RGB',(images[0].width,images[0].height*len(images)))
 for i,im in enumerate(images):training.paste(im.convert('RGB'),(0,i*im.height))
 pi=training.quantize(colors=256,method=Image.Quantize.MEDIANCUT)
 qs=[im.convert('RGB').quantize(palette=pi,dither=Image.Dither.NONE) for im in images]
 qs[0].save(path,save_all=True,append_images=qs[1:],duration=durations,loop=0,disposal=1,optimize=False)

prefix=OUT/'hero5-motion-test-mage'
compare=[panels(oldframes[i],frames[i],'ใหม่: ก้าวสั้น','ภาพขยาย 2 เท่า · ทั้งคู่เล่น 10 fps เพื่อเทียบระยะก้าว') for i in range(8)]
savegif(str(prefix)+'-walk-compare.gif',compare,[100]*8);compare[0].save(str(prefix)+'-walk-compare.png')
idlecompare=[panels(oldidle.crop((i*192,0,(i+1)*192,192)),neutral,'ใหม่: ยืนนิ่ง','ท่ายืนตัวอย่าง · ไม่โยกตัว ไม่เด้งศีรษะ') for i in range(4)]
savegif(str(prefix)+'-idle-compare.gif',idlecompare,[250]*4)
atlas=Image.new('RGBA',(4*384,2*384),bg)
for i,f in enumerate(frames):atlas.alpha_composite(f.resize((384,384),Image.Resampling.NEAREST),((i%4)*384,(i//4)*384))
atlas.save(str(prefix)+'-walk-decoded.png')
transition=Image.new('RGBA',(3*384,384),bg)
for col,i in enumerate([6,7,0]):transition.alpha_composite(frames[i].resize((384,384),Image.Resampling.NEAREST),(col*384,0))
transition.save(str(prefix)+'-loop-transition.png')

# Actual-size composition: 192 native * .5 world * 1.6875 camera =162 screen px.
grass=Image.open(ROOT/'public/assets/tile_town_grass_a.png').convert('RGBA').resize((108,108),Image.Resampling.NEAREST)
game=[]
for i in range(8):
 im=Image.new('RGBA',(960,400))
 for yy in range(0,400,108):
  for xx in range(0,960,108):im.alpha_composite(grass,(xx,yy))
 d=ImageDraw.Draw(im);d.text((24,16),'ตัวอย่างขนาดบนจอ Full HD · ไม่ใช่ภาพเล่นจริง',font=small,fill=(255,255,235,255),stroke_width=1,stroke_fill=(24,35,31,255))
 for f,x,label in [(neutral,230,'ยืนนิ่ง'),(frames[i],650,'ก้าวสั้น')]:
  d.ellipse((x-24,279,x+24,288),fill=(20,36,22,255));sprite=f.resize((162,162),Image.Resampling.LANCZOS);im.alpha_composite(sprite,(x-81,141))
  d.text((x-40,315),label,font=font,fill=(255,255,235,255),stroke_width=1,stroke_fill=(24,35,31,255))
 game.append(im)
savegif(str(prefix)+'-game-scale.gif',game,[100]*8);game[0].save(str(prefix)+'-game-scale.png')

assert len(set(sha for sha in [hashlib.sha256(f.tobytes()).hexdigest() for f in frames]))==8
assert all(c[3] in (0,255) for c in run.get_flattened_data())
assert len({c[:3] for c in run.get_flattened_data() if c[3]})<=64
assert all(idle.crop((i*192,0,(i+1)*192,192)).tobytes()==neutral.tobytes() for i in range(4))
report={'status':'owner review prototype only','canonicalReplaced':False,'class':'mage','candidateRun':runfile.relative_to(ROOT).as_posix(),'candidateIdle':idlefile.relative_to(ROOT).as_posix(),'runSha256':sha(runfile),'idleSha256':sha(idlefile),'frames':records,'nativeCell':192,'bodyHeightTarget':150,'screenCell':162,'screenBodyTarget':126.5625,'playbackFps':10,'idleMotion':'none: original neutral frame0 held exactly','paletteColors':len({c[:3] for c in run.get_flattened_data() if c[3]}),'alpha':[0,255],'uniqueRunFrames':8,'headTopY':[f.getbbox()[1] for f in frames],'allFiveRollout':'Waiting for owner review of this one Mage, as explicitly requested','notRuntimeCapture':True,'rendererSha256':sha(__file__)}
(BASE/'preview.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8',newline='\n')
print(json.dumps({'candidateRun':str(runfile),'candidateIdle':str(idlefile),'headTopY':report['headTopY'],'uniqueRunFrames':8,'colors':report['paletteColors'],'preview':str(prefix)+'-walk-compare.gif'}))
