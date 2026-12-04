# บอสหมาป่าจ่าฝูง โซน 2 ด่าน 5 (สำหรับ Codex · งาน N15 ในคิวกลางคืน)

> โซน 2 ป่าเห็ด ด่าน 5 ★ "ถ้ำจ่าฝูงหมาป่า" (art/prompts/22-zone-map-mushroom.md) ต้องมีบอสของตัวเอง · ตอนนี้เกมใช้หมาป่าธรรมดาขยายใหญ่แทนไปก่อน · บอสตัวนี้เป็นหัวหน้าฝูงของ `mon_wolf_move_2f.png` (N3): ขนสีเดียวกัน แต่ตัวใหญ่ แผงคอหนา มีแผลเป็นการ์ตูนเล็กๆ (ไม่มีเลือด) น่ารักแต่ดุ สำหรับทุกวัย

## ขั้นตอนสำหรับ Codex
1. Read `AGENTS.md` and `docs/01-art-bible.md` ("ขนาดในเกม", "แอนิเมชัน"). Match the N3 wolf (`art/incoming/mon_wolf_move_2f.png`) for fur colours, eye style and outline, and the N10 Bandit Chief (`boss_bandit_chief_move_2f.png`) for boss size, shading and level of detail. Original design only.
2. True pixels at the final size, one row of square frames, left to right, transparent background, facing **right** (the game flips for left). At most 24 colors.
3. Keep the lowest pixel on row 154 in every frame.
4. Check each file with `npm run art -- --out=<scratch> <file>` (must print "copied unchanged").
5. Preview `docs/art-previews/n15-wolf-alpha.png` at ×3 next to the N3 wolf and the Bandit Chief at the same scale, plus a GIF of both loops.

## รายการ
| ข้อ | ไฟล์ | ขนาดไฟล์ | แถวพื้น | คำบรรยายและเฟรม |
|---|---|---|---|---|
| 1 | `boss_wolf_alpha_move_2f.png` | 320×160 (ช่อง 160) | แถว 154 | The Wolf Alpha, about 150 px long and 110 px tall: the N3 wolf's big leader. Same fur colours but a thick shaggy mane of lighter fur around the neck, a darker saddle stripe along the back, one torn ear, a small cartoon scar over one eye (a pale line, no blood), glowing amber eyes, a proud fluffy tail, a few small glowing teal mushrooms growing on the mane (he lives in the mushroom forest). Frame 0: a heavy loping run, front paws reaching. Frame 1: the gathered step, back arched, mane bouncing. |
| 2 | `boss_wolf_alpha_howl_2f.png` | 320×160 (ช่อง 160) | แถว 154 | The same wolf calling his pack. Frame 0: crouched low, head down, growling, mane bristling. Frame 1: sitting up, muzzle pointed to the sky, howling, a few small sound-wave arcs near the muzzle inside the frame. |

ไม่ต้องวาด: ท่าโดนตี ท่าตาย (เกมทำเอง) · ลูกหมาป่าที่เรียกมา (ใช้ `mon_wolf_move_2f.png` เดิม)

## หลังได้ภาพ (Claude ทำ)
บอสด่าน 5 โซน 2 ใช้ภาพนี้: วิ่งพุ่งชาร์จเป็นเส้นตรง และหอนเรียกหมาป่าลูกฝูงเป็นระยะ · รูปในหน้าจอบอสเข้าฉากใช้เฟรมหอน
