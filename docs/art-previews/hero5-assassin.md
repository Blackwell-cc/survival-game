# HERO5 Assassin

Exact owner-selected identity. Built-in image_gen; full prompts and full-resolution raw poses retained.

192px cells, about150px neutral body, ground[96,168]. Draw0.5 × camera1.6875 →126.56screenpx at FHD. Showcase192 native body176 feet185 integer×5. Shared64-colour palette and binary alpha.

Rows: idle / run / attack / cast / hurt / death / showcase. JSON records source/output hashes, actual alpha bounds and landmark review status. GIFs repeat one-shot states for inspection; JSON specifies actual loop/once/hold. Art preview only, not runtime or playtest evidence.

## Delivery and reproduction

- Canonical files: `art/incoming/hero_assassin_default_{idle_4f,run_8f,attack_6f,cast_6f,hurt_2f,death_6f,showcase}.png` (assassin = this class).
- Source: `art/source/hero5/assassin/` includes image_gen RGBA sources, complete prompts, full-resolution individual pose crops, source hashes/edit chains and deterministic packing scripts. No stock or external fonts.
- Run `py -3.11 art/source/hero5/assassin/normalize.py`, then `check.py`. `annotate.py` where present holds manually located features; run it after an initial pack when revising artwork, then repack. It is not inferred from old N51 rigs.
- All animation cells192x192; idle768x192, run1536x192, attack/cast/death1152x192, hurt384x192. Showcase960x960 is exact nearest-neighbour5x of192x192; native feet185. Animation ground pivot[96,168], frame-local coordinates.
- Angle convention0=up,90=right, clockwise. Bounds[x0,y0,x1,y1] exclude right/bottom. Primary fist is the actual weapon-hand box containing grip; second hand is separate. Head box includes hat/hood, not a face paint mask. Brim is a measured row above face.
- Anchor overlay legend: blue head box; yellow brim row; red primary fist/grip; green second hand; cyan weapon tips/gem. Inspect art and anchors independently.
- Game-scale GIFs are presentation previews (~126.56px neutral body on FHD from draw0.5 x camera1.6875). Their backgrounds are separate presentation panels. One-shot GIFs replay for review; JSON specifies once/hold-last. No runtime capture, playtest or integration is claimed.
- Publishing and registry are owned by the deputy/code lead. This producer commits locally only as instructed.

During braced fall (death cell2) the secondary blade is occluded by the robe; no invented visible tip is supplied.
