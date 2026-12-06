# สถานะฉากเปิดเกมและฮีโร่ตำนาน — 6 ธันวาคม 2026

**ล่าสุดจากการเล่นจริง:** เจ้าของชมMage/รูปลักษณ์Warrior แต่ให้เพิ่มpower/พื้นที่สกิลWarriorและเปลี่ยนเส้นแสงใหม่. ภาพWarrior-v3ครบ9masters/9skillprofilesผ่านHeadพร้อมคลิปวงหมุน+ดาบตก60fpsแล้ว; ดู [handoff](n54-warrior-v3-code-handoff.md) และ [ผลตรวจ](n54-warrior-v3-head-qa.json). Newartพร้อมCodeadapter แต่ยังไม่มีCodeACKหรือผลเล่นจริงของrevisionนี้. ขอCodeเพิ่มrealAoE/damage/coverageตามภาพและตรวจordinarypackเสียเลือดน้อยลงจากการเคลียร์จริง โดยbossยังสูสี. คงMage/bodyเดิม, เก็บscene1ACKด้านล่างเป็นรายงานฉบับก่อนแก้ ไม่อ้างว่าปัญหาล่าสุดหายแล้ว.

เจ้าของส่ง Code ACK จาก Claude แล้ว: commit ee8652b+fd86f11 ใช้ชุดตำนาน20/20 มอน20/20 และเอฟเฟกต์สกิล41/49ในฉาก1 ปากทางรัง Warrior/Mageเล่นชนะ75วินาที ไม่มีerror ตามรายงานClaudeที่เจ้าของส่งมา Headไม่ได้เล่นยืนยันเอง `CodeACK=true`, `runtimeIntegrated=true` เฉพาะฉาก1, `deployed=false`, ยังไม่มีURLเปิดเล่น รายงานแยกไฟล์ใช้จริง/รอeventอยู่ที่ `art/source/n54/integration/scene1-code-ack-20261206.json` ตอนรับคำสั่ง fetchยังไม่พบ2commitนี้บนorigin (AUTOยังadb9f2e) จึงแยกการยืนยันจากเจ้าของกับการตรวจremoteอย่างชัดเจน

| ส่วน | ทำแล้ว | ยังเหลือ |
|---|---|---|
| ฮีโร่หลัก 5 คลาส | ชุดปัจจุบัน35ไฟล์ รวมเดินแบบที่เจ้าของผ่าน | ยืนยันการโหลด/พฤติกรรมจริงในเกม |
| Warrior/Mage ตำนาน | ภาพ20/20ผ่าน; Claudeรายงานใช้ครบและเล่นฉาก1ผ่านทั้ง2คลาส | ตรวจเมื่อCodecommitเผยแพร่/ทดสอบฉากบอสและdeploy |
| มอนสเตอร์4ตัวตามภาพ | ภาพ20/20ผ่าน; Claudeรายงานใช้ครบในฉาก1 | ทดสอบฉากบอส/จังหวะใหม่และdeploy |
| มังกรA/ลานเมืองพังA | เจ้าของเปิดภาคBและยืนยัน384ภาพเดียวแล้ว เริ่มX1มังกร40เฟรม/W1พื้น+decals/W2propsตามclaim3743ba07 | ผลิต+ตรวจ40เฟรมและฉาก4พื้น/15ชิ้นขอบ; รอตัวแปลง384ที่Codeรายงานเผยแพร่ก่อนHeadผ่านpipelineจริง |
| Storytelling | โครงเรื่องตามprompt61 | ภาพเล่าเรื่อง คัตซีน เอฟเฟกต์ท่าใหญ่/สลายเป็นแสง และลำดับเกมที่เล่นได้จริง |
| สกิลตำนานทุกสกิล | ภาพ18/18 รวม49แผ่น/196เฟสผ่านHead; Claudeรายงานฉาก1ใช้41/49แล้ว | อีก8แผ่นรอจังหวะเกม ไม่ต้องวาดใหม่; ยังไม่เท่ากับครบทุกฉากหรือdeploy |

โครงเรื่องเดิม: โลกถูกมังกรทำลาย → เล่นฮีโร่ตำนานระดับสูงสุดฝ่าฝูงมอน → สู้มังกรอย่างสูสี → เหตุการณ์สำคัญตามบท/สลายเป็นแสง → กลับมาเริ่มชีวิตใหม่ที่Lv1 โจทย์ล่าสุดไม่ได้เปลี่ยนบทจบหรือเพิ่มบทพูด

เจ้าของยืนยันเพิ่มเติม: ทุกสกิลตำนาน/สกิลในฉากนี้ต้องอลังการ มอนทั่วไปเคลียร์ได้ไม่ยากเกินไป และบอสต้องสู้สูสี แนวทางภาพและเกณฑ์ทดสอบอยู่ใน `art/source/n54/legend-skills/brief.md` กับ `plan.json` ตัวเลขพลัง/เลือด/คูลดาวน์ต้องให้ฝั่งโค้ดปรับจากการเล่นจริง

แผ่นที่ยังไม่มีevent: magicbolt_charge,fireball_charge,swordwave_charge,warcry_aura,manashield_loop,manashield_break,bladeorbit_hit,icelance_trail เก็บภาพเดิมทั้งหมด QAเก่าที่runtime=falseเป็นsnapshotก่อนCode ACK ไม่ใช่สถานะนำเข้าฉาก1ล่าสุด

การนำเข้า/เล่นผ่านฉาก1กับการเผยแพร่ให้เปิดเล่นเป็นคนละสถานะ ยังไม่อ้างว่าดวลบอส/คัตซีน/Storytellingครบทั้งบทหรือบาลานซ์บอสแล้ว TOWN-V5ภาคB/Cยังพักรอเจ้าของผ่านภาคAตามเดิม ไม่ปลดตามN54

อัปเดตผลิตจริง 2026-12-06: รังAผ่านHeadพร้อมนำเข้า11/19ชิ้นแรก (พื้น4+decals2+props5), ดูn54-lair-production-handoff.md/runtime. Newlairยังไม่CodeACK/runtime/deploy. มังกรfirst8sourceกำลังตรวจรอบแก้torso, 384converterยังรอCodepublish. Ownerเพิ่มไฟแฟนตาซีตามreference3966ccd7(ลายเส้น/แสง) ให้W1หลังgroundเสร็จรับ4sheet20phaseแยกจาก40body ตามboss-fire-brief. ชุดส่งต่อCodeรวมอยู่n54-code-package-20261206.md. ผู้ช่วยรวม3เหมือนเดิม; ไม่ทำTownB/C.

อัปเดตล่าสุด2026-12-06: ต้นฉบับมังกรAครบ40/40ใน10ท่าและHeadตรวจnative/rig/actualGIF80framesครบแล้ว ดูn54-boss-full40-handoff.md+n54-boss-runtime.json+all40native. ยังไม่canonical/pipelinePASSเพราะตัวแปลง384ที่Codeรายงานยังไม่publishบนorigin; Headทดสอบครบ10จริงแล้วrejectจึงคงpending ไม่ย่อ/ไม่9tiles/ไม่แก้tools. รัง19และไฟมังกร4sheet20phaseเลือก/COPY/publishedครบก่อนแล้ว. ทุกผู้ช่วยจบproduction คืนslot; ติดตามCodepublish384แล้วHeadconvert+register จากนั้นCodeนำเข้า/ทดสอบ/deploy/ส่งURL. ACKฉาก1แยกจากboss/lair/fireใหม่เสมอ TownB/CยังHOLD.
