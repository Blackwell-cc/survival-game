# ไฟมังกร — ชุดพร้อมให้ Claude Code ใช้ตามเรฟเจ้าของ

เลือกครบ4native sheets/20authored phases: charge4cell128, breath6cell256, impact4cell192, embers6cell128. ชื่อไฟล์ `boss_lair_dragon_fire_*` อยู่incomingและทะเบียนกลุ่มN54-BOSS-FIRE. ใช้ตาม [runtime](n54-boss-fire-runtime.json) พร้อมactual per-frame attachment/leading feature, origin, drawScaleและtimeline. รูปทรงและแสงยึดowner3966ccd7เฉพาะเส้น/แสง: แกนชมพูขาว ม่วงชมพูเรืองนุ่ม ไม่คัดลอกตัวละครหรือวงสัญลักษณ์จากเรฟ.

Headเปิด20native phasesบนdark/lair, actualdecoded44framesของGIF2ชุด, FHD2facing และ [ภาพผูกปากท่าปล่อยจริง](n54-boss-fire-production-socket.png) แล้ว. COPY4PNG+RGBAexact704,512nativepixels/2,818,048bytes/≤64RGBต่อsheet/margins2ผ่าน. คงsoftalphaต่อเนื่อง117–254ค่าต่อเฟรม ไม่บีบ5ระดับหรือthreshold128จนglowหาย. [Head QA](n54-boss-fire-head-qa.json) แยกจากproducer QA/source historyตามจริง. ใช้LINEARเฉพาะFX ไม่blurตัวละคร/UIทั้งเกม.

Runtimeผูกbodyท่าbreath_charge3ที่ผลิตจริงแล้ว: ground[192,352]/draw1/384, ปากupper[280,121], nearLower[183,194], farLower[342,200]. ตัวอย่างทิศfarLower forward[358,205]/107.354°ตาม0upCW. Sourceและrigผ่านHeadแล้วแต่body384ยังรอCodepublishตัวแปลง จึงไม่อ้างว่าbodyนั้นเป็นcanonicalที่ผ่านnpmหรือเข้าเกมแล้ว. มังกรstudyในGIFเดิมติดlabelชัดและไม่ใช้socketstudyเป็นfinalproductionrig. จุดของท่าอื่นต้องอ่านจากrigรายframe ไม่ใช้release3ตลอดทุกท่า.

ไฟsourceวางไปทาง+X. สำหรับbeamให้ใช้measured mouthAttachment/leadingHotPointของphaseนั้นเป็น2จุดตั้งต้น ผูกกับworldmouthและCode-ownedendpointด้วยuniformsimilarityเฉพาะFX. ไม่ใช้glowbboxเป็นdamageหรือเอาdraw0.5ของheroมาคูณFX. Headproofใหม่ผูกactualmouthและtip residual<1e-7screenpxและเป้าหมายบนheroalpha255; ระยะ140worldในproofเป็นการจัดภาพ ไม่ใช่กำหนดระยะดาเมจใหม่. Mirrorpoint/angleครั้งเดียวไม่doubleflip.

Chargeเป็นone-shot4×160ms(640ms), streamloop6×120msเฉพาะattackยังalive, contactone-shot4×100ms(400ms), embers6×120ms(720ms)เป็นarttimingproposals. Codeเปลี่ยนclockให้ตรงactualcombatได้โดยคงความต่อเนื่อง. สร้างcontactครั้งเดียวที่worldhit/spawnpointแล้วค่อยดับ ไม่ตามbody/ปลายไฟเฟรมหลังและไม่เกิดdamageทุกFXframe. bodybreathrelease3เป็นartproposal; Code owns authoritative state/hit/lifetime/cooldown/target/collision/AI.

เลือกใช้พร้อมส่งต่อแล้วตามคำสั่งเจ้าของ ไม่เพิ่มownerapprovalgate. Newfireยัง CodeACK=false/runtimeIntegrated=false/deployed=false; ขอCodecommit+ผลเล่นจริงทั้งสองทิศ/FPS/cleanup/URLหลังdeployก่อนเปลี่ยนสถานะ. โค้ดฉาก1ที่เคยACKlegend20/minion20/skills41ไม่ยืนยันไฟมังกรใหม่นี้.
