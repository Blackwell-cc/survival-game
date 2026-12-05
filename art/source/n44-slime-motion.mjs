// N44: normalize separately generated animation poses, assemble native sheets and previews.
// This file does not create motion by warping a single frame: every pose comes from image_gen.
// Usage: node art/source/n44-slime-motion.mjs <local source directory>
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const codec=fs.readFileSync('tools/pixelate.mjs','utf8').replace(/main\(\); \/\/ last[^\n]*/,'export {readPng,writePng};');
const {readPng,writePng}=await import('data:text/javascript;base64,'+Buffer.from(codec).toString('base64'));
const art=fs.readFileSync('art/source/08-gear-icons.mjs','utf8'),gs=art.indexOf('const glyphs='),ge=art.indexOf('\nconst preview=',gs);
const {glyphs}=await import('data:text/javascript;base64,'+Buffer.from(art.slice(0,art.indexOf('const items=['))+art.slice(gs,ge)+'\nexport {glyphs};').toString('base64'));
const gifFunction=fs.readFileSync('art/source/15-hero-actions.mjs','utf8').split('\n').find(s=>s.startsWith('function gif(file,frames,delays)'));
const {gif}=await import('data:text/javascript;base64,'+Buffer.from("import fs from 'node:fs';import assert from 'node:assert/strict';\n"+gifFunction+'\nexport {gif};').toString('base64'));
const color=h=>[...h.slice(1).match(/../g).map(n=>parseInt(n,16)),255];
const palettes={green:['#0a4d0d','#06382b','#102b1a','#075248','#08776b','#069b8d','#3ec884','#5fb83c','#84d933','#a2f320','#c5f95d','#d6ff94','#edf9a5','#fdfaee','#b56c5a'],poison:['#301c3d','#0a2d07','#143b29','#30613e','#5a8e69','#70ad56','#9bdd59','#d7f797','#482255','#6a3479','#935aa3','#b372bd','#cda6d8','#f5e8f4','#b8f44b']};
const hopNames=['rest','gather','take-off','rising','top','falling','impact','rebound'];
const deathNames=['hit eyes closing','sagging','melting drips','eyeless puddle','smaller puddle and bubbles','thin stain and droplets'];
const specs=[
 ['green','hop',8,'exec-624c725e-be52-4b12-ae77-e53b69ff7f5e.png',[[15,249],[282,529],[576,771],[829,1042],[1094,1326],[1388,1572],[1614,1889],[1921,2156]],[[36,28],[38,22],[30,37],[32,33],[36,29],[31,35],[42,18],[39,25]],hopNames],
 ['green','attack',6,'exec-91c75c4f-8836-4281-93f9-3805d7dacf3a.png',[[32,268],[336,617],[684,961],[998,1374],[1441,1778],[1851,2107]],[[36,25],[40,20],[38,29],[42,20],[42,17],[37,27]],['start crouch','deep crouch','launch right','mid lunge face first','landing squash','settle']],
 ['green','hurt',2,'exec-f42bac73-f52d-493b-8b8a-c9bfeae154c4.png',[[131,828],[1023,1586]],[[42,21],[36,28]],['hit squeeze eyes','recover']],
 ['green','death',6,'exec-ceb6b7ff-b991-4083-8489-8fe3d5b7fb74.png',[[19,358],[386,712],[751,1049],[1101,1422],[1495,1753],[1854,2123]],[[42,19],[40,17],[39,16],[38,9],[30,12],[26,5]],deathNames],
 ['poison','hop',8,'exec-4a6578d1-4eed-4c69-b4cf-eb99569860bd.png',[[31,267],[296,548],[591,767],[817,1018],[1071,1292],[1343,1530],[1571,1851],[1885,2127]],[[36,32],[38,25],[30,41],[32,36],[36,33],[31,39],[42,22],[39,28]],hopNames],
 ['poison','attack',6,'exec-b047fb05-788e-4225-bc22-3b6c86273439.png',[[23,314],[381,686],[724,1068],[1104,1423],[1457,1793],[1842,2142]],[[36,32],[38,34],[40,36],[41,29],[42,22],[36,31]],['puff up','cheeks full','fullest green mouth','spit recoil small attached drip','recoil squash','settle smug']],
 ['poison','hurt',2,'exec-c1189c7a-8268-40ef-9acb-2e386d6d6f01.png',[[200,808],[1063,1549]],[[42,24],[36,33]],['hit squeeze eyes','recover']],
 ['poison','death',6,'exec-84107469-71a3-4595-95a8-60863e80d994.png',[[31,376],[406,723],[765,1066],[1095,1466],[1523,1789],[1836,2141]],[[42,20],[40,19],[39,18],[38,12],[30,9],[26,5]],deathNames]
].map(([species,motion,count,source,crops,dimensions,labels])=>({species,motion,count,source,crops,dimensions,labels,file:`mon_slime_${species}_${motion}_${count}f.png`}));
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const protectedFiles=['mon_slime_green_move_2f.png','mon_slime_poison_move_2f.png','boss_slime_king_move_2f.png','boss_slime_king_jump_2f.png'].map(f=>({file:'public/assets/'+f,sha256:hash('public/assets/'+f)}));
const canvas=(w,h,c)=>{const o={width:w,height:h,rgba:new Uint8Array(w*h*4)};if(c)for(let i=0;i<o.rgba.length;i+=4)o.rgba.set(color(c),i);return o;};
function blit(d,s,dx,dy,k=1){for(let y=0;y<s.height*k;y++)for(let x=0;x<s.width*k;x++){const i=(Math.floor(y/k)*s.width+Math.floor(x/k))*4;if(!s.rgba[i+3])continue;d.rgba.set(s.rgba.subarray(i,i+4),((y+dy)*d.width+x+dx)*4);}}
function text(p,s,x,y,k=1){for(const ch of s.toUpperCase()){const rows=glyphs[ch];if(rows)for(let yy=0;yy<7;yy++)for(let xx=0;xx<5;xx++)if(rows[yy][xx]==='1')for(let a=0;a<k;a++)for(let b=0;b<k;b++)p.rgba.set(color('#fdfaee'),((y+yy*k+b)*p.width+x+xx*k+a)*4);x+=6*k;}}
function line(p,x,y,w,c){for(let i=0;i<w;i++)p.rgba.set(color(c),(y*p.width+x+i)*4);}
const assets=[],all=[];
for(const s of specs){
 const input=process.argv[2]+'/'+s.source,p=readPng(input),frames=[],meta=[],palette=palettes[s.species].map(color);
 for(let fi=0;fi<s.count;fi++){
  const [x0,x1]=s.crops[fi];let y0=p.height,y1=-1;
  for(let y=0;y<p.height;y++)for(let x=x0;x<=x1;x++)if(p.rgba[(y*p.width+x)*4+3]>=128){y0=Math.min(y0,y);y1=Math.max(y1,y);}
  const [tw,th]=s.dimensions[fi],sx=x1-x0+1,sy=y1-y0+1,ox=Math.floor((48-tw)/2),oy=46-th,n=canvas(48,48);
  for(let y=0;y<th;y++)for(let x=0;x<tw;x++){
   const px=Math.min(x1,Math.floor(x0+(x+.5)*sx/tw)),py=Math.min(y1,Math.floor(y0+(y+.5)*sy/th)),i=(py*p.width+px)*4;
   if(p.rgba[i+3]<128)continue;
   let best=palette[0],dist=Infinity;for(const c of palette){const d=(c[0]-p.rgba[i])**2+(c[1]-p.rgba[i+1])**2+(c[2]-p.rgba[i+2])**2;if(d<dist){dist=d;best=c;}}
   n.rgba.set(best,((oy+y)*48+ox+x)*4);
  }
  // Align actual opaque silhouette, including tiny final stains, to the requested baseline.
  let low=-1;for(let y=0;y<48;y++)for(let x=0;x<48;x++)if(n.rgba[(y*48+x)*4+3])low=y;
  let final=n;if(low!==45){final=canvas(48,48);blit(final,n,0,45-low);}
  let bounds=[48,48,-1,-1],opaquePixels=0;
  for(let y=0;y<48;y++)for(let x=0;x<48;x++)if(final.rgba[(y*48+x)*4+3]){bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],y);opaquePixels++;}
  assert.equal(bounds[3],45);assert(bounds[0]>=2&&bounds[2]<=45&&bounds[1]>=2);
  frames.push(final);meta.push({index:fi,pose:s.labels[fi],bounds,baseline:45,opaquePixels,sourceCrop:[x0,y0,x1,y1],normalizedBox:[tw,th],sha256:crypto.createHash('sha256').update(final.rgba).digest('hex')});
 }
 const sheet=canvas(s.count*48,48);frames.forEach((p,i)=>blit(sheet,p,i*48,0));writePng('art/incoming/'+s.file,sheet.width,48,sheet.rgba);
 const used=new Set();for(let i=0;i<sheet.rgba.length;i+=4)if(sheet.rgba[i+3])used.add('#'+Buffer.from(sheet.rgba.subarray(i,i+3)).toString('hex'));assert(used.size<=16);
 assets.push({file:s.file,path:'art/incoming/'+s.file,grid:[sheet.width,48],size:[sheet.width,48],scale:1,cell:48,frameCount:s.count,frames:meta,baseline:45,colors:used.size,palette:[...used],sha256:hash('art/incoming/'+s.file),sourceMode:'built-in image_gen multi-pose strip + native pixel normalization; every pose separately drawn in source strip',sourceSha256:hash(input),sourceGeneration:s.source,motion:s.motion,species:s.species});all.push({s,sheet,frames});
}
const preview=canvas(1580,1860,'#7aa05a');text(preview,'N44 GREEN AND POISON SLIME MOTION - TRUE 48 PX CELLS',16,14,2);
for(let row=0;row<all.length;row++){
 const {s,sheet}=all[row],top=56+row*222;text(preview,s.species+' '+s.motion+' '+s.count+'F',16,top,2);line(preview,16,top+26+45*4,sheet.width*4,'#d6e6ad');blit(preview,sheet,16,top+26,4);
}
writePng('docs/art-previews/n44-slime-family.png',preview.width,preview.height,preview.rgba);
const animated=[];
for(let t=0;t<24;t++){
 const p=canvas(448,930,'#7aa05a');
 for(let i=0;i<all.length;i++){const a=all[i],x=16+(i>=4?216:0),y=12+(i%4)*230;text(p,a.s.species+' '+a.s.motion,x,y);line(p,x,y+22+180,192,'#d6e6ad');blit(p,a.frames[t%a.s.count],x,y+22,4);}
 animated.push(p);
}
gif('docs/art-previews/n44-slime-family.gif',animated,animated.map(()=>10));
for(const ref of protectedFiles)assert.equal(hash(ref.file),ref.sha256);
const manifest={date:'2026-12-05',task:'N44',complete:true,source:'art/source/n44-slime-motion.mjs',sourcePrompts:'art/source/n44-prompts.json',referenceDisclosure:'Owner attached green picture is not present in this chat; followed complete written brief and inspected four own canonical sheets only.',assets,protectedFiles,preview:{png:'docs/art-previews/n44-slime-family.png',gif:'docs/art-previews/n44-slime-family.gif',scale:4,background:'#7aa05a',baselineLine:45,gifFrameMs:100,gifFrames:animated.length},notes:['Every pose is image_gen-authored, then independently cropped/resampled to the specification and quantized to one family palette per species. No single rest pose was rigid-warped to create the animation.','All air poses stand on native row45. Runtime supplies lift and ground shadow; no ground shadow is present in assets.','Death frames3-5 are eyeless goo. Green stage4 has bubbles that rise above its shrinking puddle.','Existing canonical move_2f and King sheets were inspected read-only, hash-protected, and not replaced. No runtime/integration claim.'],validation:{pipeline:'pending',visual:'pending'}};
fs.writeFileSync('docs/art-previews/n44-slime-family.json',JSON.stringify(manifest,null,2)+'\n');
fs.writeFileSync('docs/art-previews/n44-slime-family.md','# N44 — ครอบครัวสไลม์เขียวและพิษ\n\nครบ8แผ่นตามprompt53 ช่อง48px nativeไม่ขยาย พื้นโปร่งใสalpha0/255 แสงบนซ้าย ขอบเข้ม1px ไม่ใส่เงาพื้น ทุกเฟรมรวมท่าลอยใช้เท้าแถว45 เกมยกภาพเอง\n\n![แผ่นเฟรมทั้งหมด×4](n44-slime-family.png)\n\n![ภาพเคลื่อนไหว100msต่อเฟรม](n44-slime-family.gif)\n\n| ไฟล์ | เฟรม | สี | ขนาด |\n|---|---:|---:|---|\n'+assets.map(a=>'| `'+a.file+'` | '+a.frameCount+' | '+a.colors+' | '+a.size.join('×')+' |').join('\n')+'\n\nจังหวะhop:0พัก1ย่อ2พุ่งขึ้น3ขึ้น4ยอด5ลง6กระแทก7คืนตัว. Greenโจมตีพุ่งขวา;Poisonพองแก้ม/พ่น/หดกลับ ไม่มีลูกเมือกลอยซ้ำกับเอฟเฟกต์เกม. Hurtตาหยี;deathค่อยยุบเป็นเมือกและตาหายช่วง3–5.\n\nต้นฉบับทุกposeสร้างแยกในstripด้วยbuilt-in image_genตามprompt53 แล้วcrop/nearest-resample/quantize/alignbaselineเพื่อส่งnative48px ไม่ได้บีบยืดภาพพักเฟรมเดียวเป็นทุกท่า. ภาพเขียวของเจ้าของไม่ปรากฏในแชตนี้จึงใช้คำบรรยายกับcanonical4ภาพของเราเท่านั้น. เก็บhashภาพเดิมเพื่อยืนยันว่าไม่แก้.\n\nสถานะ: รอตรวจpipelineและหัวหน้าตรวจภาพ ไม่อ้างว่าเข้าเกมแล้ว\n');
console.log(JSON.stringify(assets.map(a=>({file:a.file,size:a.size,colors:a.colors,frames:a.frames.map(f=>({pose:f.pose,bounds:f.bounds,pixels:f.opaquePixels}))})),null,2));
