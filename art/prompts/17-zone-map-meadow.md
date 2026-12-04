# แผนที่โซน 1 ทุ่งหญ้ารุ่งอรุณ + หมุดด่าน + สัญลักษณ์ด่าน (สำหรับ Codex · งาน N8 ในคิวกลางคืน)

> เจ้าของตัดสินใจ 2026-12-05 (docs/03-stages-monsters.md "แผนที่โลก: โซนใหญ่ → ด่านย่อย"): แผนที่โลกเห็นโซนใหญ่ กดลงโซนแล้วเห็น **แผนที่โซน** ที่มีทางเดินเชื่อมด่านย่อย 10 ด่าน แต่ละด่านเป็นสัญลักษณ์บอกเลยว่าด่านนั้นเจออะไร · เจ้าของชอบภาพอ้างอิงแบบที่ 2 (เกาะวาดสวย ทางเดินขาวเชื่อมหมุด มีสิ่งก่อสร้าง/มอนประจำแต่ละจุด) · ใช้ภาพอ้างอิงเป็นแรงบันดาลใจเท่านั้น ห้ามลอกรูปทรง ชื่อ หรือองค์ประกอบ
>
> เกมวาดหมุด สัญลักษณ์ ชื่อด่าน ดาว และแม่กุญแจทับเอง ภาพพื้นหลังจึงไม่มีตัวหนังสือ

## ขั้นตอนสำหรับ Codex
1. Read `AGENTS.md`, `docs/01-art-bible.md`, `docs/03-stages-monsters.md` (the new world-map section and the zone-1 stage table) and `art/source/night-owner-brief.md`. Look at the selected slime-field props, the X9 UI kit and your N2 world map so this map belongs to the same world (same palette, light from the top-left, same border style).
2. Item 1 is a `ui_` image: draw on the exact grid and blow every pixel up to an exact square block. Items 2–12 are true-size pixel art (or exact blow-ups); `npm run art -- --out=<scratch> <file>` must accept every file.
3. Up to 32 colors for item 1, 16 for the others. Crisp square pixels, no anti-aliasing, no text, letters or numbers.
4. Preview `docs/art-previews/n8-zone-meadow.png`: the zone map at ×1 and ×2 with every node medallion (items 2–3) and its stage symbol (items 4–12) placed at the 10 points below, so Claude can check that the landmarks line up and the nodes read clearly.

## 1. `ui_zonemap_meadow.png` · กริด 320×200 → ×3 (960×600)
A bright, cozy illustrated pixel-art region seen from above at a slight angle, like a floating chunk of land on a soft parchment background (lighter cream outside the land, thin dark-brown border 6–8 px). The land: green meadows, a pond, flower fields, a windmill farm, a winding dirt road, a forest edge on the right, tents of a camp, and up at the top a rough wooden bandit fort on a hill. A **winding cream-white path** (3–4 px wide, like the reference) links the 10 stage points in order 1 → 10. Warm, friendly, all-ages.

**จุดของแต่ละด่าน (พิกัดบนกริด 320×200 นับจากมุมซ้ายบน)** · เว้นวงรัศมีราว 12 px รอบจุดให้โล่ง (พื้นเรียบ) เพราะเกมวางเหรียญหมุดตรงนั้น · วาดสิ่งที่บอกธีมไว้ **ข้างๆ** วง ไม่ทับ

| ด่าน | จุด (x, y) | วาดข้างๆ จุด |
|---|---|---|
| 1 ทุ่งสไลม์ | (44, 168) | open meadow, a few small green slime blobs hopping in the grass, the path starts here from a little signpost at the bottom-left edge |
| 2 ทุ่งดอกไม้ | (88, 146) | colorful flower field with a few purple (poison) slime blobs |
| 3 ทางเกวียน | (132, 168) | a dirt wagon road with a small parked merchant cart and wheel ruts |
| 4 ฟาร์มกังหัน | (172, 142) | a windmill farm with fences and hay bales |
| 5 รังราชาสไลม์ (บอส) | (214, 168) | a big slime-green pond with a giant jelly mound and a tiny golden crown shape on it (the boss lair stands out a little) |
| 6 ชายป่า | (262, 134) | the edge of a dark pine forest with wolf eyes glowing in the shadows (cute, not scary) |
| 7 ค่ายพักแรม | (222, 104) | a travellers' camp: two tents, a campfire, crates and barrels |
| 8 ทางเกวียนเหนือ | (170, 86) | the road climbs north past rocks, a broken cart wheel on the roadside |
| 9 ค่ายโจร | (116, 64) | a small bandit camp: a lookout post, a bandit flag with a plain mask shape (no text), stolen sacks |
| 10 ป้อมหัวหน้าโจร (บอสใหญ่) | (184, 32) | a rough wooden palisade fort on a hill with torches and a big gate (the biggest landmark on the map) |

- Ponds, little streams with tiny bridges, scattered round trees and rocks fill the rest; keep the 12-px circles plain.
- The top edge fades into clouds and far hills; the right side is denser forest.

## 2–3. เหรียญหมุดด่าน (ui_ · เกมวางสัญลักษณ์ทับตรงกลาง)
| ข้อ | ไฟล์ | กริด → ขยาย | คำบรรยาย |
|---|---|---|---|
| 2 | `ui_stage_node.png` | 24×24 → ×32 (768) | A round medallion for a stage: thick brass-gold rim (3 px) with a dark-brown outline, a flat dark-indigo center (#241d38) where the game puts the stage symbol. Light from the top-left. Nothing else inside. |
| 3 | `ui_stage_node_boss.png` | 32×32 → ×24 (768) | A bigger boss medallion: the same build with a deep red center (#7a1f2b), a richer gold rim with four small spikes like a crown at the top, a tiny gem at the bottom. |

## 4–12. สัญลักษณ์ด่าน (icon_ · 32×32 พิกเซลจริง หรือขยายเป็นจำนวนเท่าพอดี)
Style: like the X3 passive/item icons (bold, one simple object, 1-px dark outline, 2–3 shading steps, readable at 20 px). Transparent background. Each fits inside the medallion center (about 18–22 px of the 32).

| ข้อ | ไฟล์ | สัญลักษณ์ |
|---|---|---|
| 4 | `icon_stage_survive.png` | two crossed short swords (survive a wave stage) |
| 5 | `icon_stage_escort.png` | a small merchant wagon with a canvas top, seen from the side |
| 6 | `icon_stage_raid.png` | a bandit's cloth mask with two eye holes and a knotted tie (bandit raid) |
| 7 | `icon_stage_wolves.png` | a grey wolf head, fierce brows, ears up (cute-fierce) |
| 8 | `icon_stage_defend.png` | a round wooden shield in front of a short fence (defend the farm) |
| 9 | `icon_stage_slime.png` | a happy green slime blob (slime stages) |
| 10 | `icon_stage_boss.png` | a golden crown with three points and red gems (boss stage) |
| 11 | `icon_stage_locked.png` | a chunky brass padlock |
| 12 | `icon_stage_cleared.png` | a small gold star with a white highlight (shown at the medallion's corner once cleared) |

## หลังได้ภาพ (Claude ทำ)
หน้าแผนที่โซนใช้ข้อ 1 เป็นพื้นหลัง วางเหรียญข้อ 2–3 ตามพิกัด ใส่สัญลักษณ์ข้อ 4–10 ตามธีมด่าน · แม่กุญแจและดาวแสดงสถานะ · ชื่อด่านเกมเขียนเองใต้เหรียญ
