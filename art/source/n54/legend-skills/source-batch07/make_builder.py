"""Prepare independent technical builder from the already-reviewed normalization technique."""
from pathlib import Path
O=Path(__file__).resolve().parent
s=(O.parent/'source-batch04/build.py').read_text('utf8').split('grasspath=')[0]
a=s.index('ANCHORS=');b=s.index('FONT=')
s=s[:a]+'''ANCHORS={
'mage-manashield-loop':[[325,479],[302,476],[322,477],[300,479]],
'mage-manashield-hit':[[270,307],[185,307],[343,318],[323,322]],
'mage-manashield-break':[[314,529],[304,529],[317,546],[307,544]],
'mage-blink-depart':[[327,527],[300,527],[327,491],[300,491]],
'mage-blink-trail':[[323,358],[299,357],[324,304],[300,303]],
'mage-blink-arrive':[[317,506],[292,505],[317,498],[300,505]],
}
ORIGINS={k:([128,216] if k.endswith(('manashield-loop','manashield-break')) else [128,208] if k.endswith(('depart','arrive')) else [128,128]) for k in DETAILS}
SCALE_CAP={k:(.42 if k.endswith('manashield-loop') else .36 if k.endswith('manashield-break') else .39 if k.endswith(('depart','arrive')) else .44 if k.endswith('trail') else .4) for k in DETAILS}
SOCKETS={'from':[[100,358],[69,357],[100,304],[70,303]],'to':[[546,358],[529,357],[548,304],[530,303]]}
PHASES={
'mage-manashield-loop':['structured-shell','ascending-pulse','protective-halo','rejoining-current'],
'mage-manashield-hit':['pinpoint-deflection','refracted-facets','scattered-fragments','fading-facets'],
'mage-manashield-break':['cracked-shell','broken-panels','falling-fragments','low-remnants'],
'mage-blink-depart':['gather-seal','open-slit','collapse-seam','vanish-knot'],
'mage-blink-trail':['gather-streaks','connected-ribbons','fragmented-cuts','fading-glints'],
'mage-blink-arrive':['reforming-seal','rising-spiral','arrival-halo','settling-sparks'],
}
''' +s[b:]
a=s.index('def source_crops(');b=s.index('prepared={}')
s=s[:a]+'''def source_crops(key,w,h):
 qx,qy=w//2,h//2
 return [[0,0,qx,qy],[qx,0,w,qy],[0,qy,qx,h],[qx,qy,w,h]]
''' +s[b:]
s=s.replace('batch04','batch07').replace('N54-LSKILL-04','N54-LSKILL-07').replace("key=='mage-chainlightning-segment'","key=='mage-blink-trail'")
s=s.replace("if key in ['mage-frostring-loop','mage-frostring-spikes']:fdata['transparentGroundCentreAlpha']=result.getpixel(tuple(origin))[3];assert fdata['transparentGroundCentreAlpha']==0", "if key=='mage-manashield-loop':fdata['transparentFaceCorridorAlpha']=result.getpixel((128,95))[3];assert fdata['transparentFaceCorridorAlpha']==0")
s=s.replace("skill='frostRing' if 'frostring' in key else 'chainLightning';mode='actor-ground' if key.endswith(('loop','spikes')) else 'link-world' if key.endswith('segment') else 'impact-world'", "skill='manaShield' if 'manashield' in key else 'blink';mode='actor-ground' if key.endswith(('loop','break')) else 'departure-world' if key.endswith('depart') else 'arrival-world' if key.endswith('arrive') else 'travel-world' if key.endswith('trail') else 'impact-world'")
s=s.replace(" if key in ['mage-frostring-loop','mage-frostring-spikes']:refs.append(ROOT/'art/incoming/fx_frost_halo_max_8f.png')\n",'')
s=s.replace('NORMAL coloured ice/electric art; optional separate hot ADD only','NORMAL coloured mana/teleport art; optional separate hot ADD only')
(O/'build.py').write_text(s,encoding='utf8',newline='\n')
a=(O.parent/'source-batch04/audit.py').read_text('utf8').replace('batch04','batch07').replace('LSKILL-04','LSKILL-07').replace('LSKILL04-CHECK','LSKILL07-CHECK')
a=a.replace("if r['targetBodyAnchor']=='groundOrigin':assert imf.getpixel(tuple(f['nativeOrigin']))[3]==0", "if r['key']=='mage-manashield-loop':assert imf.getpixel((128,95))[3]==0")
a=a.replace("r['key'].endswith('segment')", "r['key'].endswith('trail')")
a=a.replace('frostContactLayoutCheck','shieldContactLayoutCheck').replace('ice readable and links touch actual targets','face/torso clear in barrier, shield hit touches actual shell/attacker pixels and blink departure/arrival remain grounded')
(O/'audit.py').write_text(a,encoding='utf8',newline='\n')
