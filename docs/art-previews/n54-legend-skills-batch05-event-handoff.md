# Legendary groundSlam / meteor — art event handoff

Six sheets / 24 authored phases, source `47177c24f084f7adce1303ea0fdb92359e7e89f2`. Read canonical-batch05, batch05-head-qa and the current runtime. The adapter preserves the producer's original anchor descriptions alongside the normalized runtime modes.

- Ground-slam charge follows the **midpoint of the actual frame's grip and weaponTip**. This is an explicit `actorSocketRule`, not a literal rig key or a replacement weapon. The actual selected hero body stays unchanged.
- At ground contact, the actual attack weapon tip determines the fixed strike. Impact `[128,176]` and debris `[128,224]` origins attach to that same strike; they do not follow the moving hand afterward.
- Meteor warning `[128,176]` is a hollow ground effect at the authoritative target. The impact `[128,224]` shares its ground point. Image bounds and decorative warning size do not define damage or an unavoidable attack.
- Falling meteor origin `[128,176]` is its **core**, not its leading tip. Each frame retains measured `nativeFeatures.leadingTipNative` and `leadingTipLowerEdge`. At contact, solve the core position so that the leading edge reaches the same warning/impact ground, including the mirrored horizontal offset. Head independently verified the actual opaque tip and both projected endpoints.
- Preview order is warning → fall → impact, with independent inspection clocks. The full FHD companion shows the slam at a different real preview tick from the meteor peak; it is not fabricated simultaneous gameplay.

Code owns authoritative events, hit count, motion, damage, radius and cooldown. Head accepted the art and encoded previews only. Ordinary waves being comfortable and a close boss duel still require real gameplay tests.
