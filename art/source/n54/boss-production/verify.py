"""Independent current-group physical byte/RGBA/rig/encoded-frame verification."""
from pathlib import Path
from PIL import Image
import json,hashlib,math,sys
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[3];OUT=ROOT/'docs/art-previews';group=sys.argv[1];prefix='n54-boss-production-'+group
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
rgba=lambda im:hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
r=json.loads((OUT/f'{prefix}.json').read_text(encoding='utf-8'));checks=[];colours=set();pixels=0
for key in ['sharedPalette','rigSource','generation','plan','packer','grass']:
 e=r[key];assert e and sha(ROOT/e['path'])==e['sha256'],key
for rec in r['records']:
 e=rec['file'];assert sha(ROOT/e['path'])==e['sha256'];im=Image.open(ROOT/e['path']).convert('RGBA');assert im.size==(rec['frameCount']*384,384)
 for m in rec['frames']:
  n=m['index'];f=im.crop((n*384,0,(n+1)*384,384));assert rgba(f)==m['RGBA_SHA256'];assert f.getbbox()==tuple(m['bounds']);b=f.getbbox();assert min(b[0],b[1],384-b[2],384-b[3])>=2;assert set(f.getchannel('A').get_flattened_data())=={0,255};colours.update(v[:3] for v in f.get_flattened_data() if v[3]);pixels+=384*384;rig=m['rig'];assert len(rig['mouths'])==3 and rig['groundOrigin']==[192,352]
  def walk(x):
   if isinstance(x,dict):
    if x.get('visibility')=='visible':assert f.getpixel(tuple(x['point']))[3]==255
    if x.get('point') is None and 'visibility' in x:assert x.get('reason')
    for v in x.values():walk(v)
   elif isinstance(x,list):
    for v in x:walk(v)
  walk(rig)
  for h in rig['mouths']:
   p=h['logicalAperture']['point'];q=h['forwardPoint'];assert f.getpixel(tuple(p))[3]==h['logicalAperture']['alphaAtPoint'];assert abs(math.degrees(math.atan2(q[0]-p[0],-(q[1]-p[1])))%360-h['angleDegreesCW0Up'])<1e-7
  checks.append({'state':rec['state'],'index':n,'fullRGBAExact':True,'binaryAlpha':True,'margin2':True,'threeActualMouths':True,'visibleFeaturesOpaque':True})
assert len(colours)<=64 and (0,0,0) not in colours
generation=json.loads((ROOT/r['generation']['path']).read_text(encoding='utf-8'));originals=[]
for e in generation:
 assert sha(ROOT/e['rawPath'])==e['originalSHA256']==e['rawSHA256'];assert sha(e['generatedAbsolutePath'])==e['originalSHA256'];assert (ROOT/e['promptFile']).read_text(encoding='utf-8').strip()==e['literalPrompt'];originals.append(e['key'])
for entry in r['actualEncodedGIFs']:
 p=ROOT/entry['path'];assert sha(p)==entry['sha256']
 with Image.open(p) as g:
  assert g.n_frames==r['bodyFramesThisBatch']
  for n,e in enumerate(entry['frames']):g.seek(n);assert rgba(g)==e['RGBA_SHA256']
nativegif=OUT/f'{prefix}-native.gif';cols=4;rows=math.ceil(r['bodyFramesThisBatch']/cols);contact=Image.new('RGB',(384*cols,384*rows),'#211b2c')
with Image.open(nativegif) as g:
 for n in range(g.n_frames):g.seek(n);contact.paste(g.convert('RGB'),((n%cols)*384,(n//cols)*384))
contact.save(OUT/f'{prefix}-decoded.png')
qa={'task':'N54-BOSS-PROD','group':group,'status':'technical source QA PASS; Head art review pending','sourceReportSHA256':sha(OUT/f'{prefix}.json'),'frames':len(checks),'pixelsChecked':pixels,'RGBAbytesChecked':pixels*4,'sharedRGBUsed':len(colours),'rawOriginalsByteExact':originals,'checks':checks,'npm384':r['pipeline']['status'],'runtimeCapture':False,'actualDamageOrIntegrationVerified':False}
(OUT/f'{prefix}-qa.json').write_text(json.dumps(qa,indent=2)+'\n',encoding='utf-8',newline='\n');print(json.dumps({'group':group,'QA':'PASS','frames':len(checks),'RGB':len(colours),'rawExact':len(originals),'pipeline':qa['npm384']}))
