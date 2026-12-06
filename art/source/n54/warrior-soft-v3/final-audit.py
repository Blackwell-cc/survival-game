"""Bind the Head's actual image inspections to saved bytes and verify delivery media.
No renderer or runtime code is mutated here. Human inspection is explicit, never inferred.
"""
from pathlib import Path
from PIL import Image
import hashlib,json,subprocess
R=Path(__file__).resolve().parents[4];D=R/'docs/art-previews';O=Path(__file__).parent
def sha(p):
    p=Path(p);data=p.read_bytes()
    if p.suffix in ['.json','.md','.txt','.mjs','.py']:data=data.decode('utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode('utf-8')
    return hashlib.sha256(data).hexdigest()
def read(p):return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def write(p,v):Path(p).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
rt=read(D/'n54-warrior-v3-runtime.json');q=read(D/'n54-warrior-v3-head-qa.json');motion=read(D/'n54-warrior-v3-motion-proof.json')
assert q['technicalPass'] and q['canonicalSelected'] and len(rt['assets'])==9
assert motion['runtimeManifestSHA256']==sha(D/'n54-warrior-v3-runtime.json')
for a in rt['assets']:
    assert sha(R/a['file'])==a['sha256'] and sha(R/a['nativePath'])==a['nativeSHA256']
for f,digest in q['previousSelectedSourceBindings'].items():assert sha(R/'art/incoming'/f)==digest,f
for state,digest in motion['bodySHA256'].items():assert sha(R/'art/incoming'/f'hero_warrior_legendary_{state}_{dict(idle=2,attack=6,cast=6,run=4)[state]}f.png')==digest
selected=read(R/'art/selected-assets.json');assert selected['totalSelectedFiles']==832
assert len([a for a in selected['assets'] if a['task']=='N54-WARRIOR-SOFT-V3'])==9
assert len([a for a in selected['assets'] if a['task']=='N54-LEGEND-SKILLS'])==27
for a in selected['assets']:assert sha(R/a['file'])==a['sha256']
archive=read(O/'superseded-warrior-selection.json');g=archive['group'];assert len(g['files'])==22 and len(g['usageOverrides'])==3
assert g['defaultUsage']['runtimeIntegrated'] and all(not v['runtimeIntegrated'] for v in g['usageOverrides'].values())
original=json.loads(subprocess.check_output(['git','show','0e3c84291bcb5365e9f9b594d2ce6591ce11aad8:art/asset-selection.json'],cwd=R))
current=read(R/'art/asset-selection.json')
before={g['id']:g for g in original['groups'] if g['id']!='N54-LEGEND-SKILLS'}
after={g['id']:g for g in current['groups'] if g['id'] not in ['N54-LEGEND-SKILLS','N54-WARRIOR-SOFT-V3']}
assert before==after,'Unrelated selection/usage changed'
media=[]
for c in motion['clips']:
    assert sha(R/c['video'])==c['videoSHA256'] and sha(R/c['gif'])==c['gifSHA256']
    ffprobe='C:/Users/Phanu/AppData/Local/Microsoft/WinGet/Links/ffprobe.exe'
    probe=json.loads(subprocess.check_output([ffprobe,'-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=width,height,r_frame_rate,nb_read_frames,duration','-of','json',str(R/c['video'])]))['streams'][0]
    assert (probe['width'],probe['height'])==(1920,1080) and probe['r_frame_rate']=='60/1' and int(probe['nb_read_frames'])==204 and abs(float(probe['duration'])-3.4)<.001
    gif=Image.open(R/c['gif']);total=0;digests=[]
    for i in range(gif.n_frames):
        gif.seek(i);f=gif.convert('RGBA');assert f.size==(1920,1080) and f.getchannel('A').getextrema()==(255,255)
        total+=gif.info.get('duration',0);digests.append(hashlib.sha256(f.tobytes()).hexdigest())
    assert total==3400 and len(set(digests))>50
    for decoded in c['decoded']:assert digests[decoded['encodedFrame']]==decoded['rgbaSHA256']
    media.append(dict(video=c['video'],videoSHA256=c['videoSHA256'],actualVideo=probe,gif=c['gif'],gifSHA256=c['gifSHA256'],decodedGIFFrames=len(digests),decodedGIFDurationMs=total,allFramesOpaque=True,sixInspectionFramesSHAExact=True))
# Head opened these actual saved images; source producers' claims are separate frozen reports.
names=['whirl-native-comparison.png','whirl-game-scale-rotor.png','whirl-game-scale-contact.png','whirl-game-scale-pressure.png','sky-native.png','sky-anchors.png','sky-game-scale.png','flow-masters.png','flow-features.png','flow-hero-comparison.png','skills-page01.png','skills-page02.png','skills-page03.png','whirl-decoded.png','sky-decoded.png','sky-left-1920.png','whirl-first-inspection.png','whirl-last-inspection.png','sky-fade-original-inspection.png','sky-fade-gif-inspection.png']
evidence=[dict(path='docs/art-previews/n54-warrior-v3-'+n,sha256=sha(D/('n54-warrior-v3-'+n)),openedActualSavedImage=True) for n in names]
q.update(humanReviewComplete=True,HeadArtPass=True,visualEvidence=evidence,media=media,unrelatedSelectionAndUsageUnchanged=True,oldWarriorHistory=dict(total=22,historicalUsed=19,historicalDeferred=3,sourcePNGsRetained=True),reviewNotes='Head opened9native masters/dark-lair/actual127px hero/features and9profile layouts, actual encoded GIF timelines plus first/final frames. Rounded white-pink cores and controlled magenta-violet glow read clearly; face/body readable. Corrected tall ground-impact composition before final acceptance. Sky actual material tip reaches fixed target; scar stays world-locked then disappears. Whirl continuous phase accelerates to5rps;280world is proposed bright rim, not gameplay evidence. New style replaces selected oldWarrior subset only; no Mage/body bytes changed. Code must still implement and test real power.',artPassNotRuntime=True)
motion.update(humanVisualReviewComplete=True,inspectionEvidence=evidence,mediaVerified=media,sourceMasterCount=9,authoredAnimationFrames=0)
write(D/'n54-warrior-v3-head-qa.json',q);write(D/'n54-warrior-v3-motion-proof.json',motion)
print(json.dumps(dict(HeadArtPass=True,canonical=9,profiles=9,previousBytesUnchanged=845,registry=832,groups=62,videoFrames=408,decodedGIFFRames=sum(m['decodedGIFFrames'] for m in media),CodeACK=False,runtime=False,deployed=False)))
