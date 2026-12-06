"""Actual source paths and manually inspected quadrant landmarks. Never game mechanics."""
from pathlib import Path
GENROOT=Path('C:/Users/Phanu/.codex/generated_images/01a241ca-b173-7430-a579-8d4c27132d7d')
GEN={
'warrior-groundslam-charge':'exec-287038f5-ade3-4284-bc9d-cf7ba16e658e.png',
'warrior-groundslam-impact':'exec-b5b94dd9-b309-4832-a1a1-0d948b64b947.png',
'warrior-groundslam-debris':'exec-f49e49c8-ce84-466e-b780-19a24f98e7ff.png',
'mage-meteor-warning':'exec-c325a965-3452-44bb-b684-933e33e91722.png',
'mage-meteor-fall':'exec-617797fb-f1c3-4666-bdd9-a615162e8c97.png',
'mage-meteor-impact':'exec-8d97b20e-764a-47d7-a95e-41c1725d5a9d.png'}
ANCHORS={
'warrior-groundslam-charge':[[334,338],[305,324],[320,330],[312,320]],
'warrior-groundslam-impact':[[322,382],[306,389],[320,383],[308,368]],
'warrior-groundslam-debris':[[314,550]]*4,
'mage-meteor-warning':[[328,378],[308,381],[328,315],[305,315]],
'mage-meteor-fall':[[313,431],[308,435],[315,426],[310,423]],
'mage-meteor-impact':[[316,490],[306,490],[314,492],[310,489]]}
ORIGINS={'warrior-groundslam-charge':[128,128],'warrior-groundslam-impact':[128,176],'warrior-groundslam-debris':[128,224],'mage-meteor-warning':[128,176],'mage-meteor-fall':[128,176],'mage-meteor-impact':[128,224]}
PHASES={'warrior-groundslam-charge':['gather','condense','downward release','residual'],'warrior-groundslam-impact':['ground contact','fractured shock','broken arcs','fading fissures'],'warrior-groundslam-debris':['lift','higher chunks','outward breakup','falling grit'],'mage-meteor-warning':['hint','sun-ray pulse','urgent rim','warning exit'],'mage-meteor-fall':['narrow tail','forked fire','side lobes','tail reconnect'],'mage-meteor-impact':['ground ignition','heavy shock','fragmented plume','embers']}
WORLD={'warrior-groundslam-charge':['weapon-local','actual attack grip/weaponTip midpoint'],'warrior-groundslam-impact':['world-ground','actual Warrior attack2 weaponTip on ground'],'warrior-groundslam-debris':['world-ground','same groundSlam strike point'],'mage-meteor-warning':['target-ground','actual selected target ground origin'],'mage-meteor-fall':['world-travel','measured leading tip finishes at same warning ground point'],'mage-meteor-impact':['target-ground','same meteor warning/leading-tip endpoint']}
METEOR_RAW_TIPS=[[313,550],[310,550],[315,521],[312,521]]
