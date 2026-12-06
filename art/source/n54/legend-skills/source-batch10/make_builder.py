"""Prepare an independent technical normalizer; no FX shape painting."""
from pathlib import Path
O=Path(__file__).resolve().parent
s=(O.parent/'source-batch04/build.py').read_text('utf8').split('grasspath=')[0]
a=s.index('ANCHORS=');b=s.index('FONT=')
s=s[:a]+'''# Flight core is measured on the solid central spine, exactly220rawpx behind
# the actual sharp tip. This keeps both core and tip stable without per-phase fit.
ANCHORS={
'mage-icelance-flight':[[342,347],[352,347],[356,321],[353,321]],
'mage-icelance-trail':[[505,330],[506,330],[505,300],[506,300]],
'mage-icelance-shatter':[[321,346],[212,346],[329,322],[288,322]],
}
ORIGINS={k:([152,128] if k.endswith('flight') else [224,128] if k.endswith('trail') else [128,128]) for k in DETAILS}
SCALE_CAP={k:(.4 if k.endswith(('flight','trail')) else .33) for k in DETAILS}
SOCKETS={'core':ANCHORS['mage-icelance-flight'],'tip':[[562,347],[572,347],[576,321],[573,321]],'tail':[[192,347],[202,347],[206,321],[203,321]]}
PHASES={
'mage-icelance-flight':['condensed-lance','split-vein','charged-core','settling-facets'],
'mage-icelance-trail':['short-streams','long-streams','fragmented-chips','sparse-glints'],
'mage-icelance-shatter':['cold-contact','shattering-spear','scattered-crystals','fading-chips'],
}
''' +s[b:]
a=s.index('def source_crops(');b=s.index('prepared={}')
s=s[:a]+'''def source_crops(key,w,h):
 qx,qy=w//2,h//2
 return [[0,0,qx,qy],[qx,0,w,qy],[0,qy,qx,h],[qx,qy,w,h]]
''' +s[b:]
s=s.replace('batch04','batch10').replace('N54-LSKILL-04','N54-LSKILL-10').replace("key=='mage-chainlightning-segment'","key=='mage-icelance-flight'")
s=s.replace("  if key in ['mage-frostring-loop','mage-frostring-spikes']:fdata['transparentGroundCentreAlpha']=result.getpixel(tuple(origin))[3];assert fdata['transparentGroundCentreAlpha']==0\n",'')
s=s.replace("skill='frostRing' if 'frostring' in key else 'chainLightning';mode='actor-ground' if key.endswith(('loop','spikes')) else 'link-world' if key.endswith('segment') else 'impact-world'", "skill='iceLance';mode='projectile-world' if key.endswith('flight') else 'projectile-tail-world' if key.endswith('trail') else 'impact-world'")
s=s.replace(" if key in ['mage-frostring-loop','mage-frostring-spikes']:refs.append(ROOT/'art/incoming/fx_frost_halo_max_8f.png')", " refs.append(ROOT/'art/incoming/fx_frost_halo_max_8f.png')")
s=s.replace("record['nativeSockets']={'from':[round(float(np.mean([f['nativeSockets']['from'][j] for f in info])),3) for j in range(2)],'to':[round(float(np.mean([f['nativeSockets']['to'][j] for f in info])),3) for j in range(2)]}", "record['nativeSockets']={name:[round(float(np.mean([f['nativeSockets'][name][j] for f in info])),3) for j in range(2)] for name in SOCKETS}")
s=s[:s.index("write(OWN/'generation.json'")]+'''# The targeted edit's real input is the rejected first trail; preserve all history.
rejectedPath=OWN/'history/mage-icelance-trail-first-rejected.png'
for r in records:
 if r['key'].endswith('trail'):
  p=OWN/'prompts/mage-icelance-trail-clean.txt';r['promptFile']=bind(p);r['literalPrompt']=p.read_text('utf8').strip();r['references']=[dict(bind(rejectedPath),role='actual targeted edit input, first trail with rejected fog/edge extent')];r['inheritedMaterialReferenceHistory']='First trail history contains original selected gear/body/cold-reference bindings.'
  r['nativeSockets']={'attachment':r['frames'][0]['nativeOrigin']};r['nativeSocketsPerFrame']=True
  for f in r['frames']:f['nativeSockets']={'attachment':f['nativeOrigin']}
 if r['key'].endswith('flight'):
  r['singleProjectileOnly']=True;r['nativeForwardAxis']=[1,0]
  for f in r['frames']:f['nativeCore']=f['nativeSockets']['core'];f['nativeTip']=f['nativeSockets']['tip'];f['nativeTail']=f['nativeSockets']['tail'];f['nativeForwardAxis']=[1,0]
originalPrompt=OWN/'prompts/mage-icelance-trail.txt'
history=[{'key':'mage-icelance-trail-first','status':'rejected','reason':'Broad grey-blue fog fill and left-edge extent; targeted built-in edit produced active clean sparse trail.','generatedAbsolutePath':GEN['rejected-trail-first'],'originalSHA256':sha(GEN['rejected-trail-first']),'raw':bind(rejectedPath),'promptFile':bind(originalPrompt),'literalPrompt':originalPrompt.read_text('utf8').strip(),'references':[dict(bind(ROOT/p),role=role) for p,role in [('art/source/n54/owner-selected-legendary.png','selected material only'),('art/incoming/hero_mage_legendary_cast_6f.png','actual actor detail/scale only'),('art/incoming/fx_frost_halo_max_8f.png','cold quality only')]]}]
write(OWN/'generation.json',{'task':'N54-LSKILL-10','date':'2026-12-06','generatedActiveSourceSheets':3,'builtInCalls':4,'authoredActiveFXPhases':12,'newCanonical':0,'sharedBatchMagePalette':sorted({v[:3] for fs in FX.values() for f in fs for v in f.get_flattened_data() if v[3]}),'cleanupPolicy':{'clearAlphaBelow':32,'neutralHazeOnlyBelowAlpha':128,'neutralRGBMaxMinusMinBelow':45,'pureFringePaletteTrainingExcluded':True,'allOriginalPixelsPreservedRaw':True},'history':history,'records':records})
'''
(O/'build.py').write_text(s,encoding='utf8',newline='\n')
