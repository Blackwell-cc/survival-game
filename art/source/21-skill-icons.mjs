#!/usr/bin/env node
// N12: inspect original built-in image_gen sources; create painted-icon review and handoff.
// Does not change the raw images, selected X2 images, or public/assets/.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const codecSource=fs.readFileSync('tools/pixelate.mjs','utf8').replace(/main\(\); \/\/ last[^\n]*/,'export {readPng,writePng,smoothIcon,quantize};');
const {readPng,writePng,smoothIcon,quantize}=await import('data:text/javascript;base64,'+Buffer.from(codecSource).toString('base64'));
const x8=fs.readFileSync('art/source/08-gear-icons.mjs','utf8'),gs=x8.indexOf('const glyphs='),ge=x8.indexOf('\nconst preview=',gs);
const drawingSource=x8.slice(0,x8.indexOf('const items=['))+x8.slice(gs,ge)+'\nexport {Pixels,glyphs};';
const {Pixels,glyphs}=await import('data:text/javascript;base64,'+Buffer.from(drawingSource).toString('base64'));
const oldWarrior=[['broad_slash','BROAD SLASH'],['whirl_slash','WHIRL SLASH'],['shield_bash','SHIELD BASH'],['war_cry','WAR CRY'],['sword_wave','SWORD WAVE'],['charge','CHARGE'],['ground_slam','GROUND SLAM']];
const oldMage=[['magic_bolt','MAGIC BOLT'],['fireball','FIREBALL'],['frost_ring','FROST RING'],['chain_lightning','CHAIN LIGHT'],['meteor','METEOR'],['mana_shield','MANA SHIELD'],['blink','BLINK']];
const newSpecs=[['blade_orbit','BLADE ORBIT','Warrior'],['sky_blades','SKY BLADES','Warrior'],['ice_lance','ICE LANCE','Mage'],['thunder_storm','THUNDER STORM','Mage']];
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
function countColors(p){const s=new Set();for(let i=0;i<p.rgba.length;i+=4)if(p.rgba[i+3])s.add((p.rgba[i]<<16)|(p.rgba[i+1]<<8)|p.rgba[i+2]);return s.size;}
function review32(p){const out=smoothIcon(p,32);for(let i=0;i<out.rgba.length;i+=4){if(out.rgba[i+3]<128)out.rgba.set([0,0,0,0],i);else out.rgba[i+3]=255;}quantize(out.rgba,12);assert(countColors(out)<=12);return out;}
function alphaAudit(p){let l=p.width,t=p.height,r=-1,b=-1,interiorBelow240=0,minAlpha=255,maxAlpha=0;for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){const a=p.rgba[(y*p.width+x)*4+3];if(a>=128){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);}if(x>=6&&y>=6&&x<p.width-6&&y<p.height-6){minAlpha=Math.min(minAlpha,a);maxAlpha=Math.max(maxAlpha,a);if(a<240)interiorBelow240++;}}const corners=[[0,0],[p.width-1,0],[0,p.height-1],[p.width-1,p.height-1]].map(([x,y])=>p.rgba[(y*p.width+x)*4+3]);assert(corners.every(a=>a===0),'outside corners must be transparent');assert.equal(interiorBelow240,0,'painted interior must contain no transparent holes');return {frameBounds:[l,t,r,b],cornerAlpha:corners,interiorAlphaRange:[minAlpha,maxAlpha],interiorBelow240};}
fs.mkdirSync('art/.scratch/n12/review',{recursive:true});
const assets=[],newMap=new Map();
for(const [id,label,group]of newSpecs){
 const file=`icon_skill_${id}.png`,path=`art/incoming/${file}`,raw=readPng(path);assert.equal(raw.width,raw.height);const runtime=smoothIcon(raw,96),review=review32(raw),audit=alphaAudit(runtime);
 const pipeline=readPng(`art/.scratch/n12/processed/${file}`);assert.equal(pipeline.width,96);assert.equal(pipeline.height,96);assert.deepEqual(runtime.rgba,pipeline.rgba,'review uses the exact tested smooth pipeline');
 writePng(`art/.scratch/n12/review/${file}`,32,32,review.rgba);newMap.set(id,{id,label,group,runtime,raw,review,new:true});
 assets.push({file,group,grid:[96,96],sourceSize:[raw.width,raw.height],output:[96,96],mode:'painted-skill-icon',colors:countColors(raw),runtimeColors:countColors(runtime),review:{grid:[32,32],colors:countColors(review),purpose:'Readability study only; not the runtime output'},...audit,sha256:hash(path)});
}
const protectedAssets=[];
function old(a,group){const [id,label]=a,path=`public/assets/icon_skill_${id}.png`,runtime=readPng(path);assert.equal(runtime.width,96);assert.equal(runtime.height,96);protectedAssets.push({file:path,sha256:hash(path)});return {id,label,group,runtime,review:review32(runtime),new:false};}
const warrior=[...oldWarrior.map(a=>old(a,'Warrior')),newMap.get('blade_orbit'),newMap.get('sky_blades')];
const mage=[...oldMage.map(a=>old(a,'Mage')),newMap.get('ice_lance'),newMap.get('thunder_storm')];
const preview=new Pixels(1220,740,'#101622');
function text(s,x,y,n=1,c='#e9f4f4'){for(const ch of s){const rows=glyphs[ch];if(rows)for(let j=0;j<7;j++)for(let i=0;i<5;i++)if(rows[j][i]==='1')preview.rect(x+i*n,y+j*n,n,n,c);x+=6*n;}}
function blit(src,dx,dy){for(let y=0;y<src.height;y++)for(let x=0;x<src.width;x++){const i=(y*src.width+x)*4,a=src.rgba[i+3]/255;if(a){const back=preview.get(dx+x,dy+y);preview.put(dx+x,dy+y,[...Array.from({length:3},(_,k)=>Math.round(src.rgba[i+k]*a+back[k]*(1-a))),255]);}}}
text('N12 - NEW SKILLS WITH SELECTED X2',22,17,2);text('60 PX AND 120 PX - NEW ICONS IN LAST TWO COLUMNS',22,43,1,'#b4dbd4');
for(const [items,group,top,c]of [[warrior,'WARRIOR',68,'#ffae8c'],[mage,'MAGE',400,'#dbc7ee']]){
 text(group,22,top,1,c);
 for(let i=0;i<items.length;i++){const a=items[i],x=22+i*132;if(a.new)text('NEW',x+42,top,1,'#e9b64f');blit(smoothIcon(a.runtime,60),x+30,top+20);text(a.label,x+2,top+87,1,a.new?'#e9b64f':'#e9f4f4');blit(smoothIcon(a.runtime,120),x,top+112);blit(a.review,x+44,top+250);}
 text('32 PX - 12 COLORS - READABILITY STUDY ONLY',22,top+295,1,'#a8bdca');
}
writePng('docs/art-previews/n12-skill-icons.png',preview.width,preview.height,preview.rgba);
for(const a of protectedAssets)assert.equal(hash(a.file),a.sha256,'existing runtime icons must remain unchanged');
fs.writeFileSync('docs/art-previews/n12-skill-icons.json',JSON.stringify({date:'2026-12-05',task:'N12',complete:true,method:'Built-in image_gen original painted sources using owned Broad Slash as style/frame reference; smooth 96px runtime pipeline',source:'art/source/21-skill-icons.mjs',prompts:'art/source/n12-skill-prompts.json',previewSizes:[60,120],reviewSize:32,reviewColorLimit:12,referenceAlphaAudit:alphaAudit(readPng('public/assets/icon_skill_broad_slash.png')),protectedExistingRuntimeIcons:protectedAssets,assets},null,2)+'\n');
fs.writeFileSync('docs/art-previews/n12-skill-icons.md','# N12 · ไอคอนสกิลเลเวล 8 และ 10\n\nภาพวาด original 4 ท่า สร้างด้วย built-in image_gen แยกภาพละหนึ่งคำสั่ง โดยใช้ Broad Slash ของโปรเจกต์เป็น style/frame reference เท่านั้น ไม่ใช้ภาพ ฟอนต์ หรือ stock art จากภายนอก\n\n![ภาพใหม่ท้ายแต่ละแถว เทียบ X2 เดิม](n12-skill-icons.png)\n\nแต่ละคลาสมี X2 เดิม 7 ภาพและภาพใหม่ 2 ภาพท้ายแถว แสดงที่ 60 px และ 120 px พร้อมแถวศึกษา 32×32 ไม่เกิน 12 สีสำหรับตรวจรูปทรง ภาพต้นฉบับและ runtime ยังคงเป็นภาพวาดสีเต็ม ไม่จำกัด 12 สีและไม่บังคับกริดพิกเซล\n\n| ไฟล์ใน art/incoming/ | คลาส | องค์ประกอบที่ตรวจ |\n|---|---|---|\n| icon_skill_blade_orbit.png | Warrior | ดาบสั้นเหล็ก 3 เล่มวางตามเส้นวงโคจร ด้ามแดงทอง อาร์กเงินฟ้า |\n| icon_skill_sky_blades.png | Warrior | ดาบใหญ่ด้ามทองแทงแนวดิ่งลงจากเมฆสว่าง รอยแตกพื้นเล็กด้านล่าง |\n| icon_skill_ice_lance.png | Mage | หอกผลึกน้ำแข็งฟ้าอ่อนพุ่งเฉียงจากล่างซ้ายไปบนขวา เศษน้ำแข็งและม่วงฟ้าตามหลัง |\n| icon_skill_thunder_storm.png | Mage | เมฆพายุม่วงเข้ม สายฟ้าเหลืองขาว 2 เส้นฟาดลง |\n\nPNG ต้นฉบับทั้ง 4 มีขนาด 1254×1254 พร้อมกรอบฟ้ามุมมนในภาพ พื้นภายในมีสีเต็ม ไม่มีตัวหนังสือ เลือด หรือ UI ซ้อน กรอบน้ำหนักใกล้ Broad Slash และภาพ X2 เดิม ความโปร่งใสอยู่ที่มุมนอกกรอบ ด้านสว่างบนซ้าย ด้านล่างขวา slate-blue และเส้นในเข้ม\n\nตรวจ `npm run art -- --out=art/.scratch/n12/processed <ไฟล์ทั้ง 4>` ผ่าน 4/4 และได้ 96×96 แบบ smooth จาก pipeline เดียวกับ X2 สคริปต์ preview ตรวจค่า alpha มุมนอก=0 และภายในไม่มีช่องโหว่โปร่งใส (ทุกพิกเซลกลางกรอบ alpha≥240) เปรียบเทียบผลกับ pipeline และบันทึก SHA ของ X2 เดิมทั้ง 14 ไฟล์ก่อน/หลัง โดยไม่เขียนไฟล์เดิมหรือ public/assets/\n\nดู [manifest](n12-skill-icons.json) สำหรับ source size, runtime size, จำนวนสี, frame audit และ SHA; คำสั่งสร้างภาพอยู่ใน art/source/n12-skill-prompts.json สร้าง preview ซ้ำด้วย `node art/source/21-skill-icons.mjs` หลังรัน pipeline ไป scratch ตามข้างบน\n\nสถานะ: สร้างและเลือกเวอร์ชันเดียวครบ 4 ภาพ พร้อมส่งต่อ Claude เปลี่ยนไอคอนชั่วคราวในระบบ ยังไม่มีผลทดสอบการโหลดในเกมจากงานภาพนี้ ข้อสังเกตด้าน alpha: ตัวสร้างภาพให้ค่า alpha ภายในประมาณ 247–253/255 เช่นเดียวกับ X2 เดิม (Broad Slash และ Frost Ring มีค่ากลาง 252) จึงเก็บสี/alpha ต้นฉบับโดยไม่ปรับชุดเดิม ภาพดูทึบเมื่อใช้งาน แต่ค่าไม่ได้เป็น 255 ทุกพิกเซล\n');
console.log(JSON.stringify({count:assets.length,assets},null,2));
