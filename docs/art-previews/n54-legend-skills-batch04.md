# N54-LSKILL-04 — frostRing / chainLightning source

Six generated source sheets contain 24 authored FX phases. They are source candidates for Head review; no canonical assets, body changes, registry entries, Code acknowledgement or gameplay capture are claimed.

- `frostRing`: cold crystalline low loop, growing spikes and frost contact. Loop/spikes use `actor-ground`, `targetBodyAnchor: groundOrigin`, native attachment offset `[0,0]`. Origins are `[128,176]` and `[128,200]`; the centre stays transparent.
- `chainLightning`: a branching link, target node and hit. The link records measured `nativeSockets.from/to` both at record level and in every frame; the compositor maps each phase's sockets to current endpoints. Source art has no baked actors or fixed target count.

All six generator originals, absolute generated paths, literal prompts, source roles and SHA bindings are in `generation.json`. Normalization uses one common uniform scale per component across four phases, semantic-origin translation, recorded alpha cleanup, five alpha levels and a shared 63-RGB palette. The second chain-hit phase crosses the nominal raw-grid gutter: crops split at x560 in empty space, preserving both complete neighbouring effects without replacing pixels or fitting each phase independently.

Inspection sheets use four 256px cells. `npm run art` copied all six unchanged; byte hashes and 1,572,864 native pixels / 6,291,456 RGBA bytes match. Source provenance, margins, unique phases, transparent ground centres, opaque lightning sockets and unchanged selected body bindings pass `source-batch04/audit.py`.

The FHD composition uses the real selected Mage cast and measured per-frame free palm, body150 × draw0.5 × camera1.6875 =126.5625px. Both facings use the same grounded content. Loop, link, node and contact clocks are independent inspection proposals; Code owns actual simulation events, range, damage, target order and lifetime. Frost contact is inside 1,236 shared opaque spike/enemy pixels at panel point `[388,345]`; chain endpoints touch sampled opaque target pixels.

Opened all 24 native phases on dark/grass, actual encoded effects GIF (4 ×160ms), FHD frame and actual decoded FHD GIF (24 ×80ms). The encoded files and decoded frame hashes/durations are recorded in the JSON. No visible grey plate or saturated edge fringe remains. These are art specimens, not four gameplay viewports or balance/performance tests.

Metadata is pre-mirror panel geometry: edge/ground coordinates mirror at `960-x`; sampled pixel indices at `959-x`. Add the recorded panel offset after mirroring. Body and effect pixels mirror together.

HeadAccepted=false; CodeAcknowledged=false; runtimeIntegrated=false; newCanonical=0.
