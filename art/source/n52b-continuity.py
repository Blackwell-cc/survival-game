"""Verify published N52c and checkpoint G4 canonical bytes remain unchanged."""
import pathlib,json,hashlib
r=pathlib.Path('.');baseline=json.loads((r/'art/source/n52b-g4-resume-baseline.json').read_text(encoding='utf-8'))
mp=r/'docs/art-previews/n52-mage-vfx.json';m=json.loads(mp.read_text(encoding='utf-8'))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for a in baseline['published16']+baseline['restored5']:
 p=r/'art/incoming'/a['file'];assert sha(p)==a['sha256'],a['file']
 assert next(x for x in m['assets'] if x['file']==a['file'])['sha256']==a['sha256']
for a in m['assets']:
 source=a['provenance'].get('sourceFilename')
 if source:
  for folder in (r/'art/source').glob('n52b-raw-g*'):
   local=folder/source
   if local.exists():assert sha(local)==a['provenance']['sourceSha256'];a['provenance']['sourcePath']=local.as_posix()
m['continuity']=dict(publishedBaseline=baseline['publishedBaseline'],published16='all binary SHA256 identical including N52c fixes',g4Checkpoint=baseline['checkpoint'],g4Canonical5='all binary SHA256 identical; no regeneration',legacyFire='six round1 files retained until fire9 complete' if len(m['assets'])<25 else 'six round1 fire files removed with full replacement')
m['ownerReview']=dict(task='N52c-FIRE-R2',status='owner approved frost set with fixes; halo+aura pass unchanged; lead verified fire R2 and published7d8e769/8609675; no Claude R2 acceptance claimed',fixedFiles=['fx_frost_halo_max_8f.png','fx_frost_aura_8f.png','fx_cast_burst_fire_12f.png'],fireFirst3='fullRGBA identical; review49dd790 authorizes replacement4-6',fixedAssetsPreserved='art/source/n52c-overrides.json guards all three fixed SHA256',fireBurstBlend='NORMAL body plus separate central whiteyellow core ADD')
mp.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
md=r/'docs/art-previews/n52-mage-vfx.md';s=md.read_text(encoding='utf-8');s=s.replace('ไม่อ้างintegrationหรือเจ้าของผ่านแล้ว','ไม่อ้างintegration; เจ้าของผ่านfrost16พร้อมแก้N52cและหัวหน้าตรวจเผยแพร่fireR2แล้วใน7d8e769/8609675')
if '## ความต่อเนื่อง N52c' not in s:s+='\n## ความต่อเนื่อง N52c R2 / G4\n\nรักษา16PNGที่เผยแพร่ใน8609675 byteเดิมครบ รวมhalo/auraที่เป็นน้ำเงินโปร่งและfireburstR2ที่ล้างwash/แตกarcs/embers2–4px ไม่คืนlegacyหรือmanifestเก่า นำG4เดิม5PNGจากcheckpointe78415cกลับโดยSHAเดิมทุกไฟล์และสร้างfireGIFใหม่โดยวาดfireburstbodyNORMAL+coreADDแยก เก็บraw5พร้อมprompt/layout/hashในart/source/n52b-raw-g4 และgeneration-g4.json ไม่gen5ซ้ำ\n'
md.write_text(s,encoding='utf-8');print('Continuity PASS: published16 and checkpoint5 are byte-identical; N52c3 preserved')
