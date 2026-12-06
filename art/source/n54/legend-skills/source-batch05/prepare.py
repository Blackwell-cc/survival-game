"""Exact built-in image_gen prompts for N54-LSKILL-05; no scripted FX painting."""
from pathlib import Path
import json
OWN=Path(__file__).resolve().parent
COMMON='''Use case: stylized-concept. Asset type: original UP Class Online legendary combat VFX SOURCE sprite sheet.
Reference1 is the selected legendary owner look: colors/material energy only, no poster pixels reused. Reference2 is the actual checked body animation: scale/palette only. Do not draw the actors, clothes, physical hands, sword/staff/book, labels or borders from either reference into this effect.
Square transparent PNG, exactly FOUR distinct genuinely authored phases in a clean equally sized2x2grid, order top-left0/top-right1/bottom-left2/bottom-right3. One complete isolated sprite per quadrant. Same coordinate space and stable semantic socket across all four. Generous8% transparent margins and wide fully CLEAR gutters. Do not enlarge every small phase to fill the cell. No grid lines/text/numbers/watermark.
Premium detailed RPG pixel-art-looking energy: crisp stepped contours, controlled cream-hot highlights, carefully shaped colored forms and clear transparent channels. True alpha: all blank space ZERO alpha, including holes. Absolutely no grey/white/desaturated fog, glow matte, smoky background, opaque floor tile, rectangular ground, backdrop, cast shadow or checkerboard. No actors, enemy, human hand, physical weapon, UI or religious marks. No realistic gore. Original all-ages fantasy. Warm red/orange flame is allowed when requested; no accidental pure red/blue fringe contamination. No diffuse photographic haze. Four actually redrawn phases, not duplicated/transformed copies. No full-screen white flash or solid featureless yellow disc.
'''
DETAILS={
'warrior-groundslam-charge':'''Subject: greatsword ENERGY charging for a heavy downward ground slam, gold-violet legendary power only, no drawn sword or hilt. Stable energy socket at quadrant center. Compact curved tongues and narrow blade-aligned streaks, darkest violet forms and bright GOLD cutting threads, transparent spaces.
Phase0: a few violet/gold energy strands converge toward tiny concentrated seed, long axis upper-right to lower-left.
Phase1: densely charged gold-violet flare gathers along that diagonal, two slender dragon-flame curls wrap around an empty central channel; no physical weapon shape.
Phase2: powerful short down-right release wedge, gold hot leading contour, two violet tails flick backward/up-left; still centered at the same virtual socket.
Phase3: sparse snapped gold filaments and violet sparks, mostly transparent space, no lingering solid orb.
Show gather/condense/downward-release/recovery clearly without painted actor or weapon.''',
'warrior-groundslam-impact':'''Subject: GROUND-CENTRED fractured legendary shockwave. Slightly elevated3/4view, shallow horizontal ellipse centred at50%width,65%height. Gold-violet ENERGY cracks and broken concentric arcs only; no base ground tile or opaque earth/crater patch. All gaps between cracks and waves transparent.
Phase0: small bright sword-ground contact at the centre, several short gold fissure lines and two violet flares.
Phase1: heavy concentric broken gold-violet shock arcs expand outward, sharp branching energy fissures radiate across an imaginary ground plane; clear hollow spaces, energetic but not a filled disc.
Phase2: outer shock ring fractures into separate arcs, bright fissures shorten and break, several thin upward-violet tongues, center opens transparent.
Phase3: very sparse gold crack fragments and dying violet/gold sparks in the same ground plane, no opaque floor.
This is ground energy and impact, not a generic aerial starburst or fireball explosion. Keep local contact point unchanged across all four phases.''',
'warrior-groundslam-debris':'''Subject: separate LIFTING DEBRIS for a greatsword ground slam, isolated charcoal/grey stone fragments with fine gold-violet energy seams, not dust or smoke. Imaginary ground contact socket at50%width,78%height. No ground tile or actor, only airborne little rocks/chips and narrow light streaks; visible transparent space between every piece.
Phase0: three tiny stone chips begin to rise just above contact, a few short gold-violet upward streaks.
Phase1: several larger irregular angular stone chunks lift higher and fan outward, grey/charcoal core surfaces with fine gold-violet cracks, no painted stone floor under them.
Phase2: a different arrangement of broken chunks arcs outward in midair with small separated gold-violet splinters, central space empty.
Phase3: sparse tiny falling grit chips and dying narrow gold glints, no grey haze.
Four genuinely authored lift/expansion/breakup/fall-residue shapes in shared coordinates; do not fit all stages equally large or simulate by moving one identical group.''',
'mage-meteor-warning':'''Subject: a real-target METEOR WARNING telegraph, not the impact. A thin GOLD-ORANGE/VIOLET segmented elliptical seal on an imaginary ground plane, slightly elevated3/4view. Stable center at50%width,60%height. Narrow perimeter and short inward ticks, central space completely transparent so an enemy/dodge space remains legible. No letters, runes, numbers, ground tile, opaque fill or backdrop.
Phase0: separated dim gold-violet perimeter segments and four short ticks hint the incoming danger.
Phase1: more coherent stronger rim, eight short stylised sun-ray tick marks around the open ellipse, violet sparks outside, no real religious symbol.
Phase2: urgent brighter gold-orange rim with alternating gaps and a second narrow broken inner contour, small individual warning glints; keep centre fully clear.
Phase3: short late-warning outward sparks and thin rim breaks fading at impact handoff; NO meteor/flame explosion/stone baked into this sheet.
Four authored anticipation/pulse/urgent/exit phases. Warning is distinct from flight and hit, not simultaneous art.''',
'mage-meteor-fall':'''Subject: ONE heavy DOWNWARD FALLING ASTRAL FIRE METEOR projectile, no sky/ground/actor. Irregular rounded dark astral stone core with glowing gold-orange fissures, warm gold/amber flame lobes, tiny violet outer wisps. Long flame tail flows straight UP; leading impact tip points DOWN. Keep rock core centre at50%width,66%height and its leading bottom impact tip at50%width,84%height in all four quadrants, core size about28%quadrant width. Whole shape including flame tail fits with generous margins. This is neither a rightward fireball nor a faceted magic bolt.
Phase0: stable heavy core with thin golden cracks and two upward flame tails.
Phase1: same core position/size with newly branching hot fissure pattern and a wider upper flame fork.
Phase2: same core with vigorous left/right flame lobes and little separated upward embers, lower tip stays fixed.
Phase3: same core and fixed bottom tip, upper flame tongues reconnect into narrow swirling tail, energy cycles towardphase0.
Four distinct INTERNAL combustion/fissure/tail shapes, not four copies moved downward. Actual world fall is Code-controlled. No physical ground crater, no neutral smoke or opaque glow matte.''',
'mage-meteor-impact':'''Subject: heavy GROUND METEOR IMPACT, gold-orange fire shock with violet peripheral accent and a few isolated charcoal astral fragments, no painted ground tile or opaque crater patch. Common ground contact socket at50%width,68%height. Slightly elevated3/4view with wide shallow shock ellipse and upward flame plume, transparent gaps.
Phase0: concentrated ground ignition spark, short upward gold flame fingers and small narrow shock arcs.
Phase1: forceful expanding gold-orange broken shock ring, rich upward flame tongues and separated dark astral fragments; hollow channels keep target shape visible, brightest gold confined to thin flame edges.
Phase2: broken outward flame lobes and separated shallow shock arcs, fragments spread apart, centre becomes largely transparent.
Phase3: a few tiny ember flecks, two short violet wisps and small fading fragments, no smoke/grey matte.
Four authored ignition/explosion/breakup/residue phases, much heavier and grounded than ordinary fireball, not a violet crystal flower or a solid white flash.'''
}
if __name__=='__main__':
    (OWN/'prompts').mkdir(parents=True,exist_ok=True)
    for key,detail in DETAILS.items():(OWN/'prompts'/f'{key}.txt').write_text(COMMON+'\n'+detail+'\n',encoding='utf-8',newline='\n')
    print(json.dumps({'keys':list(DETAILS),'activeSheets':6,'authoredPhases':24,'newCanonical':0}))
