#!/usr/bin/env node
// N1c original native-grid NPCs, no external art/fonts or edits to player sheets.
// node art/source/10-hub-npcs.mjs --limit=5  (checkpoint), omit flag for all eight.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const library=fs.readFileSync('tools/pixelate.mjs','utf8').replace(/main\(\); \/\/ last[^\n]*/,'export {readPng,writePng};');
const {readPng,writePng}=await import('data:text/javascript;base64,'+Buffer.from(library).toString('base64'));
const rgb=c=>[...c.slice(1).match(/../g).map(v=>parseInt(v,16)),255];
class Pix{
 constructor(w,h){this.w=w;this.h=h;this.rgba=new Uint8Array(w*h*4);}
 set(x,y,c){assert(Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<this.w&&y<this.h,`in bounds ${x},${y}`);this.rgba.set(typeof c==='string'?rgb(c):c,(y*this.w+x)*4);}
 get(x,y){return this.rgba.slice((y*this.w+x)*4,(y*this.w+x)*4+4);}
 rect(x,y,w,h,c){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)this.set(i,j,c);}
 poly(points,c,border=null){const mask=new Uint8Array(this.w*this.h);for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const[a,b]=points[i],[d,e]=points[j];if((b>y+.5)!==(e>y+.5)&&x+.5<(d-a)*(y+.5-b)/(e-b)+a)inside=!inside;}if(inside)mask[y*this.w+x]=1;}const has=(x,y)=>x>=0&&y>=0&&x<this.w&&y<this.h&&mask[y*this.w+x];for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++)if(has(x,y)){const edge=!has(x-1,y)||!has(x+1,y)||!has(x,y-1)||!has(x,y+1);this.set(x,y,border&&edge?border:typeof c==='function'?c(x,y):c);}}
 line(x0,y0,x1,y1,c,width=1){let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,err=dx+dy;for(;;){this.rect(x0,y0,width,width,c);if(x0===x1&&y0===y1)break;const e=2*err;if(e>=dy){err+=dy;x0+=sx;}if(e<=dx){err+=dx;y0+=sy;}}}
}
const palettes={
 guard:['#322e36','#8f533a','#b77a4b','#dfab6b','#444959','#8794a7','#c9d0d5','#24466e','#3d72ab','#6b9ccc','#9a957d','#d9d5b4','#fff0cd','#dfb34f','#805639','#b5bec7'],
 apothecary:['#302b3b','#b27857','#dda77a','#f4c99c','#234b41','#3f8563','#7eaf78','#49315f','#79508d','#ad79b0','#a09c8e','#dedbbd','#fff1d4','#cc565e','#77533e','#70b6c5'],
 trainer:['#382d36','#956044','#c48b5c','#e8b887','#56596a','#a0a6b2','#d8dbd5','#6f303c','#a74850','#d8796a','#9b998d','#d7d2ba','#fff0cd','#d7a74d','#79553d','#91a5b4'],
 blacksmith:['#352b32','#a06742','#d09462','#efbd88','#6c382d','#a85836','#d78a43','#654333','#8b6243','#bb8b59','#a9a28a','#ded6b6','#fff1ce','#d6a246','#8b5a37','#9aa8b4'],
 stylist:['#402b3d','#b57c62','#e3ad88','#f6ccb0','#843d69','#bc608d','#e797b6','#7b405d','#b86e90','#dda0b5','#b1a18a','#e8dcc0','#fff3da','#d6ae57','#80573e','#a3adb4'],
 merchant:['#382d32','#a16b49','#d29868','#efbd8b','#4d352e','#805235','#b8834a','#294d3d','#507950','#87a56a','#a59775','#d9ceaa','#fff0c8','#e3b34e','#95683c','#a8a994'],
 elder:['#38343e','#a37155','#d7a17b','#f0c6a0','#626477','#b0b5c0','#e4e5db','#a59d84','#d9d0ad','#f7ecd0','#8e8a7b','#c5bfac','#fff4da','#d4b36a','#987043','#a8aeba'],
 innkeeper:['#392d32','#a37055','#d69f76','#f0c5a0','#4f332f','#865438','#b68452','#664534','#946849','#c29160','#aba893','#e5dfc8','#fff5dc','#d9ad57','#9d703e','#aab1b4'],
};
const specs=[
 ['guard','npc_guard_idle_2f.png','Town guard'],['apothecary','npc_apothecary_idle_2f.png','Herbalist'],['trainer','npc_trainer_idle_2f.png','Class trainer'],['blacksmith','npc_blacksmith_idle_2f.png','Blacksmith'],['stylist','npc_stylist_idle_2f.png','Stylist'],['merchant','npc_merchant_idle_2f.png','Merchant'],['elder','npc_elder_idle_2f.png','Village elder'],['innkeeper','npc_innkeeper_idle_2f.png','Innkeeper'],
];
function draw(role,frame){
 const p=new Pix(64,64),c=palettes[role],b=frame;
 const rect=(x,y,w,h,i)=>p.rect(x,y,w,h,c[i]),poly=(pts,i,o=0)=>p.poly(pts,c[i],c[o]);
 const line=(a,z,d,e,i,w=1)=>p.line(a,z,d,e,c[i],w);
 const robe=['apothecary','stylist','elder','innkeeper'].includes(role),round=role==='merchant';
 // Foot point is invariant; accessories never extend below row 54.
 poly([[24,42],[30,42],[30,51],[28,53],[23,53]],7);poly([[33,42],[38,42],[39,53],[33,53]],7);
 poly([[23,49],[29,49],[30,53],[28,55],[21,55],[21,52]],14);rect(23,50,5,1,9);
 poly([[33,49],[39,49],[41,52],[40,55],[32,55],[32,52]],14);rect(34,50,5,1,9);
 if(robe)poly([[23,35],[38,35],[41,49],[38,51],[22,51],[20,49]],8);
 // Back hair, capes and body can be read separately at native 64px.
 if(role==='apothecary'){poly([[22,12],[34,11],[38,22],[38,37],[34,43],[21,40],[19,31]],4);rect(21,22,3,15,5);rect(23,25,2,15,6);}
 if(role==='elder'){poly([[22,13],[36,12],[39,28],[37,40],[22,39],[20,32]],4);rect(22,22,3,16,5);rect(24,28,2,12,6);}
 if(role==='stylist'){poly([[23,13],[18,13],[16,19],[17,27],[15,34],[20,38],[22,35],[20,29],[21,23],[25,19]],4);rect(18,20,2,8,5);rect(19,15,2,5,6);rect(20,14,3,2,13);}
 poly([[24-(round?2:0),28-b],[30,26-b],[36,27-b],[39+(round?1:0),31-b],[39+(round?2:0),42],[35,45],[24,44],[20-(round?1:0),40],[21-(round?1:0),32-b]],8);
 poly([[23,30-b],[26,28-b],[28,29-b],[27,42],[23,42],[21,39]],9);poly([[35,29-b],[39,32-b],[39,42],[36,44],[33,42]],7);
 // Shirt/robe collar.
 poly([[27,27-b],[32,28-b],[36,27-b],[36,32-b],[32,34-b],[27,31-b]],11);rect(29,28-b,4,2,12);
 // Default relaxed arms. Trainer crosses arms later, smith holds the hammer.
 poly([[22,29-b],[25,30-b],[25,36-b],[23,39-b],[19,38-b],[19,34-b]],8);
 poly([[37,31-b],[40,32-b],[42,37-b],[40,40-b],[36,38-b]],8);
 poly([[20,37-b],[24,37-b],[25,40-b],[23,42-b],[20,41-b]],2);rect(21,38-b,2,1,3);
 poly([[38,37-b],[41,37-b],[43,40-b],[40,42-b],[37,40-b]],2);rect(39,38-b,2,1,3);
 // Belt and seam; no writing anywhere.
 rect(24,41,13,2,0);rect(25,41,11,1,14);rect(29,41,3,3,13);rect(30,42,1,1,0);
 // Neck and three-quarter face, shifted slightly right over the shoulder line.
 rect(29,24,6,5,1);rect(30,25,4,3,2);
 poly([[25,12],[29,10],[35,10],[39,14],[40,19],[42,22],[40,24],[37,27],[29,27],[25,24],[23,19]],2);
 poly([[25,14],[28,12],[34,12],[35,16],[33,21],[29,22],[26,20]],3);
 poly([[37,15],[39,17],[39,21],[41,22],[38,24],[35,24],[35,20]],1);
 rect(25,19,3,4,2);rect(25,20,1,2,3);
 // Eyes, single-pixel catchlights and a small friendly mouth.
 rect(30,19,2,3,0);rect(36,19,2,3,0);rect(30,19,1,1,12);rect(36,19,1,1,12);
 rect(36,24,3,1,0);rect(37,25,1,1,1);
 // Short rounded/spiky hairstyle.
 poly([[23,16],[23,12],[25,10],[28,9],[34,9],[38,11],[40,15],[37,17],[34,14],[31,16],[28,14],[25,18]],5);
 line(25,12,29,10,6);line(29,10,34,10,6);rect(25,15,2,4,4);
 // Role-specific silhouettes and objects.
 if(role==='guard'){
  poly([[23,16],[24,12],[28,9],[35,9],[39,12],[40,17],[37,19],[23,19]],5);line(25,13,28,11,6);line(28,11,34,11,6);rect(24,17,15,2,4);rect(23,18,3,4,0);rect(36,18,2,3,15);
  poly([[26,29-b],[36,30-b],[36,41],[25,41]],8);rect(27,30-b,2,10,9);rect(25,42,12,3,8);
  rect(29,34-b,2,2,13);for(const[dx,dy]of[[0,-3],[2,-2],[3,0],[2,2],[0,3],[-2,2],[-3,0],[-2,-2]])rect(29+dx,34-b+dy,1,1,13);
  rect(45,16,2,39,0);rect(45,17,1,37,14);
  poly([[45,9],[48,12],[48,16],[46,18],[43,16],[43,12]],15);rect(44,12,1,4,6);rect(44,17,4,2,13);
  rect(42,35-b,5,4,1);rect(43,35-b,3,2,2);
 }
 if(role==='apothecary'){
  poly([[24,15],[25,11],[29,9],[35,9],[39,12],[40,17],[37,18],[34,14],[30,16],[27,15],[25,24],[22,23]],5);line(26,12,29,10,6);rect(23,18,2,14,5);rect(23,20,1,10,6);
  poly([[27,31-b],[35,32-b],[37,48],[24,48]],11);rect(27,33-b,6,12,12);rect(27,43,7,1,10);
  rect(25,40,2,5,0);rect(25,41,2,3,13);rect(25,39,2,2,14);rect(35,40,3,5,0);rect(36,41,1,2,15);rect(35,39,2,2,14);
  rect(30,35-b,3,2,8);rect(31,37-b,1,1,9);
 }
 if(role==='trainer'){
  poly([[24,15],[25,11],[29,9],[35,10],[39,13],[39,16],[35,15],[32,13],[29,15]],5);line(27,11,33,11,6);
  poly([[27,23],[30,24],[34,24],[38,22],[38,27],[35,30],[29,29]],5);rect(30,25,5,2,6);rect(36,24,1,2,4);
  poly([[23,29-b],[27,28-b],[27,35-b],[22,36-b],[20,33-b]],15);rect(22,30-b,3,2,12);
  poly([[35,28-b],[40,31-b],[40,35-b],[36,35-b]],15);rect(37,31-b,2,1,12);
  poly([[21,34-b],[24,32-b],[37,36-b],[40,37-b],[39,40-b],[35,40-b],[24,37-b]],8);
  poly([[23,38-b],[26,39-b],[39,33-b],[41,35-b],[39,38-b],[27,42-b],[23,41-b]],9);
  rect(24,36-b,5,3,2);rect(34,35-b,5,3,2);rect(25,36-b,3,1,3);rect(35,35-b,3,1,3);
  rect(26,44,2,4,8);rect(35,44,2,4,8);
 }
 if(role==='blacksmith'){
  // Rolled linen sleeves, broad bare forearms, long leather apron.
  poly([[20,29-b],[25,28-b],[27,34-b],[23,36-b],[19,34-b]],11);rect(20,31-b,5,2,12);
  poly([[36,29-b],[40,30-b],[42,35-b],[38,37-b],[35,34-b]],11);rect(37,32-b,4,2,12);
  poly([[20,35-b],[24,35-b],[26,40-b],[23,42-b],[19,40-b]],2);rect(21,36-b,2,3,3);
  poly([[37,34-b],[41,34-b],[43,39-b],[40,41-b],[36,38-b]],2);rect(38,35-b,2,3,3);
  poly([[27,29-b],[34,29-b],[38,47],[24,47]],8);rect(28,31-b,5,11,9);rect(27,42,8,4,7);rect(29,43,5,1,9);
  line(37,34-b,43,17-b,0,2);line(38,33-b,44,17-b,14);
  poly([[39,13-b],[48,15-b],[48,20-b],[43,21-b],[38,18-b]],15);line(40,14-b,46,15-b,12);rect(44,19-b,3,1,4);
  rect(36,31-b,5,4,1);rect(37,31-b,3,2,2);
 }
 if(role==='stylist'){
  poly([[24,28-b],[29,27-b],[33,29-b],[38,28-b],[39,34-b],[35,37-b],[26,35-b]],11);
  poly([[25,37],[36,37],[40,49],[36,51],[22,51],[21,48]],8);rect(25,46,12,2,9);
  // Measuring tape with dark measurement ticks, no letters or numerals.
  rect(27,29-b,2,12,13);rect(34,29-b,2,14,13);for(let y=32-b;y<41;y+=3){rect(28,y,1,1,0);rect(34,y,1,1,0);}
  rect(25,41,13,2,4);rect(30,40,3,3,13);
 }
 if(role==='merchant'){
  poly([[22,15],[24,11],[29,9],[35,10],[40,14],[39,17],[23,18]],8);rect(24,14,14,2,9);rect(24,17,16,2,7);rect(37,17,5,1,13);
  poly([[30,24],[32,23],[34,24],[36,23],[38,24],[36,26],[31,26]],4);
  poly([[24,28-b],[28,28-b],[28,40],[23,41],[21,36-b]],11);poly([[34,28-b],[38,29-b],[39,40],[34,41]],7);rect(27,31-b,8,8,8);rect(29,33-b,2,2,13);
  poly([[35,40],[40,41],[42,46],[40,49],[34,48],[33,44]],14);rect(36,42,3,2,13);rect(35,46,5,1,6);
 }
 if(role==='elder'){
  poly([[23,16],[24,11],[28,9],[35,9],[39,13],[40,18],[37,20],[36,15],[31,14],[27,17],[26,26],[22,26]],5);line(25,13,28,10,6);rect(23,18,2,17,6);
  poly([[27,22],[30,25],[34,25],[38,22],[38,29],[35,35],[32,38],[28,33]],5);line(30,27,31,34,6);rect(34,27,1,6,6);
  poly([[26,35-b],[29,37-b],[35,35-b],[38,49],[35,51],[23,50]],8);rect(29,38-b,3,11,9);rect(24,47,13,2,7);
  line(44,19,44,52,0,3);line(45,20,45,54,14);line(44,18,48,18,14,1);rect(43,34-b,4,4,1);rect(44,34-b,2,2,2);
 }
 if(role==='innkeeper'){
  // Bun sits behind the hair crown, still within the 46px body envelope.
  poly([[21,12],[22,10],[26,9],[28,12],[27,16],[23,17],[20,15]],4);rect(22,11,3,2,6);
  poly([[24,16],[24,12],[28,10],[35,10],[39,13],[40,18],[36,17],[32,14],[27,17],[26,22],[23,21]],5);line(26,13,30,11,6);
  poly([[26,30-b],[35,30-b],[38,48],[35,50],[23,50]],11);rect(27,33-b,7,12,12);rect(26,47,10,1,10);rect(27,29-b,2,4,12);rect(33,29-b,2,4,12);
  rect(38,35-b,7,8,0);rect(39,36-b,5,6,14);rect(40,36-b,1,6,6);rect(39,35-b,5,1,13);rect(44,37-b,3,5,0);rect(45,38-b,1,3,14);rect(37,39-b,3,4,2);
 }
 return p;
}
function sheet(a,b){const p=new Pix(128,64);for(let y=0;y<64;y++)for(let x=0;x<64;x++){p.set(x,y,a.get(x,y));p.set(x+64,y,b.get(x,y));}return p;}
const limitArg=process.argv.find(a=>a.startsWith('--limit=')),limit=limitArg?Number(limitArg.split('=')[1]):8;
assert(limit>=1&&limit<=8);
fs.mkdirSync('docs/art-previews',{recursive:true});
const assets=[],framesByRole=[];
for(const[role,file,label]of specs.slice(0,limit)){
 const frames=[draw(role,0),draw(role,1)],info=[];
 const colors=new Set();
 for(const p of frames){let minY=64,maxY=-1,minX=64,maxX=-1;for(let y=0;y<64;y++)for(let x=0;x<64;x++){const c=p.get(x,y);assert(c[3]===0||c[3]===255);if(c[3]){colors.add(c.join(','));minY=Math.min(minY,y);maxY=Math.max(maxY,y);minX=Math.min(minX,x);maxX=Math.max(maxX,x);}}assert.equal(maxY,54);assert(minY>=8&&minY<=10);info.push({bounds:[minX,minY,maxX,maxY],feetRow:54,bodyHeight:46});}
 assert(colors.size<=16,role+' palette');const p=sheet(...frames);writePng('art/incoming/'+file,128,64,p.rgba);
 assets.push({file,size:[128,64],cell:64,frames:info,colors:colors.size,role,label});framesByRole.push(frames);
}
const preview=new Pix(768,Math.ceil(limit/2)*168+36);preview.rect(0,0,preview.w,preview.h,'#4a8c3a');
const tiny={A:'010101111101101',B:'110101110101110',C:'111100100100111',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'111100101101111',H:'101101111101101',I:'111010010010111',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'101111111111101',O:'111101101101111',P:'110101110100100',R:'110101110101101',S:'111100111001111',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',Y:'101101010010010'};
function text(s,x,y){for(const ch of s.toUpperCase()){const bits=tiny[ch];if(bits)for(let j=0;j<5;j++)for(let i=0;i<3;i++)if(bits[j*3+i]==='1')preview.rect(x+i*2,y+j*2,2,2,'#fff0cd');x+=8;}}
function blitScaled(dst,p,dx,dy,n){for(let y=0;y<p.h*n;y++)for(let x=0;x<p.w*n;x++){const c=p.get(Math.floor(x/n),Math.floor(y/n));if(c[3])dst.set(dx+x,dy+y,c);}}
for(let i=0;i<limit;i++){const x=16+(i%2)*384,y=28+Math.floor(i/2)*168;text(specs[i][2],x,y-14);for(let f=0;f<2;f++)blitScaled(preview,framesByRole[i][f],x+f*140,y,2);for(let xx=x;xx<x+268;xx++)if(xx%6<3)preview.set(xx,y+110,rgb('#85ad72'));blitScaled(preview,framesByRole[i][0],x+292,y+36,1);}
writePng('docs/art-previews/n1c-hub-npcs.png',preview.w,preview.h,preview.rgba);
fs.writeFileSync('docs/art-previews/n1c-hub-npcs.json',JSON.stringify({date:'2026-12-05',method:'Original code-authored native pixel NPCs; no external art, font or player-sprite editing',previewScale:2,selected:true,assets},null,2)+'\n');
console.log(`N1c: ${assets.length} native idle sheets, 16 colors or fewer, binary alpha, feet row 54.`);
