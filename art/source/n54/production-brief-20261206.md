# N54 production — owner instruction relayed from Claude, 2026-12-06

This explicit owner instruction unlocks boss and lair Part B now, overriding the older queue's Part-B waiting line for these two scopes. TOWN-V5 B/C remains HELD until the owner approves its pilot A. Preserve all approved HERO5, legend20, minion20 and legendary skill49 art. The eight unused skill sheets are deferred by Code events, not failed art; do not redraw them.

Read AGENTS.md, art bible, prompt61 and prompt59 MAP-TEX before work. Use built-in image_gen for new authored visual bodies/frames/textures. Preserve each original output byte-for-byte with generatedAbsolutePath, originalSHA256, full literal prompt, reference roles/hashes and crop/normalization recipes. Technical palette/alpha/grid/packing/seam cleanup is allowed; do not paint new bodies or FX using procedural geometry. No text in canonical art, original/all-ages, no religious crosses, top-left lighting, dark material-coloured outlines instead of pure black.

## Common boundaries and delivery

- Three active helpers globally: X1 boss, W1 ground, W2 props. No sub-spawn or independent push. Each owns only its listed source directory and preview prefix. Head owns canonical incoming copies, shared runtime/registry/coord and normal night-art publication.
- Do not edit src/, tools/, public/assets/, docs/tasks.md, existing actor art or another producer's files. Do not write D:/GAME ONLINE or the physical D:/UPCLASS-CODEX checkout. Preserve old scratch/untracked work.
- Every candidate needs actual dimensions, colour count, alpha values, frame SHA, source SHA, provenance, visual native/ground/game-scale proof and npm conversion into scratch. If the promised converter384 has not reached origin, keep producing correct384 source art; record that pipeline as pending rather than changing tools, shrinking the boss or claiming COPY passed.
- Send local commits in small batches as they become reviewable; continue the assigned scope after freezing a batch. Head inspects each final preview and repeats conversion/fullRGBA checks before selection/publication. Never claim Code activated new production art merely because it was pushed.

## X1 — N54-BOSS-PROD

Own `art/source/n54/boss-production/**` and `docs/art-previews/n54-boss-production-*` only. Use the selected original A, not the upper five-headed poster dragon or rejected options:

- `art/source/n54/dragons/a-base.raw.png`, SHA ee034bc6ddf8befd7aa97e1235dfdcced86d8819705006759fceb7d8d385d37d.
- `art/source/n54/boss-contract-study/dragon-a-384-neutral.png` and its study JSON are the scale/identity reference, not a new canvas choice.
- Exactly **384×384 square cells, drawScale1, groundOrigin[192,352], origin[0.5,11/12]**, single image per frame, no nine-piece dragon. Measured neutral body is about331world high. Keep that anatomy scale across states using a shared measured torso/head reference, not fit-to-bbox per frame. No shrinking, stretching or clipping to squeeze raised wings/tail into the cell. Author poses to fit the fixed canvas; flag a genuine impossible pose specifically while continuing other states.
- Original identity: three heads, heavy purple/gold armour, coherent anatomy and teal mouth energy. Preserve head count, horn/armour/wing/tail design. Hero proof uses actual legend256/body150/draw0.5, giving127screenpx at camera1.6875; the dragon remains about558screenpx neutral.
- Ten sheets /40 authored frames: hover4, move4, claw4, breath_charge4, wing_gust4, tail_sweep4, roar4, dive4, ultimate6, hurt2. Names `boss_lair_dragon_<state>_<n>f.png`, native sheets only. First checkpoint hover+move=8frames; then attack groups and ultimate/hurt, without waiting for owner style selection again.
- Binary alpha, shared≤64 visible RGB across the boss, 2px transparent cell margin. No black body outline or baked rectangular floor. Neutral feet may meet ground; airborne frames retain a stable logical world-ground pivot even when feet lift.
- Supply a per-frame runtime contract like minions: three mouth points, visible/occluded feet, tail base/tip, wing roots/tips and actual body/ground bounds. Points must lie on the intended visible feature; an occluded point is null with reason. Record angle convention, mirrored coordinate convention, release/contact/active frame indices and the event's intended feature. These are art animation event proposals; Code owns actual hitboxes, damage, cooldowns and move speed.
- Every four-frame cycle must have actual different anatomy/motion phases, not one static image moved around. Ultimate has gather→rear/charge→peak→release/recover; no blood or corpse. Separate projectile/breath/ultimate external VFX is not silently added to these40 body frames.

## W1 — N54-LAIR-GROUND

Own `art/source/n54/lair-ground/**` and `docs/art-previews/n54-lair-ground-*` only. Selected arena A is a **scorched ruined city plaza**, not the old volcanic-hall concept or a complete painted backdrop.

- Four seamless native128×128 base variants: `lair_tile_scorched_stone_a/b/c/d.png`. Exact integer enlargement×4 for incoming candidates, 2native pixels/world pixel, drawScale0.5,64world per tile. All four must join in any adjacency/corner and random3×3 mixes without lines/bands. Match interior brightness as well as edge bands; preserve quiet large stone masses with restrained clustered wear/ash. No bright pickup-like sparks or glowing lava across the playable middle.
- Two irregular transparent ground-only edge decals: `lair_decal_lava_cracks.png` and `lair_decal_ash_scatter.png`, native192×128, exact×4,≤32RGB, alpha0/255. No opaque rectangle/painted floor and no collider. Lava is a restrained edge fissure, not a bright central danger area or new damage rule.
- Floor/decals≤32 visible RGB, binary alpha, no pure-black material/outline. Inspect horizontal/vertical wrap, all16 variant pairings, three seeded random3×3 mixes at native1×, and actual hero/monster readability. Technical seam/brightness reconciliation may adjust generated textures but must preserve material character.
- Deliver6candidates plus native atlas/random mixes, native128/64world scale metadata and a 1920 proof. Reuse actual accepted hero/minions, never fake gameplay or layout approval. Keep centre calm; dense detail belongs at edges.

## W2 — N54-LAIR-PROPS

Own `art/source/n54/lair-props/**` and `docs/art-previews/n54-lair-props-*` only. Match the selected scorched-city A, purple-ash stone/aged bronze/gold and restrained teal fire, with original sun details/blank banners.

Twelve static props, native grid→exact×3 candidate. These dimensions are Head production choices within the owner's12–16 edge-piece scope; Code world size is native×0.5:

| Candidate | Native grid |
|---|---|
| lair_prop_broken_pillar_tall.png |192×320|
| lair_prop_broken_pillar_stump.png |192×144|
| lair_prop_dragon_statue_ruined.png |256×320|
| lair_prop_fallen_statue_wing.png |256×160|
| lair_prop_treasure_gold_pile.png |192×128|
| lair_prop_treasure_chest_open.png |160×144|
| lair_prop_broken_arch_left.png |192×320|
| lair_prop_broken_arch_right.png |192×320|
| lair_prop_brazier_base.png |128×160|
| lair_prop_charred_banner.png |128×256|
| lair_prop_rubble_heap.png |256×144|
| lair_prop_burnt_tree_stump.png |160×192|

- One separate animated brazier fire `lair_fx_brazier_fire_4f.png`: four authored128-square native phases,≤64RGB, alpha0/64/128/192/255, margins2, actual measured attachment to the unchanged base bowl. Flame phase shapes change; no duplicate static sliding, actor or painted floor baked into fire.
- Static props≤48RGB, alpha0/255, body base rowH−2, actual groundOrigin/footprint/door/passable arch opening/body-shadow bounds. Pure black#000000 is allowed **only** in a contained flattened down-right ground shadow matching MAP-TEX, never in body/outline. Ground shadow excluded from collider. Arch pieces have separate pier colliders and an explicitly clear middle; no invented invisible wall or interaction.
- The13candidates plus W1's2decals make15edge pieces in total. No extra props or boss/hero reskins. Send first5, next5, last3 with hashes/metadata as local commits; freeze their namespaces after each handoff.
- Native atlas+shadow/anchor overlays+actual127px hero comparison and a 1920 edge-placement proof. Dense decoration around the perimeter, readable floor and room for the331world dragon in the middle. This is composition evidence, not an implemented map or collision test.
