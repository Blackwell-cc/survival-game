"""Actual neutral HERO5 in old/new shields: NORMAL grass, ADD dark. Read-only texture comparison."""
from pathlib import Path
from PIL import Image,ImageChops,ImageDraw,ImageFont
import json,hashlib,subprocess,io
ROOT=Path(__file__).resolve().parents[2];P=ROOT/'docs/art-previews';spec=json.loads((ROOT/'art/source/n53e-generation-inputs.json').read_text(encoding='utf-8'))
runtimePath=P/'hero5-runtime.json';runtime=json.loads(runtimePath.read_text(encoding='utf-8'));rig=runtime['classes']['mage']['states']['idle'];heroPath=ROOT/rig['file']
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(heroPath)==rig['sha256'];hero=Image.open(heroPath).convert('RGBA').crop((0,0,192,192));HD=.84375;WORLD=1.6875
grass=Image.open(ROOT/'public/assets/tile_grass_a.png').convert('RGBA').resize((108,108),Image.Resampling.BILINEAR)
current={a['file']:a for a in json.loads((P/'n53-shield-manifest.json').read_text(encoding='utf-8'))['assets']};old={};after={}
for name in spec['fixedFiles']:
 raw=subprocess.check_output(['git','show',spec['baselineRevision']+':art/incoming/'+name],cwd=ROOT);assert hashlib.sha256(raw).hexdigest()==spec['n53Before'][name]
 old[name]=Image.open(io.BytesIO(raw)).convert('RGBA');after[name]=Image.open(ROOT/'art/incoming'/name).convert('RGBA')
def render(frame,mode,anchor,scale=1.18):
 bg=Image.new('RGBA',(256,256),'#1a1526')
 if mode=='NORMAL':
  for y in range(0,256,108):
   for x in range(0,256,108):bg.alpha_composite(grass,(x,y))
 h=hero.resize((162,162),Image.Resampling.BICUBIC);hx=47;hy=82;bg.alpha_composite(h,(hx,hy));reference=bg.convert('RGB')
 factor=HD*scale;sz=round(192*factor);f=frame.resize((sz,sz),Image.Resampling.BICUBIC);x=round(128-sz*.5);y=round(224-sz*anchor/192)
 if mode=='NORMAL':bg.alpha_composite(f,(x,y));result=bg.convert('RGB')
 else:
  layer=Image.new('RGBA',(256,256));layer.alpha_composite(f,(x,y));energy=ImageChops.multiply(layer.convert('RGB'),layer.getchannel('A').convert('RGB'));result=ImageChops.add(reference,energy)
 box=(x+round(64*sz/192)+2,y+round(64*sz/192)+2,x+round(128*sz/192)-2,y+round(128*sz/192)-2)
 diff=ImageChops.difference(result.crop(box),reference.crop(box));changed=sum(p!=(0,0,0) for p in diff.get_flattened_data())
 return result,changed,box
font=ImageFont.load_default(size=16);board=Image.new('RGB',(3232,2272),'#1a1526');d=ImageDraw.Draw(board);results=[];y=0
for name in spec['fixedFiles']:
 count=current[name]['frameCount'];ismax='max' in name
 d.text((8,y+5),name+' | frame1-'+str(count)+' | actual HERO5 idle0, HD.84375, world1.6875',font=font,fill='white');y+=32
 for mode in ['NORMAL','ADD']:
  for version in ['BEFORE','N53e']:
   d.text((8,y+100),mode+' '+('GRASS' if mode=='NORMAL' else 'DARK')+' / '+version,font=font,fill='white')
   for i in range(count):
    sheet=old[name] if version=='BEFORE' else after[name];f=sheet.crop((i*192,0,(i+1)*192,192))
    anchor=(169 if ismax else 166) if version=='BEFORE' else (156 if ismax else 160);scale=(1.2 if ismax else 1.4) if version=='BEFORE' else 1.18
    image,changed,box=render(f,mode,anchor,scale);board.paste(image,(160+i*256,y))
    if version=='N53e':
     centre=f.crop((64,64,128,128)).getchannel('A');assert centre.getextrema()==(0,0)
     assert changed==0,(name,i,mode,changed)
     results.append(dict(file=name,frame=i,mode=mode,centralAlphaMax=0,centralVisiblePixels=0,centralRenderedRgbChanged=changed,renderedCheckBox=box))
   y+=264
 y+=32
board.save(P/'n53e-shield-proof.png')
# Same-size accepted bubble/new max beside old max; same neutral actor, actual requested blends.
close=Image.new('RGB',(1536,1024),'#1a1526');cd=ImageDraw.Draw(close);bubble=Image.open(ROOT/'art/incoming/fx_shield_bubble_8f.png').convert('RGBA').crop((0,0,192,192))
for row,mode in enumerate(['NORMAL','ADD']):
 for col,(label,f,anchor,scale) in enumerate([('ACCEPTED BUBBLE',bubble,156,1.18),('BEFORE MAX',old['fx_shield_max_8f.png'].crop((0,0,192,192)),169,1.2),('N53e MAX',after['fx_shield_max_8f.png'].crop((0,0,192,192)),156,1.18)]):
  p,_,_=render(f,mode,anchor,scale);close.paste(p.resize((512,512),Image.Resampling.NEAREST),(col*512,row*512));cd.text((col*512+8,row*512+8),label+' / '+mode+' / 2x diagnostic',font=font,fill='white')
close.save(P/'n53e-shield-hero-readability.png')
bubbleSheet=Image.open(ROOT/'art/incoming/fx_shield_bubble_8f.png').convert('RGBA');geometry=[]
for i in range(8):
 b=bubbleSheet.crop((i*192,0,(i+1)*192,146)).getchannel('A').point(lambda a:255 if a>=128 else 0).getbbox();n=after['fx_shield_max_8f.png'].crop((i*192,0,(i+1)*192,146)).getchannel('A').point(lambda a:255 if a>=128 else 0).getbbox();delta=[n[k]-b[k] for k in range(4)];assert max(abs(x) for x in delta)<=3,(i,b,n)
 geometry.append(dict(frame=i,bubbleUpperRim=b,newMaxUpperRim=n,deltaPx=delta))
for name,h in spec['n53Before'].items():
 if name not in spec['fixedFiles']:assert sha(ROOT/'art/incoming'/name)==h,name
for name,h in spec['n52Before'].items():assert sha(ROOT/'art/incoming'/name)==h,name
qa=dict(task='N53e',passed=True,files=[dict(file=n,sha256=sha(ROOT/'art/incoming'/n),cell=192,frames=current[n]['frameCount'],alphaCleanup=current[n]['provenance'].get('alphaCleanup')) for n in spec['fixedFiles']],centralNativePixelsChecked=20*64*64,centralNativeAlphaMax=0,centralRenderedChecks=results,maxGeometry=geometry,unchangedOtherN53=17,unchangedN52b=25,heroIdleFrame=0,heroSha256=rig['sha256'],heroRigSha256=sha(runtimePath),runtimeTested=False,review='Ready for Claude review; needs-revision hold preserved')
(P/'n53e-shield-qa.json').write_text(json.dumps(qa,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(json.dumps(dict(passed=True,files=2,frames=20,centreAlpha0Pixels=20*64*64,renderedRgbChanges=0,maxGeometryTolerance=3,other17Same=True,n52b25Same=True)))
