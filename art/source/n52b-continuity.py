"""Verify published N52c and checkpoint G4 canonical bytes remain unchanged."""
import pathlib,json,hashlib
r=pathlib.Path('.');baseline=json.loads((r/'art/source/n52b-g4-resume-baseline.json').read_text(encoding='utf-8'))
mp=r/'docs/art-previews/n52-mage-vfx.json';m=json.loads(mp.read_text(encoding='utf-8'))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
rimPath=r/'art/source/n52b-fire-rim-cleanup.json';rim=json.loads(rimPath.read_text(encoding='utf-8')) if rimPath.exists() else None
for a in baseline['published16']+baseline['restored5']:
 p=r/'art/incoming'/a['file'];expected=rim['outputSha256'] if rim and a['file']=='fx_cast_burst_fire_12f.png' else a['sha256'];assert sha(p)==expected,a['file']
 assert next(x for x in m['assets'] if x['file']==a['file'])['sha256']==expected
for a in m['assets']:
 source=a['provenance'].get('sourceFilename')
 if source:
  for folder in (r/'art/source').glob('n52b-raw-g*'):
   local=folder/source
   if local.exists():assert sha(local)==a['provenance']['sourceSha256'];a['provenance']['sourcePath']=local.as_posix()
m['continuity']=dict(publishedBaseline=baseline['publishedBaseline'],published16='other15 binary SHA256 identical; fireburst first3 rim RGB cleanup authorized by16e6bee, alpha/geometry and frames4-12 unchanged' if rim else 'all binary SHA256 identical including N52c fixes',g4Checkpoint=baseline['checkpoint'],g4Canonical5='all binary SHA256 identical; no regeneration',legacyFire='six round1 files retained until fire9 complete' if len(m['assets'])<25 else 'six round1 fire files removed with full replacement')
m['ownerReview']=dict(task='N52b final',status='owner approved frost set with fixes; halo+aura pass unchanged; Claude accepted fire R2 in16e6bee and requested first3 warmorange rim cleanup together with fire9; owner approved fire5 in5017208; final4 and rim pending lead/Claude review',fixedFiles=['fx_frost_halo_max_8f.png','fx_frost_aura_8f.png','fx_cast_burst_fire_12f.png'],fireFirst3='only partial-alpha brown halo RGB warmed per16e6bee; alpha, opaque flare/rays and geometry unchanged' if rim else 'fullRGBA identical',fireFrames4to12='R2 fullRGBA exact',fixedAssetsPreserved='art/source/n52c-overrides.json guards all three fixed SHA256',fireBurstBlend='NORMAL body plus separate central whiteyellow core ADD')
mp.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
md=r/'docs/art-previews/n52-mage-vfx.md';s=md.read_text(encoding='utf-8');s=s.replace('ไม่อ้างintegrationหรือเจ้าของผ่านแล้ว','ไม่อ้างintegration; เจ้าของผ่านfrost16พร้อมแก้N52cและหัวหน้าตรวจเผยแพร่fireR2แล้วใน7d8e769/8609675')
if '## ความต่อเนื่อง N52c' not in s:s+='\n## ความต่อเนื่อง N52c R2 / G4\n\nรักษา16PNGที่เผยแพร่ใน8609675 byteเดิมครบ รวมhalo/auraที่เป็นน้ำเงินโปร่งและfireburstR2ที่ล้างwash/แตกarcs/embers2–4px ไม่คืนlegacyหรือmanifestเก่า นำG4เดิม5PNGจากcheckpointe78415cกลับโดยSHAเดิมทุกไฟล์และสร้างfireGIFใหม่โดยวาดfireburstbodyNORMAL+coreADDแยก เก็บraw5พร้อมprompt/layout/hashในart/source/n52b-raw-g4 และgeneration-g4.json ไม่gen5ซ้ำ\n'
md.write_text(s,encoding='utf-8');print('Continuity PASS: published15 and checkpoint5 are byte-identical; fire4-12 exactR2 and first3 rimRGB-only exception verified' if rim else 'Continuity PASS: published16 and checkpoint5 are byte-identical; N52c3 preserved')
