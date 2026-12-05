"""Normalize newly generated NPC identities to the owner's existing HERO5 native contract.
Eight real authored neutral poses, held in both idle slots. No claim of two authored poses.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib
ROOT=Path.cwd();OWN=ROOT/'art/source/town-reference-v4';OUT=ROOT/'docs/art-previews'
RAW=Image.open(OWN/'npc-neutral.generated.png').convert('RGBA')
def sha(b):return hashlib.sha256(b).hexdigest()
ROLES=[('guard','npc_guard_idle_2f.png'),('trainer','npc_trainer_idle_2f.png'),('smith','npc_blacksmith_idle_2f.png'),('potion','npc_apothecary_idle_2f.png'),('elder','npc_elder_idle_2f.png'),('inn','npc_innkeeper_idle_2f.png'),('merchant','npc_merchant_idle_2f.png'),('stylist','npc_stylist_idle_2f.png')]
HEADS={'guard':[54,19,135,83],'trainer':[51,19,139,85],'smith':[57,19,132,80],'potion':[47,19,140,94],'elder':[60,19,138,94],'inn':[50,19,137,90],'merchant':[48,19,144,88],'stylist':[42,19,143,99]}
assets=[];contact=Image.new('RGBA',(192*9,250),'#111722');d=ImageDraw.Draw(contact);font=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',14)
for i,(role,file) in enumerate(ROLES):
    box=[round((i%4)*RAW.width/4),round((i//4)*RAW.height/2),round((i%4+1)*RAW.width/4),round((i//4+1)*RAW.height/2)]
    cell=RAW.crop(tuple(box));mask=cell.getchannel('A').point(lambda a:255 if a>=180 else 0);cell.putalpha(mask)
    crop=cell.getbbox();assert crop and crop[0]>0 and crop[1]>0 and crop[2]<cell.width and crop[3]<cell.height,(role,crop,cell.size)
    piece=cell.crop(crop);uniform=150/piece.height;piece=piece.resize((round(piece.width*uniform),150),Image.Resampling.NEAREST)
    adjustments=[]
    # Tighten any fully empty resampled fringe, then uniformly restore body height (no forced pixels).
    for _ in range(4):
        b=piece.getbbox()
        if b[3]-b[1]==150:break
        piece=piece.crop(b);s=150/piece.height;adjustments.append(s);piece=piece.resize((round(piece.width*s),150),Image.Resampling.NEAREST)
    assert piece.getbbox()[3]-piece.getbbox()[1]==150
    assert piece.width<=188
    frame=Image.new('RGBA',(192,192));x=96-piece.width//2;frame.alpha_composite(piece,(x,19))
    rgb=frame.convert('RGB').quantize(colors=64,method=Image.Quantize.MEDIANCUT).convert('RGB');clean=Image.merge('RGBA',(*rgb.split(),frame.getchannel('A')))
    b=clean.getbbox();assert b[1]==19 and b[3]==169
    pixels=bytearray(clean.tobytes())
    for j in range(0,len(pixels),4):
        if not pixels[j+3]:pixels[j:j+3]=b'\x00\x00\x00'
    clean=Image.frombytes('RGBA',clean.size,bytes(pixels));sheet=Image.new('RGBA',(384,192));sheet.alpha_composite(clean,(0,0));sheet.alpha_composite(clean,(192,0))
    path=ROOT/'art/incoming'/file;sheet.save(path)
    rgba=clean.tobytes();colors=len({rgba[j:j+3] for j in range(0,len(rgba),4) if rgba[j+3]});assert colors<=64
    assets.append(dict(role=role,file='art/incoming/'+file,sha256=sha(path.read_bytes()),cell=192,frames=2,authoredPoses=1,identicalHeldNeutral=True,
        durationsMs=[1000,1000],loop=True,originNative=[96,169],footPixelRow=168,bodyBounds=list(b),bodyHeight=150,drawScale=.5,
        sourceGridBox=box,sourceAlphaCrop=list(crop),sourceUniformScale=uniform,emptyFringeUniformAdjustments=adjustments,
        visibleColors=colors,alpha=[0,255],portraitCropNative=HEADS[role],frameRgbaSha256=sha(clean.tobytes()),battleStyle='same native proportions/render treatment as approved HERO5',
        runtime='requires NPC loader192/origin169/scale.5 adapter before conversion activation; not old64 sheet contract'))
    contact.alpha_composite(clean,(i*192,30));d.text((i*192+8,8),role,font=font,fill='#efd38a')
rig=json.loads((ROOT/'docs/art-previews/hero5-runtime-v2.json').read_text(encoding='utf-8'));h=rig['classes']['mage']['states']['idle'];hero=Image.open(ROOT/h['file']).convert('RGBA').crop((0,0,192,192));contact.alpha_composite(hero,(8*192,30));d.text((8*192+8,8),'PLAYER / Mage',font=font,fill='#78e4ee')
contact.convert('RGB').save(OUT/'town-reference-v4-npc-hero-native.png')
m=dict(task='TOWN-REFERENCE-v4-NPC',ownerDate='2026-12-06',ownerRequirement='NPCs and PCs must share main HERO5 body scale and visual style',
 source=dict(path='art/source/town-reference-v4/npc-neutral.generated.png',sha256=sha((OWN/'npc-neutral.generated.png').read_bytes()),size=list(RAW.size),genuineAlpha=True,
    tool='built-in image_gen edit/reference generation',prompt='art/source/town-reference-v4/npc.prompt.txt',references=['art/source/hero5/references/owner-five-heroes.png','art/source/town-reference-v4/reference.png']),
 contract=dict(cell=192,body=150,origin=[96,169],footPixelRow=168,drawScale=.5,referenceWorldPerPixel=2,townReferenceCamera=.5,townBodyReferencePx=37.5,
    explanation='Every NPC and player has75world-unit body, both drawn at.5. Town world is2x reference canvas and camera.5; actors are37.5refpx together. Battle retains its camera contract.'),
 assets=assets,animationClaim='8 authored neutral poses total. Two frame slots perNPC deliberately identical and held; no breathing/bobbing or fake multi-pose claim.',
 runtimeIntegrationClaimed=False)
(OUT/'town-reference-v4-npc.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
registry=dict(task='TOWN-REFERENCE-v4-NPC',contractManifest='docs/art-previews/town-reference-v4-npc.json',assets=[dict(file=Path(a['file']).name,path=a['file'],size=[384,192],cell=192,frames=[dict(index=0,durationMs=1000),dict(index=1,durationMs=1000)],sha256=a['sha256'],authoredPoses=1,heldNeutral=True) for a in assets])
(OUT/'town-reference-v4-npc-registry.json').write_text(json.dumps(registry,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
print('Normalized NPCs:',len(assets),'native192/body150/origin96,169/64colours/held2')
