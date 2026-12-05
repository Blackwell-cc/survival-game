# N41 — หน้าต่างคุยและปุ่มเมือง

ส่ง 15/15 ชิ้น · ต้นฉบับแก้ได้ที่ art/source/51-dialog-talk-window.mjs · ยังไม่ลงทะเบียน/รวมเกม

![ภาพสนทนาและจบสนทนา](n41-dialog-ui.png)

![ทดสอบยืด](n41-dialog-ui-stretch.png)

ต่อจากโค้ดกริด X9/N37 ของโครงการ ใช้ wood/cream/brass สองชั้น เส้นในเข้ม แสงซ้ายบนและวัสดุตรง N37; ทำ dialog frame ก่อนเป็น style anchor. ไม่ใช้ stock/ภาพเกมอื่น/ฟอนต์ภายนอก ตัวอักษรใน mockup เท่านั้น ใช้ bitmap alphabet เดิมของ prompt09. PNG ชิ้นส่วนไม่มีข้อความ

| ไฟล์ | กริด | ขยาย | slice บน/ขวา/ล่าง/ซ้าย | สี |
|---|---|---|---|---|
| ui_dialog_frame.png | 48×48 | ×16 | 12/12/12/12 | 9/16 |
| ui_dialog_nameplate.png | 64×16 | ×12 | 4/16/4/16 | 7/16 |
| ui_dialog_portrait_frame.png | 32×32 | ×24 | 8/8/8/8 | 6/16 |
| ui_button_town_primary.png | 48×16 | ×16 | 6/6/6/6 | 9/16 |
| ui_button_town_primary_hover.png | 48×16 | ×16 | 6/6/6/6 | 9/16 |
| ui_button_town_primary_pressed.png | 48×16 | ×16 | 6/6/6/6 | 8/16 |
| ui_button_town_secondary.png | 48×16 | ×16 | 6/6/6/6 | 9/16 |
| ui_button_town_secondary_hover.png | 48×16 | ×16 | 6/6/6/6 | 8/16 |
| ui_button_town_secondary_pressed.png | 48×16 | ×16 | 6/6/6/6 | 8/16 |
| ui_button_town_disabled.png | 48×16 | ×16 | 6/6/6/6 | 7/16 |
| ui_dialog_choice.png | 64×16 | ×12 | 5/6/5/14 | 6/16 |
| ui_dialog_choice_hover.png | 64×16 | ×12 | 5/6/5/14 | 6/16 |
| ui_dialog_choice_read.png | 64×16 | ×12 | 5/6/5/14 | 5/16 |
| ui_dialog_note.png | 32×32 | ×24 | 8/8/8/8 | 6/16 |
| ui_dialog_next.png | 16×16 | ×24 | ไม่ยืด | 4/16 |

ภาพ mockup ตามขนาด 1920×1080 ใช้สองจอ 960×540 วางคู่ครึ่งบน และแสดงชิ้นส่วนครึ่งล่าง เพื่อแก้ข้อขัดกันของขนาดรวมใน prompt แต่ละจอวาดที่480×270 ขยาย×2 ไม่ smoothing. ฉากหลังหญ้าหม่นใช้ตัวเลือกสีเรียบที่ prompt อนุญาต รูป elder: Actual N40 elder, native64 grid. Matches checked frozen N40 hash or its current handoff manifest. ลง native64×64 ในจอจำลองก่อนขยาย×2 จึงคงพิกเซลเดิม

สี HTML และ slice ทุก14ชิ้นอยู่ใน n41-dialog-ui-colors.json (arrow ไม่มี slice). Nameplate ใช้ความสูง native16px แล้วยืดเฉพาะแนวนอนตาม prompt. Choice bullet/tick ย่อให้พอดี fixed top-left cap14×5 (สัญลักษณ์อยู่บนซ้าย ไม่กลางความสูงแถบ) เพื่อให้ slice5/6/5/14 และขอบกลางทุกแกนยืดได้โดยไม่ smear. กรอบอื่นและปุ่มตรวจขอบแนวตั้ง/แนวนอนคงที่ ตรงกลางสีเดียว; portrait centre โปร่งใส. เก็บ2px darker parchment rim ใน edge band ของ frame

X9 ปุ่มเดิมเรียบกว่าและ red face สว่างกว่า N41 จึงควรใช้ N41 เป็นครอบครัวปุ่มในเมืองตาม scope ส่วน X9 ในรอบไม่แก้. สีแดง ruby เรียบหลังข้อความ, secondary cream/wood ให้ความสำคัญน้อยกว่า, hoverสว่าง pressedหน้าเลื่อนลง1px/ไม่มีlip disabledเรียบ

npm run art ผ่าน exact native grid 15/15; fullRGBA เทียบภาพขยายทุกพิกเซลกับ pipeline จำนวน 3883008 พิกเซลตรงทั้งหมด alpha0/255 และสีไม่เกิน16. Source ตรวจ flat center และขอบ 9-slice ตามแกนที่รองรับก่อนเขียนทุกชิ้น.

N40 elder ที่ใช้จริง: `portrait_npc_elder.png` · SHA256 `b1cb3be9e7555956b8535ab4b7957f33335accd85e6f57acbd9c78997dfe1a21` · native64×64 จาก PNG768×768×12 (ดูภาพจริงก่อนประกอบ). ไม่แก้ภาพ N40 ต้นฉบับ
