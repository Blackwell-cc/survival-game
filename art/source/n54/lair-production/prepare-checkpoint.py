"""Build an explicit registry/runtime handoff from Head-checked lair source records."""
import hashlib
import json
from pathlib import Path
R=Path(__file__).resolve().parents[4]
def load(p): return json.loads((R/p).read_text(encoding='utf-8-sig'))
def sha(p): return hashlib.sha256((R/p).read_bytes()).hexdigest()
def save(p,v): (R/p).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
sources=['art/source/n54/lair-ground/tiles-manifest.json','art/source/n54/lair-ground/decals-manifest.json'] + [
    str(p.relative_to(R)).replace('\\','/') for p in sorted((R/'art/source/n54/lair-props').glob('batch*/manifest.json'))]
assets=[]; floor=[]; decals=[]; props=[]; arches=[]
for source in sources:
    src=load(source)
    if 'archPairContract' in src: arches.append({'sourceManifest':source,**src['archPairContract']})
    for s in src['records']:
        isprop='nativePath' in s
        factor=s['scale'] if isprop else s['integerEnlargement']
        assets.append({'file':s['file'],'grid':s['nativeSize'],'scale':factor})
        canonical='art/incoming/'+s['file']
        csha=s['candidateIncomingSHA256'] if isprop else s['candidate']['sha256']
        assert sha(canonical)==csha
        common={'file':canonical,'sha256':csha,'nativeSize':s['nativeSize'],
                'drawScale':s['drawScale'],'worldSize':s['worldSize'],
                'sourceManifest':source,'CodeACK':False,'runtimeIntegrated':False}
        if isprop:
            common.update({k:s[k] for k in ['groundOrigin','normalizedOrigin','bodyBasePixelRow',
                           'bodyBounds','shadowBounds','blockingFootprint','footprintMethod',
                           'footprintExcludesShadow','interaction','interactionNullReason',
                           'door','fireAttachment','fireAttachmentNullReason']})
            props.append(common)
        elif s['file'].startswith('lair_tile_'):
            common.update(origin=s['origin'],anchorMode='tile-grid-world',collider=None,
                          worldRepeat=[64,64],repeatPolicy='all16H/16V variants and all256 corners checked')
            floor.append(common)
        else:
            common.update(origin=s['nativeOrigin'],normalizedOrigin=s['normalizedOrigin'],
                          anchorMode=s['worldAnchorMode'],collider=None,blockingFootprint=None,
                          damageOrDangerArea=None,placement=s['placement'])
            decals.append(common)
save('art/source/n54/lair-production/registry.json',{'assets':assets})
runtime={'task':'N54-LAIR-PRODUCTION','date':'2026-12-06','status':'partial-ready-to-integrate',
         'completedCanonical':len(assets),'expectedCanonical':19,'floorTiles':floor,'decals':decals,'props':props,
         'archPairs':arches,
         'pendingStaticProps':12-len(props),'pendingBrazierFX':1,'bossIsSeparate':True,
         'worldCoordinates':'Positions in proof are art proposals only; Code chooses final arena bounds and validates navigation.',
         'drawContract':'Floor/props/decals have 2 native pixels per world unit, drawScale0.5; dragon alone uses single384 drawScale1.',
         'headQA':['docs/art-previews/n54-lair-tiles-head-qa.json','docs/art-previews/n54-lair-edge-head-qa.json'],
         'sourceBindings':[{'file':p,'sha256':sha(p)} for p in sources],
         'CodeACK':False,'runtimeIntegrated':False,'deployed':False}
save('docs/art-previews/n54-lair-runtime.json',runtime)
c=load('art/asset-selection.json'); groupid='N54-LAIR'
old=next((g for g in c['groups'] if g['id']==groupid),None)
group={'id':groupid,'title':'รังมังกร A เมืองไหม้ — พื้น4 รอยพื้น2 ของขอบฉาก'+str(len(props)),
                   'phase':1,'pr':16,'preview':'docs/art-previews/n54-lair-props-batch'+('02' if len(props)>=10 else '01')+'-gameview.png',
                   'notes':'docs/art-previews/n54-lair-production-handoff.md','mode':'exact-grid',
                   'manifest':'art/source/n54/lair-production/registry.json',
                   'runtimeManifest':'docs/art-previews/n54-lair-runtime.json',
                   'files':[a['file'] for a in assets],
                   'defaultUsage':{'status':'ready-to-integrate',
                                   'description':'Headตรวจและเลือก'+str(len(assets))+'ชิ้นของฉากรังAแล้ว รอCodeจัดวาง/ทดสอบจริง',
                                   'evidence':'docs/art-previews/n54-lair-tiles-head-qa.json + n54-lair-edge-head-qa.json',
                                   'CodeACK':False,'runtimeIntegrated':False,'deployed':False}}
if old:
    if 'usageOverrides' in old: group['usageOverrides']=old['usageOverrides']
    if old['defaultUsage']['status']!='ready-to-integrate': group['defaultUsage']=old['defaultUsage']
    c['groups'][c['groups'].index(old)]=group
else:
    c['groups'].append(group)
save('art/asset-selection.json',c)
print('Prepared '+str(len(assets))+' selected static lair pieces; old groups preserved.')
