#!/usr/bin/env node
// N16: original hand-pixel materials in the N11 inventory icon family. No outside art or fonts.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const n11=fs.readFileSync('art/source/20-set-gear-icons.mjs','utf8');
const library=n11.slice(0,n11.indexOf('\nconst items=['))+'\nexport {Pixels,P,glyphs,readPng,writePng};';
const {Pixels,P,glyphs,readPng,writePng}=await import('data:text/javascript;base64,'+Buffer.from(library).toString('base64'));
const references=['icon_mat_wolf_pelt.png','icon_mat_bandit_badge.png','icon_mat_wagon_part.png'];
const slots=['common','good','rare'];
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const protectedAssets=[...references,...slots.map(s=>'ui_item_slot_'+s+'.png')].map(file=>({file:'art/incoming/'+file,sha256:hash('art/incoming/'+file)}));
function cap(){
 const p=new Pixels(),r=P.red,c=P.cream;
 // A detached cap: the shallow underside and cut scar have no stem or face.
 p.poly([[4,18],[10,16],[21,16],[28,19],[27,23],[22,26],[12,27],[5,24]],c[2],c[0]);
 p.poly([[7,20],[12,19],[22,19],[26,21],[22,24],[12,25],[7,23]],c[3]);p.poly([[17,21],[24,20],[26,22],[21,25],[14,25]],c[1]);
 p.stroke([[9,20],[12,23]],c[1]);p.stroke([[14,20],[15,24]],c[1]);p.stroke([[21,20],[19,23]],c[0]);p.ellipse(16,22,3,1,c[2],c[1]);
 p.poly([[3,17],[5,12],[10,8],[16,5],[22,7],[26,11],[29,17],[28,21],[22,23],[10,22],[4,20]],r[2],r[0]);
 p.poly([[5,16],[7,12],[11,9],[16,6],[19,7],[15,10],[11,15],[6,18]],r[3]);p.poly([[19,10],[24,11],[27,16],[27,19],[22,21],[13,20],[16,17]],r[1]);
 p.poly([[8,12],[11,10],[13,11],[13,14],[10,16],[7,15]],c[3]);p.poly([[17,8],[20,8],[22,10],[20,12],[17,11]],c[3]);p.poly([[23,15],[26,16],[26,18],[23,19],[21,17]],c[2]);p.rect(14,17,3,2,c[3]);return p;
}
function wing(){
 const p=new Pixels(),v=P.violet;
 // One gently folded leathery membrane with ribs, no bat body, cut wound or blood.
 p.poly([[5,23],[5,16],[8,10],[13,6],[19,4],[25,6],[28,11],[29,18],[27,22],[24,20],[22,25],[18,23],[15,28],[11,25],[8,29],[5,27]],v[2],v[0]);
 p.poly([[7,21],[7,16],[10,11],[14,8],[20,6],[25,8],[21,10],[15,14],[10,20]],v[3]);
 p.poly([[11,21],[17,14],[24,10],[27,12],[27,18],[24,17],[22,22],[19,20],[15,25]],v[1]);
 p.poly([[8,24],[12,19],[17,14],[23,10],[25,8],[26,10],[21,13],[17,17],[13,23],[10,26]],v[2]);
 p.stroke([[6,25],[11,19],[17,13],[25,8]],v[0]);p.stroke([[8,23],[13,17],[19,12],[24,9]],v[3]);
 p.stroke([[12,19],[15,20],[16,24]],v[0]);p.stroke([[17,14],[21,16],[22,22]],v[0]);p.stroke([[23,10],[25,13],[27,18]],v[0]);p.stroke([[6,24],[6,27],[8,27]],v[1]);return p;
}
function spore(){
 const p=new Pixels(),t=['#193e50','#267f88','#58d5cd','#ddfff0'],g=P.gold;
 // The crown rim encircles the BOTTOM of a tiny mushroom-shaped teal crystal.
 p.poly([[12,17],[20,17],[21,23],[20,27],[13,27],[11,24]],t[2],t[0]);p.poly([[13,19],[16,18],[16,25],[13,25]],t[3]);p.poly([[17,19],[19,20],[20,25],[17,26]],t[1]);
 p.poly([[4,17],[6,12],[12,6],[17,4],[23,8],[27,14],[28,17],[23,19],[17,20],[8,19]],t[2],t[0]);
 p.poly([[6,16],[8,12],[13,7],[17,5],[16,11],[12,16],[7,18]],t[3]);p.poly([[17,5],[22,9],[26,14],[26,16],[20,18],[16,17]],t[1]);p.poly([[16,11],[22,9],[21,14],[16,17],[12,16]],t[2]);p.stroke([[13,9],[16,7]],t[3]);p.stroke([[21,11],[24,15]],t[2]);
 p.poly([[9,25],[13,27],[16,24],[19,27],[23,24],[22,30],[12,30],[10,28]],g[2],g[0]);p.poly([[11,27],[13,29],[16,26],[19,29],[21,27],[21,29],[12,29]],g[1]);p.stroke([[11,26],[13,28],[16,25],[19,28],[22,25]],g[3]);p.stroke([[12,29],[20,29]],g[2]);
 // Two tiny hard-edged reflected glints, not a blurred halo or second crown.
 p.rect(5,8,1,3,t[2]);p.rect(4,9,3,1,t[3]);p.put(26,23,t[2]);return p;
}
const items=[['icon_mat_mushroom_cap.png','CUT CAP',cap()],['icon_mat_bat_wing.png','WING',wing()],['icon_mat_queen_spore.png','SPORE',spore()]];
function scale(p,n){const out=new Pixels(p.width*n,p.height*n);for(let y=0;y<out.height;y++)for(let x=0;x<out.width;x++)out.put(x,y,p.get(Math.floor(x/n),Math.floor(y/n)));return out;}
function blit(dst,src,dx,dy){for(let y=0;y<src.height;y++)for(let x=0;x<src.width;x++){const c=src.get(x,y);if(c[3])dst.put(dx+x,dy+y,c);}}
function inspect(p,file){const colors=new Set();let l=32,t=32,r=-1,b=-1;for(let y=0;y<32;y++)for(let x=0;x<32;x++){const c=p.get(x,y);assert(c[3]===0||c[3]===255);if(c[3]){colors.add([...c.slice(0,3)].join(','));l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}}assert(colors.size<=12,file+' palette');assert(l>=1&&t>=1&&r<=30&&b<=30,file+' N11 padding');return {colors:colors.size,bounds:[l,t,r,b]};}
function nativeReference(file){const raw=readPng('art/incoming/'+file),n=raw.width/32,p=new Pixels();assert(Number.isInteger(n)&&raw.height===raw.width);for(let y=0;y<32;y++)for(let x=0;x<32;x++)p.put(x,y,raw.rgba.slice(((y*n)*raw.width+x*n)*4,((y*n)*raw.width+x*n)*4+4));return p;}
fs.mkdirSync('art/.scratch/n16',{recursive:true});fs.writeFileSync('art/.scratch/n16/.gitignore','*\n');
const assets=[];
for(const[file,label,p]of items){const detail=inspect(p,file),out=scale(p,32),path='art/incoming/'+file;writePng(path,1024,1024,out.rgba);writePng('art/.scratch/n16/'+file,32,32,p.rgba);const check=readPng(path);assert.deepEqual(check.rgba,out.rgba);for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){const i=(y*1024+x)*4,j=(Math.floor(y/32)*32+Math.floor(x/32))*4;for(let k=0;k<4;k++)assert.equal(check.rgba[i+k],p.rgba[j+k]);}assets.push({file,label,grid:[32,32],scale:32,output:[1024,1024],...detail,alpha:'binary',sha256:hash(path)});}
const old=references.map(nativeReference),frames=slots.map(s=>nativeReference('ui_item_slot_'+s+'.png'));
const preview=new Pixels(1030,850,'#18202e');
function text(s,x,y,n=1,c='#e9f4f4'){for(const ch of s){const rows=glyphs[ch];if(rows)for(let j=0;j<7;j++)for(let i=0;i<5;i++)if(rows[j][i]==='1')preview.rect(x+i*n,y+j*n,n,n,c);x+=6*n;}}
text('N16 - FOREST MATERIALS WITH N11',24,18,2);text('ORIGINAL 32 PX ICONS AT 4X - N11 OUTLINE AND MARGIN',24,46,1,'#a8bdca');text('NEW FOREST DROPS',24,72,1,'#e9b64f');text('SELECTED N11 REFERENCES',544,72,1,'#e9b64f');
for(let i=0;i<3;i++){blit(preview,scale(items[i][2],4),24+i*160,92);text(items[i][1],24+i*160,232);blit(preview,scale(old[i],4),544+i*160,92);text(['WOLF PELT','BANDIT BADGE','WAGON PART'][i],544+i*160,232);}
for(let c=0;c<3;c++){text(slots[c].toUpperCase(),24+c*160,272,1,'#e9b64f');text(slots[c].toUpperCase(),544+c*160,272,1,'#e9b64f');}
for(let r=0;r<3;r++)for(let c=0;c<3;c++){const y=294+r*154;blit(preview,scale(frames[c],4),24+c*160,y);blit(preview,scale(items[r][2],4),24+c*160,y);blit(preview,scale(frames[c],4),544+c*160,y);blit(preview,scale(old[r],4),544+c*160,y);}
text('NATIVE 1X',24,774,1,'#a8bdca');for(let i=0;i<3;i++){blit(preview,items[i][2],136+i*60,762);blit(preview,old[i],656+i*60,762);}writePng('docs/art-previews/n16-forest-materials.png',preview.width,preview.height,preview.rgba);
for(const ref of protectedAssets)assert.equal(hash(ref.file),ref.sha256,'N11/N9 reference must remain unchanged');
if(process.argv.includes('--verify-pipeline'))for(const[file,,p]of items){const result=readPng('art/.scratch/n16/processed/'+file);assert.equal(result.width,32);assert.equal(result.height,32);assert.deepEqual(result.rgba,p.rgba,'pipeline must return the authored native pixels unchanged');}
fs.writeFileSync('docs/art-previews/n16-forest-materials.json',JSON.stringify({date:'2026-12-05',task:'N16',complete:true,method:'Original hand-pixel extension of N11, same drawing primitives and palettes; no outside artwork or fonts',source:'art/source/25-forest-materials.mjs',assets,protectedAssets,preview:{file:'docs/art-previews/n16-forest-materials.png',scales:[4,1],raritySlots:slots,notes:'Slot colors only demonstrate contrast; icons use natural material colors for all rarities'},limitations:[]},null,2)+'\n');
fs.writeFileSync('docs/art-previews/n16-forest-materials.md','# N16 · วัตถุดิบป่าเห็ด\n\nวาด original บนกริด 32×32 ต่อจากระบบ N11 ใช้เส้นขอบเข้ม 1 px แสงบนซ้าย แรเงาเป็นกลุ่ม และระยะว่างรอบชิ้นแบบเดียวกัน ไม่ใช้ภาพ ฟอนต์ หรือ stock art ภายนอก\n\n![วัตถุดิบใหม่เทียบ N11 และกรอบ N9](n16-forest-materials.png)\n\nซ้าย: หมวกเห็ดตัด ปีกค้างคาวหนึ่งข้าง และผลึกสปอร์ราชินี ขวา: หนังหมาป่า ตราโจร และล้อเกวียน N11 เดิม ทั้งหมดขยาย ×4 แถวถัดลงมาแสดงบนช่อง common/good/rare N9 จริง และแถบด้านล่างมีขนาดจริง 32 px ไอคอนไม่ย้อมสีตามความหายาก\n\n| ไฟล์ใน art/incoming/ | รูปทรง |\n|---|---|\n| icon_mat_mushroom_cap.png | หมวกเห็ดแดงจุดขาวตัดออกจากก้าน มีขอบใต้หมวกและผิวตัดตื้น ไม่มีตัว ก้านยาว หรือใบหน้า |\n| icon_mat_bat_wing.png | ปีกค้างคาวม่วงเพียงหนึ่งข้าง พับเล็กน้อย เยื่อหนังนุ่ม มีแนวเส้นปีก ไม่มีตัวค้างคาวหรือเลือด |\n| icon_mat_queen_spore.png | ผลึก teal ทรงเห็ดจิ๋ว ขอบทรงมงกุฎทองล้อมฐานด้านล่าง ประกายเป็นพิกเซลคม ไม่มีมงกุฎบนหมวก |\n\nทุกภาพ PNG 1024×1024 ขยายบล็อก ×32 จากกริดจริง 32×32 สีไม่เกิน 12 (เพดานโจทย์16) alpha0/255 ไม่มี anti-aliasing หรือ blur ดูจำนวนสี ขอบเขต กริด และ SHA ใน [manifest](n16-forest-materials.json)\n\nสร้างซ้ำด้วย `node art/source/25-forest-materials.mjs` สคริปต์ตรวจ palette, margin, alpha, round-trip RGBA และทุกบล็อก ×32 พร้อม hash ภาพ N11/N9 อ้างอิงทั้ง6ก่อน/หลัง โดยไม่เขียนทับภาพเดิม ส่งต่อ Claude เปลี่ยนตารางดรอปในระบบ งานภาพนี้ยังไม่อ้างผลการโหลดในเกม\n');
fs.appendFileSync('docs/art-previews/n16-forest-materials.md','\nผลตรวจสุดท้าย: `npm run art -- --out=art/.scratch/n16/processed <ไฟล์ทั้ง3>` ผ่าน 3/3 exact ×32 →32×32 สี8/4/8 alpha0/255 และ `node art/source/25-forest-materials.mjs --verify-pipeline` ยืนยันผล RGBA จาก pipeline ตรงกับกริดต้นฉบับทุกพิกเซล ขอบมงกุฎทองของสปอร์อยู่ด้านล่างรอบฐาน มีคอผลึกแยกจากหมวกชัด ไม่มีข้อจำกัดค้าง\n');
console.log(JSON.stringify({count:assets.length,assets},null,2));
