"""Independent source-byte / palette / crop / COPY / GIF audit for this batch only."""
from pathlib import Path
from PIL import Image
import json,hashlib,subprocess
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[4];OUT=ROOT/'docs/art-previews';PREFIX='n54-legend-skills-batch01'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def load(p):return json.loads(Path(p).read_text(encoding='utf-8'))
g=load(OWN/'generation.json');r=load(OUT/f'{PREFIX}.json');assert len(g['records'])==5 and g['authoredActiveFXPhases']==20
classes={c:set() for c in ['warrior','mage']};inputs=[];checks=[]
for e in g['records']:
    raw=ROOT/e['raw']['path'];assert sha(raw)==e['originalSHA256']==sha(e['generatedAbsolutePath'])
    p=ROOT/e['inspectionSheet']['path'];assert sha(p)==e['inspectionSheet']['sha256'];inputs.append(str(p))
    im=Image.open(p).convert('RGBA');assert im.size==(1024,256);assert set(im.getchannel('A').get_flattened_data())<={0,64,128,192,255}
    colors={v[:3] for v in im.get_flattened_data() if v[3]};assert len(colors)<=64;classes['warrior' if e['key'].startswith('warrior') else 'mage'].update(colors)
    frames=[]
    for n,f in enumerate(e['frames']):
        cell=im.crop((n*256,0,(n+1)*256,256));assert rgba(cell)==f['rgbaSha256'];assert cell.getbbox()==tuple(f['bounds']);assert cell.getbbox()[0]>=2 and cell.getbbox()[1]>=2 and cell.getbbox()[2]<=254 and cell.getbbox()[3]<=254
        frames.append(rgba(cell));assert f['technicalCleanupCounts']['saturatedRedBlueNativePixelsRemaining']==0
    assert len(set(frames))==4
    checks.append({'key':e['key'],'rawExact':True,'fourDistinctPhaseHashes':frames,'paletteRGB':len(colors),'size':im.size,'sourceOnly':True})
for h in g['history']:assert sha(ROOT/h['raw']['path'])==h['originalSHA256']==sha(h['generatedAbsolutePath'])
for v in classes.values():assert len(v)<=64
for b in r['sourceReadOnlyBindings']+r['bodyBindings']:assert sha(ROOT/b['path'])==b['sha256']
scratch=OWN/'scratch';scratch.mkdir(exist_ok=True)
cmd=['npm.cmd','run','art','--',f'--out={scratch.as_posix()}']+inputs
proc=subprocess.run(cmd,cwd=ROOT,text=True,encoding='utf-8',errors='replace',capture_output=True)
assert proc.returncode==0,proc.stdout+proc.stderr
copies=[]
for p in map(Path,inputs):
    dst=scratch/p.name;assert dst.exists(),str(dst);assert sha(p)==sha(dst);assert Image.open(p).convert('RGBA').tobytes()==Image.open(dst).convert('RGBA').tobytes()
    copies.append({'source':p.relative_to(ROOT).as_posix(),'pngByteExact':True,'rgbaByteExact':True,'sha256':sha(p)})
decoded=[]
for name,count in [('effects',4),('game-scale',12)]:
    p=OUT/f'{PREFIX}-{name}.gif';im=Image.open(p);assert im.n_frames==count
    for n in range(count):im.seek(n);assert im.convert('RGBA').getchannel('A').getextrema()==(255,255)
    decoded.append({'path':p.relative_to(ROOT).as_posix(),'sha256':sha(p),'actualFrames':count,'opaqueEveryDecodedFrame':True})
assert r['newCanonicalAssets']==0 and r['runtimeIntegrated']==False
report={'task':'N54-LSKILL-01 source audit','pass':True,'activeSheets':5,'activeAuthoredPhases':20,'builtInCalls':6,'historyRawOriginalsUnchanged':True,'wholeClassPaletteRGBCounts':{k:len(v) for k,v in classes.items()},'alphaLevels':[0,64,128,192,255],'sourceChecks':checks,'npm':{'command':cmd,'returnCode':proc.returncode,'stdout':proc.stdout,'stderr':proc.stderr,'copies':copies,'scope':'scratch COPY of inspection256 only, not canonical approval'},'actualGIFs':decoded,'artCompositorContact':r['preview']['visualContactLayoutCheck'],'bindingInputsUnchanged':True,'reportBinding':{'path':(OUT/f'{PREFIX}.json').relative_to(ROOT).as_posix(),'sha256':sha(OUT/f'{PREFIX}.json')},'auditorSHA256':sha(__file__),'runtimeClaim':False}
(OUT/f'{PREFIX}-qa.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
print(json.dumps({'pass':True,'sourceSheets':5,'phases':20,'COPY':len(copies),'palette':report['wholeClassPaletteRGBCounts'],'contact':report['artCompositorContact']}))
