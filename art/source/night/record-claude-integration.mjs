// Read-only evidence check; updates art records only, never runtime code/assets.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const file='art/asset-selection.json',c=JSON.parse(fs.readFileSync(file,'utf8'));
const hub=fs.readFileSync('src/scenes/HubScene.ts','utf8');
const ground=fs.readFileSync('src/render/groundTiles.ts','utf8');
const title=fs.readFileSync('src/scenes/TitleScene.ts','utf8');
const status=fs.readFileSync('coord/claude-status.md','utf8');
const evidence={N1a:hub,N1c:hub,N5:ground,N7:title};
for(const [id,code]of Object.entries(evidence)){
 const group=c.groups.find(g=>g.id===id);if(!group)continue;
 for(const name of group.files){const stem=name.slice(0,-4);if(!code.includes(stem)||!fs.existsSync('public/assets/'+name))continue;
  group.usageOverrides??={};group.usageOverrides[name]={status:'integrated-code-referenced',description:'Claude รายงานใน coord/claude-status.md และตรวจพบ runtime PNG กับการอ้างอิงใน '+(id==='N5'?'src/render/groundTiles.ts':id==='N7'?'src/scenes/TitleScene.ts':'src/scenes/HubScene.ts')+' จาก auto/v0.2.0 d51a5a4; Codex ยังไม่อ้างว่าทดลองเล่นเอง'};
 }
}
assert(status.includes('ใส่ในเกมแล้ว'));
fs.writeFileSync(file,JSON.stringify(c,null,2)+'\n');
console.log('Recorded only loaded/referenced files reported by Claude; no art selection changed.');
