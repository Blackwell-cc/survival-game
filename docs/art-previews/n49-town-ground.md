# N49 พื้นเมือง HD — 21/35 PNG

35PNG =37รายการเมื่อแยกเฟรมน้ำ · ภาพด้านบนผสม variantวัสดุ 3×3 ที่กริดจริง1× เพื่อดูรอยต่อ พร้อมatlasชิ้นอื่นที่กริด1× · ยังไม่ต่อเข้าเกม

ทุกภาพสร้างจาก builtin image_gen แยกต่อvariant แล้ว area sample ลงกริดตามโจทย์ ใช้paletteวัสดุร่วม≤32สี alpha0/255 และblendรอยต่อแบบtoroidal12/14px ไม่มีกรอบสีเรียบ · canonicalขยายจำนวนเต็มแบบทุกบล็อกRGBAตรงกัน · patchesใช้fringeวัสดุเองไม่มีoutline

ตราลานกลางคุมเป็นวงกลมกับรังสีสั้น8อันยาว~18nativepxนอกวง; n49-mosaic-sun.mjs เติมเฉพาะปลายรังสีเดิมด้วยเนื้อหินจากภาพเดียวกัน คงวงแหวน/palette

ดูprompt/guide/provenanceใน art/source/n49-* · แนะนำถนนปั๊มทุก44worldpx ทางดิน32worldpx; roadstamp3อันใช้centerRGBAเดียวกัน

ข้อจำกัดที่ทราบ: ตัวแปลงsheetของน้ำ_3fไม่รับcanonicalexpanded1536×512; เก็บcanonicalตามโจทย์และตรวจscratchnative384×128พร้อมเทียบทุกพิกเซลแทน ส่วนshadow_wallใช้ --min-grid=32 และshadow_blob --min-grid=48
