# ของประกอบฉากแมป 2 ป่าเห็ด (สำหรับ Codex · งาน N4 ในคิวกลางคืน)

> แมปนี้มืดกว่าทุ่งสไลม์ ป่าทึบ มีเห็ดยักษ์เรืองแสง · ใช้กติกาเดียวกับ `art/prompts/04-slime-field-props.md` (ตารางพิกเซลแล้วขยายจำนวนเต็มเท่า จุดตั้งอยู่กลางขอบล่าง ไม่มีเงาบนพื้น) · ชื่อไฟล์ตรงกับที่โค้ดคืนนี้ลงทะเบียนไว้แล้ว วางไฟล์แล้วเกมใช้แทนภาพวาดด้วยโค้ดเลย

## ขั้นตอนสำหรับ Codex
1. Read `AGENTS.md`, `docs/01-art-bible.md` and `art/prompts/04-slime-field-props.md` (same rules, same style block). Look at the selected slime-field props so both maps are the same world; this one is darker, cooler and more magical.
2. Draw each prop on the exact grid in the table, then blow up every pixel to an exact square block by the factor (`prop_` files must be an exact whole-number blow-up). Foot point = bottom centre of the canvas. No ground shadow, no grass patch around the base (except the flat ground pieces noted), no text.
3. Palette for this map: deep blue-greens and teal for foliage, dark purple-brown bark, mushrooms in red/cream and blue/teal with soft glowing spots (glow = lighter pixels, no blur). Up to 24 colors per prop.
4. Make item 1 first and attach it as the style reference for the others.
5. Check every file with `npm run art -- --out=<scratch> art/incoming/<file>`.
6. Preview `docs/art-previews/n4-mushroom-forest-props.png`: all props in a row at ×1 on a dark forest-floor color (#2f4a3a) with the Warrior idle frame for scale, plus ×2.

## รายการ
| ข้อ | ไฟล์ | ตาราง → ขยาย | ขนาดเป้าหมาย | คำบรรยาย |
|---|---|---|---|---|
| 1 | `prop_mf_tree_dark.png` | 128×128 → ×8 | สูงราว 116 px | A tall old forest tree with a dark blue-green layered canopy, a thick twisted dark trunk with visible roots at the bottom. |
| 2 | `prop_mf_tree_dark_b.png` | 128×128 → ×8 | สูงราว 100 px | The same tree style, shorter and wider, a few hanging moss strands. |
| 3 | `prop_mf_mushroom_giant_red.png` | 96×96 → ×10 | สูงราว 84 px | A giant red mushroom with a wide domed cap and cream spots, a thick cream stem. Works as a tree-sized obstacle. |
| 4 | `prop_mf_mushroom_giant_blue.png` | 96×96 → ×10 | สูงราว 78 px | A giant blue-teal mushroom with softly glowing light-cyan spots and a slightly droopy cap. |
| 5 | `prop_mf_mushroom_cluster.png` | 48×48 → ×20 | กว้างราว 36 px | A small cluster of 3–5 little mushrooms of mixed sizes (red and blue), walk-over decoration. |
| 6 | `prop_mf_log.png` | 96×48 → ×10 | กว้างราว 88 px | A fallen mossy log lying horizontally, with a few tiny mushrooms growing on it. |
| 7 | `prop_mf_stump.png` | 48×48 → ×20 | กว้างราว 36 px | An old cut tree stump with rings on top, moss and a tiny mushroom. |
| 8 | `prop_mf_rock_mossy.png` | 64×64 → ×16 | กว้างราว 52 px | A dark grey boulder heavily covered in blue-green moss. |
| 9 | `prop_mf_fern.png` | 48×48 → ×20 | กว้างราว 36 px | A lush fern clump with curled fronds, walk-over decoration. |
| 10 | `prop_mf_glow_flowers.png` | 48×48 → ×20 | กว้างราว 36 px | A flat patch of small glowing bell flowers (cyan and soft yellow) on the ground. Flat ground piece. |
| 11 | `prop_mf_hollow_tree.png` | 192×192 → ×5 | สูงราว 170 px | Landmark: an enormous ancient hollow tree with a big dark opening at the base (like a cave entrance), glowing mushrooms on the roots, lanterns of fireflies around the opening. |
| 12 | `prop_mf_fairy_ring.png` | 192×192 → ×5 | กว้างราว 180 px สูงราว 96 px | Landmark, flat on the ground: a big circle of small red and blue mushrooms around a patch of soft glowing grass, seen from above at an angle. Flat ground piece (ground inside the ring is fine). |
| 13 | `prop_mf_glow_pond.png` | 192×192 → ×5 | กว้างราว 176 px สูงราว 100 px | Landmark, flat: a dark forest pond with glowing teal water, lily pads with tiny glowing flowers, reeds and stones around the edge. Flat ground piece. |
| 14 | `prop_mf_ruined_hut.png` | 128×128 → ×8 | กว้างราว 116 px | Landmark: a small abandoned woodcutter's hut, broken wooden roof with a hole, mossy stone base, an axe stuck in a stump beside the door, mushrooms growing on the walls. |
| 15 | `prop_mf_lantern_shroom.png` | 32×64 → ×16 | สูงราว 56 px | A tall thin glowing mushroom like a natural street lamp: slender stem, small bell cap glowing warm yellow underneath. **Glow centre about 48 px above the bottom** (the game adds a light there). |

## หลังได้ภาพ (Claude ทำ)
`npm run art` ย่อกลับเป็นตารางเดิมลง `public/assets/` แล้วเกมโหลดชื่อเดิมแทนภาพวาดด้วยโค้ด
