"""Body-only art proof at fixed camera, encode then inspect actual GIF frames."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageOps
import json,hashlib
O=Path(__file__).resolve().parent;R=O.parents[3];OUT=R/'docs/art-previews';P='n54-boss-production-finale';m=json.loads((O/'manifest.json').read_text('utf8'));scratch=O/'.scratch/decoded';scratch.mkdir(parents=True,exist_ok=True)
F=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',22);S=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',15)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def bind(p):return {'path':Path(p).relative_to(R).as_posix(),'sha256':sha(p)}
def dump(p,d):Path(p).write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
tilepath=R/'art/source/n54/lair-ground/native/lair_tile_scorched_stone_a.png';tile=Image.open(tilepath).convert('RGBA');heroPath=R/'art/incoming/hero_mage_legendary_idle_2f.png';heroSheet=Image.open(heroPath).convert('RGBA');assert heroSheet.size==(512,256);hero=heroSheet.crop((0,0,256,256));neutralPath=R/'art/source/n54/boss-contract-study/dragon-a-384-neutral.png';neutral=Image.open(neutralPath).convert('RGBA');assert neutral.size==(384,384)
def ground(size,cam):
 im=Image.new('RGBA',size,'#24202f');t=tile.resize((round(tile.width*.5*cam),round(tile.height*.5*cam)),Image.Resampling.BILINEAR)
 for y in range(160,size[1],t.height):
  for x in range(0,size[0],t.width):im.alpha_composite(t,(x,y))
 return im
def place(im,body,point,pivot,scale):
 sz=(round(body.width*scale),round(body.height*scale));q=body.resize(sz,Image.Resampling.BILINEAR);pos=(round(point[0]-pivot[0]*scale),round(point[1]-pivot[1]*scale));im.alpha_composite(q,pos);return pos,sz
def fhd(f,state,index,phase,mirror=False):
 im=ground((1920,1080),1.6875);d=ImageDraw.Draw(im);d.rectangle((0,0,1919,157),fill='#161424');d.text((36,20),f'SOURCE ART PROOF / {state} {index}: {phase} / '+('mirrored' if mirror else 'authored facing'),font=F,fill='#eed6a4');d.text((36,60),'Boss384 / draw1 / pivot192,352 / camera1.6875. Hero150 x .5 x 1.6875 = 126.56 screen px.',font=S,fill='#cdd2e4');d.text((36,90),'Body poses only. External fire is a separate asset. No runtime capture, damage, collision or balance verification.',font=S,fill='#b2b3c8')
 b=ImageOps.mirror(f) if mirror else f;bp=[384-192,352] if mirror else [192,352];place(im,b,(1100,890),bp,1.6875);place(im,hero,(375,890),(128,192),.5*1.6875)
 d.text((270,930),'UNCHANGED LEGEND MAGE / 127px',font=S,fill='#eed6a4');d.text((900,960),'Same fixed world ground and camera for every authored pose',font=S,fill='#eed6a4');return im.convert('RGB')
nativeAtlas=Image.new('RGBA',(2304,1242),'#252131');d=ImageDraw.Draw(nativeAtlas)
for row,rec in enumerate(m['records']):
 for f in rec['frames']:
  x=f['index']*384;y=row*414+30;im=Image.open(R/f['png']['path']).convert('RGBA');nativeAtlas.alpha_composite(im,(x,y));d.text((x+4,y-25),f"{rec['state']} {f['index']}: {f['phase']}",font=S,fill='#e9d4ab')
nativeAtlas.alpha_composite(neutral,(0,858));d.text((4,831),'UNCHANGED SELECTED A NEUTRAL / 384 / body330.9world',font=S,fill='#e9d4ab');place(nativeAtlas,hero,(600,1210),(128,192),.5);d.text((430,1220),'Same native world: Mage body75world',font=S,fill='#e9d4ab');atlasPath=OUT/f'{P}-native.png';nativeAtlas.convert('RGB').save(atlasPath)
encoded=[];outputs=[bind(atlasPath),bind(OUT/f'{P}-anchors.png')]
for rec in m['records']:
 state=rec['state'];fs=[Image.open(R/f['png']['path']).convert('RGBA') for f in rec['frames']];dur=[f['durationMsProposal'] for f in rec['frames']]
 native=[];game=[]
 for i,(f,fr) in enumerate(zip(fs,rec['frames'])):
  bg=Image.new('RGBA',(768,500),'#252131');bg.alpha_composite(f,(192,70));ImageDraw.Draw(bg).text((12,12),f"ACTUAL NATIVE384 / {state}:{i} {fr['phase']}",font=S,fill='#e7cf9d');native.append(bg.convert('RGB'));game.append(fhd(f,state,i,fr['phase']))
 for label,frames in [('native',native),('game-scale',game)]:
  p=OUT/f'{P}-{state}-{label}.gif';quant=[f.quantize(colors=256,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE) for f in frames];quant[0].save(p,save_all=True,append_images=quant[1:],duration=dur,loop=0,disposal=2,optimize=False)
  g=Image.open(p);decoded=[];dr=[]
  for i in range(g.n_frames):
   g.seek(i);f=g.convert('RGBA');dp=scratch/f'{state}-{label}-{i}.png';f.save(dp);decoded.append(f.copy());dr.append({'index':i,'durationMs':g.info.get('duration'), 'decodedRGBA_SHA256':rgba(f),'decodedSize':list(f.size)})
  assert len(decoded)==len(fs) and [r['durationMs'] for r in dr]==dur
  thumb=(768,500) if label=='native' else (640,360);cols=3 if state=='ultimate' else 2;rows=(len(decoded)+cols-1)//cols;cs=Image.new('RGB',(cols*thumb[0],rows*thumb[1]),'#151423')
  for i,f in enumerate(decoded):cs.paste(f.resize(thumb,Image.Resampling.BILINEAR).convert('RGB'),(i%cols*thumb[0],i//cols*thumb[1]))
  cp=OUT/f'{P}-{state}-{label}-decoded.png';cs.save(cp);encoded.append({**bind(p),'label':label,'state':state,'actualFrameCount':len(decoded),'actualDurationsMs':[r['durationMs'] for r in dr],'decodedFrames':dr,'decodedContactSheet':bind(cp),'authoredFrames':len(fs),'artTimingProposalNotCodeTiming':True});outputs.extend([bind(p),bind(cp)])
 peak=3 if state=='ultimate' else 0
 for mirrored in [False,True]:
  pp=OUT/f"{P}-{state}-fhd{'-mirrored' if mirrored else ''}.png"
  fhd(fs[peak],state,peak,rec['frames'][peak]['phase'],mirrored).save(pp);outputs.append(bind(pp))
m['proof']={'builder':bind(Path(__file__)),'type':'body-only source art proof, not engine capture','outputs':outputs,'actualEncodedGIFs':encoded,'unchangedBindings':[bind(tilepath),bind(heroPath),bind(neutralPath)],'camera':1.6875,'heroNativeBody':150,'heroDrawScale':.5,'heroMeasuredScreenBody':126.5625,'bossNativeNeutralBodyHeight':330.9,'bossDrawScale':1,'bossNeutralScreenHeight':558.39375,'bossGround':[192,352],'allPosesSameTransform':True,'externalFireBaked':False,'CodeIntegrated':False}
dump(O/'manifest.json',m);contract={**m,'sourceManifest':bind(O/'manifest.json')};dump(OUT/f'{P}-contract.json',contract);print(json.dumps({'nativeFrames':8,'actualGIFframes':sum(g['actualFrameCount'] for g in encoded),'GIFs':len(encoded),'outputFiles':len(outputs)}))
