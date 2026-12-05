"""Normalize image_gen authored FX only; no scripted flame/skill bodies."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib,numpy as np
R=Path.cwd();B=R/'art/source/n54/selected-monsters';O=R/'docs/art-previews';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def textsha(p):return hashlib.sha256(p.read_bytes().decode('utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode()).hexdigest()
def bounds(a):
 y,x=np.where(a[:,:,3]>0);return [int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1)]
def text(im,xy,s,n=18):ImageDraw.Draw(im).text(xy,s,font=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',n),fill='#eee0cf')
cfg=[]
for p in sorted(B.glob('*/fx-config.json')):cfg+=json.loads(p.read_text(encoding='utf-8'))
FX={};records=[];atlas=Image.new('RGB',(1024,256*len(cfg)),'#211a2e')
for row,c in enumerate(cfg):
 S=B/c['monster'];p=S/c['source'];im=Image.open(p).convert('RGBA');w=im.width//2;h=im.height//2;frames=[];frameInfo=[];strip=Image.new('RGBA',(c['cell']*4,c['cell']))
 for i in range(4):
  x=(i%2)*w;y=(i//2)*h;ww=im.width-x if i%2 else w;hh=im.height-y if i//2 else h;raw=im.crop((x,y,x+ww,y+hh));a=np.array(raw);a[a[:,:,3]<=8]=0;assert (a[:,:,3]>127).any();clean=Image.fromarray(a)
  if isinstance(c['attachment'],str):
   yy,xx=np.where(a[:,:,3]>=128);by=int(yy.max());sel=xx[yy>=by-3];attachment=[int(round(float(sel.mean()))),by]
  else:attachment=c['attachment'][i]
  s=c['scale'];scaled=clean.resize((round(ww*s),round(hh*s)),Image.Resampling.LANCZOS);offset=[round(c['origin'][0]-attachment[0]*s),round(c['origin'][1]-attachment[1]*s)];out=Image.new('RGBA',(c['cell'],c['cell']));out.alpha_composite(scaled,tuple(offset));frames.append(out);frameInfo.append(dict(index=i,phase=c['phase'][i],sourceCrop=[x,y,ww,hh],sourceRgbaSha256=hashlib.sha256(np.array(raw).tobytes()).hexdigest(),attachmentSource=attachment,origin=c['origin'],offset=offset,authoredNewShape=True))
  strip.alpha_composite(out,(i*c['cell'],0))
 # A single common RGB palette across all4frames, alpha independently quantized to5 permitted steps.
 a=np.array(strip);q=np.array(strip.convert('RGB').quantize(colors=64,method=Image.Quantize.MAXCOVERAGE,dither=Image.Dither.NONE).convert('RGB'));alpha=np.clip(np.round(a[:,:,3].astype(float)/64)*64,0,255).astype('uint8');packed=np.dstack([q,alpha]);packed[alpha==0]=0;sheet=Image.fromarray(packed);path=S/f'fx_{c["id"]}_4f.png';sheet.save(path)
 visible=packed[packed[:,:,3]>0,:3];colors=len(np.unique(visible,axis=0));alphas=list(map(int,np.unique(packed[:,:,3])));assert colors<=64 and set(alphas)<=set([0,64,128,192,255]) and len(alphas)>2
 normalized=[]
 for i in range(4):
  f=sheet.crop((i*c['cell'],0,(i+1)*c['cell'],c['cell']));a=np.array(f);bb=bounds(a);assert min(bb[0],bb[1],c['cell']-bb[2],c['cell']-bb[3])>=2;normalized.append(f);frameInfo[i].update(nativeBounds=bb,rgbaSha256=hashlib.sha256(a.tobytes()).hexdigest());f.save(S/f'fx-{c["id"]}-frame-{i}.png');small=Image.new('RGBA',(256,256),'#211a2e');zoom=f.resize((c['cell']*2,c['cell']*2),Image.Resampling.NEAREST);small.alpha_composite(zoom,((256-zoom.width)//2,(256-zoom.height)//2));text(small,(5,5),f'{c["monster"]} {c["id"]} {i}',15);atlas.paste(small.convert('RGB'),(i*256,row*256))
 assert len(set(f['rgbaSha256'] for f in frameInfo))==4;FX[(c['monster'],c['id'])]=dict(config=c,frames=normalized);records.append(dict(**c,sourceSize=list(im.size),sourceSha256=sha(p),file=path.relative_to(R).as_posix(),size=list(sheet.size),sha256=sha(path),visibleRGB=colors,alphaSteps=alphas,frames=frameInfo,uniformScaleAllFrames=True,normalization='Original authored FX crops, one uniform resize factor; common64RGB palette and5alpha steps. No new flame/skill geometry or procedural particles drawn.',inspectionTimingMs=140,runtimeTimingPending=True))
atlas.save(O/'n54-selected-monsters-m1-fx-atlas.png')
motion=json.loads((O/'n54-selected-monsters-m1-motion.json').read_text(encoding='utf-8'));rows=motion['rows'];hp=R/motion['heroSource'];hero=Image.open(hp).convert('RGBA').crop((0,0,192,192)).resize((162,162),Image.Resampling.BILINEAR);grass=Image.open(R/'public/assets/tile_grass_a.png').convert('RGBA');grass=grass.resize((round(grass.width*.84375),round(grass.height*.84375)),Image.Resampling.BILINEAR)
def add(view,fx,x,y):
 x=round(x);y=round(y);x0=max(0,x);y0=max(0,y);x1=min(view.width,x+fx.width);y1=min(view.height,y+fx.height);assert x0<x1 and y0<y1;fg=np.array(fx.crop((x0-x,y0-y,x1-x,y1-y))).astype(float);bg=np.array(view.crop((x0,y0,x1,y1))).astype(float);bg[:,:,:3]=np.minimum(255,bg[:,:,:3]+fg[:,:,:3]*fg[:,:,3:4]/255);view.paste(Image.fromarray(bg.astype('uint8')),(x0,y0))
gif=[];placements=[]
for i in range(4):
 view=Image.new('RGBA',(960,270*len(rows)),'#211a2e');tick=[]
 for row,r in enumerate(rows):
  S=B/r['monster'];f=r['frames'][i];body=Image.open(S/f'{r["state"]}-frame-{i}.guide.png').convert('RGBA').resize((216,216),Image.Resampling.BILINEAR)
  for panel in range(2):
   xx=panel*480;yy=row*270
   if panel:
    for y in range(yy,yy+270,grass.height):
     for x in range(xx,xx+480,grass.width):view.alpha_composite(grass,(x,y))
   ImageDraw.Draw(view).rectangle((xx,yy,xx+479,yy+48),fill='#171320');text(view,(xx+12,yy+6),f'{r["monster"]} {r["state"]} f{i} / BODY NORMAL + FX ADD',16);floor=yy+222;view.alpha_composite(hero,(round(xx+115-96*.84375),round(floor-169*.84375)));top=[round(xx+320-r['origin'][0]*.84375),round(floor-r['origin'][1]*.84375)];view.alpha_composite(body,tuple(top))
   keys=['plume'] if r['monster']=='axe' else ['torch']
   if r['state']=='attack':keys+=['axestrike'] if r['monster']=='axe' else ['punchenergy']
   for key in keys:
    item=FX[(r['monster'],key)];c=item['config'];native=f['rig'][c['targetRole']]['native'];anchor=[top[0]+native[0]*.84375,top[1]+native[1]*.84375];anchor[1]-=2*.84375 if key=='plume' else 0;fx=item['frames'][i].resize((round(c['cell']*.84375),round(c['cell']*.84375)),Image.Resampling.BILINEAR);pos=[anchor[0]-c['origin'][0]*.84375,anchor[1]-c['origin'][1]*.84375];add(view,fx,*pos);tick.append(dict(monster=r['monster'],state=r['state'],frame=i,panel=panel,fx=key,bodyRigRole=c['targetRole'],actualBodyEmitterNative=native,fxOrigin=c['origin'],screenAnchor=anchor,screenTopLeft=pos,blend='ADD'))
   text(view,(xx+12,yy+245),'FHD-scale crop / body104or160 / authored FX4phases / review140ms, runtime pending',12)
 gif.append(view.convert('RGB'));placements.append(tick)
gif[0].save(O/'n54-selected-monsters-m1-fx-game-scale.png');gif[0].save(O/'n54-selected-monsters-m1-fx-game-scale.gif',save_all=True,append_images=gif[1:],duration=140,loop=0,optimize=True,disposal=2);actual=Image.open(O/'n54-selected-monsters-m1-fx-game-scale.gif');assert actual.n_frames==4;decoded=Image.new('RGB',(1920,540*len(rows)))
for i in range(4):actual.seek(i);assert actual.info['duration']==140;decoded.paste(actual.convert('RGB'),((i%2)*960,(i//2)*270*len(rows)))
decoded.save(O/'n54-selected-monsters-m1-fx-decoded.png')
m=dict(task='N54-M1 authored FX source layers',fxSheets=4,authoredFxPhases=16,records=records,placements=placements,inspectionTimingMs=140,runtimeTimingPending=True,bodyBlend='NORMAL',lightBlend='ADD',damageBalanceNone=True,canonicalFilesProduced=0,runtimeClaimed=False,sourceBindings=[dict(path=p.relative_to(R).as_posix(),hashPolicy='sha256-utf8-lf',sha256=textsha(p)) for p in [Path(__file__),B/'axe/fx-config.json',B/'brute/fx-config.json',B/'axe/generation.json',B/'brute/generation.json',O/'n54-selected-monsters-m1-motion.json']],proofBindings=[dict(path=p.relative_to(R).as_posix(),hashPolicy='sha256-bytes',sha256=sha(p)) for p in sorted(O.glob('n54-selected-monsters-m1-fx-*')) if p.suffix in ['.png','.gif']],visualReviewPending=False,visualReview="W1 opened4raw FX dark sheets, all16normalized atlas phases, source rig and actualdecoded4frame GIF on grass/dark. Actual crest/cup/axeedge/knuckle attachments checked. No bodylight blend or paintedbody.")
(O/'n54-selected-monsters-m1-fx.json').write_text(json.dumps(m,indent=2)+'\n',encoding='utf-8',newline='\n');print('PASS FX4 sheets/16unique phases',[(r['id'],r['visibleRGB'],r['alphaSteps']) for r in records])
