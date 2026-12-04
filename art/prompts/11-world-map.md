# ภาพแผนที่โลก (สำหรับ Codex · งาน N2 ในคิวกลางคืน)

> ใช้เป็นพื้นหลังหน้าเลือกแมป ที่เปิดจากประตูเหนือของหมู่บ้าน · เกมวาดหมุดแมป ชื่อแมป และป้ายล็อกทับเอง ภาพนี้จึงไม่มีตัวหนังสือ

## ขั้นตอนสำหรับ Codex
1. Read `AGENTS.md`, `docs/01-art-bible.md` and `docs/03-stages-monsters.md` ("แผนที่โลก", "แมป"). Look at the selected slime-field props and the X9 UI kit (`docs/art-registry.md`) so the map belongs to the same world.
2. Draw **one** image on an exact pixel grid of **320×200**, then blow every pixel up to an exact square block ×3 → `art/incoming/ui_worldmap.png` (960×600). `npm run art` rejects `ui_` images that are not an exact whole-number blow-up; check with `npm run art -- --out=<scratch> art/incoming/ui_worldmap.png` (must print "exact x3 pixel grid").
3. Up to 32 colors, crisp square pixels, no anti-aliasing, no text, letters, numbers or real-world symbols.
4. Save a preview `docs/art-previews/n2-world-map.png` showing the map at ×1 and ×2 with small red dots at the 6 marker points below, so Claude can check the places line up.

## หน้าตา
A cozy hand-painted pixel-art fantasy region map seen from above at a slight angle, like an old adventurer's map come to life: soft parchment-cream border (about 6–8 px) with a thin dark-brown edge, inside it a colorful landscape — green meadows, rivers, dark forests, a mountain range, a misty graveyard. Dotted dirt paths connect the places. Warm, friendly, all-ages. Light from the top-left. A small compass rose (sun-emblem style, no letters) in the bottom-right corner inside the border.

## จุดของแต่ละแมป (พิกัดบนกริด 320×200 นับจากมุมซ้ายบน)
เกมวางหมุดตรงจุดเหล่านี้ ให้วาดสถานที่รอบจุด และ**เว้นวงรัศมีราว 10 px รอบจุดให้โล่งพอวางหมุด** (พื้นหญ้าหรือพื้นเรียบ ไม่มีรายละเอียดจัด)

| แมป | จุด (x, y) | วาดรอบๆ |
|---|---|---|
| หมู่บ้านกลาง | (160, 150) | a small walled village with red and blue roofs and a tiny fountain, south-centre |
| 1 ทุ่งสไลม์ | (105, 128) | bright open green meadow with a pond, a windmill and a few round trees |
| 2 ป่าเห็ด | (222, 112) | dense dark-green forest with a few big red and blue giant mushrooms poking above the trees |
| 3 สุสาน | (68, 72) | misty grey-purple hills with small crooked gravestones (plain rounded stones, no crosses) and bare trees |
| 4 หุบผาหิน | (172, 52) | brown-grey rocky canyon and cliffs with a narrow pass |
| 5 ป้อมคนเถื่อน | (272, 38) | a rough wooden palisade fort on a hill with horned banners (no text), smoke from a campfire |

- Paths: dotted light-brown paths from the village to map 1, map 1 to map 2 and map 3, map 2 to map 4, map 4 to map 5.
- A river runs from the mountains at the top down past the village (a little wooden bridge where the path crosses).
- The area near the top edge is mountains and clouds; the edges fade into the parchment border.

## หลังได้ภาพ (Claude ทำ)
ใส่เป็นพื้นหลังหน้าเลือกแมปใน `src/ui/hubUi.ts` แล้ววางหมุดตามพิกัดในตาราง (คูณตามขนาดที่แสดงจริง)
