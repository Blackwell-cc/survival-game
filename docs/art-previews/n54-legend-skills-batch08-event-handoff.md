# Legendary skyBlades / thunderStorm — art event handoff

Six sheets / 24 authored phases, source `ea923973239f3ce8bcd43c5747b57d3917750139`. Read canonical-batch08, Head QA and current runtime for exact phase features and PNG hashes.

- Sky-blade warning → falling blade → ground impact are separate events. The source contains **ONE blade** with four internal phases. Simulation owns the live blade count, placement, timing and damage; never treat the source sheet as a fixed-count ring.
- Falling blade uses vertical **+Y/down**, not the +X horizontal-projectile convention. Each phase retains the actual leading-tip pixel and lower edge. Its leading edge must reach the warning/impact ground before the independent cutting burst.
- Storm field is target-world ground art, not an aura attached to the palm or staff. Its loop lifetime follows the actual field entity.
- Storm strike is beam-world with per-frame `nativeSockets.from/to`: measured upper node `[128,72]` (phase2 `[128,73]`) and lower node `[128,224]`. Head checked the actual opaque pixels at all eight points. Transform both nodes; the lower node meets the same authoritative field/hit ground. Decorative branches do not define beam endpoints or damage radius.
- Field, strike and impact inspection clocks are independent. The four proof panels show two facings of two characters for review, not a four-player gameplay capture.

This delivery also corrects the earlier meteor metadata's falling baseline to **+Y/down**. All earlier PNG bytes, origins and leading-tip measurements remain unchanged. Earlier QA is historical evidence for its original published snapshot.

Head accepted the art and encoded proof. Actual event timing, readable ordinary-wave clears, close boss balance and deployment still require Code and real gameplay tests.
