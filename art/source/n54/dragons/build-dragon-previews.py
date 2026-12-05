"""N54A1 concept compositor only. No generated creature geometry or canonical output."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib,math,numpy as np
R=Path.cwd();S=R/'art/source/n54/dragons';O=R/'docs/art-previews';WORLD=1.6875
F=lambda n:ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',n)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def textsha(p):return hashlib.sha256(p.read_bytes().decode('utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode('utf-8')).hexdigest()
def text(im,xy,t,n=22,fill='#eee3cd'):ImageDraw.Draw(im).text(xy,t,font=F(n),fill=fill)
def bbox(a,threshold=0):
 y,x=np.where(a[:,:,3]>threshold);return [int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1)] if len(x) else None

def clean(raw):
 a=np.asarray(raw.convert('RGBA')).copy();a[a[:,:,3]<=8]=0;return Image.fromarray(a,'RGBA')
def scaled(im,scale):return im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.BILINEAR)
def over(im,p,x,y):im.alpha_composite(p,(round(x),round(y)))
def thumb(im,size):
 b=im.getbbox();p=im.crop(b);scale=min(size[0]/p.width,size[1]/p.height);p=scaled(p,scale);out=Image.new('RGBA',size);over(out,p,(size[0]-p.width)/2,(size[1]-p.height)/2);return out
opts=json.loads((S/'options.json').read_text(encoding='utf-8'));generation=json.loads((S/'generation.json').read_text(encoding='utf-8'));references=json.loads((S/'reference-inputs.json').read_text(encoding='utf-8'))
runtimePath=R/'docs/art-previews/hero5-runtime-v2.json';runtime=json.loads(runtimePath.read_text(encoding='utf-8-sig'));heroSpec=runtime['classes']['mage']['states']['idle'];display=runtime['display'];heroPath=R/heroSpec['file'];assert sha(heroPath)==heroSpec['sha256'];h=Image.open(heroPath).convert('RGBA');assert h.size==(384,192);hero=h.crop((0,0,192,192));heroScreen=scaled(hero,display['drawScale']*WORLD);cards=[];records=[]
for a in opts:
 label=a['label'];stem=label.lower();rawpath=S/a['source'];posespath=S/a['poses'];raw=Image.open(rawpath).convert('RGBA');cut=clean(raw);cut.save(S/f'{stem}-concept-cutout.png');sp=a['worldPerRawPixel']*WORLD;actor=scaled(cut,sp);b=bbox(np.array(cut));screenb=bbox(np.array(actor));anchor=a['groundAnchorRaw'];body=a['bodyBoundsAnnotated'];wing=a['wingBoundsAnnotated'];torso=a['torsoBoundsAnnotated']
 camera=Image.new('RGBA',(1920,1080),'#211a2e');d=ImageDraw.Draw(camera);d.rectangle((0,0,1920,105),fill='#171320');text(camera,(35,20),f'N54 A1 / {label} {a["nameEnglish"]} / proposed game scale',30);text(camera,(35,65),'Part A concept only / camera1920x1080 =640world high / no owner selection, no runtime capture',20,fill='#bfb0c9')
 foot=[1120,916];top=[round(foot[0]-anchor[0]*sp),round(foot[1]-anchor[1]*sp)];over(camera,actor,*top);over(camera,heroScreen,560-96*.84375,916-169*.84375);d.line((400,920,1550,920),fill='#5c486c',width=2)
 bodyWorld=[(body[2]-body[0])*a['worldPerRawPixel'],(body[3]-body[1])*a['worldPerRawPixel']];wingWorld=[(wing[2]-wing[0])*a['worldPerRawPixel'],(wing[3]-wing[1])*a['worldPerRawPixel']];overallWorld=[(b[2]-b[0])*a['worldPerRawPixel'],(b[3]-b[1])*a['worldPerRawPixel']]
 text(camera,(35,960),f'HERO5 body75world =126.5625screen / {label} non-wing body {bodyWorld[1]:.1f}world high ({bodyWorld[1]/75:.2f}x hero)',22);text(camera,(35,997),f'Annotated wing span {wingWorld[0]:.1f}world / overall visible {overallWorld[0]:.1f}x{overallWorld[1]:.1f}world / uniform scale, no card-fit shrink',22);text(camera,(35,1035),'Body feature boxes are hand-annotated measurements; overall alpha bounds measured exactly. Scale is a proposal, not a canonical cell.',18,fill='#bfb0c9')
 camera.convert('RGB').save(O/f'n54-dragon-{stem}-camera.png')
 # Exact same camera exported at50% for phone inspection, never mislabeled FHD1x.
 phone=camera.convert('RGB').resize((960,540),Image.Resampling.LANCZOS);phone.save(O/f'n54-dragon-{stem}-phone.png')
 # A clearly labelled 2x game-view head/armour detail, not a second game-scale view.
 cr=a['headDetailCrop'];detailScale=sp*2;piece=cut.crop(cr).resize((round((cr[2]-cr[0])*detailScale),round((cr[3]-cr[1])*detailScale)),Image.Resampling.NEAREST);detail=Image.new('RGBA',(max(1000,piece.width+60),piece.height+140),'#211a2e');text(detail,(25,14),f'{label} head / plate detail: 2x GAME-VIEW pixel scale',25);over(detail,piece,30,60);text(detail,(25,detail.height-40),'Detail crop only / not the complete game camera or canonical sprite',18,fill='#bfb0c9');detail.convert('RGB').save(O/f'n54-dragon-{stem}-detail.png')
 p=Image.open(posespath).convert('RGBA');assert p.width==p.height and p.width%2==0;cell=p.width//2;poseRects=[];poseChecks=[];thumbs=[]
 for i in range(4):
  rect=a.get('poseCropsAnnotated',[[0,0,cell,cell],[cell,0,cell,cell],[0,cell,cell,cell],[cell,cell,cell,cell]])[i];x,y,w,hh=rect;poseRects.append(rect);part=clean(p.crop((x,y,x+w,y+hh)));arr=np.array(part);bb=bbox(arr,31);assert bb and min(bb[0],bb[1],w-bb[2],hh-bb[3])>0;part.save(S/f'{stem}-pose-{i}-guide.png');thumbs.append(thumb(part,(260,245)));poseChecks.append(dict(index=i,sourceCrop=rect,meaningfulBoundsAlpha32=bb,allUsefulArtContained=True,cropPolicy='Hand-annotated complete concept crop from generated 2x2 layout; no body altered.',rgbaSha256=hashlib.sha256(np.asarray(p.crop((x,y,x+w,y+hh))).tobytes()).hexdigest()))
 posesDark=Image.new('RGBA',p.size,'#211a2e');posesDark.alpha_composite(p);posesDark.convert('RGB').save(S/f'{stem}-poses-dark.png')
 # Swatches are actual colours sampled from the original opaque body, not invented palette claims.
 aa=np.array(raw);pixels=aa[aa[:,:,3]>=192,:3];unique=np.unique(pixels,axis=0);sw=[]
 for col in a['paletteTargets']:
  target=np.array([int(col[i:i+2],16) for i in [1,3,5]]);idx=np.argmin(((unique.astype(float)-target)**2).sum(axis=1));sw.append('#%02x%02x%02x'%tuple(unique[idx]))
 card=Image.new('RGBA',(2600,1200),'#181421');text(card,(30,18),f'{label}  {a["nameEnglish"]} / {a["nameThai"]}',36);text(card,(30,70),a['oneLineThai'],26,fill='#dec6e6');text(card,(30,115),f'{"COMPLETE OPTIONS" if len(opts)==3 else "PARTIAL A1"} {len(opts)}/3 / owner choice not recorded',22,fill='#6be0c4')
 # Camera crop kept at exact original pixels: hero126.56screen and dragon actual density unchanged.
 cameraCrop=[350,230,1600,940];over(card,camera.crop(cameraCrop),20,185);text(card,(25,160),'GAME-SCALE CAMERA CROP 1:1 / full1920x1080 camera supplied separately',21);text(card,(1340,160),'HEAD / ARMOUR DETAIL 2x GAME-VIEW',22)
 over(card,piece,1450,180)
 # Deliberately small concept thumbnails, explicitly not game-scale or animation frames.
 for i,th in enumerate(thumbs):
  x=1350+i*285;over(card,th,x,880);caption=a['ultimateLabel'] if i==0 else a['attackLabels'][i-1];text(card,(x,1130),('ULT: ' if i==0 else f'ATTACK{i}: ')+caption,16)
 text(card,(25,1060),f'Non-wing body incl.{a["headCount"]} heads/crown: {bodyWorld[1]:.1f}world high / wing span {wingWorld[0]:.1f}world',21)
 for i,col in enumerate(sw):x=30+i*145;d=ImageDraw.Draw(card);d.rectangle((x,1110,x+125,1144),fill=col);text(card,(x,1150),col,17)
 cards.append(card)
 records.append(dict(**a,sourceSize=list(raw.size),sourceSha256=sha(rawpath),poseSourceSize=list(p.size),poseSourceSha256=sha(posespath),sourceRawUnchanged=True,cleanup='Only alpha<=8 nearzero background fringe cleared in derived concept guides. No body shape scripted or palette quantized.',rawOverallBoundsAlpha8=b,bodyFeatureBoundsHandAnnotated=body,torsoFeatureBoundsHandAnnotated=torso,wingFeatureBoundsHandAnnotated=wing,measurementPolicy='Body includes original heads/necks/crown, torso, limbs and tail; excludes wings/emitted fire. Feature boxes hand-annotated, not automatic semantic masks or runtime collisions. Overall alpha extent exact after declared cleanup.',proposedWorld=dict(bodyDimensions=bodyWorld,wingDimensions=wingWorld,overallVisibleDimensions=overallWorld,torsoDimensions=[(torso[2]-torso[0])*a['worldPerRawPixel'],(torso[3]-torso[1])*a['worldPerRawPixel']],bodyHeightHeroRatio=bodyWorld[1]/75),camera=dict(screen=[1920,1080],worldHeight=640,worldWidth=1920/WORLD,worldScale=WORLD,rawPixelToWorld=a['worldPerRawPixel'],rawPixelToScreen=sp,uniformScale=True,notFittedToCard=True,anchorScreen=foot,rawGroundAnchor=anchor,rawCanvasTopLeftScreen=top,measuredVisibleAlpha8BoundsScreen=[screenb[0]+top[0],screenb[1]+top[1],screenb[2]+top[0],screenb[3]+top[1]]),detail=dict(cropRaw=cr,relativeGameViewScale=2,notGameScale=True),card=dict(size=[2600,1200],cameraCropOriginalPixels=cameraCrop,cameraCropDisplayScale=1,poseThumbnailsNotGameScale=True),phone=dict(path=f'docs/art-previews/n54-dragon-{stem}-phone.png',size=[960,540],exportScale=.5,heroNominalBodyScreen=63.28125),paletteSwatchesActualSamples=sw,poseCrops=poseRects,poseChecks=poseChecks,ownerSelected=False,partBReady=False))
 # Source-prompt/raw invariant, exact bytes of the generator source retained.
 for row in generation:
  if row['option']!=label:continue
  assert sha(R/row['source'])==row['sourceSha256'];assert (R/row.get('promptFile',str((S/(stem+'-'+('base' if row['kind']=='base' else 'poses')+'.prompt.txt')).relative_to(R)))).read_text(encoding='utf-8')==row['prompt']
canvas=Image.new('RGBA',(2600,1200*len(cards)),'#181421')
for i,card in enumerate(cards):over(canvas,card,0,i*1200)
canvas.convert('RGB').save(O/'n54-dragon-options.png')
# Old empty scale template is superseded by the actual first option camera; filename retained for links.
Image.open(O/f'n54-dragon-{opts[0]["label"].lower()}-camera.png').save(O/'n54-dragon-scale-guide.png')
m=dict(task='N54-A1 PartA only',deliveredOptions=len(opts),expectedOptions=3,complete=len(opts)==3,ownerChoice=None,partBReady=False,canonicalFilesProduced=0,directOwnerReferenceReady=True,latestScope='Original multihead purple/teal concepts; external poster used only for mood. A5/guardians/arena belong to other producers.',references=references,hero=dict(source=heroPath.relative_to(R).as_posix(),sha256=sha(heroPath),sourceSheetSize=list(h.size),runtimeContract=runtimePath.relative_to(R).as_posix(),runtimeContractHashPolicy='sha256-utf8-lf',runtimeContractSha256=textsha(runtimePath),frame=0,cell=192,bodyNative=150,bodyWorld=75,nominalBodyScreen=126.5625,renderCanvas=list(heroScreen.size),originNative=[96,169],visibleSourceBoundsIncludingHatWeapon=bbox(np.asarray(hero)),animated=False),options=records,generationManifest='art/source/n54/dragons/generation.json',sourceCode=dict(path='art/source/n54/dragons/build-dragon-previews.py',hashPolicy='sha256-utf8-lf',sha256=textsha(S/'build-dragon-previews.py')),review='W1 visually inspected full dark source, all four poses, actual FHD camera, option card and phone proof. Head independent review pending. Raw concepts are not canonical palette/alpha/nativeCOPY production.',runtimeClaimed=False)
(O/'n54-dragon-manifest.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n');(S/'waiting-reference-state.json').write_text(json.dumps(dict(historicalTemplate='55ddf02 filename-only wait superseded',currentReferencesReady=True,authorization='Headrestart3649e2a after X3 slot release; owner directattachment accepted',dragonOptionsGenerated=len(opts),partBReady=False,ownerChoice=None),indent=2)+'\n',encoding='utf-8',newline='\n');print('Built options',len(opts),'actual world sizes',[(a['label'],a['proposedWorld']) for a in records])
