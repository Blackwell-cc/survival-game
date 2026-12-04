# ชุดชิ้นส่วนหน้าจอ UI kit (สำหรับ Codex)

> งาน X9 ใน docs/tasks.md · สถานะ: รอ · ตอนนี้แผง ปุ่ม การ์ดเลเวลอัป และแถบสกิลในรอบวาดด้วยโค้ดเป็นสี่เหลี่ยมเรียบๆ ชุดนี้คือชิ้นส่วนที่ใช้ได้ทุกหน้าจอ ไม่ว่าหน้าจอจะจัดแบบไหน Claude จะเอาไปแต่งทั้งเกมทีเดียวในงาน C11 หลังจุดลองเล่นที่ 1
>
> ทุกชิ้นต้องยืดได้ (แบบ 9 ช่อง หรือ 9-slice): มุมทั้ง 4 คงขนาดเดิม ขอบยืดตามยาว ตรงกลางยืดได้ทั้งสองทาง ภาพเดียวจึงใช้ได้ทั้งการ์ดใบเล็กและแผงใหญ่ · **ห้ามมีตัวหนังสือในภาพ** เพราะเกมมีสองภาษาและเขียนตัวหนังสือเอง

## ข้อความสำหรับวางใน Codex (เจ้าของคัดลอกไปวางได้เลย)
```
อ่าน AGENTS.md และ docs/01-art-bible.md ก่อน แล้วทำงานตาม art/prompts/09-ui-kit.md ข้อ 1–16
บันทึกลง art/incoming/ ด้วยชื่อไฟล์ที่กำหนด อัปเดตแถว X9 ใน docs/tasks.md
แล้วเปิด Pull Request ชื่อ "Art: UI kit"
ถ้าสร้างภาพเองไม่ได้ ให้บอกผมตรงๆ ห้ามใช้ภาพจากที่อื่นแทน
```

## ขั้นตอนสำหรับ Codex
1. Read `AGENTS.md`, then `docs/01-art-bible.md`.
2. Make item 1 (the dark panel) first and use it as the style reference for every other item, so the whole kit looks like one set. Make item 9 (the parchment panel) the reference for items 10–11.
3. Draw on the pixel grid in the "ตาราง" column, then upscale every pixel to an exact square block by the given factor (for example a 48×48 grid at ×16 becomes 768×768). `npm run art` rejects `ui_` images that are not an exact whole-number blow-up, so check each file with `npm run art -- art/incoming/<file>`.
4. **Stretch rules (9-slice), the most important part:**
   - The corner squares (size in the "มุม" column) may hold ornaments: rivets, gems, curls.
   - Between the corners, each edge must look the same all along its length (a plain or evenly repeating band), because the game stretches it. No ornament in the middle of an edge.
   - The center must be one flat color (or a very faint even texture) so it can stretch without smearing. Where the item says "transparent center", leave the center fully transparent.
5. No text, letters, numbers or symbols that read as words in any image.
6. Save each result to `art/incoming/` with the exact file name.
7. Update row X9 in `docs/tasks.md`: status and the files you produced. Add one preview to `docs/art-previews/x9-ui-kit.png` showing every piece on a mid-green grass-colored background (#4a8c3a), with the panels and cards drawn stretched to a few different sizes, so the owner can see they stretch cleanly.
8. Work on your own branch and open a pull request to `main` titled "Art: UI kit". List anything that came out off-spec.
9. If you cannot make the images, stop and tell the owner. Don't use stock UI packs, assets from other games, or anything traced from `art/references/`.

## บล็อกสไตล์ (วางก่อนทุกข้อ)
```
Pixel art game UI piece for a cute-but-cool fantasy RPG, all ages. Crisp hard-edged square pixels on a uniform grid, no anti-aliasing, no blur, no soft gradients, no noisy dithering. At most 16 colors. A 1-pixel dark outline around the outer edge. Light from the top-left: a 1-pixel highlight on top and left inner edges, a 1-pixel shade on bottom and right inner edges. Style: a warm adventurer's guild, polished brass-gold trim with small rivets, deep indigo-plum panels, cream parchment, warm brown wood. Clean and readable, not busy. Flat front view, no perspective, no drop shadow outside the piece. No text, no letters, no numbers. Transparent background; if transparency is not possible, use a flat solid #FF00FF magenta background. No watermark, no signature.
```

## รายการ
สีหลักของชุด: แผงในรอบ `#241d38` (ม่วงเข้ม) · ทองเหลือง `#ffd166` กับเงา `#b8862a` · กระดาษ `#fbf3e2` · ไม้ `#6b4426` · สีประจำการ์ด: สกิลทอง `#ffd166` · ติดตัวฟ้า `#7cc7ff` · ยาเขียว `#5ad16a`

| ข้อ | ไฟล์ | ตาราง → ขยาย | มุม | คำบรรยาย (วางต่อท้ายบล็อกสไตล์) |
|---|---|---|---|---|
| 1 | `ui_panel_dark.png` | 48×48 → ×16 (768) | 12 | The main in-run panel, used behind the pause screen and the results screen. Flat deep indigo-plum center (#241d38). A 3-pixel brass-gold frame with a darker gold inner line, and a small round rivet in each corner. |
| 2 | `ui_card_skill.png` (แนบภาพข้อ 1) | 48×48 → ×16 | 12 | A level-up card frame for skills. Same build as item 1 but the center is a slightly lighter indigo, and the frame is bright gold (#ffd166) with a tiny diamond gem set in each corner. |
| 3 | `ui_card_passive.png` (แนบภาพข้อ 2) | 48×48 → ×16 | 12 | The same card frame as item 2, but the frame and corner gems are sky blue (#7cc7ff) with silver rivets. |
| 4 | `ui_card_heal.png` (แนบภาพข้อ 2) | 48×48 → ×16 | 12 | The same card frame as item 2, but the frame and corner gems are fresh green (#5ad16a). |
| 5 | `ui_card_maxform.png` (แนบภาพข้อ 2) | 48×48 → ×16 | 12 | The most special card frame, for a skill reaching its top level. The same shape as item 2 with a thicker, richer gold frame, small curled flourishes in each corner, and a warm orange glow line just inside the frame. Still clean and readable. |
| 6 | `ui_reel_window.png` (แนบภาพข้อ 1) | 48×48 → ×16 | 12 | An inset window where icons roll past when the level-up cards spin. A recessed frame: dark shade on the top and left inner edges, light on the bottom and right (it looks sunk into the card). Very dark indigo center (#14111c). Brass rim. |
| 7 | `ui_button_primary.png` (แนบภาพข้อ 1) | 48×16 → ×16 (768×256) | 6 | The main button, normal state. A chunky rounded rectangle, warm red (#cf3f37) face with a lighter top band, gold rim, and a 2-pixel darker red lip along the bottom so it looks pressable. |
| 8 | `ui_button_primary_pressed.png` (แนบภาพข้อ 7) | 48×16 → ×16 | 6 | The same button pressed: the face moved down 1 pixel, the bottom lip gone, colors slightly darker. Same outer size as item 7. |
| 9 | `ui_panel_parchment.png` (แนบภาพข้อ 1) | 48×48 → ×16 | 12 | The menu panel. Flat cream parchment center (#fbf3e2). A 3-pixel warm brown wood frame (#6b4426) with a thin gold inner line and small gold corner caps. |
| 10 | `ui_button_secondary.png` (แนบภาพข้อ 9) | 48×16 → ×16 | 6 | The secondary button, normal state. Same shape as item 7, with a cream face, brown wood rim and a darker brown bottom lip. |
| 11 | `ui_button_secondary_pressed.png` (แนบภาพข้อ 10) | 48×16 → ×16 | 6 | Item 10 pressed: face moved down 1 pixel, bottom lip gone, slightly darker. |
| 12 | `ui_ribbon.png` (แนบภาพข้อ 1) | 64×16 → ×12 (768×192) | 16 ซ้ายขวา | A title ribbon banner for headings like the level-up title. A gold-edged deep red ribbon with folded swallow-tail ends on the left and right. Only the left and right 16 pixels hold the folded ends; the middle is a plain even band that stretches sideways. |
| 13 | `ui_slot_skill.png` (แนบภาพข้อ 1) | 32×32 → ×24 (768) | ไม่ยืด | A square skill slot frame for the skill bar. Brass frame 3 pixels thick with rounded corners. **Transparent center** (the skill icon shows through). |
| 14 | `ui_slot_skill_max.png` (แนบภาพข้อ 13) | 32×32 → ×24 | ไม่ยืด | The same slot for a skill at its top level: richer gold frame with tiny flourishes at the corners and a warm orange inner glow line. Transparent center. |
| 15 | `ui_bar_frame.png` (แนบภาพข้อ 1) | 48×8 → ×16 (768×128) | 4 | A frame for health and EXP bars. A slim brass rim with rounded ends. **Transparent center**; the game draws the colored fill inside it. |
| 16 | `ui_icon_frame.png` (แนบภาพข้อ 13) | 24×24 → ×32 (768) | ไม่ยืด | A small rounded square frame for the pixel icons of passives and items. Dark indigo center (#14111c), brass rim 2 pixels thick. Not transparent in the center. |

ข้อ 2–5 ใช้ภาพข้อ 1 เป็นแบบ ข้อ 10–11 ใช้ภาพข้อ 9 เป็นแบบ ชุดจะได้สีและน้ำหนักเส้นเดียวกัน

## หลังได้ภาพ (Claude ทำในงาน C11)
`npm run art` ย่อกลับเป็นตารางเดิม (เช่น 48×48) · ในรอบใช้ `NineSlice` ของ Phaser วาดแผงและการ์ดทุกขนาด · หน้าเมนู HTML ใช้ CSS `border-image` กับภาพชุดเดียวกัน · ปุ่มตอนชี้เมาส์ เกมทำให้สว่างขึ้นเองด้วยโค้ด จึงไม่ต้องวาดภาพแยก · ถ้าภาพไหนยืดแล้วเพี้ยน Claude จะบอกข้อที่ต้องวาดใหม่
