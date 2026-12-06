from pathlib import Path

def write_handoff(m,OUT):
 new=['tile_town_patch_moss_edge.png','tile_town_patch_leaf_litter.png','prop_env_ruined_wall_moss.png','prop_env_broken_pillar_moss.png','prop_env_wave_gate.png','fx_env_wave_gate_idle_8f.png','fx_env_wave_gate_open_12f.png','prop_env_waystone.png','fx_env_waystone_8f.png']
 status='FINAL source guard passed; scene awaits independent visual review' if m['finalGuard'] and m['complete'] else 'PARTIAL source checkpoint; final source guard has not passed'
 text=f'''# MAP-SCENE — {status}

This is an actual-asset art composition, not runtime footage, gameplay testing or an owner-approved town layout. No canonical art, runtime code, registry or shared map metadata was edited. No new hero motion is proposed. Current HERO5 v2 uses the owner-approved classic4-timeline walk and quietidle2; only exact current neutral idle frame0 is held here, read from hero5-runtime-v2.json.

Plaza: four real house fronts (inn, blue house, potion shop, green cottage), market/rest/garden islands, fountain with two rim spills, board apron, mature tree groups and the four new decorative pieces. Gate: clear208native passage, two separate piers, waystone, grove/ruin clusters and authored idle→open→settle light. No old pale N49 grass mats or old mismatched road stamps are used. A current input24 inventory and exact placed/unplaced N50 lists are in map-scene-kit.json.

## Read source metadata first

- MAP-TEX: docs/art-previews/map-tex-kit.json, authoritative16, current sourceSHA/grids/palette/ground origins.
- MAP-POI: docs/art-previews/map-poi-kit.json, authoritative8, current sourceSHA/body anchors/water/gate passage/light offsets/colliders. Replacement anchors override older N49/N50 values.
- Remaining N50: docs/art-previews/n50-village-kit.json plus art/source/n50-plan.json, exact55; reused buildings retain cream plaster/dark timber/roof family.
- Camera:1920×1080, world height640, worldScale1.6875, source art draw0.5, native-to-screen0.84375. Exact local camera world origin[0,0] is proposed only. Display sampling is bilinear; canonical/native pixels are unchanged.
- HERO5: native192 body150, origin[96,169], neutral frame0, body75world/126.5625screen. All hero source SHA are bound to current hero5-runtime-v2.json, not old idle4 sheets.

## Replacement contract (15 files)

| Group | Existing canonical files replaced in place |
|---|---|
| Six bases | tile_town_grass_a/b/c.png; tile_town_cobble_a/b/c.png |
| Six compatible edges | tile_town_road_stamp_a/b/c.png; tile_town_patch_grass_over_a/b.png; tile_town_patch_shade.png |
| Three landmark files | prop_town_quest_board.png; prop_town_fountain.png; prop_town_fountain_water_3f.png |

## New filenames (nine)

'''+ '\n'.join('- '+n for n in new)+'''

## Placement/layer handoff

World placements and native origins are explicit per instance in map-scene-kit.json. Physical collider cores are transformed at native×0.5, excluding foliage and shadows; actors stand outside all blocker cores. Cyan lane geometry and yellow approach destinations are diagnostics, not new gameplay rules. A proximity anchor on a board/door is not an actor movement destination: use the separate clear apron destination. The diagnostic12world body-clearance radius is for this art proof only; it does not change runtime player collisions.

Remove only pureblack floor-shadow mask texels from solid prop bodies; composite their existing masks onto floor at0.2 before actors. Ground patches and floor rugs stay below actors. Y-sort NORMAL solid body/neutral hero layers. Foreground fade/masking is an optional art-integration proposal, not implemented behavior. Never ADD whole stone/timber/orange solid bodies.

Fountain water is NORMAL, native128 cells,3×120ms. Place cell top-left at fountain body-local[136,64]. Global rim emitters[148,116] and[252,116], landings[142,180] and[258,180]; upper ripple centre[200,99] is occluded. There is no central emitter, guessed nozzle, forced central pixel or central jet. Water is attached at the fountain depth; actor feet stay outside the basin ellipse.

Gate FX native256 top-left[64,94] in gate body, FX ground anchor[128,224] maps to gate ground[192,318]. The opening is208×183native at[88,136], with no centre collider; only measured pier boxes block. Authored FX are ADD light beneath actors, stone body stays NORMAL. Waystone native128 FX top-left[3,-5] makes local glint[64,64] meet body sun[67,59]; it is ADD above its own stone, below actors. No new interaction or unlock condition is invented.

Idle gate8×120ms, open12 durations80/80/80/90/70/60/80/90/100/120/140/180ms, waystone8×150ms. Gate GIF runs4800ms, opening interval960..2130; exact source phase event boundaries and decoded GIF timings are recorded. Water GIF runs360ms. Heroes remain stationary through every phase. Both GIFs are960×540 and below8MB; native contacts retain true pixel/frame coverage separately.

Preserve existing semantic IDs/callbacks for town landmarks, routes and exit/wave transitions. These files specify visuals and proposed placement, not new combat stats, gate requirements or gameplay systems. Do not infer implementation from publication.

## Portable hashes and frozen code

Every tracked-text source binding explicitly uses sha256-utf8-lf: strict UTF-8 decode, remove optional BOM, CRLF/CR→LF, encode UTF-8 without BOM. Spaces, JSON formatting and EOF newline are retained. No shared source file is rewritten. PNG/GIF/container and nativeRGBA hashes retain exact bytes (sha256-bytes); never apply text normalization to art. The code is committed before rebuilding; start/end code snapshots must match, and the audit checks normalized working text against HEAD Git blobs as well as the manifest.

## Reproduce and final guard

From repo root with Pillow+NumPy available: python art/source/map-scene/render.py --final. Fetch/sync latest night first. Guard rejects incomplete16/8 metadata, absent or mismatched current PNG SHA, wrong native/integer grids, unsupported palette/alpha, missing transparent gate passage, invalid stationary hero source, stale night metadata, or blocked approach geometry. It rejects any --partial-*-commit use in final mode. Partial snapshots are explicit committed read-only inputs, never substituted legacy art, and visibly labelled until all current inputs exist.

Contacts: map-scene-contact24-native.png has native1× frame0 for all24; each animation also has a map-scene-native-frames-<canonical filename> contact with all authored frames at native1×. map-scene-contact24.png is the compact overview. map-scene-fx-contexts.png compares actual grass NORMAL/ADD and dark ADD. Geometry proofs accompany both views. PNG/GIF/sourceSHA and logical timings are in map-scene-kit.json; W1 verification is map-scene-qa.json.
'''
 if m['inputIssues']:text+='\n## Pending at this partial checkpoint\n\n'+'\n'.join('- '+x for x in m['inputIssues'])+'\n'
 (OUT/'map-scene-handoff.md').write_text(text,encoding='utf-8')
