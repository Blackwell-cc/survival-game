"""N54-M1 neutral identity checkpoint only; generated bodies are never drawn by code."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import hashlib,json,numpy as np
R=Path.cwd();B=R/'art/source/n54/selected-monsters';O=R/'docs/art-previews';WORLD=1.6875
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def textsha(p):return hashlib.sha256(p.read_bytes().decode('utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode()).hexdigest()
def txt(im,pos,s,size=22,col='#eee0cf'):ImageDraw.Draw(im).text(pos,s,font=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',size),fill=col)
def bounds(a):
 y,x=np.where(a[:,:,3]>8);return [int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1)]
def scale(im,s,method=Image.Resampling.BILINEAR):return im.resize((round(im.width*s),round(im.height*s)),method)
cfg=json.loads((B/'axe/neutral-config.json').read_text(encoding='utf-8'));runtimePath=R/'docs/art-previews/hero5-runtime-v2.json';runtime=json.loads(runtimePath.read_text(encoding='utf-8-sig'));hs=runtime['classes']['mage']['states']['idle'];heroPath=R/hs['file'];assert sha(heroPath)==hs['sha256'];hero=Image.open(heroPath).convert('RGBA').crop((0,0,192,192));hero=scale(hero,.84375)
grassPath=R/'public/assets/tile_grass_a.png';grass=Image.open(grassPath).convert('RGBA');grass=scale(grass,.5*WORLD)
proof=Image.new('RGBA',(1920,1080),'#211a2e');detail=Image.new('RGBA',(1760,1040),'#211a2e');records=[];sources=[]
for i,c in enumerate(cfg):
 who=c['id'];S=B/who;rawpath=S/'neutral.raw.png';raw=Image.open(rawpath).convert('RGBA');a=np.array(raw);a[a[:,:,3]<=8]=0;cut=Image.fromarray(a);cut.save(S/'neutral.guide.png');bb=bounds(a);body=c['bodyBoundsHandAnnotated'];wpp=c['bodyWorldProposal']/(body[3]-body[1]);display=wpp*WORLD;actor=scale(cut,display);ground=c['groundAnchorRaw'];floor=425+i*540
 for panel in range(2):
  x=panel*960;y=i*540
  if panel:
   for gy in range(y,y+540,grass.height):
    for gx in range(x,x+960,grass.width):proof.alpha_composite(grass,(gx,gy))
  ImageDraw.Draw(proof).rectangle((x,y,x+959,y+100),fill='#171320');txt(proof,(x+25,y+15),f'N54-M1 / {who.upper()} / '+('actual grass' if panel else 'dark floor'),27);txt(proof,(x+25,y+58),'Neutral source identity review / exact proposed game scale',19)
  ImageDraw.Draw(proof).ellipse((x+206,floor-6,x+292,floor+7),fill='#171423a0');ImageDraw.Draw(proof).ellipse((x+540,floor-7,x+670,floor+7),fill='#171423a0');proof.alpha_composite(hero,(round(x+250-96*.84375),round(floor-169*.84375)));tl=[round(x+610-ground[0]*display),round(floor-ground[1]*display)];proof.alpha_composite(actor,tl)
  txt(proof,(x+25,y+459),f'HERO5 body75world =126.5625screen / {who} proposed body{c["bodyWorldProposal"]}world ={c["bodyWorldProposal"]*WORLD:.2f}screen',19);txt(proof,(x+25,y+492),'Uniform source scale; external plume/torch included for identity only, body-only motion source pending.',17)
 # Large source inspection only, no misleading game-scale label.
 x=20+i*880;txt(detail,(x+20,20),who.upper()+' / selected monster identity',29);txt(detail,(x+20,66),'SOURCE INSPECTION FIT / not game scale / no poster crop',20,col='#6be0c4');large=scale(cut,760/1254);detail.alpha_composite(large,(x+35,145));txt(detail,(x+20,935),'Full generated body + inherent weapon/armour; external flame cleanup follows head review.',17);txt(detail,(x+20,975),'No canonical files / no motion or FX sheet generated at this checkpoint.',18)
 gen=json.loads((S/'generation.json').read_text(encoding='utf-8'))
 for g in gen:
  if g["kind"]!="neutral-identity-checkpoint":continue
  assert sha(R/g['source'])==g['sourceSha256'];assert (R/g['promptFile']).read_text(encoding='utf-8')==g['prompt'];sources.append(dict(path=g['source'],sha256=g['sourceSha256'],exactPromptVerified=True,alphaZeroPixels=int((np.array(raw)[:,:,3]==0).sum()),nearOpaquePixels=int((np.array(raw)[:,:,3]>=192).sum())))
 assert min(bb[0],bb[1],raw.width-bb[2],raw.height-bb[3])>30
 records.append(dict(**c,source=rawpath.relative_to(R).as_posix(),sourceSha256=sha(rawpath),rawSize=list(raw.size),overallAlpha8Bounds=bb,marginAlpha8=[bb[0],bb[1],raw.width-bb[2],raw.height-bb[3]],bodyMeasurementPolicy='Hand-annotated solid armoured monster extent; excludes external plume/torch and axe above helmet. Brute includes natural shoulder/back spikes. Not a HERO5 copied rig or runtime collision.',worldPerRawPixel=wpp,sourceToScreen=display,screenBodyHeight=c['bodyWorldProposal']*WORLD,overallWorldSize=[(bb[2]-bb[0])*wpp,(bb[3]-bb[1])*wpp],doubleDensityOverallExtent=[(bb[2]-bb[0])*wpp*2,(bb[3]-bb[1])*wpp*2],possibleNativeCell=160 if who=='axe' else 192,cellLocked=False,groundPointPolicy='Measured source feet/contact, not copied HERO5 anchors',cleanup='Only alpha<=8 nearzero fringe cleared in derived guide, original bytes unchanged.',bodyOnlyMotionSourceReady=False,externalFlameIncludedForIdentity=True))
proof.convert('RGB').save(O/'n54-selected-monsters-m1-game-scale.png');proof.convert('RGB').resize((960,540),Image.Resampling.LANCZOS).save(O/'n54-selected-monsters-m1-phone.png');detail.convert('RGB').save(O/'n54-selected-monsters-m1-identity.png')
code=Path(__file__);m=dict(task='N54-M1',checkpoint='neutral-two-identities',headReviewPending=False,headNeutralIdentityPassed=True,ownerIdentitySelected=True,anotherOwnerChoiceRequired=False,motionSourceProduced=False,fxSheetProduced=False,canonicalFilesProduced=0,runtimeClaimed=False,hero=dict(runtimeContract=runtimePath.relative_to(R).as_posix(),runtimeContractHashPolicy='sha256-utf8-lf',runtimeContractSha256=textsha(runtimePath),source=heroPath.relative_to(R).as_posix(),sha256=sha(heroPath),cell=192,frame=0,bodyNative=150,bodyWorld=75,bodyScreen=126.5625,drawScale=.5,worldScale=WORLD,groundOrigin=[96,169],neutralHeld=True),grass=dict(source=grassPath.relative_to(R).as_posix(),sha256=sha(grassPath)),measurements=records,sources=sources,sourceBindings=[dict(path=p.relative_to(R).as_posix(),hashPolicy='sha256-utf8-lf',sha256=textsha(p)) for p in [code,B/'axe/neutral-config.json',B/'axe/generation.json',B/'brute/generation.json']],proofs=[dict(path=p.relative_to(R).as_posix(),sha256=sha(p),hashPolicy='sha256-bytes') for p in [O/'n54-selected-monsters-m1-game-scale.png',O/'n54-selected-monsters-m1-phone.png',O/'n54-selected-monsters-m1-identity.png']],visualReview='W1 opened both full dark source cutouts, source identity board, FHD dark/actual grass game-scale proof and phone export. Complete weapon/claw/fists/feet and selected monster shapes readable. Head independent review required before motion/FX sources.',sourcePaletteAndAlphaAreRawConceptNotNativeCaps=True)
(O/'n54-selected-monsters-m1-neutral.json').write_text(json.dumps(m,indent=2)+'\n',encoding='utf-8',newline='\n');print('PASS2 raw exact prompts/bytes, transparency and full containment; proposed screens',[(r['id'],r['screenBodyHeight'],r['doubleDensityOverallExtent']) for r in records])
