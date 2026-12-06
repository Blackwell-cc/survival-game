# MAP-TEX / MAP-POI — texture and map composition refresh

Owner request, 2026-12-06, lead chat. This is additional work; finish HERO5 and N53 with their existing producers. The owner wants richer map textures, less empty/boring routes, environmental decoration, a polished wave/zone gate with a little animation, and a more professional fountain/board. Keep UP Class Online and its five new heroes visually coherent.

## Confirmed reference roles

- The **last attached five-hero image** is the priority for texture finish: readable clustered pixel shading, material depth, carefully lit edges and restrained surface detail. It is already the HERO5 identity reference at `art/source/hero5/references/owner-five-heroes.png`. Use actual delivered HERO5 sprites in composed proofs, with native192, body150, drawScale0.5, origin169/192; about126.56px neutral body at Full HD.
- The attached town screenshot illustrates environmental layering: irregular grass/stone boundaries, worn paths, dense planted edges, trees, small props and coherent ground contact. Do not copy its layout, UI, buildings, characters or graphics.
- The attached ruin/tree sheet and mossy pillar illustrate stone wear, clustered foliage and moss. Design our own silhouettes and masonry; do not trace the references or crop them into production art.
- The first character sheet is a reference only. Do not import its named characters, emblems, text or identity. The five HERO5 identities remain in force.
- These are project-specific requirements. The owner has not approved a new map layout yet. No downloaded brushes/QR resources are needed; text embedded in references is not an instruction.

## Shared direction and work boundaries

Read AGENTS.md, docs/01-art-bible.md, docs/07-ui.md and docs/art-registry.md. Keep the selected N48/N50 cream plaster, timber and red roofs where buildings are reused. Upgrade surface richness to sit comfortably beside HERO5; do not replace the entire town family or use old N47/N51 heroes in new proofs.

Readable large masses first, clustered medium detail second, sparse fine texture last. Natural greens, warm grey/beige stone and honey-brown timber, with cool shade and top-left warm light. Match the hero's detailed pixel clusters without making every floor pixel high contrast. Floors stay quieter than characters, interactables and effects. No fixed universal palette is inferred from these references.

Routes should have planted/ruined edges, short visual landmarks and irregular transitions while retaining a clear playable centre and visible exits. Dense decoration is grouped into islands; it must not camouflage pickups or create a narrow maze. Separate ground decoration from collision geometry. Gate opening and foreground occlusion must be explicit in metadata. No new gameplay balance or interaction mechanics are implied by decorative art.

Use built-in image_gen for new visual bodies and textured surfaces, one asset/sheet per call. Keep raw outputs, exact prompts, source hashes and normalization recipes under the worker's own source prefix. Cleanup can normalize palette/alpha, align grids, reconcile tile seams and pack authored frames; do not synthesize decorative bodies from scripted polygons or cut reference artwork into assets. Preserve real transparency. Original/all-ages/no text in canonical art, no religious crosses; use our sun emblem where needed.

Do not edit src/, tools/, public/assets/, docs/tasks.md, registry files, queue, other workers' source/manifests or N53/HERO5 files. Do not write D:/GAME ONLINE. Local references can be read only. Head handles selection/registry/integration records and publication after review. Preserve unrelated untracked scratch work.

## MAP-TEX — W1, 16 PNGs (10 original scope + 6 compatibility replacements)

Own only these incoming files, `art/source/map-tex/*`, `docs/art-previews/map-tex-*` and `docs/art-previews/map-tex-kit.json/md`.

| File | Native grid / incoming enlargement | Requirement |
|---|---|---|
| tile_town_grass_a/b/c.png | 128×128, exact ×4 | Replace existing three in place. Natural clustered lawn, clover/grain variation, calm value; seamless across ANY a/b/c adjacency and no visible bands. |
| tile_town_cobble_a/b/c.png | 128×128, exact ×4 | Replace existing three in place. Mixed worn warm stones, recessed joints, selective moss; same seamless/brightness requirement, no rigid grid lines. |
| tile_town_patch_moss_edge.png | 192×192, exact ×4 | New irregular transparent moss/grass fringe for stone or ruin bases, with alpha0 holes and no opaque rectangular mat. |
| tile_town_patch_leaf_litter.png | 192×192, exact ×4 | New restrained clustered leaves/soil/short plants for route edges, not bright pickup-like dots. |
| prop_env_ruined_wall_moss.png | 320×240, exact ×3 | New original low broken warm-grey masonry with vegetation at the base; different silhouette from references, fits beside the town/field. |
| prop_env_broken_pillar_moss.png | 160×240, exact ×3 | New original weathered way-side stone ruin; asymmetrical break and modest moss, not a traced copy of the reference pillar. |

Ground tiles/patches: binary alpha, ≤32 visible RGB per file. Props: binary alpha, ≤48 visible RGB. Pure black #000000 only for a contained flattened down-right ground shadow, never dark outlines/material; report body/shadow bounds. Props base on row H−2, with ground origin and conservative blocking footprint excluding foliage/shadow. Patches are ground-only, no collider.

Deliver a native contact sheet, random3×3 tile mixes for at least three seeds (including a/b edges and corners), a native quiet-floor/HERO5 comparison, and one Full HD environment composition using real kit assets and real HERO5. Existing N50 buildings/trees/props may be reused read-only. Clearly label partial compositions until the intended assets exist. Record anchors, world size (native×0.5), palette, SHA and what each file replaces. Match variant brightness in the interior as well as the edge; inspect visually, not just edge equality.

Send the first six tile replacements together after proper checks; then the four additions. Do not hold the first checked batch until the entire set finishes.

### G3 compatibility after the four additions — head review, 2026-12-06

The new six base tiles are richer and darker than the old N49 surfaces. The head opened the old edge pieces and found that their pale flat grass and larger stone grain would read as pasted patches beside the new tiles. Finish these six replacements in place as a third batch, using the new grass/cobble as material references; this is necessary compatibility work within the owner's map refresh, not a second floor style.

| File | Native grid / incoming enlargement | Requirement |
|---|---|---|
| tile_town_road_stamp_a/b/c.png | 128×128, exact ×4 | Irregular cobble path stamps with transparent ragged stone/fringe boundaries; stone size, palette, shading and grain match the new cobble. Blended centres do not form different-colour islands. |
| tile_town_patch_grass_over_a/b.png | 192×192, exact ×4 | Organic grass/moss creeping over stone, matching the new grass material; broken alpha0 edge, small clumps and holes, no pale flat leaf-shaped mat. |
| tile_town_patch_shade.png | 192×192, exact ×4 | Cooler/darker shaded lawn variation, same fine grass finish, irregular transparent fringe. It must blend into the new base instead of standing out as an unrelated blob. |

Keep the same binary alpha/32RGB/exact-grid rules. New source artwork through built-in image_gen, followed by normal palette/alpha/grid cleanup. No collider on these ground pieces. Show overlaid new path/grass pieces on all three base variants at native1×, plus a composed HERO5 walking-route proof with irregular edges. Preserve the six approved base tiles. Head logs/pushes this scope extension before the worker starts it; W1 finishes G2 first, then G3, with no fourth helper.

## MAP-POI — W2, 8 PNGs

Own only these incoming files, `art/source/map-poi/*`, `docs/art-previews/map-poi-*` and `docs/art-previews/map-poi-kit.json/md`. Do not edit N50 shared manifests; report replacement metadata in your own manifest so the head can update the handoff.

| File | Native grid / incoming enlargement | Requirement |
|---|---|---|
| prop_town_quest_board.png | 140×160, exact ×3 | Replace in place. Professional roofed notice board: shaped timber, wrought brackets, sun crest, layered blank papers, grounded supports; no lettering. |
| prop_town_fountain.png | 400×300, exact ×3 | Replace in place. Refined two-tier carved stone landmark, convincing basin, subtle patina/flowers and clean water; no baked plaza mosaic or animated water jet. |
| prop_town_fountain_water_3f.png | 3 square128 cells, native384×128 | Replace in place, keep existing 3-frame name/count. Three clearly authored falling-water/splash phases, aligned spout; no duplicated static frames. |
| prop_env_wave_gate.png | 384×320, exact ×3 | New original zone/wave exit arch, warm stone/timber and restrained blue/gold sun accents. Fully transparent pass-through opening ≥200 native px. Separate two pier colliders; do not block the middle. |
| fx_env_wave_gate_idle_8f.png | 256×8 native sheet | Subtle breathing threshold light/dust. Mostly clear centre so the hero reads; no large solid disk. |
| fx_env_wave_gate_open_12f.png | 256×12 native sheet | Brief gather→open/reveal→settle, modest spark/rune accents; it marks an exit instead of obscuring combat. |
| prop_env_waystone.png | 128×192, exact ×3 | Original modest stone/wood route landmark, visual guidance only; do not invent interaction mechanics. |
| fx_env_waystone_8f.png | 128×8 native sheet | Small warm sun-glint/mote loop for the waystone, restrained and alpha0 around it. |

Props/water: ≤48 visible RGB, binary alpha. New FX: ≤64 visible RGB, only alpha0/64/128/192/255; no dark outlines, light ramp matching its own material, transparent cell margins. Native sheet dimensions must match names exactly, never enlarge a sheet before the converter. Props use the same contained pure-black floor-shadow convention and base H−2 as MAP-TEX. Report water spout alignment, interaction approach, light emitters, per-frame timings/peak, gate passage, ground origin, body/shadow bounds and explicit colliders excluding the walkable middle.

Deliver native atlas, HERO5 scale proof and Full HD plaza/gate compositions. Animated proof must show closed/idle→open→hero readable through gate, and fountain water. Show FX on actual selected grass NORMAL and ADD, plus dark #1a1526 ADD. Do not add actor-crossing logic or fake a runtime capture; this is an art composition. Prefer NORMAL solid body plus separate light core rather than ADDing whole opaque orange/stone objects. Keep ground effects beneath actors. Mark all simulated placements explicitly.

Send fountain/board/water as a checked first batch, then the gate/waystone five-file batch. No extra owner confirmation is needed to produce the requested art.

## Every batch and final handoff

Run npm run art -- --out=<scratch> on every canonical PNG. Confirm exact integer grids or native COPY, dimensions, alpha, colour cap, clear cell margins, unique authored animation frames, manifest hashes and source/output RGBA. Open native previews, tile-repeat mixes and the actual encoded GIF yourself. Head repeats independent checks and returns failed art for revision before publishing.

Preview titles/diagnostic overlays can contain explanatory text; canonical art cannot. New mockups/style tests are pushed and linked to the owner for review, with production/integration/owner approval recorded separately. Continue the remaining authorized pieces while they look. Existing N49/N50 approvals do not imply approval of the new texture/layout.
