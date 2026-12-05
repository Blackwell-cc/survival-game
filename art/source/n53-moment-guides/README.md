# N53-SRC-MOMENTS — source2/2 ready, not canonical delivery

W1 supplies two original whole authored sheets, one builtinimagegen call per sheet. Both untouched original PNGs are1448×1086,4columns×3rows of362-square rawcells. The24 cells are genuinely distinct. Every meaningful light shape (alpha>=32) is contained, no hero/text/labels/checker baked. Exact generation prompts, original generator paths, relative source paths, SHA, source sizes/crops, target cell/fit and reference roles are retained. Text isUTF8withoutBOM/LF; PNG SHA uses exact bytes.

| Producer target | Raw source | Target native fit |
|---|---|---|
| fx_maxform_pillar_12f.png | fx_maxform_pillar_12f.raw.png | cell256,fit216×244 |
| fx_levelup_ring_12f.png | fx_levelup_ring_12f.raw.png | cell192,fit180×180 |

Generation.json is an ARRAY of producer-compatible rows (frames isinteger12, layout[4,3]). Producer must merge the two rows into its existing generation plan, not replace its whole plan. X3 owns canonical incoming, all normalization, anchors, finalcolourcap/alpha, registration, nativeCOPY and gameviewGIF. These raw files do not increase canonical production count or imply owner/runtime approval. No canonical/shared/MAP/protected files were modified, no helper spawned, no independent push.

Personally opened both originalraws and full12cell darkcontacts (maxform-source-dark.png and levelup-source-dark.png). Pillar: low gather→curling side ribbons→brief gold/ivory peak→tall side pillars→upward fragments→fade, with clear character-space. Levelup: gather→small ground ellipse→expand→eight short sun-point peak→split arcs/outward sparks→distinct fading motes; no flat disc inside.

Normalizer notes: rawalpha iscontinuous/richRGB and is NOT final64RGB/5alpha compliant. Nearzeroalpha1–2 colour-fringe/haze should snapto0; the strange red/yellow RGB fringe visible in some raw viewers is almost transparent, as the darkcomposite confirms. Keep originalraw bytes unchanged. Pillar loweranchor isabout92% of cell height. Levelup firstrow ringgeometry sits slightly lower than peakrow: align the actual ring centre to canonical cellcentre rather than centering the changing particle boundingbox. Rawpeakframe5 left usefulmargin4px isnot clipped; planned fit180 in192 restores6pxcanonical margin. Inspect-sources.py recreates sourcechecks, not visualbodies. Sources/RGBA/framebounds/uniqueness are in source-checks.json.

References.json records own/external read-only roles. NeutralMageguide is only an unchanged existing frame0 crop, not a new hero or motionproposal. No external reference pixels were cropped/copied into these effects. Both pre-call duplicate checks found source=null on currentnight and producer plan; X3 consumes these existing raws rather than regenerating them.

## Immutable raw hashes

- fx_maxform_pillar_12f.png: a6fc5dbbc34a78fa94a5cbae7c7805d2882acaa4867b1d0b436a3e7db7a398a2
- fx_levelup_ring_12f.png: c9136d556e8e2f6f9261a6e9ca9a94e9eed06c425b4b24b7ab79c4facf70e0be
