# Four selected lair monsters — canonical handoff

Owner selected the four lower-row characters: axe berserker, hooded flame caster, mounted HORSE knight and heavy brute. Old8guardian/drake options are rejected. DragonA and arenaA are selected separately. This is not permission to change to the upper five-headed poster dragon or use poster names as required strings.

Read n54-minions-runtime.json for available/missing files and exact actual per-pose anchors. Full plan is20sheets:12body (idle2 held ONE pose, move4, attack4 per creature;40timeline frames) and8separateFX/32authored phases. Body cells256, ground[128,224], origin[.5,.875], draw.5; actual body104native/world52 for axe/caster and160/world80 for brute/mounted excluding banner. Padding never shrinks the character to fit its axe/banner.

Body pixels come from preserved imagegen source geometry. Head uses binary alpha and one shared64RGB palette per creature across all states; pureblack outer contours use an existing dark shade. No new poses are drawn procedurally. FX retains reviewed source bytes with sharedRGB≤64 and alpha0/64/128/192/255. Converter must COPY canonical_Nf files without further shape/palette changes.

Read each actual frame anchor. Ambient plume/torch/brazier/palm flames follow current pose. Coloured sheets use NORMAL, with optional isolated hot-core ADD; do not wash whole coloured art out on grass. Attack4 has authored windup/charge/release2/recovery; attack FX phase2 should coincide with that release pose. Code connects real state durations and damage event;140ms inspection GIF speed is not a required gameplay attack rate. Do not invent stats from art dimensions.

A whole grounded actor may mirror for left/right, including FX anchor offsets. Do not reuse old48/64monster pivots, oldhero128masks, or64/cell scaling. A full mounted sprite is one rider/horse/banner actor, not four separate legs or multiple entities. Ground and intended open-brazier aperture may be transparent; visible hands/hoof/contact points are measured separately.

The big boss has a separate384-versus768tile study requiring Code confirmation. Regular selected minions use supported256cells and are ready for integration after their listed batch QA. Full20 art completion and actual game activation are separate. Return implementationSHA, actual runtime body/FX/attack/facing proof, build checks and publicplayURL before integrated/deployed status is set. Do not activate old8guardian concepts while waiting.
