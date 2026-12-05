"""Classic RPG walk test: 3 image_gen keys, timed A/pass/B/pass.
Only raster crop/scale/palette/packing and preview composition; no procedural limbs.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import importlib.util,hashlib,json,sys
ROOT=Path(__file__).resolve().parents[5];BASE=Path(__file__).resolve().parent
OUT=ROOT/'docs/art-previews';PREFIX='hero5-motion-test-mage-v2'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
reportfile=BASE/'preview.json';candidate=BASE/'candidate/hero_mage_motiontest_walk_v2_4f.png'
if '--check-converted' in sys.argv:
 r=json.loads(reportfile.read_text('utf-8'));out=ROOT/'art/.scratch/hero5-motion-test-mage-v2'/candidate.name
 assert candidate.read_bytes()==out.read_bytes()
 assert Image.open(candidate).convert('RGBA').tobytes()==Image.open(out).convert('RGBA').tobytes()
 r['pipeline']={'command':'npm run art -- --out=art/.scratch/hero5-motion-test-mage-v2 '+candidate.relative_to(ROOT).as_posix(),'passed':True,'mode':'COPY192','pngBytesExact':True,'rgbaExact':True,'pixelsCompared':768*192,'sourceSha256':sha(candidate)}
 reportfile.write_text(json.dumps(r,indent=2)+'\n',encoding='utf-8',newline='\n');print('PASS: COPY192, PNG/RGBA exact, 147456 pixels');sys.exit(0)
spec=importlib.util.spec_from_file_location('mage_finish',ROOT/'art/source/hero5/mage/finish.py');f=importlib.util.module_from_spec(spec);spec.loader.exec_module(f)
raw=Image.open(BASE/'final-keys.raw.png').convert('RGBA');keys=[];records=[]
pal=json.loads((ROOT/'art/source/hero5/mage/palette.json').read_text('utf-8'));pi=Image.new('P',(1,1));pi.putpalette(sum(pal,[])+pal[0]*(256-len(pal)))
factor=150/656
for i in range(3):
 box=[round(i*raw.width/3),0,round((i+1)*raw.width/3),raw.height];im=f.clean(raw.crop(box));b=im.getbbox()
 # Register the hat silhouette, not the moving weapon/boot bounding-box centre.
 top=im.crop((0,0,im.width,b[1]+round(656*.24)));w,h=top.size
 groups=f.components([c[3]>0 for c in top.get_flattened_data()],w,h);hat=groups[0];hatleft=min(j%w for j in hat)
 cut=im.crop(b).resize((round((b[2]-b[0])*factor),round((b[3]-b[1])*factor)),Image.Resampling.LANCZOS)
 alpha=cut.getchannel('A').point(lambda a:255 if a>=128 else 0);rgb=cut.convert('RGB').quantize(palette=pi,dither=Image.Dither.NONE).convert('RGB');cut=Image.merge('RGBA',(*rgb.split(),alpha));cut.putdata([c if c[3] else (0,0,0,0) for c in cut.get_flattened_data()])
 x=round(35+(b[0]-hatleft)*factor);y=169-cut.height
 frame=Image.new('RGBA',(192,192));frame.alpha_composite(cut,(x,y));bb=frame.getbbox();assert min(bb[:2])>=2 and max(bb[2:])<=190
 keys.append(frame);records.append({'key':i,'phase':['contact-A','passing','contact-B'][i],'sourceCrop':box,'sourceBounds':b,'uniformScale':factor,'placement':[x,y],'bounds':list(bb),'groundPivot':[96,168]})
order=[0,1,2,1];sheet=Image.new('RGBA',(768,192))
for i,k in enumerate(order):sheet.paste(keys[k],(192*i,0))
candidate.parent.mkdir(exist_ok=True);sheet.save(candidate)
assert len({k.tobytes() for k in keys})==3
assert all(c[3] in (0,255) for c in sheet.get_flattened_data())
colours=len({c[:3] for c in sheet.get_flattened_data() if c[3]});assert colours<=64
font=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',22);small=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',17);BG=(29,34,48,255)

def savegif(name,images,durations):
 # Fixed presentation palette for all frames; asset PNG retains its shared64 palette.
 samples=images[::max(1,len(images)//12)];train=Image.new('RGB',(images[0].width,images[0].height*len(samples)))
 for i,im in enumerate(samples):train.paste(im.convert('RGB'),(0,i*im.height))
 palette=train.quantize(colors=256,method=Image.Quantize.MEDIANCUT)
 qs=[im.convert('RGB').quantize(palette=palette,dither=Image.Dither.NONE) for im in images]
 path=OUT/(PREFIX+name+'.gif');qs[0].save(path,save_all=True,append_images=qs[1:],duration=durations,loop=0,disposal=1,optimize=False)
 with Image.open(path) as gif:
  times=[]
  for i in range(gif.n_frames):gif.seek(i);assert gif.convert('RGBA').getchannel('A').getextrema()==(255,255);times.append(gif.info['duration'])
 assert sum(times)==sum(durations)
 return {'file':path.relative_to(ROOT).as_posix(),'sha256':sha(path),'encodedFrames':len(times),'durationMs':sum(times),'opaque':True}

detail=[]
for key in order:
 im=Image.new('RGBA',(640,460),BG);d=ImageDraw.Draw(im);d.text((24,12),'จอมเวท · ตัวอย่างเดินใหม่ตามเรฟ',font=font,fill=(229,233,242,255));d.line((190,388,440,388),fill=(86,99,114,255));im.alpha_composite(keys[key].resize((384,384),Image.Resampling.NEAREST),(128,50));d.text((24,431),'ภาพขยาย 2 เท่า · แตะพื้น → ผ่านกลาง → สลับขา',font=small,fill=(188,210,225,255));detail.append(im)
outputs=[savegif('-walk',detail,[160]*4)];detail[0].save(OUT/(PREFIX+'-walk.png'))
atlas=Image.new('RGBA',(1152,384),BG)
for i,k in enumerate(keys):atlas.alpha_composite(k.resize((384,384),Image.Resampling.NEAREST),(i*384,0))
atlas.save(OUT/(PREFIX+'-keys.png'))

# Moving-ground proof at the owner's actual display scale. 4 cycles /324px scroll
# exactly tiles the108px ground, so the camera-follow GIF has a seamless backdrop.
grassfile=ROOT/'public/assets/tile_town_grass_a.png';grass=Image.open(grassfile).convert('RGBA').resize((108,108),Image.Resampling.NEAREST)
game=[]
for i in range(64):
 im=Image.new('RGBA',(960,400));offset=round(i*324/64)%108
 for yy in range(0,400,108):
  for xx in range(-108,960+108,108):im.alpha_composite(grass,(xx-offset,yy))
 d=ImageDraw.Draw(im);d.text((22,16),'ตัวอย่างเดิน · กล้องตามตัวละคร · ไม่ใช่ภาพเล่นจริง',font=small,fill=(255,255,235,255),stroke_width=1,stroke_fill=(25,40,30,255))
 k=order[(i//4)%4];d.ellipse((455,279,505,287),fill=(27,39,27,255));im.alpha_composite(keys[k].resize((162,162),Image.Resampling.LANCZOS),(399,141));game.append(im)
outputs.append(savegif('-game-scale',game,[40]*64));game[0].save(OUT/(PREFIX+'-game-scale.png'))

# Same-phase owner reference beside Mage, for motion comparison only.
ref=Image.open(BASE/'owner-right-walk-pose-guide.png').convert('RGBA');compare=[]
for key in order:
 im=Image.new('RGBA',(960,460),BG);d=ImageDraw.Draw(im);d.rectangle((0,0,479,459),fill=(255,255,255,255));d.text((24,12),'เรฟจังหวะที่ส่งมา',font=font,fill=(37,43,55,255));d.text((504,12),'จอมเวทตัวอย่างใหม่',font=font,fill=(229,233,242,255))
 rk=[2,1,0][key];piece=ref.crop((224*rk,0,224*(rk+1),228)).resize((314,319),Image.Resampling.NEAREST);im.alpha_composite(piece,(82,72));im.alpha_composite(keys[key].resize((384,384),Image.Resampling.NEAREST),(528,50));d.text((24,431),'เรฟใช้เทียบจังหวะเท่านั้น · คงตัวละคร/ชุดของเรา',font=small,fill=(87,103,118,255));compare.append(im)
outputs.append(savegif('-reference-compare',compare,[160]*4))

brief=json.loads((BASE/'brief.json').read_text('utf-8'))
for rec in brief['canonicalBaseline']:assert sha(ROOT/rec['file'])==rec['sha256']
report={'status':'v2 owner review pending; v1 explicitly rejected','canonicalReplaced':False,'notRuntimeCapture':True,'nativeCell':192,'bodyHeight':150,'screenCell':162,'screenBodyTarget':126.5625,'candidate':candidate.relative_to(ROOT).as_posix(),'sha256':sha(candidate),'drawnKeys':3,'timelineFrames':4,'timelineKeyOrder':order,'durationsMs':[160]*4,'duplicatePassingPoseIntentional':True,'keys':records,'colours':colours,'alpha':[0,255],'outputs':outputs,'idle':'Previous still neutral example unchanged; no new idle approval inferred','sourceFiles':[{'file':(BASE/n).relative_to(ROOT).as_posix(),'sha256':sha(BASE/n)} for n in ['walk-three-keys.raw.png','walk-three-keys.prompt.txt','opposite-contact.raw.png','opposite-contact.prompt.txt','final-keys.raw.png','final-keys.prompt.txt','mage-identity.png','owner-right-walk-pose-guide.png']],'canonicalBaselineUnchanged':True,'grass':{'file':grassfile.relative_to(ROOT).as_posix(),'sha256':sha(grassfile),'presentationScrollPxPerSecond':126.5625,'gameplaySpeedChanged':False},'pipeline':{'passed':False,'reason':'Run npm art then this script --check-converted'},'builderSha256':sha(__file__)}
reportfile.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8',newline='\n');print(json.dumps({'keys':3,'timelineFrames':4,'colours':colours,'headTop':[k.getbbox()[1] for k in keys],'previews':[p['file'] for p in outputs]}))
