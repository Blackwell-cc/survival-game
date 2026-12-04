# ชิ้นส่วน UI ไอเทม กระเป๋า และหน้ารางวัล (สำหรับ Codex · งาน N9 ในคิวกลางคืน)

> เจ้าของตัดสินใจ 2026-12-05 (docs/06-items-economy.md "ความหายาก", "ชุดเซต", "กระเป๋าและหน้าข้อมูลตัวละคร", "หน้ารางวัลหลังจบด่าน"): ระดับของแยกด้วย **สีพื้นหลังของช่อง** พร้อมกรอบสวย · กด I เปิดหน้าข้อมูลตัวละคร (ช่องสวมใส่ 7 ช่องรอบรูปตัวละคร) คู่กับกระเป๋าแบบตาราง · กดไอเทมขึ้นกล่องรายละเอียด · จบด่านขึ้นหน้ารางวัล · ด่านบอสได้หีบให้เปิด
>
> ภาพอ้างอิงของเจ้าของ (หน้าต่างตัวละคร + กระเป๋าแบบพิกเซล กรอบไม้เข้ม/ทอง · ช่องไอเทมพื้นสีตามระดับ · หน้ารางวัลมีริบบิ้น) ใช้เป็นแรงบันดาลใจเท่านั้น ดู art/source/night-owner-brief.md · ห้ามมีตัวหนังสือในภาพ

## ขั้นตอนสำหรับ Codex
1. Read `AGENTS.md`, `docs/01-art-bible.md`, `docs/06-items-economy.md` and `art/prompts/09-ui-kit.md`. **Match the X9 UI kit exactly** (same outline, brass-gold trim, rivets, light from the top-left); look at `docs/art-previews/x9-ui-kit.png`. These pieces extend that kit.
2. `ui_` pieces: draw on the exact grid, blow every pixel up to an exact square block, follow the X9 9-slice rules (ornaments only in corners, even edges, flat center). `prop_` and `icon_` pieces: exact pixel grids too. Check each file with `npm run art -- --out=<scratch> <file>`.
3. No text, letters or numbers.
4. Preview `docs/art-previews/n9-item-ui.png` on a dark background: the five rarity slots in a row with an X8 gear icon (e.g. `icon_gear_sword_iron`) on each; a mock bag window (item 6) stretched to about 360×300 with a 5×4 grid of rarity slots; a tooltip (item 7) stretched to about 220×160; the 7 equip-slot silhouettes; both chests.

## รายการ
| ข้อ | ไฟล์ | กริด → ขยาย | มุม | คำบรรยาย |
|---|---|---|---|---|
| 1 | `ui_item_slot_common.png` | 32×32 → ×24 (768) | 4 | An item slot for COMMON items: rounded square, 1-px dark outline, 2-px brass rim, **solid grey background** (#5a5866) with a soft lighter top-left band (2 steps, no gradient noise). The item icon is drawn on top by the game. |
| 2 | `ui_item_slot_good.png` | 32×32 → ×24 | 4 | Same build, **green** background (#2f7a43), rim with a hint of green. |
| 3 | `ui_item_slot_rare.png` | 32×32 → ×24 | 4 | Same build, **blue** background (#2d5fa8), silver-blue rim. |
| 4 | `ui_item_slot_epic.png` | 32×32 → ×24 | 4 | Same build, **purple** background (#6b3aa0), rim with tiny violet corner gems. |
| 5 | `ui_item_slot_legendary.png` | 32×32 → ×24 | 4 | Same build, **gold-orange** background (#c7861f) with a brighter inner glow line, richer gold rim with tiny corner sparkles. The most special. |
| 6 | `ui_window.png` | 48×48 → ×16 (768) | 12 | The big window frame for the bag and character screens: flat dark wood-brown center (#2a1f1a), 4-px dark-wood frame with a brass inner line and brass corner caps with rivets. Same family as `ui_panel_dark`. |
| 7 | `ui_tooltip.png` | 48×48 → ×16 | 12 | Item detail box: very dark center (#16121c), thin 2-px brass frame, small brass corner studs. Calm and readable. |
| 8 | `ui_tab.png` | 48×16 → ×16 (768×256) | 6 | A tab button for switching pages (Equipment / Bag / Sets): dark wood face, brass rim, flat top corners rounded, open at the bottom edge. |
| 9 | `ui_tab_active.png` | 48×16 → ×16 | 6 | The selected tab: same shape, warm lighter face, brighter brass rim. |
| 10 | `ui_close.png` | 16×16 → ×48 (768) | ไม่ยืด | A round close button: red disk with a brass rim and a white X cross shape (two short bars; a symbol, not a letter). |

### ภาพเงาช่องสวมใส่ว่าง (icon_ · 32×32 · เกมวางบนช่องว่าง)
A pale grey-lilac silhouette (#8a83a3, 1 flat tone with a 1-px darker edge), simple and centered, about 22 px. Transparent background.

| ข้อ | ไฟล์ | เงา |
|---|---|---|
| 11 | `icon_slot_weapon.png` | a sword pointing up-right |
| 12 | `icon_slot_offhand.png` | a round shield |
| 13 | `icon_slot_hat.png` | a simple helmet |
| 14 | `icon_slot_armor.png` | a chest armor / tunic |
| 15 | `icon_slot_pants.png` | a pair of trousers |
| 16 | `icon_slot_boots.png` | a pair of boots |
| 17 | `icon_slot_ring.png` | a ring with a small gem |

### หีบรางวัลด่านบอส (prop_ · กริด 64×64 ขยายจำนวนเท่าพอดี)
| ข้อ | ไฟล์ | คำบรรยาย |
|---|---|---|
| 18 | `prop_chest_reward_closed.png` | A big ornate reward chest, three-quarter view: deep purple-blue wood, thick gold bands and corners, a round sun-emblem lock plate (our own emblem, no religious symbols), sitting on its own small shadow. Bottom of the chest on row 58. |
| 19 | `prop_chest_reward_open.png` | The same chest open: lid thrown back, warm golden light pouring up from inside (a few light rays inside the 64 px), a couple of coins on the rim. Same position and bottom row. |

## หลังได้ภาพ (Claude ทำ)
ช่องไอเทมทุกที่ (กระเป๋า หน้ารางวัล ตารางดรอป) ใช้ข้อ 1–5 ตามระดับ · หน้าต่างกระเป๋า/ตัวละครใช้ข้อ 6, 8–10 · กล่องรายละเอียดใช้ข้อ 7 · ช่องสวมใส่ว่างใช้ข้อ 11–17 · หน้ารางวัลด่านบอสใช้ข้อ 18–19 (เกมเขย่าหีบแล้วสลับเป็นภาพเปิด ของพุ่งออกมา)
