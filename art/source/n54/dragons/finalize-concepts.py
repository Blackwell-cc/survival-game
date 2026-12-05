"""Reproducible concept-only containment proof and portable final bindings."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib,numpy as np
R=Path.cwd();S=R/'art/source/n54/dragons';O=R/'docs/art-previews';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();norm=lambda p:hashlib.sha256(p.read_bytes().decode('utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode()).hexdigest()
proof=Image.new('RGB',(1700,1050),'#211a2e');d=ImageDraw.Draw(proof);f=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',22)
for i,(file,label) in enumerate([('c-base-draft.raw.png','BEFORE: tight source / rejected containment'),('c-base.raw.png','AFTER: complete source / alpha>8 margins132/149/143/168')]):
 im=Image.open(S/file).convert('RGBA');a=np.array(im);a[a[:,:,3]<=8]=0;im=Image.fromarray(a);im.thumbnail((790,790),Image.Resampling.BILINEAR);proof.paste(im,(30+i*840,95),im);d.text((30+i*840,35),label,font=f,fill='#eee3cd');d.text((30+i*840,905),'Source display only, not game scale / uniform fit for margin comparison',font=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',18),fill='#bfb0c9')
d.text((30,970),'C actual world/camera scale is separately provided:307.33world body /356.605world wings /1920x1080 camera640world.',font=f,fill='#6be0c4');proof.save(O/'n54-dragon-c-containment.png')
Image.open(O/'n54-dragon-options.png').crop((0,2400,2600,3600)).save(O/'n54-dragon-c-option.png')
p=O/'n54-dragon-manifest.json';m=json.loads(p.read_text(encoding='utf-8'));a=np.array(Image.open(S/'c-base.raw.png').convert('RGBA'));y,x=np.where(a[:,:,3]>8);b=[int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1)];assert b==[132,149,1111,1086]
m['options'][2]['sourceContainment']=dict(threshold='alpha>8 after declared nearzero fringe cleanup',bounds=b,margins=[b[0],b[1],1254-b[2],1254-b[3]],sourceDimensions=[1254,1254],bodyFullyContained=True,proof='docs/art-previews/n54-dragon-c-containment.png',generatedEdit=True,notCardFit=True)
m['rawABPreservedFrom']='2f19e44';m['sourceBindings']=[dict(path=p.relative_to(R).as_posix(),hashPolicy='sha256-utf8-lf',sha256=norm(p)) for p in [S/'build-dragon-previews.py',S/'finalize-concepts.py',S/'audit-concepts.py',S/'options.json',S/'generation.json',S/'reference-inputs.json']];m['proofBindings']=[dict(path=p.relative_to(R).as_posix(),hashPolicy='sha256-bytes',sha256=sha(p)) for p in sorted(O.glob('n54-dragon-*.png')) if not p.name.endswith('-head-qa.png')];p.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n');print('Final3-options bindings and containment proof built')
