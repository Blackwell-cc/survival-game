"""Head full-RGBA checks and atomic approved-art selection; never edits runtime code.
Old Warrior sheet bytes and actual historical Code usage remain recoverable and explicit.
"""
from pathlib import Path
from PIL import Image
import numpy as np
import json,hashlib,subprocess,shutil,argparse,copy
ROOT=Path(__file__).resolve().parents[4];OWN=Path(__file__).parent;DOC=ROOT/'docs/art-previews'
def read(p):return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def write(p,v):Path(p).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
def sha(p):
    p=Path(p);data=p.read_bytes()
    if p.suffix in ['.json','.md','.txt','.mjs','.py']:data=data.decode('utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode('utf-8')
    return hashlib.sha256(data).hexdigest()
def bind(p):return dict(path=Path(p).relative_to(ROOT).as_posix(),sha256=sha(p))
PROFILES={
 'broadSlash':['crescent_sweep','contact_pop'],'whirlSlash':['whirl_rotor','contact_pop'],
 'shieldBash':['contact_pop','pressure_wave'],'swordWave':['sword_wave','contact_pop'],
 'warCry':['pressure_wave'],'charge':['charge_trail','contact_pop'],
 'groundSlam':['sky_impact','pressure_wave','contact_pop'],'bladeOrbit':['sky_sword','contact_pop'],
 'skyBlades':['sky_warning','sky_sword','sky_impact','pressure_wave']}

def collect():
    wm=read(DOC/'n54-warrior-v3-whirl.json');sm=read(OWN/'sky/manifest.json');fm=read(DOC/'n54-warrior-v3-flow-masters.json')
    specs=[]
    for kit,m in [('whirl',wm),('sky',sm),('flow',fm)]:
        for r in m['records']:
            name=r['file'];key=name.removeprefix('fx_legend_warrior_').removesuffix('_smooth.png')
            native=r.get('nativePath') or r['native']['path']
            candidate=r.get('candidatePath') or (r.get('candidateIncomingPath') if kit=='whirl' else r['candidate']['path'])
            origin=r.get('nativeOrigin')
            if origin is None:origin=r.get('features',{}).get('nativeOrigin')
            assert origin is not None,(kit,key,'measured origin missing')
            features=r.get('nativeFeatures',r.get('features',{}))
            if kit=='sky':features={k:v for k,v in r.items() if k in ['leadingTip','coreTip','axisHilt','crossguardCentre','nativeAxis','brightRimRadiusNative','rimSamples','measuredGroundBase','brightContactSpanNativeAtRows420To423']}
            specs.append(dict(key=key,file='art/incoming/'+name,nativePath=native,candidatePath=candidate,nativeOrigin=origin,features=features,producerContract=bind(DOC/'n54-warrior-v3-whirl.json' if kit=='whirl' else OWN/'sky/manifest.json' if kit=='sky' else DOC/'n54-warrior-v3-flow-masters.json')))
    assert len(specs)==9 and len({a['key'] for a in specs})==9
    assert set(x for v in PROFILES.values() for x in v)=={a['key'] for a in specs}
    return specs

def provenance():
    results=[]
    def visit(v):
        if isinstance(v,dict):
            if 'generatedAbsolutePath' in v:
                original=Path(v['generatedAbsolutePath']);expected=v.get('originalSHA256')
                assert expected and sha(original)==expected,original
                saved=v.get('savedOriginalPath') or v.get('rawPath')
                if saved:assert sha(ROOT/saved)==expected,saved
                assert v.get('literalPrompt'),original
                results.append(dict(originalSHA256=expected,originalPath=str(original),saved=saved,promptPreserved=True))
            for x in v.values():visit(x)
        elif isinstance(v,list):
            for x in v:visit(x)
    for kit in ['whirl','sky','flow']:visit(read(OWN/kit/'generation.json'))
    assert len({r['originalSHA256'] for r in results})>=9
    return results

def main(select=False):
    if any(g['id']=='N54-WARRIOR-SOFT-V3' for g in read(ROOT/'art/asset-selection.json')['groups']):
        raise SystemExit('Already selected. Use final-audit.py to verify frozen delivery; do not rewrite its845-file baseline/history.')
    specs=collect();sources=provenance();scratch=OWN/'scratch/head-pipeline';scratch.mkdir(parents=True,exist_ok=True)
    # One independent pipeline call for all9. COPY exact inputs preserve real continuous alpha.
    cmd=['npm.cmd','run','art','--','--out='+str(scratch)]+[a['candidatePath'] for a in specs]
    p=subprocess.run(cmd,cwd=ROOT,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,encoding='utf-8');assert p.returncode==0,p.stdout
    checks=[]
    for a in specs:
        n=Image.open(ROOT/a['nativePath']).convert('RGBA');c=Image.open(ROOT/a['candidatePath']).convert('RGBA')
        out=Image.open(scratch/Path(a['file']).name).convert('RGBA');arr=np.array(n)
        assert n.size==(512,512) and c.size==(1024,1024) and out.size==n.size
        assert c.tobytes()==n.resize((1024,1024),Image.Resampling.NEAREST).tobytes()
        assert out.tobytes()==n.tobytes(),a['key']
        rgb=len(np.unique(arr[:,:,:3][arr[:,:,3]>0],axis=0));alpha=len(np.unique(arr[:,:,3]));assert rgb<=128 and alpha>100
        box=n.getbbox();margins=[box[0],box[1],512-box[2],512-box[3]];assert min(margins)>=2
        a.update(sha256=sha(ROOT/a['candidatePath']),nativeSHA256=sha(ROOT/a['nativePath']),nativeGrid=[512,512],inputIntegerScale=2,visibleRGB=rgb,alphaValues=alpha,RGBA_SHA256=hashlib.sha256(n.tobytes()).hexdigest(),filter='LINEAR',blend='NORMAL',originNormalized=[v/512 for v in a['nativeOrigin']],authoredAnimationFrames=0)
        checks.append(dict(key=a['key'],candidateSHA256=a['sha256'],nativeSHA256=a['nativeSHA256'],pipelineOutputSHA256=sha(scratch/Path(a['file']).name),RGBA_SHA256=a['RGBA_SHA256'],fullRGBAExact=True,integer2RGBAExact=True,visibleRGB=rgb,alphaValues=alpha,margins=margins))
    baseline=read(ROOT/'art/asset-selection.json');oldBindings={f:sha(ROOT/'art/incoming'/f) for g in baseline['groups'] for f in g.get('files',[])}
    oldWarrior=[f for g in baseline['groups'] if g['id']=='N54-LEGEND-SKILLS' for f in g['files'] if f.startswith('fx_legend_warrior_')]
    runtime=dict(task='N54-WARRIOR-V3',schemaVersion=1,complete=True,activeStaticMasters=9,authoredAnimationFrames=0,assets=specs,skills={k:dict(masters=v,actualHitEvents='simulation-owned; no damage per rendered frame',scope='maxLegend/prologue Warrior only') for k,v in PROFILES.items()},bodyRig=bind(DOC/'n54-legend-runtime.json'),bodyDisplay=dict(cell=256,groundOrigin=[128,192],drawScale=.5,camera=1.6875,standingBodyScreenPx=126.5625),whirlProposal=dict(realRadiusWorld=280,revolutionsPerSecond=5,spinRamp=.18,clock='active simulation time',radiusSource='measured bright core radius; glow cosmetic',notCodeTuning=True),skyProposal=dict(sourceBladeCount=1,actualSpawnCount='Code-owned live entities',tellBeforeFall=True,leadingTipMustReachActualWorldGround=True,impactFromSimulationEvent=True),groundScar=dict(file='art/incoming/fx_legend_ground_scorch_fracture.png',sha256=sha(ROOT/'art/incoming/fx_legend_ground_scorch_fracture.png'),nativeGrid=[512,512],worldLockedAfterHit=True,fadeFromEventAge=True),motionReference='art/source/n54/warrior-soft-v3/motion-reference.mjs',CodeACK=False,runtimeIntegrated=False,deployed=False,HeadSourceAccepted=True,canonicalSelected=select,oldWarriorPolicy='Old22 sheets retain bytes/history and existing game usage; after atomic Code adapter switch do not draw both styles.',actualPowerAcceptance='Code must report before/after ordinary-pack clear time, HP/damage taken and actual radius/ticks; art cannot certify these.')
    if select:
        for a in specs:
            dest=ROOT/a['file'];assert not dest.exists() or sha(dest)==a['sha256'];shutil.copyfile(ROOT/a['candidatePath'],dest)
        # Archive precisely the rejected Warrior subset, including19 integrated/3deferred report.
        group=next(g for g in baseline['groups'] if g['id']=='N54-LEGEND-SKILLS')
        if oldWarrior:
            assert len(oldWarrior)==22
            history=copy.deepcopy(group);history['files']=oldWarrior
            history['usageOverrides']={f:v for f,v in group.get('usageOverrides',{}).items() if f in oldWarrior}
            write(OWN/'superseded-warrior-selection.json',dict(reason='Owner rejected prior Warrior line/light style after playtest on2026-12-06. Historical Code usage is preserved; new9 require atomic adapter and are not yet integrated.',group=history,sourceBindings={f:oldBindings[f] for f in oldWarrior},sourcePNGsRetained=True,newGroup='N54-WARRIOR-SOFT-V3',historicalScene1Evidence='art/source/n54/integration/scene1-code-ack-20261206.json'))
            group['files']=[f for f in group['files'] if f not in oldWarrior]
            group['usageOverrides']={f:v for f,v in group.get('usageOverrides',{}).items() if f not in oldWarrior}
            group['title']='Mage legendary9skills /27sheets; Warrior old22 archived after owner style revision'
            group['defaultUsage']['description']='Mage27 retained unchanged:22 used in owner-relayed Scene1 report and5 deferred events. Original41of49 report remains in historical evidence; rejected Warrior22 now in warrior-soft-v3/superseded-warrior-selection.json.'
            group['supersededWarriorSelection']='art/source/n54/warrior-soft-v3/superseded-warrior-selection.json'
        if not any(g['id']=='N54-WARRIOR-SOFT-V3' for g in baseline['groups']):
            baseline['groups'].append(dict(id='N54-WARRIOR-SOFT-V3',title='Warrior9skills rounded white-pink/magenta-violet energy /9staticmasters',phase=2,pr=16,mode='exact-grid',manifest='docs/art-previews/n54-warrior-v3-selection.json',prompt='art/source/n54/warrior-soft-v3/brief.md',preview='docs/art-previews/n54-warrior-v3-whirl-1920.png',notes='docs/art-previews/n54-warrior-v3-code-handoff.md',files=[Path(a['file']).name for a in specs],defaultUsage=dict(status='ready-to-integrate',description='Owner selected line/light style; Head reviewed9staticmasters and continuous-motion proof. New adapter and real power tuning required; historical Scene1 ACK does not acknowledge this revision.',CodeACK=False,runtimeIntegrated=False,deployed=False)))
        write(ROOT/'art/asset-selection.json',baseline)
    for f,digest in oldBindings.items():assert sha(ROOT/'art/incoming'/f)==digest,('Old bytes changed',f)
    write(DOC/'n54-warrior-v3-runtime.json',runtime)
    write(DOC/'n54-warrior-v3-selection.json',dict(assets=[dict(file=Path(a['file']).name,grid=[512,512],scale=2,origin=a['nativeOrigin'],sha256=a['sha256']) for a in specs]))
    write(DOC/'n54-warrior-v3-head-qa.json',dict(task='N54-WARRIOR-V3',technicalPass=True,sourceMasters=9,sourceNativePixels=9*512*512,RGBAbytes=9*512*512*4,pipeline=p.stdout,checks=checks,provenance=sources,unchangedPreviousSelectionFiles=len(oldBindings),previousSelectedSourceBindings=oldBindings,oldWarriorRejectedStyleCount=22,canonicalSelected=select,humanReviewComplete=False,CodeACK=False,runtimeIntegrated=False,deployed=False))
    print(json.dumps(dict(pipelinePass=9,sourceMasters=9,nativePixels=9*512*512,RGBAbytes=9*512*512*4,canonicalSelected=select,previousSelectedBytesUnchanged=len(oldBindings))))

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--select',action='store_true');args=p.parse_args();main(args.select)
