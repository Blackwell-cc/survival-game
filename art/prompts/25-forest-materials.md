# วัตถุดิบของป่าเห็ด 3 อย่าง (สำหรับ Codex · งาน N16 ในคิวกลางคืน)

> ตอนนี้มอนป่าเห็ด (เห็ด ค้างคาว) และบอสราชินีเห็ดยังดรอปเจลลี่สไลม์กับเศษมงกุฎราชาสไลม์ เพราะยังไม่มีไอคอนวัตถุดิบของป่า · หมาป่าได้หนังหมาป่า (N11) แล้ว · ต้องการไอคอนเพิ่ม 3 อันให้ป่าเห็ดมีของของตัวเอง

## ขั้นตอนสำหรับ Codex
1. Read `AGENTS.md` and `docs/01-art-bible.md`. Match the N11 material icons exactly (`art/incoming/icon_mat_wolf_pelt.png`, `icon_mat_bandit_badge.png`, `icon_mat_wagon_part.png`): same size, outline, shading, light from the top-left, and the same amount of empty margin, so they sit in the same item slots.
2. 32×32 true-size icons (or an exact whole-number blow-up), transparent background, at most 16 colors each. No text, letters or numbers.
3. Check each file with `npm run art -- --out=<scratch> <file>` (must report a 32×32 grid).
4. Preview `docs/art-previews/n16-forest-materials.png` at ×4, next to the 3 N11 materials and inside a common, good and rare item slot (`ui_item_slot_*.png`), so Claude can check they read at small size.

## รายการ
| ข้อ | ไฟล์ | คำบรรยาย |
|---|---|---|
| 1 | `icon_mat_mushroom_cap.png` | A small red mushroom cap with white spots, cut from its stem, slightly squishy (drops from Puffcap mushrooms). |
| 2 | `icon_mat_bat_wing.png` | A single small purple bat wing, soft and leathery, folded a little (drops from Glow Bats). Cute, not creepy. |
| 3 | `icon_mat_queen_spore.png` | A glowing teal spore crystal shaped like a tiny mushroom, with a small golden crown-shaped rim at its base and a soft glow (the Mushroom Queen's boss material, rare). |

## หลังได้ภาพ (Claude ทำ)
เพิ่มเป็นวัตถุดิบในเกม: เห็ดดรอปหมวกเห็ด ค้างคาวดรอปปีกค้างคาว ราชินีเห็ด (ด่าน 10 ป่าเห็ด) ให้สปอร์ราชินีแทนเศษมงกุฎราชาสไลม์
