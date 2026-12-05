# N52 — Mage VFX pilot

Original code-drawn pixel assets in `art/source/57-mage-skill-vfx.mjs`. Current delivery: 6/28 files. Owner review pending; no runtime or registry change.

Light pieces use only the bright elemental ramp, no dark outline, for additive blending. Solid ice/fire pieces follow the elemental dark-outline rule. All canonical files have binary alpha, native sheets or exact integer-scaled single images.

The first preview currently shows cast pieces at native1x and a charge composite using the project Mage (N47 owner-approved HD pilot, review composite; HD sheet runtime integration not asserted). Frost Lv1/Lv3/Max and fire sequences are added in the subsequent batches before final delivery.

For each file, grid/cell, frame poses, peak frame, colour count, palette and hashes are in [n52-mage-vfx.json](n52-mage-vfx.json).

## Cast batch verification

6/6 npm art checks passed: four exact×4 grids128×128 and two native6×64 sheets. Independent fullRGBA comparison covered1097728 source pixels; binaryalpha,3–4colours, all16frames/motifs unique, filehashes passed. N47 pilot owner-approved2026-12-05 20:20; HD runtime-sheet integration is not asserted.
