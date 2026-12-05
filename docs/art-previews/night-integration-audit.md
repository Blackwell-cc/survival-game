# ผลตรวจทะเบียนภาพกับโค้ดเช้า 2026-12-05

ตรวจภาพที่เลือกใช้ทั้งหมด 209 ไฟล์ (งานคืนนี้ 147 + ชุดเดิม 62) กับ [revision 16d22ab](https://github.com/Blackwell-cc/survival-game/commit/16d22ab9992caaf2ea5c5a42947c32f06f862334) บน `auto/v0.2.0` ที่รวมใน `codex/night-art` แล้ว

พบเส้นทางโหลดและใช้งาน 192 ไฟล์ อีก 17 ไฟล์ยังไม่พบเส้นทางแสดงหรือโหลดไว้เฉย ๆ รายชื่ออยู่ด้านล่างเพื่อให้ Claude รับช่วงต่อ โดยคงไฟล์ canonical ที่เลือกไว้ทั้งหมด

ตรวจไฟล์ runtime และตามเส้นทางจากชื่อภาพ/ตารางชื่อ → ตัวโหลด → โค้ดวาดหรือ UI ที่เรียกใช้ ชื่อภาพที่ประกอบจากคลาส/ท่า/รหัสไอเทมตรวจตาราง mapping ร่วมด้วย ไม่นับการมี PNG หรือ preload อย่างเดียวเป็นภาพที่แสดงแล้ว

เทียบทุกพิกเซลของไฟล์แบบ exact-grid/native-sheet กับ runtime: 187 ไฟล์ตรงต้นฉบับบนกริดทุกพิกเซล อีก 7 ไฟล์ของ X7 ยังไม่มี runtime การเทียบแบบนี้ไม่ครอบคลุมภาพดิบ X3 11 ภาพและภาพเพนต์ N12 4 ภาพที่ผ่านการแปลงต่างวิธี มี hash runtime แยกให้ตรวจเวอร์ชัน

การตรวจนี้เป็นหลักฐานโค้ด ไม่ใช่การทดลองเล่นโดย Codex รายงานการเล่นของ Claude แยกอยู่ใน [coord/claude-status.md](../../coord/claude-status.md)

| ชุด | มีเส้นทางโหลดและใช้ | ยังไม่พบเส้นทางแสดง | รวม |
|---|---:|---:|---:|
| X3 ไอคอนความสามารถติดตัวและของในรอบ | 11 | 0 | 11 |
| X6 แผ่นเฟรมสไลม์และราชาสไลม์ | 4 | 0 | 4 |
| X7 โลโก้และตราประจำคลาส | 0 | 7 | 7 |
| X8 ไอคอนของสวมใส่ วัตถุดิบ และเหรียญ | 24 | 0 | 24 |
| X9 ชุดชิ้นส่วน UI kit | 15 | 1 | 16 |
| N5 พื้นแมปต่อกันได้และลวดลายโรย | 13 | 1 | 14 |
| N7 พื้นหลังหน้าแรกยามรุ่งอรุณ | 1 | 0 | 1 |
| N2 แผนที่โลก | 1 | 0 | 1 |
| N1a หมู่บ้าน: ตึก ร้าน บอร์ดและน้ำพุ | 14 | 0 | 14 |
| N3 มอนป่าเห็ดและบอสราชินีเห็ด | 5 | 0 | 5 |
| N4 ของประกอบฉากป่าเห็ด | 15 | 0 | 15 |
| N1c NPC หมู่บ้าน 8 ตัว | 8 | 0 | 8 |
| N9 ชิ้นส่วน UI กระเป๋า ไอเทมและหีบรางวัล | 14 | 5 | 19 |
| N8 แผนที่โซนทุ่งหญ้า หมุดและสัญลักษณ์ด่าน | 10 | 2 | 12 |
| N10 โจร หัวหน้าโจรและเกวียนคุ้มกัน | 6 | 0 | 6 |
| N11 ของชุดเซต ของแรร์และวัตถุดิบโซน1 | 15 | 1 | 16 |
| N1b รั้วเมืองและของตกแต่งหมู่บ้าน | 11 | 0 | 11 |
| N12 ไอคอนสกิลเลเวล8และ10 | 4 | 0 | 4 |
| N6 ท่าโจมตีและโดนตี Warrior Mage | 4 | 0 | 4 |
| N13 แผนที่โซนป่าเห็ดและสัญลักษณ์ด่านใหม่ | 4 | 0 | 4 |
| N14 รูปหน้า NPC หมู่บ้านสำหรับกล่องคุย | 8 | 0 | 8 |
| N15 บอสหมาป่าจ่าฝูง ท่าวิ่งและหอน | 2 | 0 | 2 |
| N16 วัตถุดิบป่าเห็ด หมวกเห็ด ปีกค้างคาว สปอร์ราชินี | 3 | 0 | 3 |

## ภาพที่ยังไม่ยืนยันว่าถูกแสดง

- **X7 ui_logo.png** (not-found): No filename or key reference found anywhere in src or index.html. Runtime PNG presence is not integration. The current selected redo is not runtime-integrated: this runtime PNG is absent, so no native-grid/hash comparison is applicable.
- **X7 ui_emblem_sun.png** (not-found): No filename or key reference in src or index.html; no favicon link uses this PNG. Source drawing of a similar sun does not integrate the asset.
- **X7 ui_class_warrior.png** (not-found): No selected class-emblem PNG reference in src or index.html; active class UI uses SVG strength symbols.
- **X7 ui_class_mage.png** (not-found): No selected class-emblem PNG reference in src or index.html; active class UI uses SVG strength symbols.
- **X7 ui_class_archer.png** (not-found): No selected class-emblem PNG reference in src or index.html; this class is also unavailable (classId null). Do not count the future asset as integrated.
- **X7 ui_class_assassin.png** (not-found): No selected class-emblem PNG reference in src or index.html; this class is also unavailable (classId null). Do not count the future asset as integrated.
- **X7 ui_class_cleric.png** (not-found): No selected class-emblem PNG reference in src or index.html; this class is also unavailable (classId null). Do not count the future asset as integrated. The current selected redo is not runtime-integrated: this runtime PNG is absent, so no native-grid/hash comparison is applicable.
- **X9 ui_panel_parchment.png** (preloaded-only): LOADED ONLY: source search finds no active consumer outside the UI_KIT definition. Generic preloading proves availability, not actual UI integration. Keep unconfirmed/ready until a drawing consumer exists.
- **N5 tile_decal_dirt_edge.png** (preloaded-only): มี runtime PNG และ preload แต่ไม่มี recipe/renderer ใช้ tile_decal_dirt_edge; ขอบทางปัจจุบันวาดด้วยโค้ด ยังไม่ยืนยันว่าภาพนี้แสดงในเกม
- **N9 ui_window.png** (not-found): Converted runtime PNG exists, but exact-name search and inspected filename-producing/loader paths show no consumer in src/. Existing inventory UI continues to use CSS/SVG for this part; do not mark integrated merely because N9 slot/shadow/chest subsets are integrated.
- **N9 ui_tooltip.png** (not-found): Converted runtime PNG exists, but exact-name search and inspected filename-producing/loader paths show no consumer in src/. Existing inventory UI continues to use CSS/SVG for this part; do not mark integrated merely because N9 slot/shadow/chest subsets are integrated.
- **N9 ui_tab.png** (not-found): Converted runtime PNG exists, but exact-name search and inspected filename-producing/loader paths show no consumer in src/. Existing inventory UI continues to use CSS/SVG for this part; do not mark integrated merely because N9 slot/shadow/chest subsets are integrated.
- **N9 ui_tab_active.png** (not-found): Converted runtime PNG exists, but exact-name search and inspected filename-producing/loader paths show no consumer in src/. Existing inventory UI continues to use CSS/SVG for this part; do not mark integrated merely because N9 slot/shadow/chest subsets are integrated.
- **N9 ui_close.png** (not-found): Converted runtime PNG exists, but exact-name search and inspected filename-producing/loader paths show no consumer in src/. Existing inventory UI continues to use CSS/SVG for this part; do not mark integrated merely because N9 slot/shadow/chest subsets are integrated.
- **N8 icon_stage_survive.png** (not-found): Runtime PNG exists, and the generic stageIcon function could form this filename, but no current zone-stage data or concrete stageIcon call supplies survive. Current selected stage icons were enumerated from all src/data/zones.ts specs; therefore not proven integrated.
- **N8 icon_stage_cleared.png** (not-found): Runtime PNG exists but no current concrete caller selects the cleared image; the generic capability/type/FALLBACK entry is not evidence of use. Current cleared-state stars use inline SVG.
- **N11 icon_mat_slime_gel.png** (not-found): Unused delivered candidate at current revision: there is no MATERIALS entry or concrete src/ reference selecting icon_mat_slime_gel. Existing jellyGreen uses icon_mat_jelly_green, so the new PNG alone is not integration.

## หลักฐานและวิธีอัปเดต

[integration-evidence.json](../../art/source/night/integration-evidence.json) มีหลักฐานพาธ/บรรทัดและ hash โค้ดกับ runtime รายไฟล์ครบ ส่วน [selected-assets.json](../../art/selected-assets.json) ระบุสถานะใช้งานแยกจากการเลือกภาพ canonical เดิม

สคริปต์ `node art/source/night/record-claude-integration.mjs` ใช้ snapshot ที่ตรวจแล้ว และปฏิเสธการรันหาก hash โค้ดหรือ runtime เปลี่ยน หลังตรวจหลักฐาน revision ใหม่จึงปรับ snapshot แล้วรัน `npm run art:registry -- --date=2026-12-05` เพื่อสร้างทะเบียนใหม่ โดยไม่แตะโค้ดเกมหรือไฟล์ runtime

รอบนี้เปลี่ยนเฉพาะหลักฐาน/สถานะในทะเบียน ไม่ได้เปลี่ยนภาพที่เลือก ไม่ได้วาดภาพใหม่ และไม่ได้ push เข้า main
