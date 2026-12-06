"""Build selected fire runtime and an actual production-mouth alignment proof, without changing source art."""
import hashlib
import json
import math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps
R=Path(__file__).resolve().parents[3]
def load(p):return json.loads((R/p).read_text(encoding='utf-8-sig'))
def sha(p):return hashlib.sha256((R/p).read_bytes()).hexdigest()
def lfsha(p):return hashlib.sha256((R/p).read_text(encoding='utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode()).hexdigest()
def save(p,obj):(R/p).write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
m=load('docs/art-previews/n54-boss-fire.json');a=load('docs/art-previews/n54-boss-production-attacks-a.json')
body=next(x for x in a['records'] if x['state']=='breath_charge');release=body['frames'][3]
assert sha(body['file']['path'])==body['file']['sha256']
assert load('docs/art-previews/n54-boss-production-attacks-a-head-qa.json')['nativeVisualAccepted']
bindings={'sourceManifest':'docs/art-previews/n54-boss-production-attacks-a.json',
          'sourceManifestSHA256_UTF8_LF':lfsha('docs/art-previews/n54-boss-production-attacks-a.json'),
          'sourceBody':body['file'],'state':'breath_charge','frame':3,'cell':384,'drawScale':1,
          'groundOrigin':[192,352],'normalizedOrigin':[.5,11/12],
          'threeActualMouths':release['rig']['mouths'],
          'bodySourceHeadAccepted':True,'bodyCanonicalSelected':False,'bodyPipeline384Pending':True,
          'eventScope':'release-frame3 proposal; Code owns authoritative attack timing/damage',
          'coordinates':'Feature integerXY indexes sample pixels; render their centres atXY+.5. Ground origin is continuous image-edge pivot. Pixel mirror383-x, continuous384-x, angle360-angle.'}
registry=[];effects=[]
for s in m['records']:
    p='art/incoming/'+s['file'];assert sha(p)==s['candidate']['sha256']
    registry.append({'file':s['file'],'size':s['size'],'cell':s['nativeCell'],'frames':s['frames']})
    effects.append({'part':s['part'],'file':p,'sha256':sha(p),'cell':s['nativeCell'],'frames':s['frameCount'],
                    'nativeSize':s['size'],'nativeOrigin':s['origin'],
                    'originNormalized':[v/s['nativeCell'] for v in s['origin']],
                    'drawScaleProposal':s['drawScaleProposal'],'anchorMode':s['worldAnchorMode'],
                    'alphaPolicy':s['alphaPolicy'],'sampling':'LINEAR for FX only; preserve actor sampling',
                    'timelineProposal':m['timingProposals'][s['part']],
                    'perFrame':[{'index':f['index'],'phase':f['phase'],'bounds':f['bounds'],
                                 'RGBA_SHA256':f['rgbaSHA256'],'nativeSockets':f.get('nativeSockets',{}),
                                 'origin':f['nativeOrigin']} for f in s['frames']]})
outdir=R/'art/source/n54/boss-fire-delivery';outdir.mkdir(parents=True,exist_ok=True)
save('art/source/n54/boss-fire-delivery/registry.json',{'assets':registry})

# Two measured sockets determine a uniform FX-only similarity transform. Body never rotates/scales per pose.
camera=1.6875;panel=Image.new('RGBA',(960,1080),(24,20,37,255))
tile=Image.open(R/'art/source/n54/lair-ground/native/lair_tile_scorched_stone_a.png').convert('RGBA').resize((108,108),Image.Resampling.BILINEAR)
for y in range(0,1080,108):
    for x in range(0,960,108):panel.alpha_composite(tile,(x,y))
bodyim=Image.open(R/body['file']['path']).convert('RGBA').crop((1152,0,1536,384))
bscaled=bodyim.resize((648,648),Image.Resampling.BILINEAR)
bossground=np.array([330.,840.]); bodytopleft=bossground-np.array([192.,352.])*camera
panel.alpha_composite(bscaled,tuple(np.rint(bodytopleft).astype(int)))
mouth=next(x for x in bindings['threeActualMouths'] if x['id']=='farLower')
mouthindex=np.array(mouth['logicalAperture']['point'],dtype=float)
start=bossground+(mouthindex+.5-np.array([192,352]))*camera
angle=math.radians(mouth['angleDegreesCW0Up']);direction=np.array([math.sin(angle),-math.cos(angle)])
end=start+direction*140*camera
heroPath='art/incoming/hero_warrior_legendary_idle_2f.png'
hero=Image.open(R/heroPath).convert('RGBA').crop((0,0,256,256))
ha=np.asarray(hero);ys,xs=np.where(ha[:,:,3]>=128)
idx=np.argmin((xs-128)**2+(ys-140)**2);heroPoint=np.array([int(xs[idx]),int(ys[idx])])
assert hero.getpixel(tuple(heroPoint))[3]>=128
heroscale=.5*camera;heroTopLeft=end-(heroPoint+.5)*heroscale
panel.alpha_composite(hero.resize((216,216),Image.Resampling.BILINEAR),tuple(np.rint(heroTopLeft).astype(int)))
breath=next(s for s in m['records'] if s['part']=='breath');phase=2
fr=Image.open(R/breath['candidate']['path']).convert('RGBA').crop((phase*256,0,(phase+1)*256,256))
f=breath['frames'][phase];src0=np.array(f['nativeSockets']['mouthAttachment'],dtype=float)+.5
src1=np.array(f['nativeSockets']['leadingHotPoint'],dtype=float)+.5
dsrc=src1-src0;ddst=end-start;scale=np.linalg.norm(ddst)/np.linalg.norm(dsrc)
theta=math.atan2(ddst[1],ddst[0])-math.atan2(dsrc[1],dsrc[0]);co,si=math.cos(theta),math.sin(theta)
A=scale*np.array([[co,-si],[si,co]]);t=start-A@src0;inv=np.linalg.inv(A);offset=-inv@t
matrix=tuple(inv[0])+ (offset[0],)+tuple(inv[1])+(offset[1],)
assert np.linalg.norm(A@src0+t-start)<1e-7 and np.linalg.norm(A@src1+t-end)<1e-7
panel.alpha_composite(fr.transform(panel.size,Image.Transform.AFFINE,matrix,Image.Resampling.BILINEAR))
impact=next(s for s in m['records'] if s['part']=='impact');imp=Image.open(R/impact['candidate']['path']).convert('RGBA').crop((192,0,384,192))
ips=.5*camera;imp=imp.resize((162,162),Image.Resampling.BILINEAR)
imp.putalpha(imp.getchannel('A').point(lambda z:round(z*.85)))
pos=end-(np.array(impact['origin'])+.5)*ips;panel.alpha_composite(imp,tuple(np.rint(pos).astype(int)))
proof=Image.new('RGBA',(1920,1080));proof.alpha_composite(panel);proof.alpha_composite(ImageOps.mirror(panel),(960,0))
d=ImageDraw.Draw(proof);d.rectangle((0,0,1920,130),fill='#171322')
font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',22);small=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',17)
d.text((22,20),'N54 DRAGON FIRE / ACTUAL BREATH RELEASE3 + OWNERS LINE/LIGHT STYLE',font=font,fill='#ead7ec')
d.text((22,54),'Production source body384 draw1 / actual farLower mouth[342,200] / hero126.56px / both facings',font=small,fill='#dfcbe8')
d.text((22,81),'ART socket proof only. Body converter384 pending upstream; fire4 passed COPY. No gameplay/damage/deployment claim.',font=small,fill='#dfcbe8')
d.text((22,103),'Charge/stream/contact/embers have independent lifetimes; contact stays at its spawned world point.',font=small,fill='#dfcbe8')
proofpath='docs/art-previews/n54-boss-fire-production-socket.png';proof.convert('RGB').save(R/proofpath)
runtime={'task':'N54-BOSS-FIRE','date':'2026-12-06','HeadAccepted':True,'status':'ready-to-integrate',
         'canonicalSheets':4,'authoredPhases':20,'effects':effects,'actualProductionBodyBinding':bindings,
         'beamTransform':'Use two actual per-frame native sockets: map mouthAttachment to worldMouth and leadingHotPoint to Code-owned beam end with uniform FX-only similarity transform. Do not use glow bbox or actor draw scale as beam range.',
         'mirror':'Reflect body sample points383-x and continuous coordinates384-x; angleCW0Up=(360-angle)%360. Recompute beam transform once for reflected world points; avoid a second flip.',
         'contact':'Spawn once at authoritative target/hit world position; lock that world point for400ms art-proposed one-shot. Never follow later body/beam animation or damage once perFXframe.',
         'proof':{'file':proofpath,'sha256':sha(proofpath),'bodyFrame':3,'head':'farLower','startScreen':start.tolist(),
                  'endScreen':end.tolist(),'targetHeroNativePixel':heroPoint.tolist(),'targetAlpha':int(hero.getpixel(tuple(heroPoint))[3]),
                  'FXUniformScreenScale':float(scale),'FXRotationRadians':float(theta),
                  'FXAttachResidual':float(np.linalg.norm(A@src0+t-start)),
                  'FXTipResidual':float(np.linalg.norm(A@src1+t-end)),
                  'rangeWorldArtProposal':140,'notCodeDamageRange':True,'runtimeCapture':False},
         'CodeACK':False,'runtimeIntegrated':False,'deployed':False,
         'headQA':'docs/art-previews/n54-boss-fire-head-qa.json'}
save('docs/art-previews/n54-boss-fire-runtime.json',runtime)
c=load('art/asset-selection.json');gid='N54-BOSS-FIRE'
assert not any(g['id']==gid for g in c['groups'])
c['groups'].append({'id':gid,'title':'ไฟมังกรตามเรฟเส้นพลังม่วงชมพู — 4sheet20phase softglow',
                    'phase':1,'pr':16,'preview':proofpath,'animation':'docs/art-previews/n54-boss-fire-game-scale.gif',
                    'notes':'docs/art-previews/n54-boss-fire-head-handoff.md',
                    'manifest':'art/source/n54/boss-fire-delivery/registry.json','mode':'native-sheet',
                    'runtimeManifest':'docs/art-previews/n54-boss-fire-runtime.json','files':[s['file'] for s in m['records']],
                    'defaultUsage':{'status':'ready-to-integrate','description':'Headตรวจไฟ20phaseตามownerstyleพร้อมactualproductionmouthbinding รอCodeนำเข้า',
                                    'evidence':'docs/art-previews/n54-boss-fire-head-qa.json + n54-boss-fire-runtime.json',
                                    'CodeACK':False,'runtimeIntegrated':False,'deployed':False}})
save('art/asset-selection.json',c)
print('Prepared selectedfire4/20 and actualproduction mouth proof, residuals<1e-7px; body remains source pending384.')
