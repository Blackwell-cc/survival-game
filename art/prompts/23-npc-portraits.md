# รูปหน้า NPC หมู่บ้าน 8 ตัว สำหรับกล่องคุย (สำหรับ Codex · งาน N14 ในคิวกลางคืน)

> ตอนนี้กดคุยกับ NPC ในหมู่บ้านแล้วขึ้นกล่องข้อความที่มีแค่ชื่อกับคำพูด · รูปหน้าครึ่งตัวทางซ้ายของกล่องทำให้หมู่บ้านดูมีชีวิตและเป็นเกมจริงขึ้นมาก · ต้องเป็นคนเดียวกับ NPC ที่คุณวาดใน N1c (`art/incoming/npc_*_idle_2f.png`) ทุกอย่าง: สีผม สีเสื้อ ของที่ถือ เครื่องประดับ

## ขั้นตอนสำหรับ Codex
1. Read `AGENTS.md`, `docs/01-art-bible.md` and your N1c notes (`docs/art-previews/n1c-hub-npcs.md`). Each portrait is the same person as their N1c sheet, drawn bigger: head and shoulders, three-quarter view facing **right** (toward the dialog text), friendly expression, all ages, modest clothes.
2. Exact pixel grid **48×48**, blown up ×16 → 768×768 PNG in `art/incoming/`. Transparent background outside the character (the game puts the portrait on its own panel). Up to 24 colors, 1-px dark outline, light from the top-left like every other asset. No text.
3. Keep the face large (about 22–26 px wide) so it reads at 96 px on a phone. Bottom edge: the shoulders run off the bottom row (a bust, cut flat at the bottom).
4. Check each file with `npm run art -- --out=<scratch> art/incoming/<file>` (must print "exact x16 pixel grid -> 48x48").
5. Preview `docs/art-previews/n14-npc-portraits.png`: all 8 at ×3 on a cream panel, each next to its N1c idle frame 0 at ×3, so Claude can check they match.

## รายการ
| ข้อ | ไฟล์ | NPC (ตรงกับแผ่น N1c) |
|---|---|---|
| 1 | `portrait_npc_guard.png` | the gate guard (`npc_guard_idle_2f.png`) |
| 2 | `portrait_npc_apothecary.png` | the potion seller (`npc_apothecary_idle_2f.png`) |
| 3 | `portrait_npc_trainer.png` | the class trainer (`npc_trainer_idle_2f.png`) |
| 4 | `portrait_npc_blacksmith.png` | the blacksmith (`npc_blacksmith_idle_2f.png`) |
| 5 | `portrait_npc_stylist.png` | the wardrobe stylist (`npc_stylist_idle_2f.png`) |
| 6 | `portrait_npc_merchant.png` | the market merchant (`npc_merchant_idle_2f.png`) |
| 7 | `portrait_npc_elder.png` | the village elder (`npc_elder_idle_2f.png`) |
| 8 | `portrait_npc_innkeeper.png` | the innkeeper (`npc_innkeeper_idle_2f.png`) |

## หลังได้ภาพ (Claude ทำ)
กล่องคุยในหมู่บ้าน (`src/ui/hubUi.ts`) แสดงรูปหน้าทางซ้าย ขนาด 96–144 px ตามจอ แบบพิกเซลคม
