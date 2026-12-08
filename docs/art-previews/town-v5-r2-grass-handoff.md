# TOWN-V5 Part A round 2 — six grass-edge sources

Source-only handoff, completed 2026-12-07. These six files plus W2 ground tiles4 and tufts4 form the requested14 ground pieces. No Part B/C, registry, actor, runtime or owner-approval claim is made here. Head publishes and imports the canonical files with the complete pilot manifest.

| Source/candidate basename | Native grid | World canvas |
|---|---:|---:|
| tile_town5_grass_fringe_a/b/c.png | 256×80 each | 128×40 each |
| tile_town5_grass_fringe_corner_out.png | 128×128 | 64×64 |
| tile_town5_grass_fringe_corner_in.png | 160×160 | 80×80 |
| tile_town5_grass_fringe_curve.png | 256×256 | 128×128 |

Every candidate is an exact nearest ×2 of its native PNG. Binary alpha, four shared grass colours, no pure-black body or directional shadow. Own built-in generated originals, literal prompts, reference roles and SHA bindings are retained in generation.json. The v4 city was mood only; its pixels are never cropped or traced. The first3 native/candidate PNGs remain byte-identical to18a75394. All9 ordered strip joins retain the same8native-column collars. Corner-in was uniformly normalized to160, not stretched or padded to claim a larger radius: actual fitted arc≈70.6229world; out≈65.9302world; curve≈127.5436world. Curve cut-end padding was repaired by copying6rows/columns of its OWN adjacent native pixels;334alpha pixels changed there. This is endpoint continuation, not procedural leaves.

**Material mapping is conditional, not a guarantee that a static PNG matches every background phase.** Each record.placementMaterial supplies plainGeneratedLeafSource and innerBandWeightMask (L8 RGB weights, not new alpha). Transform static, plain leaf and mask together for rotation/flip. For visible weight>0 pixels use nearest shared palette of leafRGB×(1-weight)+sampleGrassMaterialWorld(wx,wy)×weight. The callback must use the actual ground's A/B selector, seed and native phase, including virtual grass at stone-side coordinates; never sample cobble/current floor and never hardcodeA for every placement. Preserve every source alpha byte, and preserve static RGB where mask0. The outer4native grass-depth pixels are unchanged; mapping reaches full grass material by12native inward. This replaces the early fixed-row discussion.

Use the orientation, source origins and actual band masks in manifest.json. Initial strip origin[128,0] is the grass back edge; a boundary-centred placement such as deputy's[128,40] is an explicit compositor override and must be recorded, not guessed. Straight repeated strips can meet every128world using their8column collars; the pilot uses rotated overlapping strips following a continuous curved polygon. Supplied specialised corners need correct terrain geometry and material mapping; do not force them into unrelated tangents. Small tufts are owned by W2, not this producer.

Checks complete: six real converter outputs outside the repository (168960native pixels/675840RGBA bytes), all exact ×2, first3Git-byte guards,9orderedjoins, original/provenance bindings, all6 plain-leaf/mask SHA and alpha checks, and40 actual phase-placement assertions. Native repeated strips,3randomseeds,rotations0/90/180/270, actual Mage127px material proof, corners and four phase/rotation counterexamples were opened. The counterproof selects actual A/B grass at four explicit phase/seed configurations; it is not a game capture or invented production selector. Source rules and measured values remain in manifest/QA. Final town cameras/placements and owner review are handled by the deputy and Head.

Reproduce using build.py then preview.py, inspect the saved previews, then audit.py (uv run --with pillow --with numpy python -B -X utf8). Review flags represent a real inspection and are not automatically manufactured by a rebuild. Do not rerun preview after a frozen visual report without rebinding its manifest evidence.
