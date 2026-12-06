# Legendary frostRing / chainLightning — art event handoff

Six sheets / 24 authored phases from source `8a484f17b2164fa38b3171600589f037b41fa9bc`. Read canonical-batch04, current runtime and batch04-head-qa for exact PNG hashes, per-phase origins and sockets.

- Frost ring and spikes are actor-ground effects with target `groundOrigin`, native attachment offset `[0,0]`. Their logical origins differ: ring `[128,176]`, spikes `[128,200]`. Both remain empty at the ground centre in every phase. Do not attach them to the casting palm or treat the image bounds as a damage radius.
- Cold hit is an independent target effect. Its preview contact lies on visible ice and monster pixels; actual hit position and hit count must come from simulation.
- Chain lightning is a link between two actual world points, initially the measured free palm and then the authoritative targets. Use each frame's `nativeSockets.from/to`, rather than the cell edges or midpoint. The record average `[42.5,128.2]` to `[213.7,127.8]` is a summary, not a replacement for the phase measurements.
- Transform both sockets with the link. Node and hit bursts stay at their own targets; rotating or resizing the segment must not move those targets or rotate the hero.
- Both facings were inspected on dark and grass. Source loop/link/node/hit clocks are independent inspection clocks, not cooldowns or damage rules. Dispose effects with the actual cast/link event; do not leave the ice ring permanently active.

Head accepted the art and encoded proof. Runtime integration, ordinary-wave difficulty, close boss balance and deployment remain unverified.
