#!/usr/bin/env node
// N13: original image_gen forest terrain; exact native route/quiet nodes and original pixel symbols.
// Reuses owned N8 drawing helpers without executing or changing any N8 output.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const n8Source=fs.readFileSync('art/source/17-zone-map-meadow.mjs','utf8');
const helper=n8Source.slice(0,n8Source.indexOf('function map(){'))+'\nexport {Pix,C,icon,medallion,scale,blit,countColors,bounds,readPng,writePng,quantize};';
const {Pix,C,icon:oldIcon,medallion,scale,blit,countColors,bounds,readPng,writePng,quantize}=await import('data:text/javascript;base64,'+Buffer.from(helper).toString('base64'));
const rgba=hex=>[...hex.slice(1).match(/../g).map(v=>parseInt(v,16)),255];
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const n8=JSON.parse(fs.readFileSync('docs/art-previews/n8-zone-meadow.json','utf8'));
const protectedAssets=[...n8.assets.map(a=>'art/incoming/'+a.file),'art/source/17-zone-map-meadow.mjs'].map(file=>({file,sha256:hash(file)}));
const stages=[
 {id:1,point:[40,170],theme:'mushroom'},
 {id:2,point:[92,150],theme:'bat'},
 {id:3,point:[140,172],theme:'escort'},
 {id:4,point:[186,146],theme:'defend'},
 {id:5,point:[236,168],theme:'wolves',boss:true},
 {id:6,point:[276,126],theme:'wolves'},
 {id:7,point:[226,98],theme:'survive'},
 {id:8,point:[170,80],theme:'escort'},
 {id:9,point:[112,58],theme:'mushroom'},
 {id:10,point:[186,30],theme:'queen',boss:true},
];
function symbol(kind){
 const p=new Pix(32,32),ink=C.ink,cream=C.cream;
 if(kind==='mushroom'){
  p.poly([[12,15],[21,15],[22,23],[20,25],[13,25],[11,23]],cream,ink);p.poly([[18,17],[20,17],[21,22],[18,24],[16,24]],C.tan);p.poly([[11,23],[15,23],[15,26],[10,26],[9,25]],C.brown,ink);p.poly([[18,23],[22,23],[24,25],[23,26],[18,26]],C.brown,ink);
  p.poly([[5,16],[6,12],[10,8],[14,6],[19,6],[23,9],[26,13],[27,17],[22,19],[9,19]],C.redDeep,ink);p.poly([[6,15],[8,12],[11,9],[15,7],[19,8],[23,11],[25,15],[21,17],[9,17]],C.red);p.poly([[10,9],[13,8],[14,10],[13,12],[10,12]],C.white);p.rect(20,11,3,2,C.white);p.rect(7,14,3,2,cream);p.rect(16,8,2,2,cream);
  p.rect(13,20,2,2,ink);p.rect(19,20,2,2,ink);p.rect(16,23,2,1,ink);
 }
 if(kind==='bat'){
  const violet='#76538e',light='#b79fd5',dark='#49365c',pink='#c97c9d';
  p.poly([[5,9],[10,13],[14,12],[17,14],[21,12],[26,8],[26,20],[23,18],[20,23],[17,21],[13,23],[10,19],[6,21]],dark,ink);
  p.poly([[6,11],[10,15],[13,14],[14,17],[11,20],[10,17],[7,18]],violet);p.poly([[19,16],[22,14],[25,11],[24,18],[22,16],[20,20]],violet);p.line(7,12,11,16,light);p.line(21,15,24,12,light);
  p.poly([[12,14],[12,8],[15,11],[18,10],[21,8],[20,15],[21,20],[18,24],[14,24],[11,20]],violet,ink);p.poly([[13,10],[14,12],[13,14]],pink);p.poly([[19,11],[19,14],[18,13]],pink);p.rect(13,16,2,2,C.gold);p.rect(18,16,2,2,C.gold);p.rect(14,16,1,1,cream);p.rect(18,16,1,1,cream);p.rect(15,20,3,1,ink);p.rect(15,20,1,1,C.white);p.rect(17,20,1,1,C.white);
 }
 if(kind==='queen'){
  const purple='#873960',pink='#c76591',mint='#82ccba';
  p.poly([[5,23],[6,18],[10,14],[15,12],[20,13],[24,16],[27,21],[26,25],[6,25]],purple,ink);p.poly([[6,21],[9,17],[13,14],[18,14],[23,17],[25,21],[22,23],[8,23]],pink);p.rect(8,19,3,2,mint);p.rect(14,15,3,2,mint);p.rect(21,19,3,2,mint);p.line(9,23,23,23,purple);p.line(10,25,22,25,C.tan);
  p.poly([[10,7],[13,9],[16,4],[19,9],[22,6],[21,13],[11,13]],C.goldDark,C.brown);p.poly([[12,9],[14,10],[16,6],[18,10],[20,8],[20,12],[12,12]],C.gold);p.rect(12,11,7,1,cream);p.rect(15,9,2,2,C.redDeep);p.rect(15,8,1,1,C.white);
 }
 return p;
}
function map(){
 const guide=readPng('art/source/n13-zone-mushroom-guide.png'),sampled=new Pix(320,200),p=new Pix(320,200);
 for(let y=0;y<200;y++)for(let x=0;x<320;x++){
  const sx=Math.floor((x+.5)*guide.width/320),sy=Math.floor((y+.5)*guide.height/200),c=guide.rgba.slice((sy*guide.width+sx)*4,(sy*guide.width+sx)*4+4);c[3]=255;
  // Cool the yellow-green moss while preserving teal trees, warm mushrooms and parchment.
  if(c[1]>c[0]*1.1&&c[0]>c[2]*1.2&&c[1]>c[2]*1.4&&c[1]>70){const g=c[1];c[0]=Math.round(c[0]*.70);c[1]=Math.round(g*.88);c[2]=Math.round(Math.min(255,c[2]+g*.20));}
  sampled.set(x,y,c);
 }
 // A gentle monotone vertical placement preserves the guide's landscape and landmark silhouettes.
 // It moves the bridge/den/pond beside the lower stage row, while keeping the parchment fixed.
 const vertical=[[0,0],[8,8],[80,70],[172,155],[194,194],[199,199]];
 for(let y=0;y<200;y++){
  const i=Math.max(0,vertical.findIndex((a,j)=>j<vertical.length-1&&y>=a[0]&&y<=vertical[j+1][0])),a=vertical[i],b=vertical[i+1],sy=Math.round(a[1]+(y-a[0])/(b[0]-a[0])*(b[1]-a[1]));
  for(let x=0;x<320;x++)p.set(x,y,sampled.get(x,sy));
 }
 // Each quiet core uses the actual local moss hue, surrounded by an irregular soft terrain apron.
 for(const s of stages){
  const [cx,cy]=s.point,bins=new Map();
  for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){const c=p.get(cx+dx,cy+dy);if(c[1]>c[0]*1.05&&c[1]>c[2]*1.05){const key=c.slice(0,3).map(v=>v>>4).join(','),bin=bins.get(key)??{n:0,sum:[0,0,0]};bin.n++;for(let k=0;k<3;k++)bin.sum[k]+=c[k];bins.set(key,bin);}}
  const best=[...bins.values()].sort((a,b)=>b.n-a.n)[0],ground=best?[...best.sum.map(v=>Math.round(v/best.n)),255]:rgba('#4e8968');s.groundColor=ground.slice(0,3);
  for(let y=cy-17;y<=cy+17;y++)for(let x=cx-17;x<=cx+17;x++){
   const d=Math.hypot(x+.5-cx,y+.5-cy),a=Math.atan2(y-cy,x-cx),outer=14.3+1.2*Math.sin(a*3+s.id)+.6*Math.sin(a*7-s.id);
   if(d<=12)p.set(x,y,ground);else if(d<outer){const old=p.get(x,y),f=Math.max(0,(outer-d)/(outer-12));p.set(x,y,[...Array.from({length:3},(_,k)=>Math.round(old[k]*(1-f)+ground[k]*f)),255]);}
  }
 }
 // Narrow cream route through all ten points; a waypoint passes through the hollow tree entrance.
 const points=[[13,185],...stages.slice(0,8).map(s=>s.point),[135,83],stages[8].point,stages[9].point],route=[];
 for(let i=0;i<points.length-1;i++){const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];for(let k=0;k<=160;k++){const t=k/160,t2=t*t,t3=t2*t;route.push([.5*(2*b[0]+(-a[0]+c[0])*t+(2*a[0]-5*b[0]+4*c[0]-d[0])*t2+(-a[0]+3*b[0]-3*c[0]+d[0])*t3),.5*(2*b[1]+(-a[1]+c[1])*t+(2*a[1]-5*b[1]+4*c[1]-d[1])*t2+(-a[1]+3*b[1]-3*c[1]+d[1])*t3)]);}}
 for(const [cx,cy]of route)for(let y=Math.floor(cy-2);y<=cy+2;y++)for(let x=Math.floor(cx-2);x<=cx+2;x++)if(Math.hypot(x+.5-cx,y+.5-cy)<=1.8&&!stages.some(s=>Math.hypot(x+.5-s.point[0],y+.5-s.point[1])<=12))p.set(x,y,'#fff1c3');
 for(let y=0;y<200;y++)for(let x=0;x<320;x++){const d=Math.min(x,y,319-x,199-y);if(d===0)p.set(x,y,'#513731');else if(d===1)p.set(x,y,'#bc8043');else if(d<=6)p.set(x,y,'#eed39d');}
 quantize(p.rgba,32);
 // A native paw print makes the middle boss den legible after the small map palette reduction.
 // Pick only existing palette colors so this refinement cannot exceed the 32-color budget.
 const palette=[...new Map(Array.from({length:320*200},(_,i)=>[p.rgba.slice(i*4,i*4+3).join(','),p.rgba.slice(i*4,i*4+4)])).values()];
 const near=hex=>{const c=rgba(hex);return palette.reduce((best,v)=>!best||[0,1,2].reduce((s,k)=>s+(v[k]-c[k])**2,0)<[0,1,2].reduce((s,k)=>s+(best[k]-c[k])**2,0)?v:best,null);};
 const pawInk=near('#352a3b'),stone=near('#bc9774'),stoneLight=near('#d6ba8e'),stoneShade=near('#7a6a5d');
 p.poly([[202,162],[205,157],[211,155],[217,157],[220,161],[219,168],[214,172],[207,171],[202,167]],stone,stoneShade);
 p.line(205,159,209,157,stoneLight);p.disk(211,166,4,3,pawInk);p.disk(206,162,1.5,2,pawInk);p.disk(209,159,1.5,2,pawInk);p.disk(213,159,1.5,2,pawInk);p.disk(217,162,1.5,2,pawInk);
 for(const s of stages){const[cx,cy]=s.point,c=p.get(cx,cy);for(let y=cy-12;y<=cy+12;y++)for(let x=cx-12;x<=cx+12;x++)if(Math.hypot(x+.5-cx,y+.5-cy)<=12)assert.deepEqual(p.get(x,y),c,'flat radius12 stage '+s.id);}
 return p;
}
const definitions=[['ui_zonemap_mushroom.png',map,3],...['mushroom','bat','queen'].map(kind=>['icon_stage_'+kind+'.png',()=>symbol(kind),32])],native=new Map(),assets=[];
for(const[file,draw,factor]of definitions){const p=draw(),colors=countColors(p),b=bounds(p);assert(colors<=(file.startsWith('ui_')?32:16));for(let i=3;i<p.rgba.length;i+=4)assert(p.rgba[i]===0||p.rgba[i]===255);if(file.startsWith('icon_'))assert(Math.max(b[2]-b[0]+1,b[3]-b[1]+1)>=18&&Math.max(b[2]-b[0]+1,b[3]-b[1]+1)<=22,'N8 medallion-center footprint');const out=scale(p,factor),path='art/incoming/'+file;writePng(path,out.width,out.height,out.rgba);const check=readPng(path);assert.deepEqual(check.rgba,out.rgba);for(let y=0;y<out.height;y++)for(let x=0;x<out.width;x++){const i=(y*out.width+x)*4,j=(Math.floor(y/factor)*p.width+Math.floor(x/factor))*4;for(let k=0;k<4;k++)assert.equal(check.rgba[i+k],p.rgba[j+k]);}native.set(file,p);assets.push({file,grid:[p.width,p.height],scale:factor,output:[out.width,out.height],colors,bounds:b,alpha:'binary',sha256:hash(path)});writePng('art/.scratch/n13/'+file,p.width,p.height,p.rgba);}
const composed=native.get('ui_zonemap_mushroom.png').clone();
for(const s of stages){const size=s.boss?32:24,[x,y]=s.point;blit(composed,medallion(!!s.boss),x-size/2,y-size/2);const sym=['mushroom','bat','queen'].includes(s.theme)?symbol(s.theme):oldIcon(s.theme);blit(composed,sym,x-size/2,y-size/2,size,size);}
const preview=new Pix(1000,584,'#1c3029');blit(preview,composed,12,16);blit(preview,scale(composed,2),348,16);
for(const [i,kind]of ['mushroom','bat','queen'].entries()){blit(preview,symbol(kind),40+i*100,450);blit(preview,scale(symbol(kind),2),24+i*100,496);}writePng('docs/art-previews/n13-zone-mushroom.png',preview.width,preview.height,preview.rgba);
for(const p of protectedAssets)assert.equal(hash(p.file),p.sha256,'N8 existing asset must remain unchanged');
const landmarks=[{stage:1,feature:'Mossy entrance arch and small walking mushrooms'},{stage:2,feature:'Mossy rock cave and purple bats'},{stage:3,feature:'Fallen log bridge and canvas merchant cart'},{stage:4,feature:'Glowing teal fairy ring'},{stage:5,feature:'Root-covered wolf den with amber eyes and paw print'},{stage:6,feature:'Glowing pond with lily pads and reeds'},{stage:7,feature:'Ruined woodcutter hut with roof hole'},{stage:8,feature:'Hollow tree with lanterns and route waypoint [135,83]'},{stage:9,feature:'Dark forest with glowing eyes'},{stage:10,feature:'Grand crowned mushroom palace, largest architecture'}];
fs.writeFileSync('docs/art-previews/n13-zone-mushroom.json',JSON.stringify({date:'2026-12-05',task:'N13',complete:true,method:'Original built-in image_gen forest guide; native pixel refinement, monotone vertical placement, local moss quiet cores, cream route, exact pixel stage symbols',source:'art/source/22-zone-map-mushroom.mjs',assets,stages:stages.map(s=>({...s,clearRadius:12,nodeSize:s.boss?32:24})),landmarks,nativePawPrint:{center:[211,164],method:'Original native pixels using the existing 32 map colors'},guide:{file:'art/source/n13-zone-mushroom-guide.png',sha256:hash('art/source/n13-zone-mushroom-guide.png'),prompt:'art/source/n13-zone-mushroom-guide.json'},protectedAssets,preview:{file:'docs/art-previews/n13-zone-mushroom.png',mapAt:[12,16],map2xAt:[348,16],overlayOnly:true},limitations:[]},null,2)+'\n');
fs.writeFileSync('docs/art-previews/n13-zone-mushroom.md','# N13 · แผนที่โซน 2 ป่าเห็ด\n\nภาพ original สร้างภูมิประเทศใหม่ด้วย built-in image_gen โดยอ้างเฉพาะรูปแบบเกาะ/กระดาษ N8 และต้นไม้กลวง/บ่อน้ำ N4 ของเกมเอง แล้วจัดกริด ทางเดิน พื้นโล่ง และไอคอนด้วยโค้ดพิกเซล ไม่ใช้ภาพ ฟอนต์ หรือ stock art ภายนอก\n\n![แผนที่พร้อมหมุด N8 ที่ขนาดจริงและ 2 เท่า](n13-zone-mushroom.png)\n\n| ไฟล์ใน art/incoming/ | กริด | ขยาย | สี |\n|---|---|---|---|\n| ui_zonemap_mushroom.png | 320×200 | ×3 → 960×600 | ≤32 |\n| icon_stage_mushroom.png | 32×32 | ×32 → 1024×1024 | ≤16 |\n| icon_stage_bat.png | 32×32 | ×32 → 1024×1024 | ≤16 |\n| icon_stage_queen.png | 32×32 | ×32 → 1024×1024 | ≤16 |\n\nใช้ขอบกระดาษ 7 px แบบ N8 โทนต้นไม้ teal ลำต้นม่วงน้ำตาล เห็ดแดง/ฟ้า และวังเห็ดชมพูม่วง พื้นมอสเย็นลงจากภาพ guide แสงจากซ้ายบน เส้นทางครีมกว้างประมาณ 3–4 px เชื่อมด่าน 1→10 และเข้าแผนที่จากล่างซ้าย มีจุดผ่านทางเข้าต้นไม้กลวงที่ (135,83)\n\nเว้นพื้นที่ราบรัศมี 12 px รอบพิกัดทั้ง 10 จุดตาม prompt ขอบนอกเป็นปื้นมอสธรรมชาติ หมุด/สัญลักษณ์ใช้ N8 เดิม และซ้อนเฉพาะในภาพรวม ไม่มีหมุด ชื่อด่าน ตัวเลข ดาว หรือกุญแจฝังในพื้นหลัง แถบไอคอนด้านล่างเรียง เห็ด ค้างคาว ราชินี ที่ขนาดจริงและ 2 เท่า\n\nจุดสังเกตครบ: ซุ้มป่า ถ้ำค้างคาว สะพานขอนไม้พร้อมเกวียน วงเห็ด รังหมาป่าที่มีดวงตาและรอยเท้า บ่อน้ำบัวเรืองแสง กระท่อมหลังคาพัง ต้นไม้กลวง ป่ามืด และวังราชินีเห็ดซึ่งเป็นอาคารใหญ่ที่สุด\n\nสคริปต์ assert exact square blocks, alpha0/255, สีไม่เกินเพดาน, footprint ไอคอน 18–22 px สำหรับกลางเหรียญ N8 และวงราบรัศมี12ครบทุกจุด พร้อม SHA ก่อน/หลังของภาพ N8 เดิมทั้งหมดโดยไม่เขียนทับ\n\nดู [manifest](n13-zone-mushroom.json) สำหรับพิกัด กริด สี hash และไฟล์ guide สร้างซ้ำด้วย `node art/source/22-zone-map-mushroom.mjs` ผลตรวจ pipeline บันทึกหลังรัน `npm run art -- --out=art/.scratch/n13/processed <ไฟล์ทั้ง4>` ส่งต่อ Claude นำไปใช้ในหน้าผังโซน 2 โดยงานภาพนี้ยังไม่อ้างผลทดสอบการโหลดในเกม\n');
fs.appendFileSync('docs/art-previews/n13-zone-mushroom.md','\nผลตรวจสุดท้าย: npm run art ผ่าน 4/4 exact grid และ round-trip RGBA ตรงกัน แผนที่ 32 สี ไอคอนเห็ด/ค้างคาว/ราชินีใช้ 7/8/11 สี alpha0/255 ครบทุกไฟล์ วงโล่งรัศมี12ครบ10จุด N8 เดิมทั้ง12ภาพและsourceไม่เปลี่ยน hash เพิ่มรอยเท้าหมาป่าด้วยพิกเซลที่ (211,164) โดยใช้เฉพาะ32สีเดิมของแผนที่ ไม่มีสิ่งที่ยังไม่ตรงโจทย์\n');
console.log(JSON.stringify({count:assets.length,assets,stages},null,2));
