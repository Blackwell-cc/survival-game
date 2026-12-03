# ของประกอบฉากทุ่งสไลม์ (สำหรับ Codex หรือ ChatGPT)

> งาน X4 ใน docs/tasks.md · สถานะ: รอ · ทำให้แมปไม่ใช่ทุ่งโล่ง: สิ่งกีดขวาง จุดสังเกต หีบ และลัง (ดู docs/03-stages-monsters.md หัวข้อ "หน้าตาแมป")

## ข้อความสำหรับวางใน Codex (เจ้าของคัดลอกไปวางได้เลย)
```
อ่าน AGENTS.md, docs/01-art-bible.md และ docs/03-stages-monsters.md หัวข้อ "หน้าตาแมป" ก่อน
แล้วทำงานตาม art/prompts/04-slime-field-props.md ข้อ 1–21
บันทึกลง art/incoming/ ด้วยชื่อไฟล์ที่กำหนด อัปเดตแถว X4 ใน docs/tasks.md
แล้วเปิด Pull Request ชื่อ "Art: slime field props"
ถ้าสร้างภาพเองไม่ได้ ให้บอกผมตรงๆ ห้ามใช้ภาพจากที่อื่นแทน
```

## ขั้นตอนสำหรับ Codex
1. Read `AGENTS.md`, then `docs/01-art-bible.md` ("ภาพอ้างอิงแบบคำบรรยาย" for the stage look, and "ไอคอนและของประกอบฉาก"), then `docs/03-stages-monsters.md` ("หน้าตาแมป").
2. Size reference: the player character is 46 pixels tall (see `art/incoming/hero_warrior_default_idle_2f.png`). Keep every prop in scale with that, using the "ขนาดเป้าหมาย" column below.
3. Make item 1 first and use it as the style reference for the rest, so the whole set looks like one place.
4. For items marked "แนบภาพข้อ …", attach your earlier result so the pair matches in size, shape and colors.
5. Save each result to `art/incoming/` with the exact file name. If you cannot make the images, stop and tell the owner. Don't use stock art or anything from another game.
6. Update row X4 in `docs/tasks.md`: status and the files you produced. Add a preview to `docs/art-previews/` that shows the props together with the Warrior at true scale on a green background.
7. Work on your own branch and open a pull request to `main` titled "Art: slime field props". List anything that came out off-spec.

## บล็อกสไตล์ของประกอบฉาก (วางก่อนทุกข้อ)
```
Pixel art game prop for a top-down action game, seen from slightly above and in front (three-quarter view), matching small chibi characters. Crisp hard-edged square pixels on a uniform grid, no anti-aliasing, no blur, no soft gradients, no noisy dithering. Limited palette, at most 16 colors. A 1-pixel dark outline around the whole silhouette, using a dark shade of the main color (not pure black). Light from the top-left. Soft, hand-painted pixel feel with slightly muted greens and browns, cozy and cute, all-ages. Transparent background; if transparency is not possible, use a flat solid #FF00FF magenta background. One object only, centered, nothing cropped. No cast shadow on the ground (the game draws shadows), no ground patch or grass around the base unless the item asks for it, no text, no watermark.
```
ทุกข้อให้วาดบนตาราง (grid) ตามคอลัมน์ "ตาราง" แล้วขยายเป็นภาพราว 1024 px ตามตัวคูณที่ให้ไว้

## รายการ
| ข้อ | ไฟล์ | ตาราง → ขยาย | ขนาดเป้าหมาย | คำบรรยาย (วางต่อท้ายบล็อกสไตล์) |
|---|---|---|---|---|
| 1 | `prop_tree_pine_a.png` | 128×128 → ×8 | สูงราว 112 px | A tall dark-green pine tree with layered triangular foliage and a short brown trunk at the bottom. |
| 2 | `prop_tree_pine_b.png` (แนบภาพข้อ 1) | 128×128 → ×8 | สูงราว 96 px | The same pine tree style, a little shorter and wider, slightly different branch shape. |
| 3 | `prop_tree_round.png` (แนบภาพข้อ 1) | 128×128 → ×8 | สูงราว 100 px | A leafy round tree with a bright fluffy green canopy and a brown trunk. |
| 4 | `prop_bush.png` | 64×64 → ×16 | กว้างราว 44 px | A round leafy green bush with a few small leaves sticking out. |
| 5 | `prop_rock_big.png` | 96×96 → ×10 (960) | กว้างราว 72 px | A large grey boulder with soft moss on top and a few cracks. |
| 6 | `prop_rock_small.png` (แนบภาพข้อ 5) | 48×48 → ×20 (960) | กว้างราว 32 px | A small cluster of two or three grey rocks in the same style. |
| 7 | `prop_fence.png` | 64×64 → ×16 | กว้างราว 60 px | A short wooden fence segment: two posts and two rails, seen at a slight angle. |
| 8 | `prop_crate.png` | 48×48 → ×20 (960) | กว้างราว 28 px | A small wooden crate with darker plank edges, breakable-looking. |
| 9 | `prop_barrel.png` (แนบภาพข้อ 8) | 48×48 → ×20 (960) | สูงราว 30 px | A small wooden barrel with two dark metal bands. |
| 10 | `prop_chest_wood_closed.png` | 48×48 → ×20 (960) | กว้างราว 36 px | A closed wooden treasure chest with iron bands and a small gold lock. |
| 11 | `prop_chest_wood_open.png` (แนบภาพข้อ 10) | 48×48 → ×20 (960) | กว้างราว 36 px | The same chest with the lid open and a soft golden glow coming out. Same size and position as the closed one. |
| 12 | `prop_chest_gold_closed.png` (แนบภาพข้อ 10) | 48×48 → ×20 (960) | กว้างราว 40 px | A fancier closed treasure chest, golden with red trim and a small sun-shaped lock. |
| 13 | `prop_chest_gold_open.png` (แนบภาพข้อ 12) | 48×48 → ×20 (960) | กว้างราว 40 px | The same golden chest with the lid open and a bright golden glow. Same size and position as the closed one. |
| 14 | `prop_pond.png` | 192×192 → ×5 (960) | กว้างราว 176 px สูงราว 100 px | A small oval pond seen from above at an angle, blue water with light ripples, a few lily pads, small stones and reeds around the edge. This one is a flat ground piece, so the grassy rim is fine. |
| 15 | `prop_windmill.png` | 192×192 → ×5 (960) | สูงราว 150 px | A cute small windmill with a round stone base, a wooden upper part and a cone roof, WITHOUT sails (the sails are item 16). Leave the hub where the sails attach visible near the top. |
| 16 | `prop_windmill_sails.png` (แนบภาพข้อ 15) | 128×128 → ×8 | กว้างราว 112 px | Only the windmill sails: four wooden blades with cream cloth, in a plus-shaped cross, seen straight from the front, centered on the hub. The game rotates this image. |
| 17 | `prop_flowers.png` | 48×48 → ×20 (960) | กว้างราว 40 px | A flat patch of small wildflowers (yellow, white, pink) with a few green leaves, lying on the ground. |
| 18 | `prop_standing_stone.png` | 64×64 → ×16 | สูงราว 56 px | An old mossy standing stone with a simple carved swirl pattern. No real-world or religious symbols. |
| 19 | `prop_camp_tent.png` | 96×96 → ×10 (960) | กว้างราว 80 px | An abandoned adventurer's tent made of patched beige canvas with a wooden pole, slightly tilted. |
| 20 | `prop_campfire.png` | 48×48 → ×20 (960) | กว้างราว 34 px | A burned-out campfire: a ring of small stones with charred logs and a few faint orange embers. |
| 21 | `prop_grass_tuft.png` | 32×32 → ×32 | กว้างราว 16 px | A tiny tuft of grass blades, darker and lighter greens, to scatter on the ground. |

## ใช้ทำอะไรในแมป (ข้อมูลให้ Codex เข้าใจภาพรวม)
- ขอบแมป: ต้นสน (ข้อ 1–2) เรียงแน่น · ทั่วแมป: ต้นไม้ พุ่มไม้ หิน (ข้อ 3–6) เป็นสิ่งกีดขวาง
- จุดสังเกต: บ่อน้ำ (ข้อ 14) · กังหันลม (ข้อ 15–16 กับรั้วข้อ 7) · ทุ่งดอกไม้ (ข้อ 17) · ค่ายนักผจญภัยร้าง (ข้อ 19–20 กับลังข้อ 8–9) · วงหินโบราณ (ข้อ 18 หลายก้อน)
- หีบ (ข้อ 10–13) เกิดที่จุดสังเกต · ลังและถัง (ข้อ 8–9) ตีแตกได้ · หญ้า (ข้อ 21) โรยตกแต่งพื้น

## หลังได้ภาพ (Claude ทำ)
งาน C8 เพิ่มกติกาขนาดของไฟล์ `prop_` ตามคอลัมน์ "ขนาดเป้าหมาย" ใน `tools/pixelate.mjs` แล้วรัน `npm run art` และใส่ในแมป (งาน C5 และ C7)
