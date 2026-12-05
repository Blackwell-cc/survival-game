#!/usr/bin/env node
// N10: original built-in image_gen pose guides -> real native pixel sprite sheets.
// No external imagery/fonts, no changes to shared tools, runtime or game code.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const code=fs.readFileSync('tools/pixelate.mjs','utf8').replace(/main\(\); \/\/ last[^\n]*/,'export {readPng,writePng,removeBackground,removeSpecks,solidBounds,sampleCells,addOutline,quantize};');
const {readPng,writePng,removeBackground,removeSpecks,solidBounds,sampleCells,addOutline,quantize}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const get=(p,x,y)=>p.rgba.slice((y*p.width+x)*4,(y*p.width+x)*4+4);
const put=(p,x,y,c)=>{if(x>=0&&y>=0&&x<p.width&&y<p.height)p.rgba.set(c,(y*p.width+x)*4);};
function canvas(w,h,c=[0,0,0,0]){const p={width:w,height:h,rgba:new Uint8Array(w*h*4)};for(let i=0;i<w*h;i++)p.rgba.set(c,i*4);return p;}
function crop(p,x,y,w,h){const o=canvas(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++)put(o,i,j,get(p,x+i,y+j));return o;}
function scale(p,n){const o=canvas(p.width*n,p.height*n);for(let y=0;y<o.height;y++)for(let x=0;x<o.width;x++)put(o,x,y,get(p,Math.floor(x/n),Math.floor(y/n)));return o;}
function paste(dst,src,x,y){for(let j=0;j<src.height;j++)for(let i=0;i<src.width;i++){const c=get(src,i,j);if(c[3])put(dst,x+i,y+j,c);}}
function bounds(p){const b=solidBounds(p);return{x:b.x,y:b.y,w:b.w,h:b.h,bottom:b.y+b.h-1};}
// Native leg correction after quantization: retain approved heads, body, gear and frame 0.
// Colors come only from the already-quantized sheet, and copied boots keep the original texture.
function alternateLegs(p,name,colors){
 const original=crop(p,0,0,p.width,p.height),out=canvas(p.width,p.height);
 const color=hex=>{const rgb=hex.match(/../g).map(v=>parseInt(v,16));return colors.reduce((best,c)=>!best||rgb.reduce((s,v,k)=>s+(v-c[k])**2,0)<rgb.reduce((s,v,k)=>s+(v-best[k])**2,0)?c:best,null);};
 const ink=color('201211'),brown=color('522f2a'),shade=color('75412d'),pants=color('9a6340'),highlight=color('b66c46');
 function poly(points,c,border=ink){const mask=new Uint8Array(p.width*p.height);for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const[a,b]=points[i],[d,e]=points[j];if((b>y+.5)!==(e>y+.5)&&x+.5<(d-a)*(y+.5-b)/(e-b)+a)inside=!inside;}if(inside)mask[y*p.width+x]=1;}const has=(x,y)=>x>=0&&y>=0&&x<p.width&&y<p.height&&mask[y*p.width+x];for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++)if(has(x,y))put(out,x,y,border&&(!has(x-1,y)||!has(x+1,y)||!has(x,y-1)||!has(x,y+1))?border:c);}
 const line=(x0,y0,x1,y1,c)=>{let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,err=dx+dy;for(;;){put(out,x0,y0,c);if(x0===x1&&y0===y1)break;const e=2*err;if(e>=dy){err+=dy;x0+=sx;}if(e<=dx){err+=dx;y0+=sy;}}};
 if(name==='mon_bandit_move_2f'){
  // Far knee swings up/right; near leg takes the left-hand support point.
  const cloth=color('403f2e'),clothLight=color('835c3f'),boot=color('542f30'),bootLight=color('8c4b3f');
  poly([[30,47],[34,47],[39,49],[38,52],[34,52],[31,50]],cloth);line(33,48,36,50,clothLight);
  poly([[36,49],[39,49],[40,50],[44,50],[44,52],[39,54],[35,52]],boot);line(38,50,42,51,bootLight);
  poly([[25,47],[31,48],[29,51],[26,55],[22,55],[22,52]],cloth);line(26,49,24,52,clothLight);
  paste(out,crop(original,33,51,10,6),21,51);
  // Keep all approved upper-body pixels, including cloak and waist, exactly as before.
  for(let y=0;y<48;y++)for(let x=0;x<p.width;x++)put(out,x,y,get(original,x,y));
 }else{
  // The far leg reaches forward, while the near buckled boot plants under/back of the hips.
  poly([[79,125],[90,123],[112,132],[124,140],[116,146],[105,139],[92,133],[80,132]],shade);
  line(88,127,111,136,brown);paste(out,crop(original,41,136,29,19),109,131);
  poly([[98,122],[111,127],[101,134],[94,141],[83,145],[77,139],[85,132]],pants);
  poly([[98,126],[104,128],[98,134],[90,140],[84,141],[88,134]],highlight,null);
  // The support boot has a flat sole. Reusing the upward-tilted old boot would plant only its heel.
  poly([[80,136],[89,136],[92,142],[99,144],[106,147],[108,150],[108,153],[104,155],[77,155],[74,152],[76,146],[79,143]],brown);
  poly([[81,138],[88,138],[89,144],[84,148],[78,149],[79,144]],color('7b4439'),null);
  poly([[87,145],[96,146],[104,149],[105,151],[99,153],[80,153],[78,151]],color('492924'),null);
  line(88,146,101,149,color('7b4439'));line(78,153,103,153,color('3c221e'));
  poly([[79,138],[87,137],[92,139],[91,143],[84,145],[80,144]],color('e39f4c'),brown);
  poly([[82,140],[87,139],[89,140],[88,142],[84,143],[82,142]],brown,null);
  // Everything above the leg roots is immutable. Restore the original coat-tail contour on top.
  for(let y=0;y<128;y++)for(let x=0;x<p.width;x++)put(out,x,y,get(original,x,y));
  const coat=[[128,0,87],[129,0,87],[130,51,87],[131,53,87],[132,55,87],[133,57,86],[134,60,86],[135,62,85],[136,65,84],[137,70,83],[138,76,81]];
  for(const[y,x0,x1]of coat)for(let x=x0;x<=x1;x++)put(out,x,y,get(original,x,y));
 }
 const immutableRows=name==='mon_bandit_move_2f'?48:128;
 for(let y=0;y<immutableRows;y++)for(let x=0;x<p.width;x++)assert.deepEqual(get(out,x,y),get(original,x,y),name+' immutable upper body');
 return out;
}
const defs=[
 {name:'mon_bandit_move_2f',cell:64,count:2,ground:56,heights:[38,38],maxColors:16},
 {name:'mon_bandit_archer_move_2f',cell:64,count:2,ground:56,heights:[38,38],maxColors:16},
 {name:'boss_bandit_chief_move_2f',cell:160,count:2,ground:154,heights:[128,128],maxColors:24},
 // Raised club adds 17px above the unchanged body; the slam stays wide and low.
 {name:'boss_bandit_chief_attack_2f',cell:160,count:2,ground:154,heights:[145,128],maxColors:24},
 {name:'prop_caravan_wagon_move_2f',cell:96,count:2,ground:90,width:88,maxColors:24,trim:[24,190,24,150]},
 {name:'prop_caravan_wagon_broken',cell:96,count:1,ground:90,width:88,maxColors:24,scale:8},
];
const sheets=[],assets=[];
for(const d of defs){
 const guide=readPng('art/source/night/bandit-guides/'+d.name+'.png');
 const cellWidth=Math.floor(guide.width/d.count),frames=[];
 for(let f=0;f<d.count;f++){
  let p=crop(guide,cellWidth*f,0,cellWidth,guide.height);
  if(d.trim){const[l,t,r,b]=d.trim;p=crop(p,l,t,p.width-l-r,p.height-t-b);}
  removeBackground(p);removeSpecks(p);const b=solidBounds(p);assert(b,d.name+' visible guide');
  const cell=d.width?b.w/d.width:b.h/d.heights[f],s=sampleCells(p,b,cell);
  const sb=solidBounds({width:s.w,height:s.h,rgba:s.rgba});
  const small=crop({width:s.w,height:s.h,rgba:s.rgba},sb.x,sb.y,sb.w,sb.h);
  assert(small.width<=d.cell-2&&small.height<=d.ground-1,d.name+' fits cell');
  const out=canvas(d.cell,d.cell);paste(out,small,Math.floor((d.cell-small.width)/2),d.ground-small.height);
  addOutline({w:d.cell,h:d.cell,rgba:out.rgba});
  for(let y=d.ground+1;y<d.cell;y++)for(let x=0;x<d.cell;x++)put(out,x,y,[0,0,0,0]);
  // Stand the lowest pixel on the exact game baseline even for pre-outlined guides.
  const ob=bounds(out),dy=d.ground-ob.bottom,aligned=canvas(d.cell,d.cell);paste(aligned,out,0,dy);frames.push(aligned);
 }
 const sheet=canvas(d.cell*d.count,d.cell);frames.forEach((p,i)=>paste(sheet,p,i*d.cell,0));
 quantize(sheet.rgba,d.maxColors);const palette=new Set();
 for(let i=0;i<sheet.rgba.length;i+=4){assert([0,255].includes(sheet.rgba[i+3]));if(sheet.rgba[i+3])palette.add(sheet.rgba.subarray(i,i+4).join(','));}
 assert(palette.size<=d.maxColors);const finalFrames=frames.map((_,i)=>crop(sheet,i*d.cell,0,d.cell,d.cell));
 if(['mon_bandit_move_2f','boss_bandit_chief_move_2f'].includes(d.name)){
  finalFrames[1]=alternateLegs(finalFrames[1],d.name,[...palette].map(c=>c.split(',').map(Number)));
  for(let y=0;y<d.cell;y++)for(let x=0;x<d.cell;x++)put(sheet,x+d.cell,y,get(finalFrames[1],x,y));
  for(let i=0;i<sheet.rgba.length;i+=4)if(sheet.rgba[i+3])assert(palette.has(sheet.rgba.subarray(i,i+4).join(',')),d.name+' correction uses existing palette');
 }
 const frameBounds=finalFrames.map(p=>{const b=bounds(p);assert.equal(b.bottom,d.ground);assert(b.x>0&&b.y>0&&b.x+b.w<p.width,d.name+' no crop');return b;});
 if(d.count===2)assert(!Buffer.from(finalFrames[0].rgba).equals(Buffer.from(finalFrames[1].rgba)),d.name+' different frames');
 const expanded=scale(sheet,d.scale??1);writePng('art/incoming/'+d.name+'.png',expanded.width,expanded.height,expanded.rgba);
 assets.push({file:d.name+'.png',grid:[sheet.width,sheet.height],scale:d.scale??1,output:[expanded.width,expanded.height],cell:d.cell,frames:frameBounds,colors:palette.size,baseline:d.ground,method:d.count===2?'native-sheet copied unchanged':'exact-grid single prop',...(['mon_bandit_move_2f','boss_bandit_chief_move_2f'].includes(d.name)?{nativeLegCorrection:{frame:1,immutableRows:[0,d.cell===64?47:127],nearBootGroundRow:d.ground,farBootLowestRow:d.cell===64?53:149,method:'Post-quantization native pixel articulation and original boot pixels; existing palette only'}}:{})});
 sheets.push({d,sheet,frames:finalFrames});console.log(d.name, sheet.width+'x'+sheet.height,palette.size+' colors',JSON.stringify(frameBounds));
}
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const approvedFirstFrames={mon_bandit_move_2f:'250475f1907ef8ddee384c47467149f695ac618b284646676e5291f2113493d0',boss_bandit_chief_move_2f:'16af0eeb79ff875031be2639040b7f7eb12a72f92f32b6d46185553e2e7cdad4'};
const approvedOtherFiles={mon_bandit_archer_move_2f:'5f1c54089f7955472dda843c2a9eabd47a329a1cb46cf39ec0018dc74a0c5871',boss_bandit_chief_attack_2f:'1475a5a6c570c031f706ed8ceaee7900cbdc42897229bb4dfc6ee2f39c7bf704',prop_caravan_wagon_move_2f:'e4c5e75f39eeb7e0bd28877a044535d8481a42cf9098839ea9b187c5f1386272',prop_caravan_wagon_broken:'e98eca049994a2f862feb146d9cb9ac1d3b32c03b9738bc83b864fe44a2059a1'};
const preservedFirstFrames=Object.entries(approvedFirstFrames).map(([name,before])=>{const after=sha(sheets.find(s=>s.d.name===name).frames[0].rgba);assert.equal(after,before,name+' approved frame 0');return{file:name+'.png',before,after,byteIdentical:true};});
const preservedOtherFiles=Object.entries(approvedOtherFiles).map(([name,before])=>{const after=sha(fs.readFileSync('art/incoming/'+name+'.png'));assert.equal(after,before,name+' unaffected file');return{file:name+'.png',before,after,byteIdentical:true};});
fs.writeFileSync('docs/art-previews/n10-bandits-caravan.json',JSON.stringify({date:'2026-12-05',task:'N10',method:'Original built-in image_gen guides; true pixel sampling, material outline, global palette per sheet, native sheets and exact x8 broken prop; corrected native second-frame running legs after quantization',assets,legCorrectionVerification:{date:'2026-12-05',preservedFirstFrames,preservedOtherFiles}},null,2)+'\n');
const bg=[29,43,38,255],ink=[244,235,207,255];
const font={A:'010101111101101',B:'110101110101110',C:'111100100100111',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'111100101101111',H:'101101111101101',I:'111010010010111',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'101111111111101',O:'010101101101010',P:'110101110100100',R:'110101110101101',S:'111100111001111',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101','0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','8':'111101111101111','9':'111101111001111','/':'001001010100100'};
function label(p,s,x,y,n=3){for(const ch of s){const a=font[ch];if(a)for(let j=0;j<5;j++)for(let i=0;i<3;i++)if(a[j*3+i]==='1')for(let dy=0;dy<n;dy++)for(let dx=0;dx<n;dx++)put(p,x+i*n+dx,y+j*n+dy,ink);x+=4*n;}}
const hero=crop(readPng('art/incoming/hero_warrior_default_idle_2f.png'),0,0,64,64),king=crop(readPng('art/incoming/boss_slime_king_move_2f.png'),0,0,160,160);
const preview=canvas(2300,1900,bg);
const rows=[[24,44],[580,44],[24,386],[24,1060],[1400,1060],[1840,1500]];
const titles=['BANDIT / 64X64','ARCHER / 64X64','CHIEF MOVE / 160X160','CHIEF ATTACK / 160X160','WAGON WALK / 96X96','WAGON BROKEN / 96X96'];
for(let i=0;i<sheets.length;i++){const[x,y]=rows[i],s=sheets[i];paste(preview,scale(s.sheet,4),x,y);label(preview,titles[i],x,y-24);const base=y+(s.d.ground+1)*4;for(let xx=x;xx<x+s.sheet.width*4;xx++)if(xx%8<4)put(preview,xx,base,[106,141,101,255]);}
paste(preview,scale(hero,4),1120,44+(56-54)*4);label(preview,'WARRIOR / 4X',1120,20);
paste(preview,scale(king,4),1440,386);label(preview,'SLIME KING / 4X',1440,362);
paste(preview,scale(hero,4),1400,1060+(154-54)*4);
writePng('docs/art-previews/n10-bandits-caravan.png',preview.width,preview.height,preview.rgba);
// Reuse our own native GIF encoder from N3 without executing its asset generation.
const n3=fs.readFileSync('art/source/12-mushroom-monsters.mjs','utf8');
const gifCode=n3.slice(n3.indexOf('function gif('),n3.indexOf('const animated='));
const {gif}=await import('data:text/javascript;base64,'+Buffer.from("import fs from 'node:fs';import assert from 'node:assert/strict';"+gifCode+'export {gif};').toString('base64'));
const loops=[0,1].map(f=>{const p=canvas(1020,850,bg);label(p,'BANDIT',20,14,2);label(p,'ARCHER',240,14,2);label(p,'WAGON',470,14,2);label(p,'WARRIOR',810,14,2);paste(p,scale(sheets[0].frames[f],3),20,58);paste(p,scale(sheets[1].frames[f],3),240,58);paste(p,scale(sheets[4].frames[f],3),470,28);paste(p,scale(hero,3),810,64);label(p,'CHIEF MOVE',20,338,2);label(p,'CHIEF ATTACK',520,338,2);paste(p,scale(sheets[2].frames[f],3),20,360);paste(p,scale(sheets[3].frames[f],3),520,360);return p;});
gif('docs/art-previews/n10-bandits-caravan.gif',loops);
