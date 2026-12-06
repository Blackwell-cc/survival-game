"""N54-LSKILL-01 exact built-in prompts; not an effect drawing generator."""
from pathlib import Path
import json
OWN=Path(__file__).resolve().parent
COMMON='''Use case: stylized-concept.
Asset type: original UP Class Online legendary combat VFX sprite SOURCE, not a poster or actor.
Input image 1: owner-selected legendary Warrior/Mage reference, COLOR AND ENERGY MATERIAL REFERENCE ONLY; do not copy its poster pixels or draw any person, clothing, weapon, book, lettering or border.
Input image 2: actual checked character animation, solely for material/color and intended sprite scale. Do not paint the character into the effect.
Create a clean square transparent PNG containing exactly FOUR distinct authored animation phases in an equally spaced 2-by-2 grid. Reading order top-left, top-right, bottom-left, bottom-right. Each quadrant is a separate complete isolated effect on genuine transparent alpha. No grid lines, labels, text, numbers, checkerboard, backdrop, floor, shadow, frame or matte. Leave at least 7% of each quadrant blank around the complete effect and a generous transparent gutter across the center, nothing touching or crossing quadrant edges.
Style: refined premium RPG pixel-art-looking VFX, tightly designed stepped contours, faceted high-contrast shapes, detailed but readable at small game size. Dominant luminous gold and saturated violet, deep purple local shadow, tiny cream-white hot highlights. Transparent spaces inside the energy keep heroes and enemies readable; no opaque yellow disc or full-screen white flash. No smooth photographic smoke, no realistic gore, no religious symbols, no runic letters. Do not add a complete dragon body or creature.
Four frames must show actually redrawn evolving shape, not four identical copies, not a simple translated, rotated or rescaled copy. Keep the coordinate space stable across phases, do not fit every phase to the same full quadrant bounds. Render a real alpha channel; all blank space alpha 0. All-ages original game art. No watermark.
'''
DETAILS={
'warrior-broadslash-sweep':'''Subject: a powerful RIGHT-facing greatsword slash made ONLY of ENERGY: a large gold-violet crescent, layered flaming cutting edge and a subtle flowing dragon-spirit arc woven into the flame, but no physical sword, hand, hilt, shield or actor. Crescent opens to the left with cutting edge on the right; preserve clear hollow space inside the arc. It sweeps downward from upper-right to lower-right, with gold outer cutting contour and violet flame filaments trailing left. Same virtual sword-grip pivot at 30% quadrant width, 52% height.
Phase0 top-left: short concentrated windup arc in upper-right, tight gold edge beginning to form, only a few motes.
Phase1 top-right: opening diagonal crescent stretching outward/downward to the right, separate violet ribbon behind its sharp gold edge.
Phase2 bottom-left: strongest full striking crescent occupying most of the usable quadrant, layered gold cutting edge and dragon-like flame curl; hollow interior, brilliant but narrow hot line, clear tapered ends.
Phase3 bottom-right: broken torn taper and recovery trails, crescent edge disintegrating into long thin violet-gold tongues and separated sparks; substantially less opaque area than phase2.
This is one-shot anticipation/opening/strike/recovery, NOT a constant outfit aura or a solid circular blast.''',
'warrior-broadslash-impact':'''Subject: a compact gold-dominant sword CONTACT HIT burst with sharp diagonal slivers and violet shadow flames; all four phases share the exact same central contact point at quadrant center. No crescent slash, no physical blade, no actor.
Phase0 top-left: tiny concentrated cream-hot contact core with four short jagged gold needles and a small violet fringe.
Phase1 top-right: powerful expanding angular gold-violet burst, asymmetrical diagonal cutting shards, bright narrow center, ample transparent channels between spokes.
Phase2 bottom-left: fragmented outward energy petals, separated gold splinters and curled violet scraps, opening clear transparent center.
Phase3 bottom-right: sparse tiny dying gold sparks and a few violet fragments; no persistent round disc, no large glow haze.
Read as sword impact, not magic crystal explosion, fireball, or repeated copies.''',
'mage-magicbolt-charge':'''Subject: a VIOLET faceted arcane seed gathering into a compact gold-ringed projectile core at exact center of each quadrant. No mage, hand, staff, book, floor circle or letters. Isolated charge VFX only, violet is dominant and gold is narrow metallic-energy accent.
Phase0 top-left: several small violet diamond motes converge toward a dim tiny central seed, thin curling gold threads.
Phase1 top-right: condensed bright violet multifaceted core forms, partial narrow tilted gold orbit ring closes around it, clear dark-violet facets and cream-hot center.
Phase2 bottom-left: release bloom: gold ring snaps open to the right around a saturated violet core with a short sharp rightward energy point and separated motes, no long travel trail.
Phase3 bottom-right: tiny residual violet gold sparks and broken ring fragments around a transparent mostly empty center.
Keep the core anchor stable, distinct authored gather/condense/release/residue shapes, not a stationary generic aura.''',
'mage-magicbolt-projectile':'''Subject: a RIGHT-moving violet arcane comet PROJECTILE. Four flight animation phases of ONE projectile with constant core location (68% quadrant width,50% height) and constant core diameter about18% quadrant width. Pointed luminous faceted violet core at RIGHT, small narrow gold crown/orbit ring around it; long layered comet tail flows LEFT. No impact explosion, no mage/hand/staff/book. All energy silhouette fits its own quadrant with margins. Horizontal long silhouette with pointed violet-white tip on the RIGHT, tail on the LEFT, narrow gold filaments weaving the tail.
Phase0 top-left: compact bright diamond core with three layered long leftward violet tail tongues, gold upper filament.
Phase1 top-right: same location/size core, gold crown has distinct open facets, upper tail curls upward and lower fork trails separately.
Phase2 bottom-left: same core, lower tail fans downward, middle tail strand breaks into small violet diamond motes, gold lower filament and crisp forward tip.
Phase3 bottom-right: same core, tail rejoins a slim hooked upper ribbon with two separate lower sparks, ready to loop naturally to0.
Authored animation is internal energy/motes/tail evolution, NEVER move the whole projectile across the quadrant, NEVER progressively grow the core. World travel is handled by game code.''',
'mage-magicbolt-impact':'''Subject: a VIOLET crystalline arcane contact burst with delicate gold-edged facets, distinct from gold sword hit and orange fireball. Exact central contact anchor in all four quadrants. No letters/runes, no actors, no projectile tail.
Phase0 top-left: compact faceted violet diamond core with cream-white pinprick center, narrow gold corner glints.
Phase1 top-right: six-to-eight strongly angular violet crystal-energy petals snap outward around a hollow fractured center, sharp lavender interiors and narrow gold edges, transparent gaps between petals; strong readable diamond/star silhouette, not round flame.
Phase2 bottom-left: separated fractured violet shards radiate outward with thin curved gold arc segments and little sparkling fragments, transparent center wider, no solid opaque disc.
Phase3 bottom-right: very sparse violet diamond specks and short gold glints evaporate, much smaller coverage.
Draw four distinct contact/expansion/fracture/dissipation shapes, cohesive legendary palette.'''
}
if __name__=='__main__':
    (OWN/'prompts').mkdir(parents=True,exist_ok=True)
    for key,detail in DETAILS.items():
        (OWN/'prompts'/f'{key}.txt').write_text(COMMON+'\n'+detail+'\n',encoding='utf-8',newline='\n')
    print(json.dumps({'prompts':list(DETAILS),'authoredPhasesPerAsset':4,'productionMode':'built-in image_gen only','newCanonical':0}))
