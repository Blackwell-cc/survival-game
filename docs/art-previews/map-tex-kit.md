# MAP-TEX — batch1, six replacement ground tiles

Native128×128, incoming exact4×512×512; ground world64×64 at drawScale0.5. Grass/cobble each use a common32RGB palette, opaque alpha255, no pureblack. Six raw surfaces were individually generated with built-in image_gen; exact prompts, raw files/hashes and texture-only reference roles are in tile-generation.json and map-tex-kit.json. Cleanup only reconciles illumination, palette and repeat boundaries; it synthesizes no decorative bodies.

Opened native6, random3×3 mixes at seeds19/72/143, native HERO5 comparison and FullHD partial environment. Interior luma spread grass0.177, cobble0.124; all9 pairwise edge/corner combinations per family exact. Detailed ground stays quieter than the actual HERO5 sprites. Sharp grass/stone path borders in this partial proof will receive the separately requested fringe patches in batch2. This composition is an art study, not runtime or an owner-approved map layout.

Pipeline6/6 passed exact4×→native128, source/outputRGBA verified across1,572,864 incoming pixels and98,304 output pixels. FullHD proof uses actual HERO5 idle4f192 sprites from support read-only, native body150×draw0.5×world1.6875=126.5625 screen pixels. Four actual authored idle phases are encoded at180ms and decoded for inspection. N50 house/trees are reused read-only. No registry/runtime edits or integration claim.

Pending four additions: transparent moss fringe, leaf litter, original ruined wall and broken pillar. Production6/10; publication pending lead review. Full metadata, anchors, replacements, colour count, SHA and diagnostics: map-tex-kit.json. Independent audit: map-tex-g1-qa.json.
