#!/usr/bin/env node
// Original X7 pixel artwork. No external font, art, renderer or dependency.
// Run from repository root: node art/source/07-logo-emblems.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';

const C={dark:'#33252c',brown:'#57352b',gold:'#edbc56',goldHi:'#ffe6a3',goldMid:'#d79b40',goldShade:'#b77c34',cream:'#fff0ce',ivory:'#fff9e6',paperShade:'#d5be96',steel:'#b9cad3',steelHi:'#f1fbf7',steelShade:'#6d8b9d',steelDark:'#3e5065',red:'#883746',redHi:'#b64a50',violet:'#423765',blue:'#7ccdf4',blueHi:'#e3f9ff',blueShade:'#418fb7',wood:'#9b673f',woodHi:'#c79658',woodShade:'#633f32',green:'#345c3c',greenHi:'#52794a',purple:'#2a243e',grass:'#183c2c'};
const rgba=c=>c===null?[0,0,0,0]:[...c.slice(1).match(/../g).map(n=>parseInt(n,16)),255];
class Pixels {
  constructor(w,h,color=null){this.width=w;this.height=h;this.rgba=new Uint8Array(w*h*4);this.rect(0,0,w,h,color);}
  get(x,y){return this.rgba.slice((y*this.width+x)*4,(y*this.width+x)*4+4);}
  put(x,y,color){assert(Number.isInteger(x)&&Number.isInteger(y));assert(x>=0&&y>=0&&x<this.width&&y<this.height,`pixel in bounds ${x},${y}`);this.rgba.set(typeof color==='string'||color===null?rgba(color):color,(y*this.width+x)*4);}
  rect(x,y,w,h,c){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)this.put(i,j,c);}
  polygon(points,fill,border=null){
    const mask=new Uint8Array(this.width*this.height);
    for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++){
      let inside=false;const px=x+.5,py=y+.5;
      for(let i=0,j=points.length-1;i<points.length;j=i++){
        const [xi,yi]=points[i],[xj,yj]=points[j];
        if((yi>py)!==(yj>py)&&px<(xj-xi)*(py-yi)/(yj-yi)+xi)inside=!inside;
      }
      mask[y*this.width+x]=Number(inside);
    }
    this.mask(mask,fill,border);return mask;
  }
  mask(mask,fill,border=null){
    const inside=(x,y)=>x>=0&&y>=0&&x<this.width&&y<this.height&&mask[y*this.width+x];
    for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++)if(inside(x,y)){
      const edge=!inside(x-1,y)||!inside(x+1,y)||!inside(x,y-1)||!inside(x,y+1);
      this.put(x,y,border&&edge?border:typeof fill==='function'?fill(x,y):fill);
    }
  }
  disc(cx,cy,r,fill,border=null){const mask=new Uint8Array(this.width*this.height);for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++)if((x-cx)**2+(y-cy)**2<=r*r)mask[y*this.width+x]=1;this.mask(mask,fill,border);}
  line(x0,y0,x1,y1,color,width=1){let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,err=dx+dy;for(;;){for(let y=0;y<width;y++)for(let x=0;x<width;x++)this.put(x0+x,y0+y,color);if(x0===x1&&y0===y1)break;const e2=2*err;if(e2>=dy){err+=dy;x0+=sx;}if(e2<=dx){err+=dx;y0+=sy;}}}
}
function scale(p,n){const out=new Pixels(p.width*n,p.height*n);for(let y=0;y<out.height;y++)for(let x=0;x<out.width;x++)out.put(x,y,p.get(Math.floor(x/n),Math.floor(y/n)));return out;}
function blit(dst,src,dx,dy){for(let y=0;y<src.height;y++)for(let x=0;x<src.width;x++){const c=src.get(x,y);if(c[3])dst.put(dx+x,dy+y,c);}}

function sun(p,cx,cy,r=7,outer=14){
  // The disc and exactly eight triangular rays share the same guild gold palette.
  const shape=new Pixels(p.width,p.height);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4-Math.PI/2, tangent=[-Math.sin(a),Math.cos(a)],dir=[Math.cos(a),Math.sin(a)];
    const base=r+2,half=Math.max(2,Math.round(r*.45));
    shape.polygon([[cx+dir[0]*base+tangent[0]*half,cy+dir[1]*base+tangent[1]*half],[cx+dir[0]*outer,cy+dir[1]*outer],[cx+dir[0]*base-tangent[0]*half,cy+dir[1]*base-tangent[1]*half]],C.gold);
  }
  shape.disc(cx,cy,r,C.gold);
  const mask=new Uint8Array(p.width*p.height);for(let i=0;i<mask.length;i++)mask[i]=shape.rgba[i*4+3]?1:0;
  const has=(x,y)=>x>=0&&y>=0&&x<p.width&&y<p.height&&mask[y*p.width+x];
  for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++)if(!has(x,y)&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>has(x+dx,y+dy)))p.put(x,y,C.brown);
  p.mask(mask,(x,y)=>x+y<cx+cy-2?C.goldHi:y>cy+2?C.goldShade:C.gold);
  const shine=Math.max(1,Math.floor(r/2));p.rect(cx-shine,cy-shine,shine,1,C.ivory);
}
const glyphs={
  U:['10001','10001','10001','10001','10001','10001','01110'],P:['11110','10001','10001','11110','10000','10000','10000'],C:['01111','10000','10000','10000','10000','10000','01111'],L:['10000','10000','10000','10000','10000','10000','11111'],A:['01110','10001','10001','11111','10001','10001','10001'],S:['01111','10000','10000','01110','00001','00001','11110'],O:['01110','10001','10001','10001','10001','10001','01110'],N:['10001','11001','10101','10011','10001','10001','10001'],I:['11111','00100','00100','00100','00100','00100','11111'],E:['11111','10000','10000','11110','10000','10000','11111'],
};
function letter(p,char,x,y,n,{small=false}={}){
  const mask=new Uint8Array(p.width*p.height);
  for(let j=0;j<7;j++)for(let i=0;i<5;i++)if(glyphs[char][j][i]==='1')for(let py=0;py<n;py++)for(let px=0;px<n;px++)mask[(y+j*n+py)*p.width+x+i*n+px]=1;
  const has=(a,b)=>a>=0&&b>=0&&a<p.width&&b<p.height&&mask[b*p.width+a];
  // One true pixel of dark outline, then an inset top/left highlight.
  for(let py=y-1;py<y+7*n+1;py++)for(let px=x-1;px<x+5*n+1;px++)if(!has(px,py)&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>has(px+dx,py+dy)))p.put(px,py,C.brown);
  for(let py=y;py<y+7*n;py++)for(let px=x;px<x+5*n;px++)if(has(px,py)){
    const edge=!has(px,py-1)||!has(px-1,py);
    p.put(px,py,small?(edge?C.ivory:C.cream):edge?C.goldHi:py>=y+4*n?C.goldShade:py>=y+3*n?C.goldMid:C.gold);
  }
}
function logo(){
  const p=new Pixels(240,96);
  const ink='#3f261c',side='#9b5b25',sideShade='#74401e';
  // Individually drawn, broad rounded sign letters: 7–8px structural strokes.
  // A has a real open counter and an 8px crossbar. Both S instances use ONE mask.
  const forms={
    U:{w:28,outer:[[0,2],[2,0],[6,0],[7,2],[7,29],[9,32],[19,32],[21,29],[21,2],[22,0],[26,0],[28,2],[28,30],[27,34],[24,38],[20,40],[8,40],[4,38],[1,34],[0,30]]},
    P:{w:28,outer:[[0,2],[2,0],[18,0],[23,1],[27,5],[28,10],[28,17],[26,21],[22,24],[7,24],[7,38],[6,40],[1,40],[0,38]],holes:[[[8,8],[18,8],[20,10],[20,14],[18,16],[8,16]]]},
    C:{w:28,outer:[[7,0],[24,0],[27,2],[28,6],[26,8],[11,8],[8,11],[8,29],[11,32],[26,32],[28,35],[27,38],[24,40],[7,40],[2,37],[0,33],[0,7],[2,3]]},
    L:{w:25,outer:[[0,2],[2,0],[6,0],[8,2],[8,31],[10,32],[23,32],[25,34],[25,38],[23,40],[2,40],[0,38]]},
    A:{w:31,outer:[[0,40],[0,24],[8,3],[11,0],[20,0],[23,3],[31,24],[31,40],[23,40],[23,29],[8,29],[8,40]],holes:[[[13,8],[18,8],[23,21],[8,21]]]},
    S:{w:28,outer:[[7,0],[24,0],[27,2],[28,6],[26,8],[11,8],[8,10],[8,14],[11,16],[21,16],[26,19],[28,23],[28,33],[26,37],[22,40],[3,40],[0,37],[0,33],[2,32],[18,32],[20,30],[20,26],[18,24],[8,24],[3,22],[0,18],[0,7],[2,3]]},
  };
  const title=[['U',14,29],['P',43,27],['C',83,25],['L',112,24],['A',138,25],['S',170,27],['S',199,29]];
  const face=new Uint8Array(240*96),letters=[];
  for(const[ch,x,y]of title){
    const form=forms[ch],local=new Pixels(form.w,40);
    local.polygon(form.outer,C.gold);for(const hole of form.holes??[])local.polygon(hole,null);
    letters.push({x,y,local});
    for(let j=0;j<40;j++)for(let i=0;i<form.w;i++)if(local.get(i,j)[3])face[(y+j)*240+x+i]=1;
  }
  const raised=new Uint8Array(face.length);
  // Exactly four pixels of solid extruded sign material under the gold faces.
  for(let y=0;y<96;y++)for(let x=0;x<240;x++)if(face[y*240+x])for(let d=0;d<=4;d++)raised[(y+d)*240+x+1]=1;
  const inside=(mask,x,y)=>x>=0&&y>=0&&x<240&&y<96&&mask[y*240+x];
  for(let y=2;y<94;y++)for(let x=2;x<238;x++)if(inside(raised,x,y)||inside(face,x,y)){
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)p.put(x+dx,y+dy,ink);
  }
  for(let y=0;y<96;y++)for(let x=0;x<240;x++)if(raised[y*240+x])p.put(x,y,side);
  for(const{x,y,local}of letters)for(let j=0;j<40;j++)for(let i=0;i<local.width;i++)if(local.get(i,j)[3]){
    const has=(a,b)=>a>=0&&b>=0&&a<local.width&&b<40&&local.get(a,b)[3];
    const highlight=!has(i-1,j)||!has(i,j-1);
    const bevel=!has(i-2,j)||!has(i,j-2);
    const bottom=!has(i+1,j)||!has(i,j+1);
    p.put(x+i,y+j,highlight?C.cream:bevel?C.goldHi:bottom?C.goldShade:j>=24?C.goldMid:C.gold);
    if(!has(i,j+1))for(let d=2;d<=4;d++)if(!inside(face,x+i+1,y+j+d))p.put(x+i+1,y+j+d,sideShade);
  }
  // 23px eight-ray emblem above the UP/CLASS gap, with a full transparent margin.
  sun(p,77,13,5,10);
  // Folded swallow tails and front ribbon, all typography remains inside the sign.
  p.polygon([[54,78],[76,78],[76,94],[54,94],[61,86]],C.woodShade,ink);
  p.polygon([[164,78],[186,78],[179,86],[186,94],[164,94]],C.woodShade,ink);
  p.polygon([[69,75],[171,75],[171,94],[69,94]],C.brown,ink);
  p.line(71,76,168,76,C.woodHi);
  p.polygon([[69,91],[76,94],[69,94]],sideShade);
  p.polygon([[171,91],[164,94],[171,94]],sideShade);
  const text='ONLINE';for(let i=0;i<text.length;i++)letter(p,text[i],85+i*12,78,2,{small:true});
  return p;
}
function crest(fill){
  const p=new Pixels(32,32);
  p.polygon([[5,2],[27,2],[29,5],[28,20],[25,25],[16,31],[7,26],[4,21],[3,5]],(x,y)=>x<12?C.goldHi:x>23||y>24?C.goldShade:C.gold,C.brown);
  p.polygon([[7,5],[25,5],[26,7],[25,20],[22,24],[16,28],[9,24],[7,20],[6,7]],fill,C.goldShade);
  p.rect(8,4,16,1,C.goldHi);
  return p;
}
function warrior(){
  const p=crest(C.red);
  p.disc(14,17,6,C.steelDark,C.dark);p.disc(14,17,5,(x,y)=>x+y<29?C.steelHi:x+y>34?C.steelShade:C.steel,C.steelShade);
  p.disc(14,17,2,C.steel,C.steelDark);
  // The sword visibly overlaps the shield's center-right face, rather than sitting beside it.
  p.polygon([[17,7],[19,11],[18,21],[15,21],[15,11]],(x,y)=>x<17?C.steelHi:C.steel,C.steelDark);
  p.line(12,21,21,21,C.dark);p.line(13,20,20,20,C.gold);p.rect(16,22,2,4,C.redHi);p.rect(15,26,4,1,C.brown);
  return p;
}
function mage(){
  const p=crest(C.violet);
  p.line(11,25,20,12,C.dark,3);p.line(12,25,21,12,C.wood,1);p.line(12,24,19,14,C.woodHi,1);
  // Five distinct crystal points make the staff topper read as a star at 32px.
  const star=Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,r=i%2?3:6.7;return[19+Math.cos(a)*r,11+Math.sin(a)*r];});
  p.polygon(star,(x,y)=>x+y<30?C.blueHi:y>12?C.blueShade:C.blue,C.steelDark);
  p.rect(18,10,2,2,C.ivory);p.put(13,8,C.blue);p.put(26,17,C.blue);
  return p;
}
function archer(){
  const p=crest(C.green);
  // The bow stave curves right; its string is taut, with a diagonal nocked arrow.
  p.line(9,8,9,25,C.cream);
  p.line(9,8,16,11,C.dark,2);p.line(16,11,19,16,C.dark,2);p.line(19,16,16,22,C.dark,2);p.line(16,22,9,25,C.dark,2);
  p.line(10,8,17,12,C.woodHi);p.line(17,12,20,16,C.wood);p.line(20,16,17,22,C.wood);p.line(17,22,10,25,C.woodShade);
  p.line(8,24,23,9,C.dark,2);p.line(9,24,24,9,C.cream);
  p.polygon([[21,8],[26,7],[25,12]],C.steelHi,C.steelDark);
  p.line(9,22,12,22,C.gold);p.line(10,24,12,24,C.goldShade);
  return p;
}
function assassin(){
  const p=crest(C.purple);
  p.polygon([[8,8],[12,10],[22,22],[20,24],[9,12]],(x,y)=>x+y<27?C.steelHi:C.steel,C.steelDark);
  p.polygon([[24,8],[23,12],[12,24],[10,22],[20,10]],(x,y)=>x<18?C.steel:C.steelHi,C.steelDark);
  p.line(7,22,12,27,C.brown,2);p.line(8,21,13,26,C.gold,1);p.line(22,22,19,25,C.redHi,2);
  p.line(20,21,25,26,C.gold,1);p.line(11,22,8,25,C.redHi,2);
  return p;
}
function cleric(){
  const p=crest(C.cream);
  // A single large sun, omitting the optional hammer. Eight connected short rays
  // share a solid gold disc with a continuous chocolate outline on the cream field.
  const shape=new Pixels(32,32),cx=16,cy=15;
  shape.disc(cx,cy,5.2,C.gold);
  for(let i=0;i<8;i++){
    const a=-Math.PI/2+i*Math.PI/4,dx=Math.cos(a),dy=Math.sin(a),tx=-dy,ty=dx;
    shape.polygon([[cx+dx*4+tx*2,cy+dy*4+ty*2],[cx+dx*9,cy+dy*9],[cx+dx*4-tx*2,cy+dy*4-ty*2]],C.gold);
  }
  const has=(x,y)=>x>=0&&y>=0&&x<32&&y<32&&shape.get(x,y)[3];
  for(let y=1;y<31;y++)for(let x=1;x<31;x++)if(has(x,y))for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])if(!has(x+dx,y+dy))p.put(x+dx,y+dy,C.brown);
  for(let y=0;y<32;y++)for(let x=0;x<32;x++)if(has(x,y))p.put(x,y,x+y<cx+cy-3?C.goldHi:y>cy+2?C.goldShade:C.gold);
  p.line(13,12,15,11,C.ivory);
  return p;
}
const logoArt=logo();
const sunArt=new Pixels(32,32);sun(sunArt,16,16,6,14);
const items=[['ui_logo',4,logoArt],['ui_emblem_sun',32,sunArt],['ui_class_warrior',32,warrior()],['ui_class_mage',32,mage()],['ui_class_archer',32,archer()],['ui_class_assassin',32,assassin()],['ui_class_cleric',32,cleric()]];

const crcTable=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function chunk(name,data){const out=Buffer.alloc(data.length+12);out.writeUInt32BE(data.length,0);out.write(name,4);data.copy(out,8);let c=0xffffffff;for(const b of out.subarray(4,data.length+8))c=crcTable[(c^b)&255]^(c>>>8);out.writeUInt32BE((c^0xffffffff)>>>0,data.length+8);return out;}
function save(file,p){fs.mkdirSync(path.dirname(file),{recursive:true});const head=Buffer.alloc(13);head.writeUInt32BE(p.width,0);head.writeUInt32BE(p.height,4);head[8]=8;head[9]=6;const raw=Buffer.alloc((p.width*4+1)*p.height);for(let y=0;y<p.height;y++)raw.set(p.rgba.subarray(y*p.width*4,(y+1)*p.width*4),y*(p.width*4+1)+1);fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]));}
const manifest=[];
for(const [name,f,p]of items){
  const colors=new Set();let transparent=0;
  for(let i=0;i<p.rgba.length;i+=4){assert([0,255].includes(p.rgba[i+3]));if(p.rgba[i+3])colors.add(Array.from(p.rgba.subarray(i,i+4)).join(','));else transparent++;}
  assert(colors.size<=16,`${name} uses ${colors.size} colors`);assert(transparent>0);
  // No artwork touches the canvas boundary: the title and crests are uncropped.
  for(let x=0;x<p.width;x++){assert.equal(p.get(x,0)[3],0);assert.equal(p.get(x,p.height-1)[3],0);}
  for(let y=0;y<p.height;y++){assert.equal(p.get(0,y)[3],0);assert.equal(p.get(p.width-1,y)[3],0);}
  if(['ui_logo','ui_class_cleric'].includes(name))save('art/incoming/'+name+'.png',scale(p,f));
  manifest.push({file:name+'.png',grid:[p.width,p.height],scale:f,output:[p.width*f,p.height*f],colors:colors.size});
}
fs.mkdirSync('docs/art-previews',{recursive:true});
fs.writeFileSync('docs/art-previews/x7-logo-emblems.json',JSON.stringify({date:'2026-12-05',revision:3,revisedFiles:['ui_logo.png','ui_class_cleric.png'],method:'image_gen logo design guide; original native pixel artwork in code; custom letterforms; no external art or fonts',logoText:['UP CLASS','ONLINE'],titleStructuralStroke:7,titleOutline:2,titleExtrusion:4,titleSunDiameter:23,sunRays:8,assets:manifest},null,2)+'\n');
// Full-size logo above six emblems at native 32px and exactly 2x (64px).
const preview=new Pixels(960,580,C.grass);blit(preview,scale(logoArt,4),0,6);
const labelGlyphs={'3':'111001111001111','2':'111001111100111',P:'110101110100100',X:'101101010101101'};
function label(s,x,y){for(const ch of s){const bits=labelGlyphs[ch];if(bits)for(let j=0;j<5;j++)for(let i=0;i<3;i++)if(bits[j*3+i]==='1')preview.rect(x+i*2,y+j*2,2,2,C.cream);x+=8;}}
label('32 PX',20,402);label('2 X',20,474);
for(let i=1;i<items.length;i++){const cx=110+(i-1)*148;blit(preview,items[i][2],cx-16,424);blit(preview,scale(items[i][2],2),cx-32,494);}
save('docs/art-previews/x7-logo-emblems.png',preview);
const tabPreview=new Pixels(24,24,C.grass);
for(let y=0;y<16;y++)for(let x=0;x<16;x++){const c=sunArt.get(x*2+1,y*2+1);if(c[3])tabPreview.put(x+4,y+4,c);}
// The approved sun preview and five approved incoming files are deliberately unchanged.
console.log('X7: revised logo and cleric only; approved warrior and four other emblems preserved; exact integer upscale; <=16 colors; preview at 32px and 2x.');
