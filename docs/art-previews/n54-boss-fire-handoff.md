# N54 boss fire — chosen linework/light production

Four source candidates /20 authored phases, generated with built-in imagegen. The frozen owner reference supplies only clear graphic contours, pink-white cores, magenta/violet shapes and soft purple light. No cats, characters, UI, hexagrams, lettering, runes, original scene composition or reference pixels were reused.

| Candidate | Native cells | Authored phases | Proposed attachment |
|---|---|---:|---|
| boss_lair_dragon_fire_charge_4f.png |128square×4|4|actor-mouth-local at native44,64|
| boss_lair_dragon_fire_breath_6f.png |256square×6|6|mouth-stream-world at native34,128; measured hot leading point/edge each phase|
| boss_lair_dragon_fire_impact_4f.png |192square×4|4|one-shot impact-world at native64,96; later fade retains logical contact|
| boss_lair_dragon_fire_embers_6f.png |128square×6|6|particle-world, logical group origin64,64|

Raw outputs were measured individually: charge1263×1246 and impact1312×1199 have explicit2×2 crop cuts; breath/embers1536×1024 have3×2 cells. One common scale per sheet and measured-emitter translations preserve actual phase growth; no per-frame bbox fitting, procedural fire painting or actor generation. Full raw bytes/path/SHA/literal prompts/reference hashes and cleanup recipes are in generation.json.

Each whole animation has≤64RGB with continuous8bit alpha. Native phases retain117–254 distinct alpha values each; they were not forced into5levels or thresholded at128. Only negligible alpha<3 and low-alpha neutral matte are cleared; saturated red/blue edge artifacts are excluded from palette training/remapped without chopping the glow. All cells have≥2px alpha0 margins, all20 shapes have distinctRGBA, and no pure-black opaque outline or grey plate was observed.

The1920 art proof uses unchanged selected dragonA384 **neutral contract study**, draw1/ground192352/body≈331world≈558screenpx, and actual selected legendary Warrior draw0.5/body150≈127screenpx. Three visible study mouth-edge points are upper250,78 /lower-left148,184 /lower-right329,206, all alpha255. The demonstration uses the lower-right mouth and+X source axis. These study coordinates are **not final production-state sockets**; Head will bind the actual40-frame body rig separately without regenerating fire or bodies.

Right panel uses original actors, left mirrors the whole panel. Edge-origin mirror is960−x; sampled pixels959−x; add left-panel offset960. Actor dimensions remain unchanged. Charge/breath/embers start at draw1; contact flare uses draw0.5 and opacity0.85 so its bloom does not cover the127px hero. These are art presentation proposals, not actor-scale aliases or final gameplay range.

Separate proposed clocks: charge4×160ms one-shot; stream6×120ms loop while attack lives; contact4×100ms one-shot; embers6×120ms decaying group with repeat emission Code-owned. The illustration stream window is480–1440ms. Contact spawns at720ms from breath phase2 and remains at the fixed world point847.9375,601.8125 for its lifetime; it does not follow later flame frames. That fixed target pixel is alpha255. Whole-stream/hero alpha≥128 overlap is224/565/965/910/634/1515pixels across the six breath shapes. Some leading tips cross costume alpha0 gaps; the QA records actual target samples rather than claiming every tip is an opaque body collision.

Producer opened all20 native phases on dark/lair and actual encoded/decoded12-frame gallery +32-frame FHD proof, both facings. Flowing core/lobes, gathering, flare breakup and ember decay remain clear; hero face stays readable. npm native-sheet COPY4 preserves complete PNG bytes and704,512nativeRGBA pixels /2,818,048bytes exactly, including continuous glow alpha.

New fire is source-only: HeadAcceptedfalse, newCanonical0, CodeACK/runtime/deployedfalse. No incoming, registry, body, legendary-skill49 or Code changes were made. Authoritative attack/damage events are never once per authored FX frame; Code owns heading, range, actual lifetime and balance. Head selects/publishes after its own final review and binds actual production sockets before activation.
