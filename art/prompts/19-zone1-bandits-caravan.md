# มอนโซน 1: โจร โจรธนู หัวหน้าโจร + เกวียนคุ้มกัน (สำหรับ Codex · งาน N10 ในคิวกลางคืน)

> เจ้าของตัดสินใจ 2026-12-05: ด่านมีหลายธีม เช่น **คุ้มกันเกวียนขนของ** และ **โจรเข้ามาปล้น** · โซน 1 ด่าน 7–10 ใช้โจร ด่าน 10 บอสใหญ่หัวหน้าโจร · ด่าน 3 และ 8 คุ้มกันเกวียน (docs/03-stages-monsters.md ตารางโซน 1)
>
> โจรของเราเป็นโจรการ์ตูนน่ารักแต่ดุ สำหรับทุกวัย: ไม่มีเลือด ไม่มีอาวุธน่ากลัวเกินไป ผ้าปิดหน้า หมวกคลุม ถุงของขโมย

## ขั้นตอนสำหรับ Codex
1. Read `AGENTS.md` and `docs/01-art-bible.md` ("ขนาดในเกม", "แอนิเมชัน", Master Plan for humanoid proportions). Match the selected hero sheets (`hero_warrior_default_run_4f.png`) for humanoid proportions and outline, and the slime sheets for monster shading. Original designs only.
2. True pixels at the final size, one row of square frames, left to right, transparent background, facing **right** (the game flips for left). At most 16 colors per monster, 24 for the boss and the wagon.
3. Keep the lowest pixel on the row in column "แถวพื้น" in every frame.
4. Check each file with `npm run art -- --out=<scratch> <file>` (must print "copied unchanged").
5. Preview `docs/art-previews/n10-bandits-caravan.png` at ×4 next to the Warrior idle frame and the slime king at the same scale, plus a GIF of the loops.

## รายการ
| ข้อ | ไฟล์ | ขนาดไฟล์ | แถวพื้น | คำบรรยายและเฟรม |
|---|---|---|---|---|
| 1 | `mon_bandit_move_2f.png` | 128×64 (ช่อง 64) | แถว 56 | A sneaky meadow bandit about 40 px tall (a bit shorter than the hero): chibi proportions, brown hooded cloak, a green cloth mask over the lower face, big mischievous eyes, a short wooden club, a sack tied at the belt. Frame 0: running, leaning forward. Frame 1: the other running step. |
| 2 | `mon_bandit_archer_move_2f.png` | 128×64 (ช่อง 64) | แถว 56 | A bandit archer, same family: lighter tan cloak, red mask, a small short bow and a quiver. Frame 0: walking with the bow lowered. Frame 1: bow raised, about to shoot (no arrow in flight; the game draws arrows). |
| 3 | `boss_bandit_chief_move_2f.png` | 320×160 (ช่อง 160) | แถว 154 | The Bandit Chief, about 130 px tall: a big burly but goofy bandit boss, wide-brimmed feathered hat, a huge bushy moustache, an eye mask, a patched red coat with gold buttons, a giant wooden club over one shoulder, a bulging loot sack on his back. Frame 0: stomping step. Frame 1: the other stomp, club bouncing. |
| 4 | `boss_bandit_chief_attack_2f.png` | 320×160 (ช่อง 160) | แถว 154 | The same chief attacking. Frame 0: club raised high overhead, mouth open shouting. Frame 1: club slammed down in front, a little dust puff at the ground inside the frame. |
| 5 | `prop_caravan_wagon_move_2f.png` | 192×96 (ช่อง 96) | แถว 90 | The merchant wagon to escort, facing right: a sturdy cute pony pulling a wooden cart with a cream canvas top, crates and a barrel inside, a small lantern. About 90 px long. Frame 0 and 1: the pony's legs and the wheel spokes in two steps of a slow walk. |
| 6 | `prop_caravan_wagon_broken.png` | กริด 96×96 (ขยายเป็นจำนวนเท่าพอดีได้) | แถว 90 | The same cart, stopped and damaged: tilted, one wheel off, the canvas torn, crates spilled; the pony sitting down looking dizzy (cute, no injury). Shown when the escort fails. |

ไม่ต้องวาด: ท่าโดนตี ท่าตาย และอีลิต (เกมทำเอง) · ลูกธนู (เกมวาดเอง) · ถุงของที่โจรวิ่งหนี (เกมวาดเอง)

## หลังได้ภาพ (Claude ทำ)
ใส่โจรในด่าน 7–9 โซน 1 · หัวหน้าโจรเป็นบอสด่าน 10 · เกวียนใช้ในด่านคุ้มกัน (เดินตามทาง มีหลอดเลือดของเกวียน แตกเมื่อเลือดหมด)
