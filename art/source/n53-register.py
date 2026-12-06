"""Collect delivered N53 manifests; preserve unrelated selections."""
from pathlib import Path
import json,hashlib
ROOT=Path(__file__).resolve().parents[2];P=ROOT/'docs/art-previews';assets=[];previews={}
for path in sorted(P.glob('n53-*-manifest.json')):
 m=json.loads(path.read_text(encoding='utf-8'));assets.extend(m['assets']);previews[m['skill']]=m.get('preview',{})
plan=json.loads((ROOT/'art/source/n53-generation-inputs.json').read_text(encoding='utf-8'))
order={a['file']:i for i,a in enumerate(plan['assets'])};assets.sort(key=lambda a:order[a['file']])
previews={key:previews[key] for key in dict.fromkeys(a['skill'] for a in plan['assets']) if key in previews}
assert len({a['file'] for a in assets})==len(assets)
for a in assets:assert hashlib.sha256((ROOT/a['path']).read_bytes()).hexdigest()==a['sha256'],a['file']
manifest=dict(task='N53',expected=27,generated=len(assets),complete=len(assets)==27,totalFrames=sum(a['frameCount'] for a in assets),assets=assets,preview=previews,prompt='art/prompts/57-mage-skill-vfx.md PartB',status='Created and checked under approved A2 style; awaiting Claude integration, no new owner approval claimed')
(P/'n53-mage-vfx.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
path=ROOT/'art/asset-selection.json';selection=json.loads(path.read_text(encoding='utf-8'))
group=next((g for g in selection['groups'] if g['id']=='N53'),None)
if group is None:
 group=dict(id='N53',phase=2,preview='docs/art-previews/n53-bolt.png',animation='docs/art-previews/n53-bolt.gif',notes='docs/art-previews/n53-mage-vfx.md',manifest='docs/art-previews/n53-mage-vfx.json',mode='native-sheet',prompt='art/prompts/57-mage-skill-vfx.md');selection['groups'].append(group)
group['title']=f"เอฟเฟกต์ Mage ส่วนที่เหลือ N53 — {len(assets)}/27 ไฟล์"
group['pr']=16
group['files']=[a['file'] for a in assets]
group['defaultUsage']=dict(status='ready-to-integrate',description='ผลิตและตรวจภาพ/กริดตามสไตล์ A2 ที่เจ้าของผ่านแล้ว ส่งทีละสกิล ยังไม่อ้างเข้า runtime',notes='27 native sheets /251 frames target per prompt276dd5b. Legacy-name map in art/source/n53-generation-inputs.json; no old alias duplicates. Native 64RGB maximum, alpha0/64/128/192/255. Each skill has grass Lv1/Lv3/Max GIF plus dark/grass all-frame native proof and real HERO5 192px rig. Source image_gen sheets and cleanup recipes retained. Reviewer acceptance is recorded per file in usageOverrides and prompt57; this registration operation does not grant approval or claim runtime integration.')
path.write_text(json.dumps(selection,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(dict(generated=len(assets),expected=27,frames=manifest['totalFrames'])))
