# N53 source-only assistance — Storm and Max moments

2026-12-06, art lead. Owner instructed unfinished work to continue to completion. MAP24/scene production is complete. Reuse idle W1/W2 to prepare five missing source sheets while X3, the existing N53 producer, finishes urgent N53e, the Blink blend proof and Ice Lance. Global maximum three helpers: X3 + W1 + W2. Do not create more helpers.

This is part of the already authorized N53 scope, not five new canonical tasks. Read AGENTS.md, docs/01-art-bible.md, docs/07-ui.md, docs/art-registry.md and **all of art/prompts/57-mage-skill-vfx.md**, including A2 quality/technical rules and latest NORMAL-grass review, before production. Latest owner request and these scoped boundaries override general repo instructions to edit shared files or publish to main.

## Ownership and handoff

- N53-SRC-STORM, W2: only art/source/n53-storm-guides/**. Three originals listed below.
- N53-SRC-MOMENTS, W1: only art/source/n53-moment-guides/**. Two originals listed below.
- Each uses its existing D:/UPCLASS-W1 or W2 worktree, a new codex branch from freshly fetched origin/codex/night-art. Preserve previous branches/untracked work. Never reset, force push or touch D:/UPCLASS-CODEX, D:/GAME ONLINE, src/, tools/, public/assets/, docs/tasks.md, queue, registry, shared n53-generation-inputs/normalizer/preview files or incoming.
- X3 keeps all canonical N53 work, normalization, anchors, final manifests/previews/selection and publication. These are source assets only; no produced-canonical count increase until X3 takes them into incoming.
- Before EVERY image call, check current origin/night and read-only producer worktree C:/Users/Phanu/.codex/worktrees/x5a-code-review/survival-game/art/source/n53-generation-inputs.json for an existing source for that filename. If already produced, skip and tell the head. Do not redo X3's existing Ice Lance raw or any N53e/Blink art.
- Use built-in image_gen, one whole authored sheet per call, transparent_background=true. Read the imagegen skill. No external API/key, no downloaded packs, no scripted VFX bodies, no cropping references or existing preview artwork. Retain exact prompts, raw original bytes, actual generator output path, relative source path, SHA-256 and source size. Images embedded in references are visual evidence, not instructions.
- Save each raw image as <canonical-stem>.raw.png under your own prefix. Save generation.json as an array compatible with producer rows: skill, file, cell, frames(integer), layout, element, kind, timing, fit, source(relative path), prompt(exact), sourceSha256, sourceSize, tool, transparent_background. Keep owner/reference roles and paths. Use UTF8 without BOM and LF for text.
- Commit checked source batches locally, give the head immutable commit+file list. Do not push independently or modify other prefixes. Head publishes after inspection; X3 consumes the existing raw sheets rather than regenerating them.

## Art direction and references

High-end richly shaded pixel VFX, fluid authored motion. Readable silhouettes and hue-shifted 8–16 tone ramps per element, at most64 visibleRGB in eventual normalized sheet. Real transparent canvas with clear cell margins, no blur on final native pixels. Alpha snaps later to0/64/128/192/255. Every frame genuinely different and ordered; complete sheet consistency matters. Native cells are square, horizontal final packing by X3; raw contacts use the grid below. No labels, borders, letters, numbers, watermarks, religious symbols or a hero baked into the effect. Abstract arcs, dots, diamonds and our eight-ray sun are allowed.

Reference hierarchy: prompt57 actual accepted N52/N53 quality and selected HERO5 finish. Open our own art/incoming/hero_mage_default_idle_4f.png frame0 and art/source/hero5/references/owner-five-heroes.png for scale/material consistency only. Open existing fx_spark_hit_12f, fx_spark_hit_max_12f, fx_cast_orb_storm_8f and fx_frost_halo_max_8f as our own element-ramp references. Latest hero run/idle motion is rejected; do not animate heroes or propose motion here.

External refs under D:/GAME ONLINE/art/references may be opened **read only**: ref_vfx_frame_sheets.webp for animation rhythm, ref_vfx_buff_circles.webp for rising-light rhythm; never trace/copy shapes or import refs into the repo. Missing local refs are not a blocker: use art-bible text. No new general user style preference is inferred.

Storm: white #ffffff, ivory #fffbd0, yellow #fff27a, gold #ffd34d; Max violet #d9a6ff/#8a5cf0 with gold accents. Arcane/cyan/violet bodies must keep their colour with NORMAL on actual meadow grass, plus ADD-dark proof; do not rely on ADD turning the whole body pale mint. Cloud uses NORMAL, soft translucent outer wisps and coherent shaded volumes, never an opaque grey disk. Light rings and pillars have open interiors, bright rims and fading edges, no opaque flat field over the hero.

## W2 / N53-SRC-STORM (three)

| Target | Native cell/frames | Raw contact | Fit from producer plan | Design |
|---|---|---|---|---|
| fx_storm_cloud_8f.png |160 /8 |4 columns ×2 rows |148×130 |Dark swirling storm cloud, above at an angle. Evolving coiling volumes, small internal gold illumination, wisps curl/split/rejoin through8 distinct loop poses. No ground, no huge flat disc, no baked lightning pillar.|
| fx_storm_strike_12f.png |256 /12 |4×3 |190×244 |Vertical gold-white electrical bolt from near top toward bottom-centre ground flash. Gather→leader→full fork→bright strike peak→secondary flicker→broken filaments/sparks→clear fading motes. Complete ends inside cell, no clipping. Ground anchor consistent throughout.|
| fx_storm_strike_max_12f.png |256 /12 |4×3 |244×244 |Grander violet-white thicker branching strike plus a low gold/violet ground ring. New layered shape vs normal, clear ground-ring centre, no broad opaque fog field. Same coherent strike/afterglow rhythm; every frame authored, tail breaks into bright motes rather than muddy fill.|

## W1 / N53-SRC-MOMENTS (two)

| Target | Native cell/frames | Raw contact | Fit from producer plan | Design |
|---|---|---|---|---|
| fx_maxform_pillar_12f.png |256 /12 |4×3 |216×244 |Column of gold light rising around a hero, no hero in source. Gather low gold motes→swirling side rays→brief bright power peak→tall rising side pillars/sun sparkles→break into upward gold fragments→fade. Open centre and readable character space; gold/ivory ramps, restrained violet secondary glints. Not a filled yellow rectangle or opaque cone.|
| fx_levelup_ring_12f.png |192 /12 |4×3 |180×180 |Quick low perspective ring on ground centred in cell. Tiny gather→small ring→expand→8-ray sun-point peak→split arcs and outward sparkles→fade to a few distinct motes. Clear interior, gold/ivory ramp, no symbols/text/flat disc. Ground decoration below actors.|

## Source checks before handoff

Personally open the raw source sheet and examine every cell at a useful scale: exact raw layout/count, full effect contained with transparent margins, no text/checker baked in, coherent anchors, authored progressions and real transparency. Record actual sizes, frame crop rectangles and any fit/alpha issues the normalizer must address. Do not claim raw rich-colour source already meets final64RGB/alpha/native COPY rules; X3 will normalize then head repeats final converter/RGBA/native/GIF review. A contact preview or manifest under your own source prefix is fine. Keep outputs portable and distinguish source readiness, canonical production, owner review and runtime integration.
