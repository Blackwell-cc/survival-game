"""Independent source/palette/socket/COPY/decoded-frame audit, never runtime acceptance."""
from pathlib import Path
from PIL import Image
import json,hashlib,subprocess,math
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[4];OUT=ROOT/'docs/art-previews';P='n54-legend-skills-batch08'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def load(p):return json.loads(Path(p).read_text(encoding='utf-8'))
g=load(OWN/'generation.json');r=load(OUT/f'{P}.json');assert len(g['records'])==6 and g['authoredActiveFXPhases']==24
unions={'warrior':set(),'mage':set()};inputs=[];checks=[];starts=[];ends=[]
for e in g['records']:
    assert sha(ROOT/e['raw']['path'])==e['originalSHA256']==sha(e['generatedAbsolutePath'])
    assert sha(ROOT/e['promptFile']['path'])==e['promptFile']['sha256'];assert (ROOT/e['promptFile']['path']).read_text(encoding='utf-8').strip()==e['literalPrompt']
    for ref in e['references']:assert sha(ROOT/ref['path'])==ref['sha256']
    p=ROOT/e['inspectionSheet']['path'];assert sha(p)==e['inspectionSheet']['sha256'];inputs.append(str(p));im=Image.open(p).convert('RGBA');assert im.size==(1024,256);assert set(im.getchannel('A').get_flattened_data())<={0,64,128,192,255}
    colors={v[:3] for v in im.get_flattened_data() if v[3]};assert len(colors)<=64;unions[e['key'].split('-')[0]].update(colors);hs=[]
    for n,f in enumerate(e['frames']):
        c=im.crop((n*256,0,(n+1)*256,256));assert rgba(c)==f['rgbaSha256'];b=c.getbbox();assert b==tuple(f['bounds']) and min(b[0],b[1],256-b[2],256-b[3])>=2;assert f['cleanupCounts']['nativeFringeRemaining']==0;hs.append(rgba(c))
        if e['key'] in ['warrior-skyblades-warning','mage-thunderstorm-field']:assert c.getpixel(tuple(f['nativeOrigin']))[3]==0
        if e['key']=='warrior-skyblades-blade':assert c.getpixel(tuple(f['leadingTipNative']))[3]>=128 and f['singleSourceBlade'] and f['CodeOwnsLiveBladeCount']
        if e['key']=='mage-thunderstorm-strike':
            assert c.getpixel(tuple(f['startSocketNative']))[3]>=128 and c.getpixel(tuple(f['endSocketNative']))[3]>=128;starts.append(f['startSocketNative']);ends.append(f['endSocketNative'])
    assert len(set(hs))==4;checks.append({'key':e['key'],'rawExact':True,'fourDistinctRGBAHashes':hs,'paletteRGBCount':len(colors),'sheetSHA256':sha(p),'worldAnchorMode':e['proposedWorldAnchorMode']})
assert all(len(x)<=64 for x in unions.values());assert len({tuple(p) for p in ends})==1;maxTopDelta=max(math.dist(a,b) for a in starts for b in starts);assert maxTopDelta<=2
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
clocks=r['inspection']['independentClocksMs'];assert len({clocks[k] for k in ['stormField','stormStrike','stormImpact']})==3
for t in r['inspection']['timeline']:
    for facing in ['left','right']:
        pp=[p for p in t['placements'] if p['view']==facing];keys={p['key'] for p in pp};assert len(keys&{'warrior-skyblades-warning','warrior-skyblades-blade','warrior-skyblades-impact'})<=1;assert sum(p['key']=='warrior-skyblades-blade' for p in pp)<=1
for facing,e in r['inspection']['bladeGroundBindings'].items():
    assert e['warningGround']==e['impactGround'];sign=-1 if facing=='left' else 1;s=r['inspection']['FXDrawScaleProposals']['warrior-skyblades-blade']*r['inspection']['camera'];tip=e['actualLeadingTipLowerEdgeNative'];o=e['sourceCoreOrigin'];core=e['coreEndpoint'];actual=[core[0]+sign*(tip[0]-o[0])*s,core[1]+(tip[1]-o[1])*s];assert all(abs(a-b)<1e-8 for a,b in zip(actual,e['impactGround']))
targets={v['key']:v['targets']['mage'] for v in r['inspection']['bothFacings']}
for e in r['inspection']['strikeEndpointFrames']:assert e['endScreen']==targets[e['view']] and e['sameFieldTargetGround']
assert r['newCanonical']==0 and not r['runtimeIntegrated'] and not r['gameplayCapture']
qa={'task':'N54-LSKILL-08 source audit','pass':True,'activeSheets':6,'authoredActiveFXPhases':24,'rawOriginalsExact':6,'wholeClassPaletteCounts':{k:len(c) for k,c in unions.items()},'sourceChecks':checks,'npm':{'command':cmd,'returnCode':proc.returncode,'stdout':proc.stdout,'stderr':proc.stderr,'copies':copies,'scope':'scratch inspection256 COPY only, not canonical/engine acceptance'},'actualDecodedGIFs':decoded,'bothFacings':True,'oneBladeSourceNotRuntimeCount':True,'skyWarningBladeImpactSequential':True,'bladeTipWarningImpactLogicalGroundExact':True,'lightningStartSocketsOpaque':starts,'lightningEndSocketsOpaque':ends,'maxTopSocketDeltaNative':maxTopDelta,'stormFieldStrikeImpactSameTarget':True,'independentStormClocks':True,'readOnlyInputsUnchanged':True,'sourceOnly':True,'rasterNote':'Preview rounds texture size and top-left to screen pixels; logical endpoint bindings exact, visual raster tolerance1screenpx. Runtime adapter not tested.','builderSHA256':sha(OWN/'build.py'),'auditorSHA256':sha(__file__),'reportBinding':{'path':(OUT/f'{P}.json').relative_to(ROOT).as_posix(),'sha256':sha(OUT/f'{P}.json')}}
(OUT/f'{P}-qa.json').write_text(json.dumps(qa,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n');print(json.dumps({'pass':True,'COPY':6,'rawExact':6,'phases':24,'actualGIFFrames':[4,24],'sameGroundBindings':True,'maxTopSocketDeltaNative':maxTopDelta,'bothFacings':True}))
