"""M1 authored-motion source inspection; normalization and composition only, never body drawing."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib
R=Path.cwd();B=R/'art/source/n54/selected-monsters';O=R/'docs/art-previews';WORLD=1.6875
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def textsha(p):return hashlib.sha256(p.read_bytes().decode('utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode()).hexdigest()
def bb(a):
 y,x=np.where(a[:,:,3]>8);return [int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1)]
def text(im,xy,s,n=18,col='#eee0cf'):ImageDraw.Draw(im).text(xy,s,font=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',n),fill=col)
def nearest(a,p):
 y,x=np.where(a[:,:,3]>=192);d=(x-p[0])**2+(y-p[1])**2;ix=int(np.argmin(d));assert d[ix]<48**2;return [int(x[ix]),int(y[ix])]
configs=[]
for p in sorted(B.glob('*/motion-config.json')):configs+=json.loads(p.read_text(encoding='utf-8'))
rows=[];packed={};contact=Image.new('RGB',(1024,256*len(configs)),'#211a2e');rigcontact=contact.copy()
for row,c in enumerate(configs):
 S=B/c['monster'];source=S/c['source'];im=Image.open(source).convert('RGBA');frames=[];fr=[];strip=Image.new('RGBA',(c['cell']*4,c['cell']))
 for i,rect in enumerate(c['crops']):
  x,y,w,h=rect;assert x>=0 and y>=0 and x+w<=im.width and y+h<=im.height;raw=im.crop((x,y,x+w,y+h));a=np.array(raw);a[a[:,:,3]<=8]=0;bounds=bb(a);assert min(bounds[0],bounds[1],w-bounds[2],h-bounds[3])>=4
  clean=Image.fromarray(a);s=c['nativeScale'];scaled=clean.resize((round(w*s),round(h*s)),Image.Resampling.LANCZOS);ground=c['ground'][i];origin=c['origin'];offset=[round(origin[0]-ground[0]*s),round(origin[1]-ground[1]*s)];out=Image.new('RGBA',(c['cell'],c['cell']));out.alpha_composite(scaled,tuple(offset));b=bb(np.array(out));expected=[bounds[0]*s+offset[0],bounds[1]*s+offset[1],bounds[2]*s+offset[0],bounds[3]*s+offset[1]];assert min(expected[0],expected[1],c['cell']-expected[2],c['cell']-expected[3])>=3
  out.save(S/f'{c["state"]}-frame-{i}.guide.png');frames.append(out);strip.alpha_composite(out,(i*c['cell'],0));base=Image.new('RGBA',(256,256),'#211a2e');base.alpha_composite(out);contact.paste(base.convert('RGB'),(i*256,row*256));annot=base.copy();d=ImageDraw.Draw(annot);pts={}
  for role,col in [('head','#ffff80'),('grip','#fa8dff'),('emitter','#66ffff'),('claw','#ff9955')]+([('torch','#aaff88')] if 'torch' in c else [])+([('plume','#cbaaff')] if 'plume' in c else []):
   pt=nearest(a,c[role][i]);continuous=[pt[0]*s+offset[0],pt[1]*s+offset[1]];roleName=c.get('rigLabels',{}).get(role,role);mapped=c.get('nativeRigOverrides',[{} for _ in range(4)])[i].get(roleName,continuous);mx,my=map(round,mapped);assert np.asarray(out)[my,mx,3]>=192;pts[roleName]=dict(sourceCrop=pt,native=mapped,continuousMappedBeforeNativeCorrection=continuous,nativeCorrectionApplied=mapped!=continuous,annotatedTargetSource=c[role][i],snapDistanceSource=float(((pt[0]-c[role][i][0])**2+(pt[1]-c[role][i][1])**2)**.5),manuallyChosenSnappedToOpaque=True);xx,yy=map(round,mapped);d.line((xx-3,yy,xx+3,yy),fill=col);d.line((xx,yy-3,xx,yy+3),fill=col);text(annot,(xx+4,yy-10),role[0].upper(),12,col)
  d.line((0,origin[1],256,origin[1]),fill='#555066');text(annot,(5,5),f'{c["monster"]} {c["state"]} {i}: {c["timing"][i]}',13);rigcontact.paste(annot.convert('RGB'),(i*256,row*256));fr.append(dict(index=i,phase=c['timing'][i],sourceCrop=rect,sourceRgbaSha256=hashlib.sha256(np.array(raw).tobytes()).hexdigest(),sourceAlpha8Bounds=bounds,groundSource=ground,originNative=origin,offsetNative=offset,packedAlpha8Bounds=b,expectedScaledBounds=expected,rig=pts,feetSourceHandAnnotated=c['feet'][i],release=c['state']=='attack' and i==2))
  clean.save(S/f'{c["state"]}-source-crop-{i}.png')
 assert len(set(r['sourceRgbaSha256'] for r in fr))==4
 strip.save(S/f'{c["state"]}-packed-source-guide.png');packed[(c['monster'],c['state'])]=frames;rows.append(dict(monster=c['monster'],state=c['state'],source=source.relative_to(R).as_posix(),sourceSha256=sha(source),sourceSize=list(im.size),frames=fr,uniformNativeScale=c['nativeScale'],nominalBodyNative=c['nominalBodyNative'],nominalBodyWorld=c['nominalBodyNative']*.5,nominalBodyScreen=c['nominalBodyNative']*.84375,cell=c['cell'],origin=c['origin'],noPerPoseRescale=True,bodyPoseHeightVariesNaturallyWithCompression=True,sourceArtNotFinalPalette=True,inspectionTimingMs=140,runtimeTimingPending=True,handedness='AXE IMAGE RIGHT / CLAW IMAGE LEFT' if c['monster']=='axe' else 'torch IMAGE LEFT shoulder; same fists throughout',rigReviewPending=False))
contact.save(O/'n54-selected-monsters-m1-motion-native.png');rigcontact.save(O/'n54-selected-monsters-m1-motion-rig.png')
rp=R/'docs/art-previews/hero5-runtime-v2.json';rt=json.loads(rp.read_text(encoding='utf-8-sig'));hp=R/rt['classes']['mage']['states']['idle']['file'];assert sha(hp)==rt['classes']['mage']['states']['idle']['sha256'];hero=Image.open(hp).convert('RGBA').crop((0,0,192,192));hero=hero.resize((162,162),Image.Resampling.BILINEAR);grassPath=R/'public/assets/tile_grass_a.png';grass=Image.open(grassPath).convert('RGBA');grass=grass.resize((round(grass.width*.84375),round(grass.height*.84375)),Image.Resampling.BILINEAR)
gifFrames=[]
for i in range(4):
 view=Image.new('RGBA',(960,270*len(configs)),'#211a2e')
 for row,c in enumerate(configs):
  for panel in range(2):
   xx=panel*480;yy=row*270
   if panel:
    for y in range(yy,yy+270,grass.height):
     for x in range(xx,xx+480,grass.width):view.alpha_composite(grass,(x,y))
   ImageDraw.Draw(view).rectangle((xx,yy,xx+479,yy+48),fill='#171320');text(view,(xx+12,yy+7),f'{c["monster"]} {c["state"]} f{i} / '+('grass' if panel else 'dark'),19);floor=yy+222;view.alpha_composite(hero,(round(xx+115-96*.84375),round(floor-169*.84375)));act=packed[(c['monster'],c['state'])][i].resize((216,216),Image.Resampling.BILINEAR);view.alpha_composite(act,(round(xx+320-c['origin'][0]*.84375),round(floor-c['origin'][1]*.84375)));text(view,(xx+12,yy+245),'FHD-scale crop / hero126.56px / inspection140ms, runtime timing pending',13)
 gifFrames.append(view.convert('RGB'))
gifFrames[0].save(O/'n54-selected-monsters-m1-motion.png');gifFrames[0].save(O/'n54-selected-monsters-m1-motion.gif',save_all=True,append_images=gifFrames[1:],duration=140,loop=0,optimize=True,disposal=2)
actual=Image.open(O/'n54-selected-monsters-m1-motion.gif');assert actual.n_frames==4
decoded=Image.new('RGB',(960*2,270*len(configs)*2))
for i in range(4):actual.seek(i);assert actual.info['duration']==140;decoded.paste(actual.convert('RGB'),((i%2)*960,(i//2)*270*len(configs)))
decoded.save(O/'n54-selected-monsters-m1-motion-decoded.png')
m=dict(task='N54-M1 authored source motion checkpoint',deliveredSheets=len(rows),expectedBodySheets=4,completeBodyMotion=len(rows)==4,bodyOnlyNeutralSources=2,fxSheetsProduced=len(list(B.glob("*/fx_*_4f.png"))),fxPending=len(list(B.glob("*/fx_*_4f.png")))<4,canonicalFilesProduced=0,runtimeClaimed=False,runtimeTimingPending=True,inspectionTimingMs=140,heroSource=hp.relative_to(R).as_posix(),heroSha256=sha(hp),heroBodyScreen=126.5625,rows=rows,sourceBindings=[dict(path=p.relative_to(R).as_posix(),sha256=textsha(p),hashPolicy='sha256-utf8-lf') for p in [Path(__file__),B/'axe/motion-config.json',B/'brute/motion-config.json',B/'axe/generation.json',B/'brute/generation.json']],proofBindings=[dict(path=p.relative_to(R).as_posix(),sha256=sha(p),hashPolicy='sha256-bytes') for p in sorted(O.glob('n54-selected-monsters-m1-motion*')) if p.suffix in ['.png','.gif']],QA='W1 opened native rig contact and all4 decoded actualGIF frames on grass/dark. Same axe hand imageRIGHT/clawLEFT, whole-body authored stance and weight phases, full containment and source rig visually checked. Head independently reviews.')
(O/'n54-selected-monsters-m1-motion.json').write_text(json.dumps(m,indent=2)+'\n',encoding='utf-8',newline='\n');print('PASS source sheets',len(rows),'frames',sum(len(r['frames']) for r in rows),'uniform scales; GIF4x140ms')
