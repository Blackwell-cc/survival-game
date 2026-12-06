"""Independent exact-byte and source art proof audit; does not claim runtime testing."""
from pathlib import Path
from PIL import Image
import json,hashlib,subprocess
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[4];OUT=ROOT/'docs/art-previews';P='n54-legend-skills-batch05'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def load(p):return json.loads(Path(p).read_text(encoding='utf-8'))
g=load(OWN/'generation.json');r=load(OUT/f'{P}.json');assert len(g['records'])==6 and g['authoredActiveFXPhases']==24
unions={'warrior':set(),'mage':set()};inputs=[];checks=[]
for e in g['records']:
    assert sha(ROOT/e['raw']['path'])==e['originalSHA256']==sha(e['generatedAbsolutePath'])
    assert sha(ROOT/e['promptFile']['path'])==e['promptFile']['sha256'];assert (ROOT/e['promptFile']['path']).read_text(encoding='utf-8').strip()==e['literalPrompt']
    p=ROOT/e['inspectionSheet']['path'];assert sha(p)==e['inspectionSheet']['sha256'];inputs.append(str(p));im=Image.open(p).convert('RGBA');assert im.size==(1024,256)
    assert set(im.getchannel('A').get_flattened_data())<={0,64,128,192,255};colors={v[:3] for v in im.get_flattened_data() if v[3]};assert len(colors)<=64;unions[e['key'].split('-')[0]].update(colors);hs=[]
    for n,f in enumerate(e['frames']):
        c=im.crop((n*256,0,(n+1)*256,256));assert rgba(c)==f['rgbaSha256'];b=c.getbbox();assert b==tuple(f['bounds']) and min(b[0],b[1],256-b[2],256-b[3])>=2;assert f['cleanupCounts']['nativeFringeRemaining']==0;hs.append(rgba(c))
        if e['key']=='mage-meteor-warning':assert c.getpixel(tuple(f['nativeOrigin']))[3]==0
        if e['key']=='mage-meteor-fall':assert c.getpixel(tuple(f['leadingTipNative']))[3]>=128
    assert len(set(hs))==4;checks.append({'key':e['key'],'rawExact':True,'fourDistinctRGBAHashes':hs,'paletteRGBCount':len(colors),'sheetSHA256':sha(p),'worldAnchorMode':e['proposedWorldAnchorMode']})
assert all(len(c)<=64 for c in unions.values())
for b in r['readOnlyBindings']+r['bodyBindings']:assert sha(ROOT/b['path'])==b['sha256']
scratch=OWN/'scratch';scratch.mkdir(exist_ok=True);cmd=['npm.cmd','run','art','--',f'--out={scratch.as_posix()}']+inputs;proc=subprocess.run(cmd,cwd=ROOT,text=True,encoding='utf-8',errors='replace',capture_output=True);assert proc.returncode==0,proc.stdout+proc.stderr
copies=[]
for p in map(Path,inputs):
    dst=scratch/p.name;assert dst.exists() and sha(p)==sha(dst);assert Image.open(p).convert('RGBA').tobytes()==Image.open(dst).convert('RGBA').tobytes();copies.append({'path':p.relative_to(ROOT).as_posix(),'PNGByteExact':True,'RGBAByteExact':True,'sha256':sha(p)})
decoded=[]
for kind,count in [('effects',4),('game-scale',24)]:
    p=OUT/f'{P}-{kind}.gif';im=Image.open(p);assert im.n_frames==count;ds=[]
    for n in range(count):im.seek(n);assert im.convert('RGBA').getchannel('A').getextrema()==(255,255);ds.append(im.info['duration'])
    decoded.append({'path':p.relative_to(ROOT).as_posix(),'sha256':sha(p),'actualFrames':count,'durationsMs':ds,'allOpaque':True})
assert {v['key'] for v in r['inspection']['bothFacings']}=={'left','right'}
assert r['inspection']['independentClocksMs']['Wimpact']!=r['inspection']['independentClocksMs']['Wdebris']
for t in r['inspection']['timeline']:
    for facing in ['left','right']:
        keys={p['key'] for p in t['placements'] if p['view']==facing};assert len(keys&{'mage-meteor-warning','mage-meteor-fall','mage-meteor-impact'})<=1
for facing,e in r['inspection']['meteorGroundBindings'].items():
    assert e['warningGround']==e['impactGround']==e['leadingTipTargetGround']
    sign=-1 if facing=='left' else 1;s=r['inspection']['FXDrawScaleProposals']['mage-meteor-fall']*r['inspection']['camera'];tip=e['actualLeadingTipLowerEdgeNative'];o=e['sourceCoreOrigin'];core=e['coreEndpoint'];actual=[core[0]+sign*(tip[0]-o[0])*s,core[1]+(tip[1]-o[1])*s];assert all(abs(a-b)<1e-8 for a,b in zip(actual,e['impactGround']))
for e in r['inspection']['visibleContactsArtLayoutOnly'].values():assert e['sharedOpaquePixels']>0 and e['actualWarriorReleaseFrame']==2
assert r['newCanonical']==0 and not r['runtimeIntegrated'] and not r['gameplayCapture']
qa={'task':'N54-LSKILL-05 source audit','pass':True,'activeSheets':6,'authoredActiveFXPhases':24,'rawOriginalsExact':6,'wholeClassPaletteCounts':{k:len(c) for k,c in unions.items()},'sourceChecks':checks,'npm':{'command':cmd,'returnCode':proc.returncode,'stdout':proc.stdout,'stderr':proc.stderr,'copies':copies,'scope':'scratch inspection256 COPY only, not canonical/engine acceptance'},'actualDecodedGIFs':decoded,'bothFacings':True,'meteorWarningFallImpactNeverSimultaneous':True,'leadingTipAndWarningImpactGroundExact':True,'actualSlamRelease2AndVisibleTargetContact':True,'readOnlyInputsUnchanged':True,'sourceOnly':True,'builderSHA256':sha(OWN/'build.py'),'auditorSHA256':sha(__file__),'reportBinding':{'path':(OUT/f'{P}.json').relative_to(ROOT).as_posix(),'sha256':sha(OUT/f'{P}.json')}}
(OUT/f'{P}-qa.json').write_text(json.dumps(qa,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n');print(json.dumps({'pass':True,'COPY':6,'rawExact':6,'phases':24,'actualGIFFrames':[4,24],'meteorTimelineAndTip':True,'bothFacings':True}))
