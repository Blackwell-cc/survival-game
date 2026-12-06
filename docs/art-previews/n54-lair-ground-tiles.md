# N54 lair ground — first four tile candidates

Four new built-in imagegen stone surfaces, all original bytes/prompts/path/reference hashes retained. Selected scorched-cityA is colour/material inspiration only; no concept/reference pixels are cropped into these assets.

Native128×128 → exact×4 candidates512×512, drawScale0.5,64×64world per tile. Each original surface is1254square. A common generated-surface crop[320,320,832,832] preserves larger quiet paving slabs at the actual actor scale; the full-image reduction had excessively fine grain and was not selected.

Technical cleanup uses interiorRGB mean alignment, periodic-plus-smooth seam reconciliation, a common12px boundary with cosine taper and a shared32RGB nearest palette without dithering. It does not paint new surface shapes. All alpha255, no pure-black material. All four outputs have different RGBA hashes while keeping the same quiet material and slab scale.

All16 ordered horizontal and16 vertical pairings have exact matching boundaryRGBA. All256 four-tile corner combinations meet. Producer opened the native atlas, all pair/corner previews, three random3×3 mixes (seeds1807/4409/6911) and the saved FHD composition. No hard border, alternating bright/dark bands or bright pickup-like specks were seen. Mean luminance spread is0.109811/255 over the full tiles and0.048631/255 in the12px-inset interiors; brightness checking is not limited to borders.

npm art converts every candidate as exact×4→128 unchanged pixels. Full65,536native pixels /262,144RGBA bytes match native sources; all1,048,576candidate pixels form exact4×4 blocks. Actual output hashes and npm transcript are recorded in the JSON.

FHD proof reuses the unchanged selected legendary Warrior/body150/draw0.5, actual axe/brute sprites and dragonA384 neutral contract-study image. Hero is126.5625screenpx; dragon uses draw1/ground192352/body≈331world. This study image is scale evidence, not new boss animation or runtime integration. Floor has no collider. Two irregular edge decals follow in the next checkpoint; props are another producer's scope.

Source candidates only. HeadAcceptedfalse, newCanonical0, Code/runtime false. Head must visually inspect final native/world proofs and choose/publish copies before any activation claim.
