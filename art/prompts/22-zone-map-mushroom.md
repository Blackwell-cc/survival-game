# แผนที่โซน 2 ป่าเห็ด (สำหรับ Codex · งาน N13 ในคิวกลางคืน)

> ต่อจากงาน N8 (`art/prompts/17-zone-map-meadow.md`) ทุกอย่าง: แผนที่โซนเป็นเกาะวาดสวย ทางเดินสีครีมเชื่อมด่าน 1 → 10 เกมวางเหรียญหมุด สัญลักษณ์ ชื่อด่าน ดาว และแม่กุญแจทับเอง · ใช้เหรียญหมุด (`ui_stage_node*.png`) และสัญลักษณ์ด่านชุดเดิมจาก N8 ได้เลย ไม่ต้องวาดใหม่ ยกเว้นสัญลักษณ์ใหม่ 3 อันด้านล่าง
>
> โซน 2 ป่าเห็ด เลเวล 10–20 · มอน: เห็ด ค้างคาว หมาป่า (ภาพจาก N3) · บอสด่าน 5 = หมาป่าจ่าฝูง (หมาป่าตัวใหญ่ เกมขยายเอง) · บอสด่าน 10 = ราชินีเห็ด · ของประกอบฉากจาก N4 ใช้เป็นแนวทางสีและรูปทรงได้

## ขั้นตอนสำหรับ Codex
1. Read `AGENTS.md`, `docs/01-art-bible.md` and the N8 prompt above. Match your N8 zone map (border, parchment, path width, light from the top-left) and the N3/N4 mushroom-forest art (palette, glowing mushrooms) so both zone maps look like one set.
2. Item 1 is a `ui_` image: exact grid, every pixel blown up to an exact square block. Items 2–4 are 32×32 true-size icons (or exact blow-ups). `npm run art -- --out=<scratch> <file>` must accept every file.
3. Up to 32 colors for item 1, 16 for the icons. No text, letters or numbers.
4. Preview `docs/art-previews/n13-zone-mushroom.png`: the map at ×1 and ×2 with the N8 medallions and a symbol on each of the 10 points below.

## 1. `ui_zonemap_mushroom.png` · กริด 320×200 → ×3 (960×600)
The same floating-land-on-parchment layout as the meadow map, but a deep, magical, friendly forest: tall dark trees, giant red and blue mushrooms, glowing teal mushrooms and flowers, a glowing pond, mossy rocks, a fallen log bridge over a stream, a small ruined hut, a hollow tree, and at the top a grand mushroom palace (a huge mushroom with windows and a door, glowing softly) for the queen. Twilight colors (teal, purple, warm mushroom reds), but bright enough for all ages. A winding cream-white path links the 10 points in order.

**จุดของแต่ละด่าน (พิกัดบนกริด 320×200)** · เว้นวงรัศมีราว 12 px รอบจุดให้โล่ง · วาดสิ่งที่บอกธีมไว้ข้างๆ วง

| ด่าน | ชื่อ (ร่าง) | ธีม | จุด (x, y) | วาดข้างๆ จุด |
|---|---|---|---|---|
| 1 | ทางเข้าป่าเห็ด | เอาตัวรอด | (40, 170) | the forest entrance: a mossy stone arch or two leaning trees, small walking mushrooms; the path enters from the bottom-left edge |
| 2 | ถ้ำค้างคาว | เอาตัวรอด | (92, 150) | a small cave mouth in a mossy rock with a few cute bats flying out |
| 3 | สะพานขอนไม้ | คุ้มกันเกวียน | (140, 172) | a stream crossed by a fallen-log bridge, a little merchant cart waiting at one end |
| 4 | วงแหวนเห็ดเรืองแสง | ป้องกัน | (186, 146) | a ring of glowing teal mushrooms on a clearing (the fairy ring from N4) |
| 5 ★ | ถ้ำจ่าฝูงหมาป่า (บอส) | บอส | (236, 168) | a rocky den under big tree roots, glowing wolf eyes and a big paw print (cute-fierce) |
| 6 | บ่อน้ำเรืองแสง | หมาป่าบุก | (276, 126) | the glowing pond with lily pads and fireflies |
| 7 | กระท่อมร้าง | เอาตัวรอด | (226, 98) | the small ruined hut with a broken roof, mushrooms growing on it |
| 8 | ต้นไม้กลวง | คุ้มกันเกวียน | (170, 80) | a huge hollow tree the path runs through, lantern mushrooms beside it |
| 9 | ป่ามืด | เอาตัวรอด | (112, 58) | the darkest part of the forest, tall dark trees, many glowing eyes and small mushrooms |
| 10 ★★ | วังราชินีเห็ด (บอสใหญ่) | บอสใหญ่ | (186, 30) | the grand mushroom palace on a small hill with glowing windows (the biggest landmark) |

## 2–4. สัญลักษณ์ด่านใหม่ (icon_ · 32×32) สไตล์เดียวกับสัญลักษณ์ N8
| ข้อ | ไฟล์ | สัญลักษณ์ |
|---|---|---|
| 2 | `icon_stage_mushroom.png` | a cheerful red-capped walking mushroom with white spots (mushroom stages) |
| 3 | `icon_stage_bat.png` | a small purple bat with its wings spread (bat stages) |
| 4 | `icon_stage_queen.png` | a mushroom cap wearing a small golden crown (the queen's palace) |

## หลังได้ภาพ (Claude ทำ)
หน้าแผนที่โซนใช้ข้อ 1 เมื่อเลือกโซน 2 · ด่านใช้สัญลักษณ์ N8 (survive escort defend wolves boss locked cleared) + ข้อ 2–4 · เพิ่มตารางด่านโซน 2 ใน docs/03-stages-monsters.md ตอน merge
