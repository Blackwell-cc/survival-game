"""Final25-art handoff, continuity, legacy-removal and two real-GIF audit."""
from PIL import Image
from pathlib import Path
import json,hashlib,re
r=Path('.');mp=r/'docs/art-previews/n52-mage-vfx.json';m=json.loads(mp.read_text(encoding='utf-8'));text=(r/'art/prompts/57-mage-skill-vfx.md').read_text(encoding='utf-8');part=text.split('## Part A2 —')[1].split('### Previews')[0];expected=set(re.findall(r'`(fx_[a-z0-9_]+\.png)`',part));assert len(expected)==25 and expected=={a['file'] for a in m['assets']}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
replacement=json.loads((r/'art/source/n52b-replacements.json').read_text(encoding='utf-8'));legacy=replacement['frostCastLegacyRemoved']+replacement['fireLegacyRemoved'];assert len(legacy)==28
for a in legacy:assert not (r/'art/incoming'/a['file']).exists()
for a in replacement['unrelatedFxPreserved']:assert sha(r/'art/incoming'/a['file'])==a['sha256']
b=json.loads((r/'art/source/n52b-g4-resume-baseline.json').read_text());rim=json.loads((r/'art/source/n52b-fire-rim-cleanup.json').read_text());fire=Image.open(r/'art/incoming/fx_cast_burst_fire_12f.png').convert('RGBA');old=Image.open(r/rim['sourcePath']).convert('RGBA')
for a in b['published16']+b['restored5']:
 if a['file']=='fx_cast_burst_fire_12f.png':assert sha(r/'art/incoming'/a['file'])==rim['outputSha256'] and a['sha256']==rim['sourceSha256']
 else:assert sha(r/'art/incoming'/a['file'])==a['sha256']
assert fire.crop((576,0,2304,192)).tobytes()==old.crop((576,0,2304,192)).tobytes()
assert fire.getchannel('A').tobytes()==old.getchannel('A').tobytes()
for new,original in zip(fire.crop((0,0,576,192)).getdata(),old.crop((0,0,576,192)).getdata()):
 if original[3]==255:assert new==original
 if new!=original:assert original[3] in (64,128,192) and new[:3]==(252,156,64) and new[3]==original[3]
newfiles=['fx_fire_glow_8f.png','fx_fire_ember_6f.png','fx_fire_ground_8f.png','fx_fire_scorch_1f.png'];raw=[]
g5plan=json.loads((r/'art/source/n52b-generation-g5.json').read_text(encoding='utf-8'))
for a in m['assets']:
 if a['file'] in newfiles:
  s=r/'art/source/n52b-raw-g5'/a['provenance']['sourceFilename'];assert sha(s)==a['provenance']['sourceSha256'];a['provenance']['sourcePath']=s.as_posix();raw.append(dict(file=a['file'],source=s.as_posix(),sourceSha256=sha(s)))
  spec=next(x for x in g5plan['assets'] if x['file']==a['file'])
  if spec.get('discardReason'):a['provenance']['discardedOpaqueDraft']['reason']=spec['discardReason']
gifs=[]
for name,frames in [('frost',96),('fire',112)]:
 p=r/'docs/art-previews'/('n52-mage-vfx-'+name+'.gif');g=Image.open(p);dur=[]
 for k in range(g.n_frames):g.seek(k);dur.append(g.info['duration'])
 assert g.n_frames==frames and g.size==(960,540) and set(dur)=={50} and p.stat().st_size<8*1024*1024
 gifs.append(dict(path=p.as_posix(),frames=g.n_frames,uniformMs=50,bytes=p.stat().st_size,sha256=sha(p)))
m.update(complete=True,frostCastComplete=True,fireComplete=True,generatedFiles=25)
m['preview']['status']='25/25 complete art handoff; owner approved frost and fire5 in queue5017208; final4/rim pending lead and Claude review'
m['validation']['final']=dict(tableFiles=25,old28IncomingRemoved=True,unrelatedFx7HashesPreserved=True,published15AndG4Five='binary SHA256 identical',fireBurstFrames4to12='R2 fullRGBA identical',fireBurstFirst3='only brown partial-alpha rim RGB warmed per16e6bee, alpha/opaque flare/ray pixels and geometry unchanged',gifs=gifs)
mp.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
report=dict(task='N52b final25',assets=25,frostCast=16,fire=9,rgbaPixels=sum(a['size'][0]*a['size'][1] for a in m['assets']),sourceRawG5=raw,rimCleanup=rim,unchanged=dict(published15=True,G4Five=True,fireFrames4to12=True,fireAlphaAndOpaqueFlare=True),legacy28Removed=legacy,unrelatedFx7Preserved=replacement['unrelatedFxPreserved'],gifs=gifs,blends='frost light ADD; fireburst NORMAL body plus separate centralcore ADD; fire solid NORMAL; glow/ember ADD',provenance='all bodies drawn by built-in image_gen in complete matching sheets; normalization only; ground matte corrected by built-in image_gen edit; raw/prompt/layout/sourcehash/componentmapping in art/source/n52b* and n52c*',status='complete art handoff; owner approved frost/fire5, final4 need Claude review per5017208; awaiting lead QA, no runtime integration claim')
(r/'docs/art-previews/n52-mage-vfx-final-qa.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
md=r/'docs/art-previews/n52-mage-vfx.md';s=md.read_text(encoding='utf-8');s=s.replace('ยังไม่อ้างfire9ครบจนส่งครบ25','fire9ครบแล้ว รวม25PNGตามตารางA2')
if '## Final25' not in s:s+='''

## Final25 — G5 และขอบแสงสามเฟรมแรก

ส่งครบ25PNG: frost/cast16 + fire9. G5เพิ่มglow8/ember6/ground8/scorch1ด้วยbuilt-in image_gen แผ่นเดียวครบเฟรมทุกชนิด พื้นไฟมีmatteขาวในร่างแรกจึงให้image_genแก้โปร่งใสก่อนnormalize ไม่ลบwhiteด้วยcode Groundฐานกลาง64,64 / scorchเป็นburntgrass / glowcore192 body128 edge64ตามalpha ไม่ใช่discทึบ

ขอบfireburstเฟรม1–3ทำตามClaude16e6bee: เปลี่ยนเฉพาะbrownpartialalphaRGBเป็นส้มอุ่น ไม่เปลี่ยนalpha/geometry/opaqueflare-rays Frames4–12คงR2ทุกpixel อีก15PNGและG4เดิม5SHAไม่เปลี่ยน รวมทั้งhalo+auraที่ผ่านแล้ว

![G5 nativeทุกเฟรม dark/grassตามblendจริง](n52-mage-vfx-fire-g5-proof.png)

![ขอบแสงก่อนหลังสามเฟรมแรกบนdark/grassNORMAL](n52-mage-vfx-fire-rim-proof.png)

FinalGIFไฟแสดงcharge→NORMALburst+separatecoreADD→volley1/3/5→normal14f/Max16f dome-pillar-ring→ถ่านไฟหลายสิบ→พื้นไฟ/รอยไหม้→ควันลอยจาง ใช้textureจริงครบทุกชิ้นและactualMage/slimeตามcontractเดิม

ลบlegacyincoming28ไฟล์แล้ว: frost/cast22+fire6 ตามwhitelist เก็บรายชื่อ/hashในsource ไม่แตะFXslime/king7ที่ตรวจSHAเดิมครบ FullCOPY25/25, RGBA/hash/alpha/64RGB/margin2/frameuniqueและGIF2ชุดuniform50msผ่าน รายละเอียดผลตรวจในn52-mage-vfx-final-qa.json

N52cR2Claudeผ่านแล้วตาม16e6bee; เจ้าของผ่านfire5แรกตาม5017208และคงโทนควัน ชุดสุดท้าย4ไฟล์กับrimcleanupส่งหัวหน้า/Claudeตรวจต่อ ไม่ต้องรอownerapprovalใหม่ตามคิวล่าสุด ไม่อ้างนำเข้าruntime N53คิวพร้อมหลังG5จบแล้ว แต่W1ยังไม่ได้ทำN53ในชุดนี้
'''
md.write_text(s,encoding='utf-8');print(json.dumps(dict(files=25,rgbaPixels=report['rgbaPixels'],legacyRemoved=28,unrelatedPreserved=7,gifs=gifs),indent=2))
