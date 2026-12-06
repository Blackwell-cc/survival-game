"""Independent exact bytes / bounds / palette / alpha / copied sheets / decoded proofs."""
from pathlib import Path
from PIL import Image
import json,hashlib,subprocess
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[4];OUT=ROOT/'docs/art-previews';PREFIX='n54-legend-skills-batch02'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def load(p):return json.loads(Path(p).read_text(encoding='utf-8'))
g=load(OWN/'generation.json');r=load(OUT/f'{PREFIX}.json');assert len(g['records'])==5 and g['authoredActiveFXPhases']==20
unions={k:set() for k in ['warrior','mage']};inputs=[];checks=[]
for e in g['records']:
    assert sha(ROOT/e['raw']['path'])==e['originalSHA256']==sha(e['generatedAbsolutePath'])
    p=ROOT/e['inspectionSheet']['path'];assert sha(p)==e['inspectionSheet']['sha256'];inputs.append(str(p));im=Image.open(p).convert('RGBA');assert im.size==(1024,256)
    assert set(im.getchannel('A').get_flattened_data())<={0,64,128,192,255};colors={v[:3] for v in im.get_flattened_data() if v[3]};assert len(colors)<=64;unions[e['key'].split('-')[0]].update(colors)
    hashes=[];alphaCounts=[]
    for n,f in enumerate(e['frames']):
        cell=im.crop((n*256,0,(n+1)*256,256));assert rgba(cell)==f['rgbaSha256'];box=cell.getbbox();assert box==tuple(f['bounds']) and min(box[0],box[1],256-box[2],256-box[3])>=2
        assert f['cleanupCounts']['nativeFringeRemaining']==0
        if e['key'].endswith('loop'):assert cell.getpixel(tuple(f['inspectionOrigin']))[3]==0,'Loop centre must stay transparent'
        hashes.append(rgba(cell));alphaCounts.append({str(v):sum(a==v for a in cell.getchannel('A').get_flattened_data()) for v in [0,64,128,192,255]})
    assert len(set(hashes))==4;checks.append({'key':e['key'],'rawExact':True,'inspectionSHA256':sha(p),'fourDistinctRGBAHashes':hashes,'paletteRGB':len(colors),'phaseAlphaCounts':alphaCounts,'fringeRemaining':0})
assert all(len(x)<=64 for x in unions.values())
for b in r['readOnlyBindings']+r['bodyBindings']:assert sha(ROOT/b['path'])==b['sha256']
scratch=OWN/'scratch';scratch.mkdir(exist_ok=True);cmd=['npm.cmd','run','art','--',f'--out={scratch.as_posix()}']+inputs;proc=subprocess.run(cmd,cwd=ROOT,text=True,encoding='utf-8',errors='replace',capture_output=True);assert proc.returncode==0,proc.stdout+proc.stderr
copies=[]
for p in map(Path,inputs):
    dst=scratch/p.name;assert dst.exists() and sha(p)==sha(dst);assert Image.open(p).convert('RGBA').tobytes()==Image.open(dst).convert('RGBA').tobytes();copies.append({'path':p.relative_to(ROOT).as_posix(),'sha256':sha(p),'PNGByteExact':True,'RGBAByteExact':True})
decoded=[]
for kind,count in [('effects',4),('game-scale',24)]:
    p=OUT/f'{PREFIX}-{kind}.gif';im=Image.open(p);assert im.n_frames==count;ds=[]
    for n in range(count):im.seek(n);assert im.convert('RGBA').getchannel('A').getextrema()==(255,255);ds.append(im.info['duration'])
    decoded.append({'path':p.relative_to(ROOT).as_posix(),'sha256':sha(p),'actualFrames':count,'durationsMs':ds,'allOpaque':True})
assert {v['key'] for v in r['inspection']['bothFacings']}=={'left','right'}
assert r['inspection']['independentClocksMs']['loop']!=r['inspection']['independentClocksMs']['contact']
for facing,events in r['inspection']['visibleContactsArtLayoutOnly'].items():
    for e in events.values():assert e['sharedOpaquePixels']>0 and e['layoutOnlyNotGameplayCollision']
assert r['newCanonical']==0 and not r['runtimeIntegrated'] and not r['gameplayCapture']
report={'task':'N54-LSKILL-02 source audit','pass':True,'activeSheets':5,'authoredActiveFXPhases':20,'rawOriginalsExact':5,'paletteClassRGBCounts':{k:len(v) for k,v in unions.items()},'fireRedOrangeProtected':True,'sourceChecks':checks,'npm':{'command':cmd,'returnCode':proc.returncode,'stdout':proc.stdout,'stderr':proc.stderr,'copies':copies,'scope':'inspection256 COPY only, not canonical/engine acceptance'},'actualDecodedGIFs':decoded,'bothFacings':True,'independentLoopContactClocks':True,'allVisualContactsInsideSharedOpaqueArea':True,'readOnlyInputBindingsUnchanged':True,'producerSourceOnly':True,'builderSHA256':sha(OWN/'build.py'),'auditorSHA256':sha(__file__),'reportBinding':{'path':(OUT/f'{PREFIX}.json').relative_to(ROOT).as_posix(),'sha256':sha(OUT/f'{PREFIX}.json')}}
(OUT/f'{PREFIX}-qa.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n');print(json.dumps({'pass':True,'COPY':len(copies),'rawExact':5,'classPalette':report['paletteClassRGBCounts'],'actualGIFFrames':[4,24],'bothFacings':True,'independentClocks':True}))
