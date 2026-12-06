# Legend VFX smooth revision — 2026-12-06 owner request

**Owner now rejects the harsh, pointed, unsmooth Legend skill presentation, especially intro/cutscene.** Reference1 is selected for flowing powerful contours, white cores and surrounding soft glow; reference2 for broad ground magic and scale. Do not copy their glyphs/characters/UI. Preserve our approved Legend body art and actual per-pose rigs.

New art delivery: four original transparent512 masters, exact2x inputs in `art/incoming/`: `fx_legend_mage_frost_rotor_smooth.png`, `fx_legend_mage_ground_seal_smooth.png`, `fx_legend_ground_frost_fracture.png`, `fx_legend_ground_scorch_fracture.png`. Bind source/hash/native/origin/soft alpha using [manifest](n54-legend-smooth-runtime.json). This is new art+an executable motion reference, **not evidence the game has been changed**. Existing49 are historical baseline, not latest style approval.

**Integration required for all18 real skills:** Legend/prologue flag is explicit, not ordinary `level>=5`. Soft FX texture filter can be LINEAR while hero/NPC sprites retain current pixel filtering. Preserve generated continuous alpha; old five-level alpha quantization and nearest-upscaled FX should not be applied to these masters. No full-screen blur or blur of character art. Bright narrow cores + saturated coloured middle + restrained translucent halo, not a flat white wash.

The new ground seal is authored cyan for the ice pilot. Other magic elements may reuse its geometry via a cached luminance-to-element-colour ramp that preserves white cores and original alpha; do not merely multiply cyan by an orange tint (that turns fire seals muddy/green). Frost stays cyan, fire uses warm orange/white, storm uses violet/blue-white. Scorch/crack decals retain their own dark physical material and NORMAL blending.

Use an active simulation clock at display-frame cadence with interpolated transforms. Pause freezes spin, trail ageing, decal age and all envelopes. Do not drive a fast rotor solely by swapping four stills every160ms. Four lifecycle keys describe shapes, not the maximum screen refresh rate. [motion-reference.mjs](../../art/source/n54/legend-skills/smooth-v2/motion-reference.mjs) contains all18 profiles, smooth envelopes, pause clock, world-locked hit decals and cleanup; this remains integration reference outside runtime sources. Its times/area are proposals, never changes to authoritative damage.

Profile hold durations are demonstration defaults: persistent shields/auras/orbits must follow actual live entity/buff duration, and projectile trails must follow actual projectile lifespan. Code must supply real release/hit/despawn lifecycle instead of ending a gameplay effect solely because a study envelope elapsed.

## Frost pilot

Charge ground seal→expand rotor→fast sustained circular ice energy→ease off→frost fractures remain and fade. Rotor3.5 revolutions/sec; reverse seal slowly18degrees/sec. Native origin[256,256], square512 master, texture canvas560world, proposed logical AoE radius240world. Measure visible destructive rim against actual simulation radius and tune together; do not enlarge only the art. Keep glow outside the hit boundary non-destructive. Preserve isotropic world-plane coverage; do not squash a circular hitbox into an unexplained screen ellipse. If game uses a real ground-plane transform, rotate within the plane before projecting it.

Rotor/seal follow the caster ground anchor. **Fracture captures actual hit world position once** and never follows caster afterwards. Apply hit/damage at authoritative event, not each rendered frame. `0.5s` hit in the art study is illustrative; rebind to actual Frost field damage/tick lifecycle and remain active only while simulation field lives. Current pose emitter applies to hand charge only; ground center is not staff gem. Front particles may be above actor feet, bright opaque rotor cores must leave central view clear.

Study: [60fps MP4](n54-legend-smooth-frost-60fps.mp4), [50fps GIF](n54-legend-smooth-frost.gif), [FullHD still](n54-legend-smooth-frost-1920.png), [timeline](n54-legend-smooth-timeline.png). Mage walks away using existing approved4frame short-step run so world-locked fracture/fade can be inspected. Body150native remains126.56pixels on FullHD. Four generated masters are four authored textures;240 transformed video samples are not240 authored sprites.

## Apply shared motion direction to all18

| Skill | Motion/strength change | Ground aftermath |
|---|---|---|
| broadSlash | broad curved sweep, brief anticipation, continuous arc/trail easing; actual greatsword follows measured grip | scorch/fracture at actual contacted world points |
| whirlSlash | smooth accelerated rotor, near/far passes share phase, broad sweep area | low-opacity broken impact arcs |
| shieldBash | forceful expanding impact from chosen guard pose; no invented physical shield | impact fracture |
| swordWave | flowing travelling wave with smoothly tapering tail, no whole sheet as giant rectangle | trace only at actual collision |
| warCry | smooth outward pressure pulse/held buff envelope, not repeated flashes | none unless actual ground strike |
| charge | smooth position-sampled trailing ghosts along real movement, never screen-locked | arrival mark on actual ground hit |
| groundSlam | readable windup→wide ring→debris fall/recovery | stronger branching cracks, fade3seconds |
| bladeOrbit | continuous phase on actual orbit, avoid a four-image flicker | actual contacts only |
| skyBlades | readable target tell then staggered authoritative impacts | separate marks per real impact |
| magicBolt | ground seal while casting, smooth core+soft tail sampled in world distance | small soft residue, not permanent crater |
| fireball | ground seal/charge, smooth flight/plume then wider eased explosion | warm scorch at actual explosion |
| frostRing | new wide3.5rps ice chakram, inverse slow ground seal, open center | new frost cracks locked to hit world position |
| chainLightning | ground seal while casting, stable actual from/to sockets, travelling pulse | only where actual impact supports it |
| meteor | ground warning readable before falling body and broad impact | deep branching cracks/scorch fading after hit |
| manaShield | slow breathing shell and ground seal, no jittery radius | no offensive cracks from shield loop |
| blink | eased depart/arrive seals, route trail follows actual teleport endpoints | short-lived residual glyph, no fake damage |
| iceLance | smooth narrow core/tapered wake then broad crystal burst only on impact | frost fracture at collision |
| thunderStorm | broad persistent ground seal, stable sockets, staggered real strikes | small fading strike scars per actual contact |

## Power/balance and acceptance

Owner explicitly wants max Legend large, forceful and devastating. **Code must increase/tune real legendary radius/damage/coverage where required**, preserve ordinary waves clearable and boss close but fair. No made-up damage multiplier is encoded in art. Keep enemies/readable silhouettes/telegraphs visible; avoid constant camera shake/white flashes. A larger radius must also affect target search, collision/AoE query, hit/event positions and gameplay tuning. Test hero stationary/moving, both facings, pause/resume, late hit, repeated casts, enemy dying during effect and field cleanup. Bounded decals: reference cap12 active, configurable to actual performance budget; alpha fades smoothly and marks are removed after life. Quality tiers may reduce bloom/particles but retain tell, boundary and contact.

Existing owner-reported scene1 Code ACK ee8652b/fd86f11 predates this revision; it cannot acknowledge these four new masters or smooth motion. Public AUTO was stilladb9f2e when inspected; private Code changes were not read. Request Code publish integration changes and reply with exact commit/test evidence/current preview or play URL. Keep old Frost layers atomically replaced only after new adapter is wired, never render old crown and new rotor simultaneously. Do not mark registry integrated or deployed from this handoff. TownA/B/C and boss/lair work retain their separate current statuses.
