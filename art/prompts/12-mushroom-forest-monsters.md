# มอนแมป 2 ป่าเห็ด (สำหรับ Codex · งาน N3 ในคิวกลางคืน)

> แมป 2 ปลดที่เลเวลตัวละคร 10 · มอน: เห็ด ค้างคาว หมาป่า · บอส: ราชินีเห็ด (docs/03-stages-monsters.md) · โค้ดของแมปนี้กำลังทำคืนนี้ ตอนนี้ใช้ภาพวาดด้วยโค้ดแทน ภาพชุดนี้วางทับด้วยชื่อไฟล์เดิมได้เลย

## ขั้นตอนสำหรับ Codex
1. Read `AGENTS.md` and `docs/01-art-bible.md` ("ภาพอ้างอิงแบบคำบรรยาย" for monsters, "ขนาดในเกม", "แอนิเมชัน"). Match the look of the selected slime sheets `art/incoming/mon_slime_green_move_2f.png` and `boss_slime_king_move_2f.png`: chubby shapes, thick dark outline (dark shade of the main color, not pure black), 2–3 shading steps, cute-but-fierce, all-ages, original designs (never copy monsters from other games).
2. Draw **true pixels at the final size** like the X6 sheets: one row of square frames, left to right, transparent background, no upscaling, no anti-aliasing, at most 16 colors per monster (24 for the boss). Three-quarter view facing **right** (the game flips for left).
3. Keep the bottom of the body on the same row in every frame (column "แถวพื้น") so the monster does not drift.
4. Check each sheet with `npm run art -- --out=<scratch> art/incoming/<file>`; it must print `COPY ... copied unchanged`.
5. Preview `docs/art-previews/n3-mushroom-forest-monsters.png`: every sheet enlarged ×4, frames side by side, next to the slime king and the Warrior idle frame at the same ×4 scale for size comparison. Also a GIF `docs/art-previews/n3-mushroom-forest-monsters.gif` of the move loops.

## รายการ
| ข้อ | ไฟล์ | ขนาดไฟล์ | แถวพื้น | คำบรรยายและเฟรม |
|---|---|---|---|---|
| 1 | `mon_mushroom_move_2f.png` | 96×48 (ช่อง 48) | แถว 45 | A grumpy walking mushroom about 34 px tall: wide red cap with cream spots, cream stem body, two stubby feet, small angry eyes under the cap. Frame 0: standing. Frame 1: mid-waddle, cap squashed 2 px lower, one foot forward. |
| 2 | `mon_bat_move_2f.png` | 96×48 (ช่อง 48) | แถว 40 (ร่างลอย ไม่แตะพื้น) | A round purple-blue cave bat about 30 px wide with big ears, tiny fangs (cute, not scary), glowing yellow eyes. Frame 0: wings up. Frame 1: wings down. Body stays at the same height; it flies. |
| 3 | `mon_wolf_move_2f.png` | 128×64 (ช่อง 64) | แถว 58 | A stocky grey-blue forest wolf about 52 px long, darker back, cream belly and muzzle, fierce eyebrows, bushy tail. Frame 0: running, legs stretched. Frame 1: running, legs gathered under the body. |
| 4 | `boss_mushroom_queen_move_2f.png` | 320×160 (ช่อง 160) | แถว 154 | The Mushroom Queen, about 140 px tall: a giant elegant mushroom with a huge purple-and-magenta cap covered in glowing teal spots, a frilled skirt-like gill ring, a cream stem body with a calm but fierce face, small leafy arms, a tiny golden crown on top of the cap. Frame 0: standing. Frame 1: sway, cap tilted a little, frills moving. |
| 5 | `boss_mushroom_queen_cast_2f.png` | 320×160 (ช่อง 160) | แถว 154 | Same queen casting. Frame 0: arms raised, cap spots glowing brighter, eyes glowing. Frame 1: arms thrust forward, a puff of teal spores bursting from the cap (spores inside the frame). |

ไม่ต้องวาด: ท่าโดนตี (เกมกระพริบขาว) · ท่าตาย (แตกเป็นหยดสี) · อีลิต (เกมย้อมทอง) · เห็ดลูกน้องที่บอสเรียก (เกมใช้ข้อ 1 ย่อลง) · กลุ่มสปอร์และแอ่งพิษ (เกมวาดเอง)

## หลังได้ภาพ (Claude ทำ)
`npm run art` คัดลอกแผ่นเฟรมไป `public/assets/` แล้วเกมโหลดชื่อเดิมแทนภาพวาดด้วยโค้ด
