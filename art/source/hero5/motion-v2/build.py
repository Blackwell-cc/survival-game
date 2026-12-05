"""Build owner-approved HERO5 locomotion rollout from image_gen poses.
Only crop/scale/palette/pack; no generated anatomy or painted geometry in this script.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib,importlib.util,copy
ROOT=Path(__file__).resolve().parents[4];BASE=Path(__file__).resolve().parent
OUT=ROOT/'docs/art-previews';CLASSES=['warrior','archer','assassin','cleric','mage']
ORDER=[0,1,2,1];CELL=192
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
spec=importlib.util.spec_from_file_location('fin',ROOT/'art/source/hero5/mage/finish.py');fin=importlib.util.module_from_spec(spec);spec.loader.exec_module(fin)
oldrig=json.loads((ROOT/'docs/art-previews/hero5-runtime.json').read_text('utf-8'))
def top_bounds(im):
 b=im.getbbox();top=im.crop((0,0,im.width,b[1]+round((b[3]-b[1])*.24)));w,h=top.size
 groups=fin.components([c[3]>0 for c in top.get_flattened_data()],w,h);g=groups[0]
 return [min(i%w for i in g),min(i//w for i in g),max(i%w for i in g)+1,max(i//w for i in g)+1]
allwalk={};allidle={};report={'ownerApproval':{'statement':'Mage v2 walk passed; apply to other characters and send code team to integrate/upload/play in game','approvedMageCommit':'67d129b','approvedMageSha256':'81445d51d1c00ead85cf88dcd5902cde86636b7d88b7c791dda5d6a05ff84521','rolloutAuthorized':True},'nativeCell':192,'bodyHeight':150,'groundPivot':[96,168],'origin':[.5,169/192],'drawScale':.5,'screenScale':.84375,'walking':{'order':ORDER,'drawnKeys':3,'timelineFrames':4,'durationMs':160,'fps':6.25},'idle':'Exact prior HERO5 neutral pose held without sway; 2 identical compatibility frames','classes':{},'runtimeIntegrationClaimed':False}
for cls in CLASSES:
 folder=BASE/cls;folder.mkdir(exist_ok=True);idle_source=ROOT/f'art/incoming/hero_{cls}_default_idle_4f.png'
 neutral=Image.open(idle_source).convert('RGBA').crop((0,0,192,192));allidle[cls]=neutral;records=[]
 if cls=='mage':
  approved=ROOT/'art/source/hero5/motion-test/mage-v2/candidate/hero_mage_motiontest_walk_v2_4f.png';assert sha(approved)==report['ownerApproval']['approvedMageSha256'];sheet=Image.open(approved).convert('RGBA');walk=[sheet.crop((i*192,0,(i+1)*192,192)) for i in range(4)];keys=[walk[0],walk[1],walk[2]]
  srcmeta=json.loads((ROOT/'art/source/hero5/motion-test/mage-v2/preview.json').read_text('utf-8'));records=srcmeta['keys'];rawfile=ROOT/'art/source/hero5/motion-test/mage-v2/final-keys.raw.png'
 else:
  rawfile=folder/'walk.raw.png';raw=Image.open(rawfile).convert('RGBA');cuts=[];boxes=[]
  for i in range(3):
   box=[round(i*raw.width/3),0,round((i+1)*raw.width/3),raw.height];cuts.append(fin.clean(raw.crop(box)));boxes.append(box)
  factor=150/max(im.getbbox()[3]-im.getbbox()[1] for im in cuts)
  palfile=ROOT/f'art/source/hero5/{cls}/palette.json'
  if palfile.exists():pal=json.loads(palfile.read_text('utf-8'))
  else:
   # X1 stored the shared palette in PNG pixels rather than a separate JSON.
   colours=set()
   for suffix in ['showcase','idle_4f','run_8f','attack_6f','cast_6f','hurt_2f','death_6f']:
    src=Image.open(ROOT/f'art/incoming/hero_{cls}_default_{suffix}.png').convert('RGBA');colours.update(c[:3] for c in src.get_flattened_data() if c[3])
   assert len(colours)<=64;pal=[list(c) for c in sorted(colours)]
  pi=Image.new('P',(1,1));pi.putpalette(sum(pal,[])+pal[0]*(256-len(pal)))
  original_hat=top_bounds(neutral);keys=[]
  for i,im in enumerate(cuts):
   b=im.getbbox();hat=top_bounds(im);piece=im.crop(b).resize((round((b[2]-b[0])*factor),round((b[3]-b[1])*factor)),Image.Resampling.LANCZOS)
   a=piece.getchannel('A').point(lambda v:255 if v>=128 else 0);rgb=piece.convert('RGB').quantize(palette=pi,dither=Image.Dither.NONE).convert('RGB');piece=Image.merge('RGBA',(*rgb.split(),a));piece.putdata([c if c[3] else (0,0,0,0) for c in piece.get_flattened_data()])
   x=round(original_hat[0]+(b[0]-hat[0])*factor);y=169-piece.height
   frame=Image.new('RGBA',(192,192));frame.alpha_composite(piece,(x,y));bb=frame.getbbox();assert bb[0]>=2 and bb[1]>=2 and bb[2]<=190 and bb[3]<=190,(cls,i,bb)
   keys.append(frame);records.append({'key':i,'sourceCrop':boxes[i],'sourceBounds':b,'uniformScale':factor,'placement':[x,y],'bounds':list(bb),'groundPivot':[96,168]})
  walk=[keys[i] for i in ORDER]
 allwalk[cls]=walk
 walkfile=ROOT/f'art/incoming/hero_{cls}_default_run_4f.png';idlefile=ROOT/f'art/incoming/hero_{cls}_default_idle_2f.png'
 sheet=Image.new('RGBA',(768,192))
 for i,im in enumerate(walk):sheet.paste(im,(192*i,0))
 if cls=='mage':
  # Copy, don't re-encode, the owner's exact chosen candidate.
  walkfile.write_bytes(approved.read_bytes())
 else:sheet.save(walkfile)
 still=Image.new('RGBA',(384,192));still.paste(neutral,(0,0));still.paste(neutral,(192,0));still.save(idlefile)
 assert sheet.crop((192,0,384,192)).tobytes()==sheet.crop((576,0,768,192)).tobytes()
 assert len({k.tobytes() for k in keys})==3
 colours={c[:3] for im in [*walk,neutral] for c in im.get_flattened_data() if c[3]};assert len(colours)<=64,(cls,len(colours))
 assert all(c[3] in (0,255) for im in [sheet,still] for c in im.get_flattened_data())
 record={'walk':{'file':walkfile.relative_to(ROOT).as_posix(),'sha256':sha(walkfile),'cell':192,'frames':4,'keys':records,'raw':rawfile.relative_to(ROOT).as_posix(),'rawSha256':sha(rawfile),'fps':6.25,'durationsMs':[160]*4},'idle':{'file':idlefile.relative_to(ROOT).as_posix(),'sha256':sha(idlefile),'frames':2,'cell':192,'fps':1,'durationMs':1000,'sourceNeutral':idle_source.relative_to(ROOT).as_posix(),'sourceNeutralSha256':sha(idle_source),'pixelIdenticalToNeutralFrame0':True,'rigFrame':copy.deepcopy(oldrig['classes'][cls]['states']['idle']['frames'][0])},'paletteUnion':len(colours),'alpha':[0,255],'headTop':[im.getbbox()[1] for im in keys]}
 (folder/'packing.json').write_text(json.dumps(record,indent=2)+'\n',encoding='utf-8',newline='\n');report['classes'][cls]=record

font=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',20);small=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',17);BG=(29,34,48,255)
def gif(name,images,durations):
 sample=images[::max(1,len(images)//12)];train=Image.new('RGB',(images[0].width,images[0].height*len(sample)))
 for i,im in enumerate(sample):train.paste(im.convert('RGB'),(0,i*im.height))
 pal=train.quantize(colors=256,method=Image.Quantize.MEDIANCUT);qs=[im.convert('RGB').quantize(palette=pal,dither=Image.Dither.NONE) for im in images];p=OUT/name;qs[0].save(p,save_all=True,append_images=qs[1:],duration=durations,loop=0,disposal=1,optimize=False)
 with Image.open(p) as im:
  times=[]
  for i in range(im.n_frames):im.seek(i);assert im.convert('RGBA').getchannel('A').getextrema()==(255,255);times.append(im.info['duration'])
 assert sum(times)==sum(durations)
 return {'file':p.relative_to(ROOT).as_posix(),'sha256':sha(p),'frames':len(times),'durationMs':sum(times)}
detail=[]
for frame in range(4):
 im=Image.new('RGBA',(1920,460),BG);d=ImageDraw.Draw(im)
 for i,cls in enumerate(CLASSES):
  x=i*384;d.text((x+18,8),cls.upper(),font=font,fill=(235,225,196,255));im.alpha_composite(allwalk[cls][frame].resize((384,384),Image.Resampling.NEAREST),(x,36))
 d.text((18,431),'HERO5 · เดินก้าวสั้นตามจังหวะที่ผ่านแล้ว · ภาพขยาย2เท่า ไม่ใช่ขนาดในเกม',font=small,fill=(192,211,225,255));detail.append(im)
outputs=[gif('hero5-walk-v2-party.gif',detail,[160]*4)];detail[0].save(OUT/'hero5-walk-v2-party.png')
atlas=Image.new('RGBA',(1152,5*384),BG)
for row,cls in enumerate(CLASSES):
 for col,key in enumerate([0,1,2]):atlas.alpha_composite(allwalk[cls][key].resize((384,384),Image.Resampling.NEAREST),(col*384,row*384))
atlas.save(OUT/'hero5-walk-v2-native-keys.png')
# Grid annotation is only a review overlay, never painted into an asset.
grid=atlas.copy();d=ImageDraw.Draw(grid)
for row in range(5):
 for col in range(3):
  x=col*384;y=row*384
  for v in range(0,192,16):
   d.line((x+2*v,y,x+2*v,y+384),fill=(130,150,160,85));d.line((x,y+2*v,x+384,y+2*v),fill=(130,150,160,85));d.text((x+2*v+2,y+2),str(v),font=small,fill=(255,255,255,255));d.text((x+2,y+2*v+2),str(v),font=small,fill=(255,255,255,255))
grid.save(OUT/'hero5-walk-v2-anchor-grid.png')
grassfile=ROOT/'public/assets/tile_town_grass_a.png';grass=Image.open(grassfile).convert('RGBA').resize((108,108),Image.Resampling.NEAREST)
game=[]
for j in range(64):
 im=Image.new('RGBA',(1920,650));offset=round(j*324/64)%108
 for y in range(0,650,108):
  for x in range(-108,2028,108):im.alpha_composite(grass,(x-offset,y))
 d=ImageDraw.Draw(im);d.text((32,22),'HERO5 WALK V2 · ภาพประกอบขนาดบนจอFullHD · ไม่ใช่ภาพเล่นจริง',font=font,fill=(255,255,235,255),stroke_width=1,stroke_fill=(25,35,25,255))
 for i,cls in enumerate(CLASSES):
  x=260+i*350;d.ellipse((x-25,389,x+25,398),fill=(27,39,27,255));im.alpha_composite(allwalk[cls][(j//4)%4].resize((162,162),Image.Resampling.LANCZOS),(x-81,251));d.text((x-50,438),cls.upper(),font=font,fill=(255,255,235,255),stroke_width=1,stroke_fill=(25,35,25,255))
 game.append(im)
outputs.append(gif('hero5-walk-v2-game-scale.gif',game,[40]*64));game[0].save(OUT/'hero5-walk-v2-game-scale.png')
report['outputs']=outputs;report['builderSha256']=sha(__file__);report['pipeline']={'passed':False,'reason':'Run npm art and independent audit for all10 locomotion PNGs'}
(BASE/'delivery.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8',newline='\n')
print(json.dumps({'classes':5,'locomotionPNG':10,'walkingKeys':15,'walkTimelineSlots':20,'idleHeldPoses':5,'outputs':outputs}))
