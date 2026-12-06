# ส่งต่อ Claude Code — Warrior power และรูปแบบสกิลใหม่

## คำสั่งล่าสุดจากเจ้าของ

เจ้าของลองเล่นแล้วชมMageและรูปลักษณ์Warriorว่าดีขึ้น แต่Warriorยังpower/พื้นที่โจมตีไม่พอ มอนเข้าถึงจนเสียเลือด. ขอWhirlหมุนกว้างและเร็วขึ้นมาก, skyBladesดาบตกเอฟเฟกต์และimpactมากขึ้น, เปลี่ยนWarriorทุกสกิลจากริ้วแหลมคมเป็นเส้นพลังหนาโค้งมน/แกนสว่าง/แสงนุ่มตามref956ca0ba. คงMage ตัวละคร อาวุธgreatswordไม่มีโล่ และrig/สเกลที่ผ่านแล้ว. Scopeชุดตำนานบทนำ/MaxตามN54 ไม่เปลี่ยนLv1ทุกคลาสโดยอัตโนมัติ.

อาร์ตครบ9static512mastersแยกWhirl3/Sky3/Flow3ตาม`art/source/n54/warrior-soft-v3/brief.md`; ใช้continuousmotion ไม่สลับ4ภาพเป็นการหมุน. แสงwhite-pink/magenta-violetlocalizedsoftglow ไม่copyตัวละครแมว/hexagram/อักษร/UIในเรฟ. Newmasterต้องใช้adapterแยกจากold49sheetformats: input1024exact×2→native512. ห้ามเอาไฟล์incoming1024ไปวาดแทนnative512. จุดorigin/rim/tip/contactจริงและSHAทุกชิ้นอยู่ [runtime](n54-warrior-v3-runtime.json); [selection](n54-warrior-v3-selection.json) ใช้กับart:registry และ [HeadQA](n54-warrior-v3-head-qa.json) ตรวจCOPY9/fullRGBA9,437,184bytes. ไฟล์เดิม845ทุกภาพรวมold49/body/Mageไม่เปลี่ยนbytes.

เก็บoldWarrior22sheetและประวัติ19used/3deferredไว้ใน `art/source/n54/warrior-soft-v3/superseded-warrior-selection.json`; ทะเบียนที่เลือกปัจจุบันเหลือMage27จากกลุ่มเดิมและเพิ่มWarrior9mastersใหม่ ไม่เลือกสองสไตล์พร้อมกัน. เกมเดิมยังอาจใช้oldWarriorจนCodeทำatomicadapter; การเก็บประวัติและนำอาร์ตเก่าออกจากapprovedselectionไม่ได้อ้างว่าเกมเปลี่ยนแล้ว. อย่าลบsourceเก่าหรือเอาscene1ACKมาใส่9ใหม่.

ดูภาพทั้ง9profilesใน `n54-warrior-v3-skills-page01.png` ถึง `page03.png` (แต่ละviewFHDไม่ย่อhero), วงหมุน [60fps](n54-warrior-v3-whirl-60fps.mp4)/[GIF](n54-warrior-v3-whirl.gif) และดาบตก [60fps](n54-warrior-v3-sky-60fps.mp4)/[GIF](n54-warrior-v3-sky.gif). เป็นartmotionstudy ไม่ใช่runtimecapture/ผลHP. ดูsource bindings/decoded timelineใน `n54-warrior-v3-motion-proof.json`. SourceONEswordใช้กับจำนวนliveentitiesจริงที่Codeกำหนด ไม่อ่านจำนวนดาบในตัวอย่างเป็นค่าบังคับ.

## Power ต้องเปลี่ยนใน simulation จริง

- อ่านค่าจากbuildที่เจ้าของเล่นจริงก่อน: actualLegendflag, radius/damage/tickinterval/targetquery/knockbackหรือstaggerที่มีอยู่, duration/uptime, hitpositionและcollider. PublicAUTOยังไม่ใช่หลักฐานค่าปัจจุบันในprivatebuild จึงไม่เดาว่าเพียงปรับภาพแล้วแก้ได้.
- Whirl: เพิ่มrealcoverageและพลังให้มอนธรรมดาที่เข้าประชิดถูกกวาด/หยุด/ตายได้ทันก่อนchipdamageซ้ำตามปัญหาที่เจ้าของพบ. Artproposalradius280world/continuous5rps(เพิ่มเทียบbaselineจริงเมื่อทราบ) ไม่ใช่ค่าที่นำเข้าสำเร็จ. Collider/AoEqueryและdamageticksต้องตรงbrightdestructiverimที่วัดจากasset ไม่glowbbox. ไม่ผูกdamageกับ60/120renderFPSหรือจำนวนริ้ว/เฟรมภาพ.
- SkyBlades: warningตรงtargetจริงก่อนfall; bladeleadingtipถึงworldgroundก่อนhit; ใช้actualspawnedbladeentities/count/staggerที่Codeออกแบบและรายงาน. Hit/explosionจริงกว้างและแรงตามLegendpower พร้อมimpact/pressure/scorchที่ค้างและfade. ไม่เพิ่มแค่จำนวนดาบในภาพโดยsimulationยังโดนจุดเดิมเล็กๆ.
- มอนธรรมดาต้องเคลียร์สบายขึ้นชัดเจน ขณะที่bossยังสูสี/fairตามownerก่อนหน้าและคงstory-script. ใช้offensivecoverage/realpowerให้เหมาะสม ไม่แทนคำขอด้วยblanketinvulnerability. แยกscriptedstoryeventจากHPที่หายเพราะbugหรือcoverageไม่ถึง.

## Visual / motion adapter ทั้ง9

| Skill | New visual components / binding |
|---|---|
| broadSlash | roundedcrescentผูกactualgrip/weaponaxis และcontactpopที่worldhit |
| whirlSlash | open-centerrotorหมุนต่อเนื่อง5rps proposal, centerตามactualcasterground; realradius/coverageตรงภาพ |
| shieldBash | pressure+roundedcontactจากactualguard/strikepose ไม่มีphysicalshieldใหม่ |
| swordWave | +Xwaveเริ่มจากactualemitter แล้วตามactualprojectile; leadingfeatureถึงactualtarget |
| warCry | broadpressurepulse / aura followactualbufflife ไม่ใช้pulseภาพเป็นdamageถ้าไม่มีevent |
| charge | trail samplesactualmovingbodyworldpath, ใช้approvedbodymotion ไม่rotateactor/no fixedblinklink |
| groundSlam | actualweapon/groundevent→roundederuption+pressure→worldlockedscorchfade |
| bladeOrbit | ONEskySwordmasterใช้กับactualorbitentities/phase/count; contactเฉพาะrealhit |
| skyBlades | hollowgroundtell→ONEswordmasterfall+Y→broadimpact/pressure→scorchfade ที่actualevent |

Referenceนอกruntime: `art/source/n54/warrior-soft-v3/motion-reference.mjs` +`check-motion.mjs`. Profilesครอบ9จริง; Whirlใช้analyticphaseintegralของsmoothacceleration ไม่ขึ้นกับdt. Skytell/fall/hitเรียงเหตุการณ์, captureContactcopyworldpointครั้งเดียว, eventidduplicateguardและmarkcleanup. Defaultsเป็นartstudyเท่านั้น Codeรับactualsimulationevents/liveentityduration. KeepLINEARเฉพาะFX/continuous8bitalpha ไม่5levels/threshold128/ไม่blurbodyหรือUI. Centerต้องอ่านhero127pxชัด; หลีกเลี่ยงconstantwhitewash/flash/shake. ใช้existing`fx_legend_ground_scorch_fracture.png` ไม่ต้องgenรอยใหม่.

## สิ่งที่ต้องตรวจและส่งกลับ

ทดสอบWarriorLegendกับordinarypacksแบบseed/loadoutเดิมก่อน/หลัง ทั้งยืน/เดิน/สองfacing: actualradius/damage/tickinterval/killtime/damageTaken/HPendและปัญหามอนเข้าประชิด ต้องเห็นการปรับพลังจริง ไม่ใช้artproofเป็นผลHP. ทดสอบskywarning/actualtip/contact/actualAoE, repeatedcasts, pause, enemydespawn, cleanup/FPS และbossfightที่ยังมีความสูสี. ตัวเลขtuningเป็นCodeownedให้รายงานตามที่ปรับจริง.

ส่งimmutableCodecommit +ไฟล์assetที่ใช้จริง/ที่ยังpending +actualplayclipหรือผลทดสอบ +playURLเมื่อdeploy. `CodeACK=false/runtimeIntegrated=false/deployed=false`สำหรับrevisionนี้จนมีหลักฐานใหม่. Existingscene1ACKee8652b/fd86f11ไม่ยืนยันWarriorv3. การลงrequestนี้บนGitHubไม่ใช่หลักฐานว่าCodeได้รับหรือเกมเปลี่ยนแล้ว. ไม่resumeGUIหลังEscape/ไม่แก้D:/GAME ONLINEในฝั่งภาพ. Boss384pending/TOWNBCHOLDแยกเรื่อง ไม่ต้องรอสิ่งเหล่านั้นเพื่อปรับWarriorตามคำสั่งนี้.
