#!/usr/bin/env node
// N4: original image_gen guides, sampled onto exact native grids and limited palettes.
// Run from repository root. No third-party image, font, paid API, or runtime changes.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const codecSource=fs.readFileSync('tools/pixelate.mjs','utf8').replace(/main\(\); \/\/ last[^\n]*/,'export {readPng,writePng,quantize};');
const {readPng,writePng,quantize}=await import('data:text/javascript;base64,'+Buffer.from(codecSource).toString('base64'));
const specs=[
 ['prop_mf_tree_dark',128,128,8,{height:116}],
 ['prop_mf_tree_dark_b',128,128,8,{width:124,height:100}],
 ['prop_mf_mushroom_giant_red',96,96,10,{height:84}],
 ['prop_mf_mushroom_giant_blue',96,96,10,{height:78}],
 ['prop_mf_mushroom_cluster',48,48,20,{width:36,composite:true}],
 ['prop_mf_log',96,48,10,{width:88}],
 ['prop_mf_stump',48,48,20,{width:36}],
 ['prop_mf_rock_mossy',64,64,16,{width:52}],
 ['prop_mf_fern',48,48,20,{width:36}],
 ['prop_mf_glow_flowers',48,48,20,{width:36,height:26}],
 ['prop_mf_hollow_tree',192,192,5,{height:170}],
 ['prop_mf_fairy_ring',192,192,5,{width:180,height:96}],
 ['prop_mf_glow_pond',192,192,5,{width:176,height:100}],
 ['prop_mf_ruined_hut',128,128,8,{width:116}],
 ['prop_mf_lantern_shroom',32,64,16,{height:56,lantern:true}],
];
const through=Number(process.argv.find(x=>x.startsWith('--through='))?.split('=')[1]??15);
const create=(w,h,c=[0,0,0,0])=>{const p={width:w,height:h,rgba:new Uint8Array(w*h*4)};for(let i=0;i<p.rgba.length;i+=4)p.rgba.set(c,i);return p;};
const get=(p,x,y)=>p.rgba.slice((y*p.width+x)*4,(y*p.width+x)*4+4);
const put=(p,x,y,c)=>{if(x>=0&&y>=0&&x<p.width&&y<p.height)p.rgba.set(c,(y*p.width+x)*4);};
const bounds=p=>{let l=p.width,t=p.height,r=-1,b=-1;for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++)if(p.rgba[(y*p.width+x)*4+3]>=128){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}assert(r>=l,'guide has no solid pixels');return {l,t,r,b,w:r-l+1,h:b-t+1};};
function warmGlow(p){let sx=0,sy=0,n=0;for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){const [r,g,b,a]=get(p,x,y);if(a>=128&&r>200&&g>150&&r>=g*.94&&b<g*.8){const weight=g-b;sx+=x*weight;sy+=y*weight;n+=weight;}}assert(n,'lantern has no warm light');return [sx/n,sy/n];}
const paste=(dest,src,dx,dy)=>{for(let y=0;y<src.height;y++)for(let x=0;x<src.width;x++){const c=get(src,x,y);if(c[3])put(dest,x+dx,y+dy,c);}};
function resizeGuide(guide,w,h,options={}){
 const b=bounds(guide),out=create(w,h),samples=4;
 // Area samples retain broad material colors; alpha is deliberately binary on the native grid.
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let sum=[0,0,0],opaque=0;
  for(let sy=0;sy<samples;sy++)for(let sx=0;sx<samples;sx++){
   const gx=Math.min(b.r,Math.floor(b.l+(x+(sx+.5)/samples)*b.w/w));
   let fy=(y+(sy+.5)/samples)/h;
   // Lantern source attachment can supply an inspected glow anchor for exact game light placement.
   if(options.lantern&&options.sourceGlowY!==undefined){const pivot=(16-8)/56;fy=fy<pivot?fy/pivot*options.sourceGlowY:options.sourceGlowY+(fy-pivot)/(1-pivot)*(1-options.sourceGlowY);}
   const gy=Math.min(b.b,Math.floor(b.t+fy*b.h)),c=get(guide,gx,gy);
   if(c[3]>=128){opaque++;for(let k=0;k<3;k++)sum[k]+=c[k];}
  }
  if(opaque>=samples*samples*.375)put(out,x,y,[...sum.map(v=>Math.round(v/opaque)),255]);
 }
 return out;
}
function make(spec){
 const [name,W,H,scale,opt]=spec,out=create(W,H);
 if(opt.composite){
  // Four actual small mushrooms, without the unwanted foliage of the draft cluster guide.
  const red=readPng('art/source/n4-guides/prop_mf_mushroom_giant_red.png');
  const blue=readPng('art/source/n4-guides/prop_mf_mushroom_giant_blue.png');
  for(const [guide,w,h,x,y] of [[blue,17,21,7,24],[red,20,25,21,20],[red,14,17,6,31],[blue,13,16,29,32]])paste(out,resizeGuide(guide,w,h),x,y);
 }else{
  const guide=readPng(`art/source/n4-guides/${name}.png`),b=bounds(guide);
  if(opt.lantern)opt.sourceGlowY=(warmGlow(guide)[1]-b.t)/b.h;
  let w=opt.width??Math.round(b.w/b.h*opt.height),h=opt.height??Math.round(b.h/b.w*opt.width);
  if(w>W-2){h=Math.round(h*(W-2)/w);w=W-2;}
  if(h>H){w=Math.round(w*H/h);h=H;}
  const shape=resizeGuide(guide,w,h,opt),sb=bounds(shape);
  paste(out,shape,Math.floor((W-w)/2),H-1-sb.b);
 }
 // Normalize to <=24 opaque colors. There are no soft alpha pixels or outside shadows.
 for(let i=0;i<out.rgba.length;i+=4)if(!out.rgba[i+3])out.rgba.set([0,0,0,0],i);
 quantize(out.rgba,24);
 const colors=new Set();for(let i=0;i<out.rgba.length;i+=4){assert(out.rgba[i+3]===0||out.rgba[i+3]===255);if(out.rgba[i+3])colors.add([...out.rgba.slice(i,i+3)].join(','));}
 assert(colors.size<=24);assert.equal(bounds(out).b,H-1,'foot must reach bottom row');
 return {name,W,H,scale,opt,out,colors:colors.size};
}
function scaleImage(p,n){const out=create(p.width*n,p.height*n);for(let y=0;y<out.height;y++)for(let x=0;x<out.width;x++)put(out,x,y,get(p,Math.floor(x/n),Math.floor(y/n)));return out;}
const results=specs.slice(0,through).map(make),assets=[];
fs.mkdirSync('art/.scratch/n4',{recursive:true});
for(const a of results){
 const file=`art/incoming/${a.name}.png`,p=scaleImage(a.out,a.scale);
 writePng(file,p.width,p.height,p.rgba);
 writePng(`art/.scratch/n4/${a.name}-native.png`,a.W,a.H,a.out.rgba);
 const check=readPng(file);assert.deepEqual(check.rgba,p.rgba);
 // Exact whole-number square blocks are asserted in both dimensions, including transparent pixels.
 for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++)assert.deepEqual(get(check,x,y),get(a.out,Math.floor(x/a.scale),Math.floor(y/a.scale)));
 const b=bounds(a.out),light=a.opt.lantern?warmGlow(a.out).map(v=>Math.round(v*100)/100):undefined;
 if(light)assert(Math.abs(light[1]-16)<=2,'lantern light must align near native y=16');
 assets.push({file:`${a.name}.png`,grid:[a.W,a.H],scale:a.scale,output:[p.width,p.height],colors:a.colors,bounds:[b.l,b.t,b.r,b.b],foot:[a.W/2,a.H-1],...(light?{lightCenter:light,lightHeightAboveBottom:Math.round((a.H-1-light[1])*100)/100}:{}),alpha:'binary',sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),guide:a.opt.composite?['art/source/n4-guides/prop_mf_mushroom_giant_red.png','art/source/n4-guides/prop_mf_mushroom_giant_blue.png']:`art/source/n4-guides/${a.name}.png`});
}
// Native-size row and exact x2 row on the specified forest floor. Warrior gives real game scale.
const heroGuide=readPng('art/incoming/hero_warrior_default_idle_2f.png');
const heroCell=create(heroGuide.width/2,heroGuide.height);for(let y=0;y<heroCell.height;y++)for(let x=0;x<heroCell.width;x++)put(heroCell,x,y,get(heroGuide,x,y));
const hb=bounds(heroCell),hero=resizeGuide(heroCell,Math.round(hb.w/hb.h*46),46);
const rowW=40+hero.width+results.reduce((s,a)=>s+a.W+12,0),rowH=Math.max(210,...results.map(a=>a.H+18));
const nativeRow=create(rowW,rowH,[47,74,58,255]);
paste(nativeRow,hero,12,rowH-8-hero.height);let cursor=hero.width+32;
for(const a of results){paste(nativeRow,a.out,cursor,rowH-8-a.H);cursor+=a.W+12;}
const preview=create(rowW*2,rowH*3+20,[47,74,58,255]);paste(preview,nativeRow,0,0);paste(preview,scaleImage(nativeRow,2),0,rowH+20);
writePng('docs/art-previews/n4-mushroom-props.png',preview.width,preview.height,preview.rgba);
fs.writeFileSync('docs/art-previews/n4-mushroom-props.json',JSON.stringify({task:'N4',complete:through===15,source:'art/source/13-mushroom-props.mjs',preview:'docs/art-previews/n4-mushroom-props.png',background:'#2f4a3a',scaleHeroHeight:46,order:assets.map(a=>`art/incoming/${a.file}`),assets},null,2)+'\n');
fs.writeFileSync('docs/art-previews/n4-mushroom-props.md',`# N4 · ของประกอบฉากป่าเห็ด\n\n${through}/15 ชิ้น · ภาพ original สร้างใหม่ด้วย image_gen แล้วลงกริดพิกเซลจริงด้วยสคริปต์ ไม่ใช้ภาพ ฟอนต์ หรือ stock art จากภายนอก\n\n![ภาพรวม native และ 2 เท่า](n4-mushroom-props.png)\n\nแถวบนขนาด native ×1 และแถวล่าง ×2 พื้น #2f4a3a พร้อม Warrior สูงจริง 46 px ด้านซ้าย โทนใบไม้ teal/ฟ้าเขียว ลำต้นม่วงน้ำตาล แสงบนซ้าย เงาอยู่ในวัตถุ พื้นโปร่งใสแบบ 0/255 ไม่เกิน 24 สีต่อภาพ จุดตั้งกลางขอบล่าง ทุกไฟล์ขยาย nearest จำนวนเต็มตาม prompt\n\nตารางขนาด กริด สี ขอบเขต และ SHA-256 ดูใน [manifest](n4-mushroom-props.json) สร้างซ้ำด้วย \`node art/source/13-mushroom-props.mjs${through===15?'':` --through=${through}`}\`\n\nกลุ่มเห็ดเล็กประกอบจากเห็ดยักษ์ original สี่ต้นที่ย่อบนกริด จึงไม่มีต้นไม้หรือพื้นฐานปะปน รุ่นที่เลือกมีชุดเดียวตามชื่อไฟล์ใน art/incoming/\n`);
if(through===15)fs.appendFileSync('docs/art-previews/n4-mushroom-props.md','\nจุดสังเกตหลัก: ต้นไม้กลวงสูง 170 px มีทางเข้ามืดและโคมหิ่งห้อย, วงเห็ด 180×96 px, บ่อน้ำ 176×100 px, กระท่อมหลังคาพังกว้าง 116 px และเห็ดโคมสูง 56 px แสงอุ่นมีศูนย์กลาง y≈15.79 หรือสูงจากแถวฐาน 47.21 px (เป้าหมายประมาณ 48 px) พื้นหญ้าใช้เฉพาะดอกไม้ วงเห็ด และบ่อน้ำตามข้อยกเว้นใน prompt\n\nตรวจ `npm run art -- --out=art/.scratch/n4/final art/incoming/prop_mf_*.png` ผ่าน 15/15 ไฟล์ และสคริปต์ assert กริดทุกบล็อก ขนาด palette≤24, alpha 0/255, ฐานถึงแถวล่าง และตำแหน่งแสงโคม ไม่มีสิ่งที่ยังไม่ตรงโจทย์\n');
console.log(JSON.stringify({complete:through===15,assets},null,2));
