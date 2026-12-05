// Night-only registration helper, leaving the shared tools untouched.
import fs from 'node:fs';
import cp from 'node:child_process';
import assert from 'node:assert/strict';
const profiles={
 N1a:{title:'หมู่บ้าน: ตึก ร้าน บอร์ดและน้ำพุ',phase:2,stem:'n1a-hub-buildings',mode:'exact-grid',prompt:'art/prompts/10-hub-village.md'},
 N5:{title:'พื้นแมปต่อกันได้และลวดลายโรย',phase:1,stem:'n5-ground-tiles',mode:'exact-grid',prompt:'art/prompts/14-ground-tiles.md'},
 N2:{title:'แผนที่โลก',phase:2,stem:'n2-world-map',mode:'exact-grid',prompt:'art/prompts/11-world-map.md'},
 N7:{title:'พื้นหลังหน้าแรกยามรุ่งอรุณ',phase:1,stem:'n7-title-background',mode:'exact-grid',prompt:'art/prompts/16-title-background.md'},
 N1c:{title:'NPC หมู่บ้าน 8 ตัว',phase:2,stem:'n1c-hub-npcs',mode:'native-sheet',prompt:'art/prompts/10-hub-village.md'},
 N3:{title:'มอนป่าเห็ดและบอสราชินีเห็ด',phase:2,stem:'n3-mushroom-monsters',preview:'n3-mushroom-forest-monsters',mode:'native-sheet',prompt:'art/prompts/12-mushroom-forest-monsters.md'},
 N4:{title:'ของประกอบฉากป่าเห็ด',phase:2,stem:'n4-mushroom-props',mode:'exact-grid',prompt:'art/prompts/13-mushroom-forest-props.md'},
 N1b:{title:'รั้วเมืองและของตกแต่งหมู่บ้าน',phase:2,stem:'n1b-hub-props',mode:'exact-grid',prompt:'art/prompts/10-hub-village.md'},
 N6:{title:'ท่าโจมตีและโดนตี Warrior Mage',phase:1,stem:'n6-hero-actions',preview:'n6-hero-action-frames',mode:'native-sheet',prompt:'art/prompts/15-hero-action-frames.md'},
 N8:{title:'แผนที่โซนทุ่งหญ้า หมุดและสัญลักษณ์ด่าน',phase:2,stem:'n8-zone-meadow',mode:'exact-grid',prompt:'art/prompts/17-zone-map-meadow.md'},
 N9:{title:'ชิ้นส่วน UI กระเป๋า ไอเทมและหีบรางวัล',phase:2,stem:'n9-item-ui',mode:'exact-grid',prompt:'art/prompts/18-item-ui.md'},
 N10:{title:'โจร หัวหน้าโจรและเกวียนคุ้มกัน',phase:2,stem:'n10-bandits-caravan',mode:'exact-grid',prompt:'art/prompts/19-zone1-bandits-caravan.md'},
 N11:{title:'ของชุดเซต ของแรร์และวัตถุดิบโซน1',phase:2,stem:'n11-set-gear-icons',mode:'exact-grid',prompt:'art/prompts/20-set-gear-icons.md'},
 N12:{title:'ไอคอนสกิลเลเวล8และ10',phase:1,stem:'n12-skill-icons',mode:'painted-skill-icon',prompt:'art/prompts/21-skill-icons-lv8-10.md'},
 N13:{title:'แผนที่โซนป่าเห็ดและสัญลักษณ์ด่านใหม่',phase:2,stem:'n13-zone-mushroom',mode:'exact-grid',prompt:'art/prompts/22-zone-map-mushroom.md'},
 N14:{title:'รูปหน้า NPC หมู่บ้านสำหรับกล่องคุย',phase:2,stem:'n14-npc-portraits',mode:'exact-grid',prompt:'art/prompts/23-npc-portraits.md'},
 N15:{title:'บอสหมาป่าจ่าฝูง ท่าวิ่งและหอน',phase:2,stem:'n15-wolf-alpha',mode:'native-sheet',prompt:'art/prompts/24-boss-wolf-alpha.md'},
 N16:{title:'วัตถุดิบป่าเห็ด หมวกเห็ด ปีกค้างคาว สปอร์ราชินี',phase:2,stem:'n16-forest-materials',mode:'exact-grid',prompt:'art/prompts/25-forest-materials.md'},
};
const config=JSON.parse(fs.readFileSync('art/asset-selection.json','utf8'));
const revision=cp.execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
for(const id of process.argv.slice(2)){
 const p=profiles[id];assert(p,'known task '+id);const manifest='docs/art-previews/'+p.stem+'.json';
 const data=JSON.parse(fs.readFileSync(manifest,'utf8'));assert(data.assets.length>0);
 const prior=config.groups.find(g=>g.id===id);
 const group={id,title:p.title,phase:p.phase,pr:16,preview:'docs/art-previews/'+(p.preview??p.stem)+'.png',notes:'docs/art-previews/'+p.stem+'.md',manifest,mode:p.mode,prompt:p.prompt,defaultUsage:{status:'ready-to-integrate',description:'คืน 2026-12-05: เลือกเวอร์ชันเดียวตามสิทธิ์เจ้าของ ส่งใน codex/night-art ให้ Claude นำเข้า auto/v0.2.0 ยังไม่อ้างว่าเข้าเกมแล้ว'},initialDeliveryCommit:revision,files:data.assets.map(a=>a.file)};
 if(prior?.usageOverrides)group.usageOverrides=prior.usageOverrides;
 const animation='docs/art-previews/'+(p.preview??p.stem)+'.gif';if(fs.existsSync(animation))group.animation=animation;
 const i=config.groups.findIndex(g=>g.id===id);if(i<0)config.groups.push(group);else config.groups[i]=group;
}
if(!config.notes.some(n=>n.startsWith('งานกลางคืน 2026-12-05:')))config.notes.push('งานกลางคืน 2026-12-05: ชุด N* ส่งเฉพาะ codex/night-art ประสาน auto/v0.2.0 ไม่ push main; PR16 เป็น draft อ้างอิงตรวจตอนเช้าเท่านั้น เจ้าของอนุญาตเลือกเวอร์ชันดีที่สุดเองคืนนี้');
fs.writeFileSync('art/asset-selection.json',JSON.stringify(config,null,2)+'\n');
console.log('Registered '+process.argv.slice(2).join(', ')+' at '+revision.slice(0,7));
