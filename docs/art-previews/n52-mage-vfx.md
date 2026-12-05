# N52b — เอฟเฟกต์จอมเวทรอบ2

ส่งแล้ว 11/25 PNG: รายการตามตารางด้านล่าง สร้างทุกแผ่นด้วย built-in image_gen เฟรมอยู่ในภาพเดียวกัน จากนั้น crop ลง native cell / packแถวเดียว / quantizeไม่เกิน64RGB / snapalpha0,64,128,192,255. ไม่มีการสร้างตัวผลึก ไฟ หรือควันจากpolygonในสคริปต์

![Native atlasและMax gameview](n52-mage-vfx-frost.png)

![GIFโคจร3ระดับ](n52-mage-vfx-frost.gif)

![เฟรมที่decodeจากGIFจริง](n52-mage-vfx-frost-decoded.png)

| ไฟล์ | cell×เฟรม | RGB | kind | peak |
|---|---:|---:|---|---:|
| `fx_frost_shard_8f.png` | 64×8 | 63 | solid | 3 |
| `fx_frost_shard_big_8f.png` | 96×8 | 63 | solid | 3 |
| `fx_frost_lance_max_8f.png` | 128×8 | 63 | solid | 3 |
| `fx_frost_aura_8f.png` | 192×8 | 63 | light | 0 |
| `fx_cast_circle_frost_1f.png` | 128×1 | 63 | light | 0 |
| `fx_cast_circle_fire_1f.png` | 128×1 | 63 | light | 0 |
| `fx_cast_orb_frost_8f.png` | 64×8 | 63 | light | 7 |
| `fx_cast_orb_fire_8f.png` | 64×8 | 63 | light | 7 |
| `fx_cast_burst_frost_12f.png` | 192×12 | 64 | light | 2 |
| `fx_cast_burst_fire_12f.png` | 192×12 | 63 | light | 2 |
| `fx_frost_trail_8f.png` | 96×8 | 63 | light | 3 |

## ขอบเขตที่ส่ง

GIFแสดงโคจรจริง3/6/8+10ชิ้น วงนอกหมุนสวน ใช้เฉพาะtextureที่สร้างจริงตามจำนวนส่ง ยังไม่ใช้ภาพวาดสคริปต์ปลอมแทนชิ้นที่ไม่มา; orb/burst/trailมาแล้ว ยังเหลือhalo/summon/shatter/freeze/sparkleอีก5ให้ครบfrost/cast16

ประกอบภาพ1920×1080ด้วยworld1.6875 / HD0.84375เท่ากันทุกpanel แล้วexport0.5เป็น960×540แบบsmooth. Mageจากcanonical128เฟรมแรก, slimeจริง48. ADDแสงตามalpha ไม่ใส่darkoutlineแสง. Radiusworld60/75/Maxวงใน68วงนอก95. Atlasแสดงชิ้นnative1×บน#1a1526.

ตรวจpipelineCOPYและfullRGBA/hashครบ, border2px, frameunique, alpha5steps, RGBไม่เกิน64. ตรวจภาพatlasและdecodedGIFหลายเฟรมแล้ว ส่งให้หัวหน้าตรวจstyleต่อ

คิวเขียน30ไฟล์ แต่ตารางA2ระบุชื่อPNGจริง25 (frost/cast16 +fire9); ทำเฉพาะ25ที่ชัดเจน ไม่สร้างเพิ่ม5เอง. ไฟล์N52รอบ1จะลบเฉพาะ28ชื่อที่ถูกแทนเมื่อชุดfrost16/fire9ครบ ไม่แตะFXงานอื่น

เรฟภายนอก6ภาพที่ระบุเปิดดูอ่านอย่างเดียวเพื่อจังหวะ/พลัง/คุณภาพ ไม่trace/copy/commit/ส่งเข้าimage_gen และไม่เปิดlategame-density. Provenance/sourcehash/prompt/layoutและnormalizationของแต่ละไฟล์อยู่JSON. ไม่อ้างintegrationหรือเจ้าของผ่านแล้ว

หลักฐานชุดนี้: 1589248 nativeRGBApixels / GIF72framesที่50msเท่ากัน / 2059603bytes (<8MB)
