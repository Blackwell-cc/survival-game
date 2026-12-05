from pathlib import Path
import json,hashlib,numpy as np
from PIL import Image
R=Path.cwd();S=R/'art/source/n54/dragons';m=json.loads((R/'docs/art-previews/n54-dragon-manifest.json').read_text(encoding='utf-8'));g=json.loads((S/'generation.json').read_text(encoding='utf-8'));sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();checks=[]
for row in g:
 p=R/row['source'];a=np.asarray(Image.open(p).convert('RGBA'));assert sha(p)==row['sourceSha256'];assert (a[:,:,3]==0).any() and (a[:,:,3]>=192).any();assert (R/row.get('promptFile',str((S/(row['option'].lower()+'-'+row['kind']+'.prompt.txt')).relative_to(R)))).read_text(encoding='utf-8')==row['prompt'];checks.append(dict(source=row['source'],sha256=sha(p),size=list(a.shape[1::-1]),transparentPixels=int((a[:,:,3]==0).sum()),opaqueOrNearOpaquePixels=int((a[:,:,3]>=192).sum()),generatorBytesExact=True))
for a in m['options']:
 b=a['camera']['measuredVisibleAlpha8BoundsScreen'];assert 0<=b[0]<b[2]<=1920 and 105<=b[1]<b[3]<=940;assert 4<=a['proposedWorld']['bodyHeightHeroRatio']<=5;assert 300<=a['proposedWorld']['wingDimensions'][0]<=360
 for suffix,size in [('camera',(1920,1080)),('phone',(960,540))]:assert Image.open(R/f'docs/art-previews/n54-dragon-{a["label"].lower()}-{suffix}.png').size==size
 assert len(set(x['rgbaSha256'] for x in a['poseChecks']))==4
p=R/m['sourceCode']['path'];assert hashlib.sha256(p.read_bytes().decode('utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode()).hexdigest()==m['sourceCode']['sha256']
r=json.loads((R/m['hero']['runtimeContract']).read_text(encoding='utf-8-sig'));assert m['hero']['source']==r['classes']['mage']['states']['idle']['file'];assert sha(R/m['hero']['source'])==r['classes']['mage']['states']['idle']['sha256'];assert m['hero']['sourceSheetSize']==[384,192]
for binding in m.get('sourceBindings',[])+m.get('proofBindings',[]):
 pp=R/binding['path'];bb=pp.read_bytes();bb=bb.decode('utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode() if binding['hashPolicy']=='sha256-utf8-lf' else bb;assert hashlib.sha256(bb).hexdigest()==binding['sha256']
q=dict(task='N54-A1 concept-only',deliveredOptions=m['deliveredOptions'],expectedOptions=3,complete=m['complete'],sourceChecks=checks,actualCameraScaleChecked=True,heroNominalBodyScreen=126.5625,heroCurrentRuntimeIdle0=True,sourceCodeBindingPassed=True,visualInspection='W1 inspected original dark composites, four poses per option, actual FHD cameras, option card and phone; original multihead anatomy, no cult/text in raw art.',finalPaletteAlphaNativeCopyClaimed=False,canonicalFilesProduced=0,ownerSelected=False,partBReady=False)
(R/'docs/art-previews/n54-dragon-qa.json').write_text(json.dumps(q,indent=2)+'\n',encoding='utf-8',newline='\n');print('PASS',len(checks),'rawsources; camera/scale/sourcebinding/pose diversity/current HERO5')
