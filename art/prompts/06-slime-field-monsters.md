# มอนทุ่งสไลม์แบบมีท่าขยับ (สำหรับ Codex)

> งาน X6 ใน docs/tasks.md · สถานะ: รอ · ขั้นที่ 1 ของลำดับงาน (ทำด่านแรกให้สนุก) · ตอนนี้สไลม์และราชาสไลม์ในเกมเป็นภาพนิ่ง เกมบีบยืดด้วยโค้ด ภาพชุดนี้ทำให้ดูมีชีวิตขึ้น โดยเฉพาะท่ากระโดดทับของบอส

## ข้อความสำหรับวางใน Codex (เจ้าของคัดลอกไปวางได้เลย)
```
อ่าน AGENTS.md และ docs/01-art-bible.md ก่อน แล้วทำงานตาม art/prompts/06-slime-field-monsters.md ข้อ 1–4
บันทึกลง art/incoming/ ด้วยชื่อไฟล์ที่กำหนด อัปเดตแถว X6 ใน docs/tasks.md
แล้วเปิด Pull Request ชื่อ "Art: slime field monster frames"
ถ้าสร้างภาพเองไม่ได้ ให้บอกผมตรงๆ ห้ามใช้ภาพจากที่อื่นแทน
```

## ขั้นตอนสำหรับ Codex
1. Read `AGENTS.md`, then `docs/01-art-bible.md` ("ภาพอ้างอิงแบบคำบรรยาย" for monsters, "ขนาดในเกม", "แอนิเมชัน").
2. The designs already exist and stay the same. Use these files as the model (read only, never edit `public/assets/`):
   - `public/assets/mon_slime_green.png` (48×48)
   - `public/assets/mon_slime_poison.png` (48×48)
   - `public/assets/boss_slime_king.png` (160×160)
   Keep the same body shape, face, colors and outline. Only the pose changes between frames.
3. Draw true pixels at the final size, like the hero sheets in `art/incoming/hero_warrior_default_idle_2f.png`: one row of square frames, left to right, transparent background, no upscaling, no anti-aliasing, no soft edges.
4. Keep the bottom of the body on the same row in every frame (the "แถวพื้น" column), so the monster does not drift up and down when the game plays the frames. Facing: three-quarter view facing right, same as now.
5. Check your sheet with `npm run art -- art/incoming/<file>` (it must print `COPY ... copied unchanged`). If it prints FAIL, fix the size and try again.
6. Update row X6 in `docs/tasks.md`: status and the files you produced. Add one preview to `docs/art-previews/` that shows each sheet enlarged ×4 with frames side by side.
7. Work on your own branch and open a pull request to `main` titled "Art: slime field monster frames". List anything that came out off-spec.
8. If you cannot make the images, stop and tell the owner. Don't use stock art or anything from another game.

## รายการ
| ข้อ | ไฟล์ | ขนาดไฟล์ | แถวพื้น | เฟรม |
|---|---|---|---|---|
| 1 | `mon_slime_green_move_2f.png` | 96×48 (2 ช่อง 48×48) | แถว 45 | 0: the current pose, body about 36 px wide. 1: squashed, about 38 px wide and 3 px lower on top, eyes squint a little. This is the hop loop. |
| 2 | `mon_slime_poison_move_2f.png` | 96×48 | แถว 45 | Same two poses as item 1 for the poison slime. Keep its purple color and the small green poison wisps above it; move the wisps up 1–2 px in frame 1 so they drift. |
| 3 | `boss_slime_king_move_2f.png` | 320×160 (2 ช่อง 160×160) | แถว 154 | 0: the current pose, body about 144 px wide. 1: squashed, about 150 px wide and 8 px lower on top, the crown tilts slightly. |
| 4 | `boss_slime_king_jump_2f.png` | 320×160 | แถว 154 (เฟรม 0) | 0: deep crouch before the jump, very squashed (about 152 px wide, top 20 px lower), angry eyes, crown pressed down. 1: in the air, stretched tall and narrow (about 120 px wide, as tall as fits), bottom lifted off the ground to about row 140, crown lifting off its head a little. The game moves the boss up and down; this frame only shows the stretched shape. |

ไม่ต้องวาด: ท่าโดนตี (เกมกระพริบขาว) · ท่าตาย (เกมแตกเป็นหยดสี) · สไลม์อีลิต (เกมย้อมสีทอง) · สไลม์เล็กที่บอสแตกออกมา (เกมย่อสไลม์เขียว)

## หลังได้ภาพ (Claude ทำ)
`npm run art` คัดลอกแผ่นเฟรมไป `public/assets/` ตรงๆ (สคริปต์รับช่อง 48, 64, 96 และ 160 px แล้ว) จากนั้นโหลดแผ่นเฟรมใน `src/render/assets.ts` และเปลี่ยน `MONSTER_LOOK` ใน `src/render/looks.ts` ให้เล่นท่าขยับ ส่วนบอสสลับเป็นท่ากระโดดตอนย่อตัวและลอยตัว
