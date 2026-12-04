# ภาพพื้นหลังหน้าแรก (สำหรับ Codex · งาน N7 ในคิวกลางคืน)

> หน้าล็อกอินและหน้าเลือกตัวละครตอนนี้เป็นพื้นสีเรียบ ภาพนี้คือสิ่งแรกที่ผู้เล่นเห็น ต้องดูเป็นเกมจริงตั้งแต่วินาทีแรก · โลโก้ (X7) และเมนูวางทับด้านบน

## ขั้นตอนสำหรับ Codex
1. Read `AGENTS.md` and `docs/01-art-bible.md`. Look at `art/incoming/ui_logo.png` (X7) and the X9 UI kit so colors work together.
2. Draw one wide landscape on an exact pixel grid of **480×270**, blown up ×4 → `art/incoming/ui_title_bg.png` (1920×1080). Must be an exact whole-number blow-up (`ui_` rule); check with `npm run art -- --out=<scratch> art/incoming/ui_title_bg.png`.
3. Up to 48 colors, crisp pixels, no anti-aliasing, **no text, no logo, no characters' faces close-up**.
4. Preview `docs/art-previews/n7-title-background.png`: the background at ×1 with `ui_logo.png` placed top-centre and a dark translucent box where the menu panel sits (centre-right), to check readability.

## หน้าตา
A breathtaking but cozy pixel-art fantasy vista at golden sunrise, seen from a hilltop: in the foreground left, a grassy hill edge with a few wildflowers, a wooden signpost (arrows only, no writing) and a tiny Warrior and Mage (our selected designs, about 46 px tall, seen from behind, looking at the view); in the middle distance a valley with the walled hub village (red and blue roofs, a fountain plaza, smoke from chimneys), a windmill on the meadow, a winding river and dirt road; far away, a dark forest with giant glowing mushrooms, misty purple hills and a mountain range under soft clouds; a big warm sun rising behind the mountains with gentle light rays. Calm, inviting, all-ages adventure mood.

Layout: keep the **top-centre third calm (sky)** for the logo, and the **centre-right area low-detail** (soft hills or sky) for the menu panel. Most detail sits lower-left and along the horizon. Parallax-friendly: sky, far mountains, mid valley and foreground hill are clearly separate bands.

## หลังได้ภาพ (Claude ทำ)
ใช้เป็นพื้นหลังหน้าล็อกอิน หน้าเลือกตัวละคร และหน้าสร้างตัวละคร (ครอบจอแบบ cover) ใน `src/ui/menu.css`
