// N35: built-in image_gen output normalization and preview. No asset shapes are drawn here.
// Usage: node art/source/n35-normalize.mjs <local-sources.json>; inputs map bare filename -> source PNG.
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const codec=fs.readFileSync('tools/pixelate.mjs','utf8').replace(/main\(\); \/\/ last[^\n]*/,'export {readPng,writePng};');
const {readPng,writePng}=await import('data:text/javascript;base64,'+Buffer.from(codec).toString('base64'));
const x8=fs.readFileSync('art/source/08-gear-icons.mjs','utf8'),g=x8.indexOf('const glyphs='),e=x8.indexOf('\nconst preview=',g);
const {glyphs}=await import('data:text/javascript;base64,'+Buffer.from(x8.slice(0,x8.indexOf('const items=['))+x8.slice(g,e)+'\nexport {glyphs};').toString('base64'));
const common=['#1c1725','#33283f','#594438','#846044','#b47e50','#e4b581','#424a37','#626e4b','#859063','#aeb88a','#d1dab0','#f1f3cf','#3c572f','#567b3b','#7b9a47','#a6ba63','#fff8e7'];
const special=['#1c1725','#33283f','#45445f','#696985','#939bb5','#ccd4e6','#f7fbff','#67442d','#a16b2f','#dba83d','#ffd65a','#fff1ad','#124c65','#16788a','#23b4c4','#6fe3d6','#c3ffff','#183d81','#2867b0','#4c9ae9'];
const entries=[
 ['mace_moss','MOSS MACE','common','mossHealer'],['buckler_moss','MOSS BUCKLER','common','mossHealer'],['hood_healer','HEALER HOOD','common','mossHealer'],['robe_healer','HEALER ROBE','common','mossHealer'],['boots_healer','SANDALS','common','mossHealer'],['mace_glow','GLOW MACE','rare','glowSaint'],['shield_glow','GLOW SHIELD','rare','glowSaint'],['circlet_silver','CIRCLET','rare','glowSaint'],['robe_glow','GLOW ROBE','epic','glowSaint'],['boots_glow','GLOW BOOTS','rare','glowSaint'],['hammer_holy','HOLY HAMMER','epic','glowSaint']
].map(([id,label,rarity,set])=>({file:'icon_gear_'+id+'.png',label,rarity,set}));
const sources=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const col=h=>[...h.slice(1).match(/../g).map(x=>parseInt(x,16)),255];
const canvas=(w,h,c=null)=>({width:w,height:h,rgba:new Uint8Array(w*h*4).map((_,i)=>c?col(c)[i%4]:0)});
function blit(d,s,dx,dy,k=1){for(let y=0;y<s.height*k;y++)for(let x=0;x<s.width*k;x++){let a=(Math.floor(y/k)*s.width+Math.floor(x/k))*4,b=((dy+y)*d.width+dx+x)*4;if(s.rgba[a+3]&&dx+x>=0&&dy+y>=0&&dx+x<d.width&&dy+y<d.height)d.rgba.set(s.rgba.subarray(a,a+4),b);}}
function down(p,w,h){const o=canvas(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const sx=Math.min(p.width-1,Math.floor((x+.5)*p.width/w)),sy=Math.min(p.height-1,Math.floor((y+.5)*p.height/h));o.rgba.set(p.rgba.subarray((sy*p.width+sx)*4,(sy*p.width+sx)*4+4),(y*w+x)*4);}return o;}
const assets=[],native=[];
for(const ent of entries){
 const file='art/incoming/'+ent.file,src=sources[ent.file];
 if(src){
  const p=readPng(src);let x0=p.width,y0=p.height,x1=-1,y1=-1;
  for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++)if(p.rgba[(y*p.width+x)*4+3]>127){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
  const w=x1-x0+1,h=y1-y0+1,k=28/Math.max(w,h),tw=Math.max(1,Math.round(w*k)),th=Math.max(1,Math.round(h*k)),ox=Math.floor((32-tw)/2),oy=Math.floor((32-th)/2),n=canvas(32,32),palette=(ent.set==='mossHealer'?common:special).map(col);
  for(let y=0;y<th;y++)for(let x=0;x<tw;x++){
   const sx=Math.min(x1,Math.floor(x0+(x+.5)*w/tw)),sy=Math.min(y1,Math.floor(y0+(y+.5)*h/th)),i=(sy*p.width+sx)*4;
   if(p.rgba[i+3]<128)continue;
   let best=palette[0],score=Infinity;
   for(const c of palette){let d=(c[0]-p.rgba[i])**2+(c[1]-p.rgba[i+1])**2+(c[2]-p.rgba[i+2])**2;if(d<score){score=d;best=c;}}
   n.rgba.set(best,((y+oy)*32+x+ox)*4);
  }
  const up=canvas(1024,1024);blit(up,n,0,0,32);writePng(file,1024,1024,up.rgba);
 }
 if(!fs.existsSync(file))continue;
 const n=down(readPng(file),32,32);native.push({ent,n});const colors=new Set(),bounds=[32,32,-1,-1];let opaquePixels=0;
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){const i=(y*32+x)*4;if(n.rgba[i+3]){assert(x>=2&&x<=29&&y>=2&&y<=29);colors.add('#'+Buffer.from(n.rgba.subarray(i,i+3)).toString('hex'));bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],y);opaquePixels++;}}
 assert(colors.size<=20);
 const prior=fs.existsSync('docs/art-previews/n35-gear-icons-mushroom-cleric.json')?JSON.parse(fs.readFileSync('docs/art-previews/n35-gear-icons-mushroom-cleric.json','utf8')).assets.find(a=>a.file===ent.file):null;
 assets.push({...ent,path:file,grid:[32,32],scale:32,output:[1024,1024],colors:colors.size,palette:[...colors],bounds,opaquePixels,sha256:hash(file),sourceSha256:src?hash(src):prior?.sourceSha256,sourceMode:'built-in image_gen, one image per item; fixed family-palette nearest-neighbour normalization',sourcePrompt:'art/prompts/33-gear-icons-style.md + art/prompts/45-gear-icons-mushroom-cleric.md'});
}
const preview=canvas(1040,650,'#24202c');
function text(s,x,y,scale=1){for(const ch of s){const rows=glyphs[ch];if(rows)for(let yy=0;yy<7;yy++)for(let xx=0;xx<5;xx++)if(rows[yy][xx]==='1')for(let a=0;a<scale;a++)for(let b=0;b<scale;b++)preview.rgba.set(col('#e9e3cf'),(((y+yy*scale+b)*preview.width)+x+xx*scale+a)*4);x+=6*scale;}}
function slot(r){const p=readPng('art/incoming/ui_item_slot_'+r+'.png');return down(p,32,32);}
text('N35 MUSHROOM CLERIC',20,16,2);text('MOSS HEALER 4X',20,54);
for(const [j,{ent,n}]of native.filter(o=>o.ent.set==='mossHealer').entries()){const x=20+j*160;blit(preview,slot(ent.rarity),x,74,4);blit(preview,n,x,74,4);text(ent.label,x,212);}
text('GLOW SAINT 4X',20,242);
for(const [j,{ent,n}]of native.filter(o=>o.ent.set==='glowSaint').entries()){const x=20+j*166;blit(preview,slot(ent.rarity),x,262,4);blit(preview,n,x,262,4);text(ent.label,x,400);}
text('NATIVE 1X',20,439);text('2X',480,439);
for(const [j,{ent,n}]of native.entries()){blit(preview,slot(ent.rarity),20+j*39,458);blit(preview,n,20+j*39,458);blit(preview,slot(ent.rarity),480+(j%7)*76,458+Math.floor(j/7)*80,2);blit(preview,n,480+(j%7)*76,458+Math.floor(j/7)*80,2);}
text('ORIGINAL IMAGEGEN  EXACT 32X32 GRID  NO RUNTIME EDIT',20,624);
writePng('docs/art-previews/n35-gear-icons-mushroom-cleric.png',preview.width,preview.height,preview.rgba);
const manifest={date:'2026-12-05',task:'N35',complete:assets.length===11,styleAnchor:'docs/art-previews/n19-item-style-test.png',source:'art/source/n35-normalize.mjs',assets,notes:['N21 hat_hood_healer.png is missing; hood follows catalog; all weapon/offhand N35 overlays are later design references.','N21 hat_circlet_silver.png exists: low silver band, central blue gem; same shape and main colors.','Prompt33 rarity ladder takes priority over catalog floating-spore words: rare items have no detached particles; shield has inlaid spore decoration. Epic robe and hammer have 3 spore particles each.','No existing icons are redrawn in N35. No runtime integration or registry edits performed.'],validation:{pipeline:'pending',visual:'pending'}};
fs.writeFileSync('docs/art-previews/n35-gear-icons-mushroom-cleric.json',JSON.stringify(manifest,null,2)+'\n');
fs.writeFileSync('docs/art-previews/n35-gear-icons-mushroom-cleric.md','# N35 — ไอคอนนักบวชป่าเห็ด\n\nสร้างด้วย built-in image_gen ชิ้นละภาพ ตาม prompt33+45 และมาตรฐาน N19 แล้วจัดกริด32×32 ขยาย×32 ด้วย nearest-neighbour พาเลตชุดเดียวกันต่อเซต แสงบนซ้าย พื้นโปร่งใส alpha0/255 ไม่แตะruntime/ทะเบียน\n\n![Preview](n35-gear-icons-mushroom-cleric.png)\n\n| ไฟล์ | สี | ระดับ |\n|---|---:|---|\n'+assets.map(a=>'| `'+a.file+'` | '+a.colors+' | '+a.rarity+' |').join('\n')+'\n\nN21: ไม่พบ hat_hood_healer จึงวาดตามcatalog; circletอ้างอิงแถบเงินต่ำและgemน้ำเงินของhat_circlet_silver. อาวุธ/โล่N35ยังไม่มีoverlayจึงใช้ไอคอนเป็นต้นแบบอนาคต.\n\nข้อกำหนดprompt33มีลำดับเหนือคำfloating sporesในcatalog: ชิ้นrareไม่มีอนุภาคลอย ใช้ลายสปอร์ฝังบนโล่; epicเสื้อคลุมและค้อนมี3จุดสปอร์และhalo1px. ไม่มีข้อยกเว้นกริด/จำนวนสี/ระยะขอบ.\n\nสถานะ: กำลังตรวจpipelineและภาพจริง ไม่อ้างว่าเข้าเกมแล้ว\n');
console.log(JSON.stringify({assets:assets.map(a=>({file:a.file,colors:a.colors,bounds:a.bounds})),complete:manifest.complete},null,2));
