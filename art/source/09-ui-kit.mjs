#!/usr/bin/env node
// Original pixel drawings for X9. No external artwork, fonts, packages or model outputs.
// Run from the repository root: node art/source/09-ui-kit.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';

const C = {
  outline: '#211828', gold: '#ffd166', goldHi: '#fff0b5', goldMid: '#e4af49',
  goldShade: '#b8862a', goldDeep: '#725029', inner: '#503546',
  dark: '#241d38', card: '#302742', inset: '#14111c', orange: '#ee9346',
  blue: '#7cc7ff', blueHi: '#d8f3ff', blueMid: '#58a5dc', blueShade: '#356eaa',
  silver: '#d5e5ec', green: '#5ad16a', greenHi: '#d5f4a4', greenMid: '#3fa554',
  greenShade: '#286a49', red: '#cf3f37', redHi: '#ef6a50', redMid: '#a52e35',
  redDeep: '#712735', cream: '#fbf3e2', paperShade: '#dbc5a2',
  wood: '#6b4426', woodHi: '#a77740', woodShade: '#493023', grass: '#4a8c3a',
};
const rgba = c => c === null ? [0, 0, 0, 0] : [...c.slice(1).match(/../g).map(n => parseInt(n, 16)), 255];
class Pixels {
  constructor(w, h, color = null) {
    this.width = w; this.height = h; this.rgba = new Uint8Array(w * h * 4);
    this.rect(0, 0, w, h, color);
  }
  get(x, y) { return this.rgba.slice((y * this.width + x) * 4, (y * this.width + x) * 4 + 4); }
  put(x, y, color) {
    assert(Number.isInteger(x) && Number.isInteger(y), 'integer pixel coordinates');
    assert(x >= 0 && y >= 0 && x < this.width && y < this.height, `pixel in bounds: ${x},${y}`);
    this.rgba.set(typeof color === 'string' || color === null ? rgba(color) : color, (y * this.width + x) * 4);
  }
  rect(x, y, w, h, color) {
    for (let py = y; py < y + h; py++) for (let px = x; px < x + w; px++) this.put(px, py, color);
  }
  round(inset, color, cut = 2) {
    const w = this.width - inset * 2, h = this.height - inset * 2;
    for (let y = 0; y < h; y++) {
      const skip = y < cut ? cut - y : y >= h - cut ? cut - (h - 1 - y) : 0;
      this.rect(inset + skip, inset + y, w - skip * 2, 1, color);
    }
  }
  line(points, color) { for (const [x, y] of points) this.put(x, y, color); }
}

const metals = {
  gold: { base: C.gold, hi: C.goldHi, mid: C.goldMid, shade: C.goldShade, deep: C.goldDeep },
  blue: { base: C.blue, hi: C.blueHi, mid: C.blueMid, shade: C.blueShade, deep: '#28475f' },
  green: { base: C.green, hi: C.greenHi, mid: C.greenMid, shade: C.greenShade, deep: '#234634' },
  wood: { base: C.wood, hi: C.woodHi, mid: C.wood, shade: C.woodShade, deep: C.woodShade },
};
function bevel(p, d, metal, cut = 2, recessed = false) {
  p.round(d, metal.shade, cut);
  const light = recessed ? metal.shade : metal.hi;
  const shadow = recessed ? metal.hi : metal.deep;
  const x1 = d + cut, x2 = p.width - d - cut - 1, y2 = p.height - d - 1;
  p.rect(x1, d, x2 - x1 + 1, 1, light);
  p.rect(d, d + cut, 1, p.height - 2 * d - 2 * cut, light);
  p.rect(x1, y2, x2 - x1 + 1, 1, shadow);
  p.rect(p.width - d - 1, d + cut, 1, p.height - 2 * d - 2 * cut, shadow);
}
function cornerPoints(p, f) {
  for (const [ox, oy, sx, sy] of [[0,0,1,1],[p.width-1,0,-1,1],[0,p.height-1,1,-1],[p.width-1,p.height-1,-1,-1]]) {
    f((x,y,c) => p.put(ox + sx*x, oy + sy*y, c), sx, sy);
  }
}
function rivets(p, metal, silver = false) {
  // Same physical upper-left lighting on all four corner rivets.
  for (const [cx, cy] of [[6,6],[p.width-7,6],[6,p.height-7],[p.width-7,p.height-7]]) {
    p.rect(cx-1,cy-2,3,5,metal.deep); p.rect(cx-2,cy-1,5,3,metal.deep);
    p.rect(cx-1,cy-1,3,3,silver ? C.silver : metal.base);
    p.put(cx-1,cy-1,silver ? C.blueHi : metal.hi); p.put(cx+1,cy+1,metal.shade);
  }
}
function gems(p, metal, silver = false) {
  for (const [cx,cy] of [[6,6],[p.width-7,6],[6,p.height-7],[p.width-7,p.height-7]]) {
    for(let y=-3;y<=3;y++) for(let x=-3;x<=3;x++) if(Math.abs(x)+Math.abs(y)<=3) {
      const edge = Math.abs(x)+Math.abs(y) === 3;
      p.put(cx+x,cy+y,edge ? (silver ? C.silver : metal.deep) : y+x < 0 ? metal.hi : y+x > 0 ? metal.shade : metal.base);
    }
    p.put(cx,cy-1,metal.base);
  }
}
function panel({metal = metals.gold, center = C.dark, ornament = 'rivets', max = false, recessed = false} = {}) {
  const p = new Pixels(48,48);
  p.round(0,C.outline,3);
  bevel(p,1,metal,2);
  p.round(2,metal.base,1);
  bevel(p,3,metal,1,recessed);
  if(max) { p.round(4,C.goldShade,0); p.round(5,C.orange,0); p.round(6,C.inner,0); p.round(7,center,0); }
  else { p.round(4,metal === metals.wood ? C.goldShade : recessed ? C.inset : C.inner,0); p.round(5,center,0); }
  // A single-pixel inner bevel with a flat central field.
  if(recessed) {
    p.rect(5,5,38,1,C.outline); p.rect(5,5,1,38,C.outline);
    p.rect(5,42,38,1,C.inner); p.rect(42,5,1,38,C.inner);
  }
  if(ornament === 'rivets') rivets(p,metal);
  if(ornament === 'gems') {
    gems(p,metal,metal===metals.blue);
    if(metal===metals.blue) cornerPoints(p,put => {
      for(let y=9;y<=11;y++) for(let x=9;x<=11;x++) put(x,y,C.blueShade);
      for(let y=9;y<=10;y++) for(let x=9;x<=10;x++) put(x,y,C.silver);
      put(9,9,C.blueHi);
    });
  }
  if(ornament === 'caps') cornerPoints(p,put => {
    for(let x=3;x<=8;x++) { put(x,3,C.gold); put(3,x,C.gold); }
    put(4,4,C.goldHi); put(8,4,C.goldShade); put(4,8,C.goldShade);
  });
  if(max) cornerPoints(p,put => {
    // Corner-confined curled brass inlay; never enters an edge stretch band.
    for(const [x,y] of [[4,8],[4,9],[5,10],[6,10],[7,9],[7,8],[6,7],[5,7],[8,4],[9,4],[10,5],[10,6],[9,7],[8,7]]) put(x,y,C.goldMid);
    for(const [x,y] of [[4,8],[5,9],[6,9],[8,4],[9,5],[9,6]]) put(x,y,C.goldHi);
    put(6,6,C.orange); put(5,5,C.goldHi);
  });
  return p;
}
function button(secondary = false, pressed = false) {
  const p = new Pixels(48,16), m = secondary ? metals.wood : metals.gold;
  const face = secondary ? (pressed ? C.paperShade : C.cream) : (pressed ? C.redMid : C.red);
  const hi = secondary ? (pressed ? C.cream : '#fffbed') : (pressed ? C.red : C.redHi);
  p.round(0,C.outline,3); bevel(p,1,m,2); p.round(2,secondary ? C.woodShade : C.redDeep,1);
  p.rect(3,3,42,11,face);
  if(pressed) {
    p.rect(3,3,42,1,secondary ? C.woodShade : C.redDeep);
    p.rect(3,4,42,1,hi); // depressed face starts one pixel below the normal face
  } else {
    p.rect(3,3,42,1,hi);
    p.rect(3,12,42,2,secondary ? C.woodShade : C.redDeep);
  }
  p.rect(2,6,1,4,secondary ? C.woodHi : C.goldMid);
  p.rect(45,6,1,4,secondary ? C.woodShade : C.goldShade);
  return p;
}
function ribbon() {
  const p = new Pixels(64,16);
  // Folded tails are confined to the two 16px end caps.
  for(let y=2;y<15;y++) {
    const bite = 5-Math.min(5,Math.abs(y-8));
    p.rect(bite,y,15-bite,1,C.outline);
    p.rect(49,y,15-bite,1,C.outline);
    if(y>2&&y<14) { p.rect(bite+1,y,14-bite,1,C.redDeep); p.rect(49,y,14-bite,1,C.redDeep); }
  }
  p.rect(10,0,44,14,C.outline); p.rect(11,1,42,12,C.goldShade);
  p.rect(11,1,42,1,C.goldHi); p.rect(11,2,42,1,C.gold);
  p.rect(12,3,40,8,C.redMid); p.rect(12,3,40,1,C.red);
  p.rect(12,10,40,1,C.redDeep); p.rect(11,12,42,1,C.goldDeep);
  p.line([[10,13],[11,14],[12,14],[13,15],[14,15],[53,13],[52,14],[51,14],[50,15],[49,15]],C.outline);
  p.line([[11,13],[12,13],[13,14],[52,13],[51,13],[50,14]],C.redMid);
  return p;
}
function slot(max = false) {
  const p = new Pixels(32,32);
  p.round(0,C.outline,3); bevel(p,1,metals.gold,2); p.round(2,max ? C.gold : C.goldMid,1);
  p.round(3,max ? C.orange : C.goldDeep,0); p.round(4,null,0);
  if(max) cornerPoints(p,put => {
    for(const [x,y] of [[3,4],[3,5],[4,5],[5,4],[5,3],[4,3]]) put(x,y,C.gold);
    put(3,3,C.goldHi); put(4,4,C.orange);
  });
  return p;
}
function bar() {
  const p = new Pixels(48,8);
  p.round(0,C.outline,3); bevel(p,1,metals.gold,2); p.round(2,null,1);
  return p;
}
function iconFrame() {
  const p = new Pixels(24,24);
  p.round(0,C.outline,3); bevel(p,1,metals.gold,2); p.round(2,C.goldShade,1); p.round(3,C.inset,0);
  return p;
}
const items = [
  ['ui_panel_dark',48,48,16,12,panel()],
  ['ui_card_skill',48,48,16,12,panel({center:C.card,ornament:'gems'})],
  ['ui_card_passive',48,48,16,12,panel({metal:metals.blue,center:C.card,ornament:'gems'})],
  ['ui_card_heal',48,48,16,12,panel({metal:metals.green,center:C.card,ornament:'gems'})],
  ['ui_card_maxform',48,48,16,12,panel({center:C.card,ornament:'none',max:true})],
  ['ui_reel_window',48,48,16,12,panel({center:C.inset,ornament:'none',recessed:true})],
  ['ui_button_primary',48,16,16,6,button()],
  ['ui_button_primary_pressed',48,16,16,6,button(false,true)],
  ['ui_panel_parchment',48,48,16,12,panel({metal:metals.wood,center:C.cream,ornament:'caps'})],
  ['ui_button_secondary',48,16,16,6,button(true)],
  ['ui_button_secondary_pressed',48,16,16,6,button(true,true)],
  ['ui_ribbon',64,16,12,16,ribbon()],
  ['ui_slot_skill',32,32,24,0,slot()],
  ['ui_slot_skill_max',32,32,24,0,slot(true)],
  ['ui_bar_frame',48,8,16,4,bar()],
  ['ui_icon_frame',24,24,32,0,iconFrame()],
];

// PNG writer: unfiltered RGBA8, lossless and deterministic.
const crcTable = Uint32Array.from({length:256},(_,n) => {
  let c=n; for(let i=0;i<8;i++) c=(c&1) ? 0xedb88320^(c>>>1) : c>>>1; return c>>>0;
});
function chunk(name,data) {
  const out=Buffer.alloc(data.length+12); out.writeUInt32BE(data.length,0); out.write(name,4); data.copy(out,8);
  let c=0xffffffff; for(const b of out.subarray(4,data.length+8)) c=crcTable[(c^b)&255]^(c>>>8);
  out.writeUInt32BE((c^0xffffffff)>>>0,data.length+8); return out;
}
function save(file,p) {
  fs.mkdirSync(path.dirname(file),{recursive:true});
  const head=Buffer.alloc(13); head.writeUInt32BE(p.width,0); head.writeUInt32BE(p.height,4); head[8]=8; head[9]=6;
  const raw=Buffer.alloc((p.width*4+1)*p.height);
  for(let y=0;y<p.height;y++) raw.set(p.rgba.subarray(y*p.width*4,(y+1)*p.width*4),y*(p.width*4+1)+1);
  fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]));
}
function scale(p,n) {
  const out=new Pixels(p.width*n,p.height*n);
  for(let y=0;y<out.height;y++) for(let x=0;x<out.width;x++) out.put(x,y,p.get(Math.floor(x/n),Math.floor(y/n)));
  return out;
}
function blit(dst,src,dx,dy) {
  for(let y=0;y<src.height;y++) for(let x=0;x<src.width;x++) { const c=src.get(x,y); if(c[3]) dst.put(dx+x,dy+y,c); }
}
function sliced(src,w,h,corner,horizontalOnly=false) {
  const out=new Pixels(w,h);
  const map=(v,outSize,inSize,c) => v<c ? v : v>=outSize-c ? inSize-(outSize-v) : c+Math.floor((v-c)*(inSize-2*c)/(outSize-2*c));
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    out.put(x,y,src.get(map(x,w,src.width,corner),horizontalOnly ? y : map(y,h,src.height,corner)));
  }
  return out;
}
function verify(item) {
  const [name,w,h,f,c,p]=item;
  assert.equal(p.width,w); assert.equal(p.height,h);
  const colors=new Set();
  for(let i=0;i<p.rgba.length;i+=4) { assert([0,255].includes(p.rgba[i+3])); if(p.rgba[i+3]) colors.add(Array.from(p.rgba.subarray(i,i+4)).join(',')); }
  assert(colors.size<=16,`${name}: ${colors.size} colors`);
  const eq=(x1,y1,x2,y2) => assert.deepEqual(p.get(x1,y1),p.get(x2,y2),`${name}: nonuniform stretch band`);
  if(c) {
    // Edges must be invariant along the stretch direction; corners can be ornate.
    for(let y=0;y<h;y++) for(let x=c+1;x<w-c;x++) eq(c,y,x,y);
    if(name!=='ui_ribbon' && h>2*c) for(let x=0;x<w;x++) for(let y=c+1;y<h-c;y++) eq(x,c,x,y);
  }
  if(['ui_slot_skill','ui_slot_skill_max','ui_bar_frame'].includes(name)) {
    const ix=name==='ui_bar_frame'?4:6, iy=name==='ui_bar_frame'?2:6;
    for(let y=iy;y<h-iy;y++) for(let x=ix;x<w-ix;x++) assert.equal(p.get(x,y)[3],0,`${name}: transparent center`);
  }
  if(name==='ui_icon_frame') assert.deepEqual(p.get(12,12),Uint8Array.from(rgba(C.inset)));
  return {file:name+'.png',grid:[w,h],scale:f,output:[w*f,h*f],slice:name==='ui_ribbon'?{left:16,right:16,top:0,bottom:0}:c?{left:c,right:c,top:c,bottom:c}:null,colors:colors.size};
}
const incoming='art/incoming', manifest=[];
for(const item of items) {
  const spec=verify(item); manifest.push(spec);
  save(path.join(incoming,spec.file),scale(item[5],item[3]));
}
fs.mkdirSync('docs/art-previews',{recursive:true});
fs.writeFileSync('docs/art-previews/x9-ui-kit.json',JSON.stringify({date:'2026-12-05',method:'Original pixel drawings authored in code; exact integer upscale; no image generation or external art',assets:manifest},null,2)+'\n');

// Preview text is outside the delivered UI pieces. A tiny original bitmap alphabet keeps
// the contact sheet portable and avoids including any platform font in the assets.
const letters={
  A:['01110','10001','10001','11111','10001','10001','10001'],B:['11110','10001','10001','11110','10001','10001','11110'],C:['01111','10000','10000','10000','10000','10000','01111'],D:['11110','10001','10001','10001','10001','10001','11110'],E:['11111','10000','10000','11110','10000','10000','11111'],F:['11111','10000','10000','11110','10000','10000','10000'],G:['01111','10000','10000','10111','10001','10001','01110'],H:['10001','10001','10001','11111','10001','10001','10001'],I:['11111','00100','00100','00100','00100','00100','11111'],J:['00111','00010','00010','00010','10010','10010','01100'],K:['10001','10010','10100','11000','10100','10010','10001'],L:['10000','10000','10000','10000','10000','10000','11111'],M:['10001','11011','10101','10101','10001','10001','10001'],N:['10001','11001','10101','10011','10001','10001','10001'],O:['01110','10001','10001','10001','10001','10001','01110'],P:['11110','10001','10001','11110','10000','10000','10000'],Q:['01110','10001','10001','10001','10101','10010','01101'],R:['11110','10001','10001','11110','10100','10010','10001'],S:['01111','10000','10000','01110','00001','00001','11110'],T:['11111','00100','00100','00100','00100','00100','00100'],U:['10001','10001','10001','10001','10001','10001','01110'],V:['10001','10001','10001','10001','10001','01010','00100'],W:['10001','10001','10001','10101','10101','10101','01010'],X:['10001','10001','01010','00100','01010','10001','10001'],Y:['10001','10001','01010','00100','00100','00100','00100'],Z:['11111','00001','00010','00100','01000','10000','11111'],
  '0':['01110','10001','10011','10101','11001','10001','01110'],'1':['00100','01100','00100','00100','00100','00100','01110'],'2':['01110','10001','00001','00010','00100','01000','11111'],'3':['11110','00001','00001','01110','00001','00001','11110'],'4':['00010','00110','01010','10010','11111','00010','00010'],'5':['11111','10000','10000','11110','00001','00001','11110'],'6':['01110','10000','10000','11110','10001','10001','01110'],'7':['11111','00001','00010','00100','01000','01000','01000'],'8':['01110','10001','10001','01110','10001','10001','01110'],'9':['01110','10001','10001','01111','00001','00001','01110'],
  '-':['00000','00000','00000','11111','00000','00000','00000'],'/':['00001','00010','00010','00100','01000','01000','10000'],'.':['00000','00000','00000','00000','00000','00100','00100'],
};
const preview=new Pixels(800,900,C.grass);
function text(s,x,y,n=1,color=C.cream) {
  for(const ch of s) { const rows=letters[ch]; if(rows) for(let j=0;j<7;j++) for(let i=0;i<5;i++) if(rows[j][i]==='1') preview.rect(x+i*n,y+j*n,n,n,color); x+=6*n; }
}
const byName=Object.fromEntries(items.map(item=>[item[0],item]));
function draw(name,x,y,w,h) { const item=byName[name]; blit(preview,sliced(item[5],w,h,item[4],name==='ui_ribbon'),x,y); }
text('UP CLASS ONLINE / X9 UI KIT',20,18,2);
text('ORIGINAL PIXEL ART - FIXED CORNERS - GRASS 4A8C3A',20,44);
text('01 DARK PANEL / 12 PX CORNERS',20,70);
draw('ui_panel_dark',20,90,240,110); draw('ui_panel_dark',280,90,100,140);
text('240 X 110',20,211); text('100 X 140',280,240);
text('09 PARCHMENT / 12 PX CORNERS',420,70);
draw('ui_panel_parchment',420,90,240,110); draw('ui_panel_parchment',680,90,100,140);
text('240 X 110',420,211); text('100 X 140',680,240);
const cards=[['ui_card_skill','02 SKILL'],['ui_card_passive','03 PASSIVE'],['ui_card_heal','04 HEAL'],['ui_card_maxform','05 MAX FORM']];
for(let i=0;i<4;i++) {
  const x=20+i*195; text(cards[i][1],x,278); draw(cards[i][0],x,298,175,156); draw(cards[i][0],x,468,175,54);
  text('175 X 156 / 175 X 54',x,533);
}
text('06 REEL WINDOW',20,574); draw('ui_reel_window',20,592,245,66); draw('ui_reel_window',20,672,120,90);
text('07 / 08 PRIMARY',300,574); draw('ui_button_primary',300,596,120,20); draw('ui_button_primary_pressed',440,596,120,20);
text('NORMAL',300,626); text('PRESSED',440,626);
text('10 / 11 SECONDARY',300,660); draw('ui_button_secondary',300,682,120,20); draw('ui_button_secondary_pressed',440,682,120,20);
text('NORMAL',300,712); text('PRESSED',440,712);
text('13 / 14 SKILL SLOTS',600,574); blit(preview,scale(byName.ui_slot_skill[5],2),600,596); blit(preview,scale(byName.ui_slot_skill_max[5],2),696,596);
text('TRANSPARENT CENTER',600,672);
text('16 ICON FRAME',600,708); blit(preview,scale(byName.ui_icon_frame[5],2),600,728);
text('12 RIBBON / FIXED 16 PX ENDS',20,790); draw('ui_ribbon',20,810,340,16); draw('ui_ribbon',400,810,200,16);
text('15 BAR FRAME / TRANSPARENT CENTER / 4 PX CAPS',20,850); draw('ui_bar_frame',20,870,350,8); draw('ui_bar_frame',400,870,150,8);
save('docs/art-previews/x9-ui-kit.png',scale(preview,2));
console.log('X9: 16 original PNGs, binary alpha, <=16 colors, uniform stretch bands and transparent centers verified.');
