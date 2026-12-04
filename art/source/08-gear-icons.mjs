#!/usr/bin/env node
// Original X8 pixel drawings. Run from repo root: node art/source/08-gear-icons.mjs
// Uses no outside artwork, stock icons, fonts or image-generation output.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';

const P={
  steel:['#293744','#647989','#a8bdca','#e9f4f4'],
  wood:['#3d2928','#795034','#b77a46','#e6b97c'],
  red:['#632536','#a93745','#df5860','#ffae8c'],
  blue:['#262b50','#354e8c','#5d92cb','#a8dcf4'],
  violet:['#382641','#65448c','#a67bce','#dbc7ee'],
  gold:['#61452b','#b58134','#e9b64f','#fff0a3'],
  green:['#244735','#398b4c','#73c964','#d8f5bb'],
  cyan:['#255a81','#368fbe','#75d7ed','#e9fcfa'],
};
const rgba=c=>c===null?[0,0,0,0]:[...c.slice(1).match(/../g).map(n=>parseInt(n,16)),255];
class Pixels {
  constructor(w=32,h=32,color=null){this.width=w;this.height=h;this.rgba=new Uint8Array(w*h*4);this.rect(0,0,w,h,color);}
  get(x,y){return this.rgba.slice((y*this.width+x)*4,(y*this.width+x)*4+4);}
  put(x,y,c){if(x<0||y<0||x>=this.width||y>=this.height)return;this.rgba.set(typeof c==='string'||c===null?rgba(c):c,(y*this.width+x)*4);}
  rect(x,y,w,h,c){for(let py=y;py<y+h;py++)for(let px=x;px<x+w;px++)this.put(px,py,c);}
  mask(fn,c,outline=null){
    const pts=[];for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++)if(fn(x,y))pts.push([x,y]);
    if(outline)for(const [x,y]of pts)for(const [dx,dy]of [[-1,0],[1,0],[0,-1],[0,1]])this.put(x+dx,y+dy,outline);
    for(const [x,y]of pts)this.put(x,y,c);
  }
  poly(points,c,outline=null){this.mask((x,y)=>{
    let inside=false;const px=x+.5,py=y+.5;
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      const [xi,yi]=points[i],[xj,yj]=points[j];
      if((yi>py)!==(yj>py)&&px<(xj-xi)*(py-yi)/(yj-yi)+xi)inside=!inside;
    }return inside;
  },c,outline);}
  ellipse(cx,cy,rx,ry,c,outline=null){this.mask((x,y)=>((x-cx)/rx)**2+((y-cy)/ry)**2<=1,c,outline);}
  stroke(points,c,width=1,outline=null){
    const pts=[];
    for(let i=1;i<points.length;i++){
      let [x,y]=points[i-1];const [tx,ty]=points[i];const dx=Math.abs(tx-x),sx=x<tx?1:-1,dy=-Math.abs(ty-y),sy=y<ty?1:-1;let e=dx+dy;
      while(true){pts.push([x,y]);if(x===tx&&y===ty)break;const e2=2*e;if(e2>=dy){e+=dy;x+=sx;}if(e2<=dx){e+=dx;y+=sy;}}
    }
    const half=Math.floor(width/2);
    this.mask((x,y)=>pts.some(([px,py])=>Math.abs(x-px)<=half&&Math.abs(y-py)<=half),c,outline);
  }
}
function polygon(p,points,pal){p.poly(points,pal[2],pal[0]);}
function sword(great=false){
  const p=new Pixels(),s=P.steel,r=P.red;
  polygon(p,great?[[12,18],[23,5],[28,3],[27,10],[17,23]]:[[13,18],[24,6],[27,5],[26,9],[16,21]],s);
  p.poly(great?[[12,18],[23,5],[28,3],[16,21]]:[[13,18],[24,6],[27,5],[15,20]],s[3]);
  p.poly(great?[[16,21],[27,7],[27,10],[17,23]]:[[15,20],[26,7],[26,9],[16,21]],s[1]);
  polygon(p,great?[[5,25],[11,19],[15,23],[8,29]]:[[6,24],[11,19],[14,22],[9,27]],r);
  p.stroke(great?[[6,25],[9,22]]:[[7,24],[10,21]],r[3]);
  polygon(p,great?[[7,16],[10,15],[19,24],[18,27],[15,24],[12,21],[9,19]]:[[9,16],[11,16],[17,22],[17,24],[15,23]],s);
  p.stroke(great?[[9,16],[18,25]]:[[10,17],[16,23]],s[3]);
  p.ellipse(great?6:7,great?27:26,2,1,s[1],s[0]);
  return p;
}
function wand(staff=false){
  const p=new Pixels(),w=P.wood,b=P.cyan,v=P.violet;
  p.stroke(staff?[[7,28],[21,10]]:[[10,24],[22,10]],w[2],3,w[0]);
  p.stroke(staff?[[6,27],[19,10]]:[[9,23],[20,10]],w[3]);
  if(staff){
    p.stroke([[20,13],[26,10],[27,5],[23,3],[18,6],[18,10]],w[2],3,w[0]);
    p.stroke([[19,6],[22,4],[25,4]],w[3]);
    polygon(p,[[22,5],[25,7],[23,11],[20,9]],b);p.put(22,7,b[3]);
  }else{
    polygon(p,[[21,5],[26,4],[26,9],[22,13],[19,10]],b);p.poly([[21,5],[24,5],[21,10]],b[3]);
    polygon(p,[[13,18],[18,19],[19,23],[15,21],[12,22]],v);p.put(15,19,v[3]);
  }
  return p;
}
function shield(){
  const p=new Pixels(),s=P.steel,w=P.wood,r=P.red;
  p.ellipse(16,16,12,12,s[2],s[0]);p.ellipse(15,15,10,10,w[2],w[0]);
  p.poly([[10,7],[16,6],[12,24],[8,22]],w[3]);p.poly([[21,9],[24,13],[23,21],[19,25],[17,25]],w[1]);
  p.stroke([[9,13],[21,13]],w[1]);p.stroke([[8,20],[21,20]],w[1]);
  p.poly([[6,15],[24,11],[25,15],[7,19]],r[2],r[0]);p.stroke([[7,15],[22,12]],r[3]);
  for(const [x,y]of [[10,6],[23,10],[22,24],[6,22]])p.put(x,y,s[3]);
  return p;
}
function spellbook(){
  const p=new Pixels(),b=P.blue,g=P.gold,v=P.violet;
  p.poly([[6,6],[23,3],[27,7],[26,26],[9,29],[5,25]],b[0]);
  p.poly([[7,24],[25,21],[25,26],[9,28],[6,25]],g[3]);p.stroke([[10,25],[23,23]],g[1]);
  p.poly([[6,6],[23,3],[26,6],[25,22],[8,26],[5,23]],b[2]);
  p.poly([[6,6],[10,5],[10,25],[8,26],[5,23]],b[1]);
  p.stroke([[11,7],[22,5]],b[3]);p.stroke([[24,8],[23,20]],b[1]);
  for(const pts of [[[10,5],[14,4],[10,8]],[[22,4],[25,6],[24,9]],[[9,22],[13,24],[9,25]],[[21,22],[24,19],[24,22]]])p.poly(pts,g[2]);
  polygon(p,[[17,10],[21,13],[18,18],[14,15]],v);p.poly([[17,10],[19,13],[17,15],[15,14]],v[3]);
  return p;
}
function helm(){
  const p=new Pixels(),s=P.steel,r=P.red;
  p.poly([[13,10],[12,5],[16,3],[21,3],[24,6],[19,6],[17,10]],r[2],r[0]);p.stroke([[14,5],[18,4],[21,4]],r[3]);
  p.poly([[7,13],[10,9],[18,8],[24,12],[26,23],[22,25],[18,23],[13,25],[7,23]],s[2],s[0]);
  p.poly([[8,14],[11,10],[16,10],[15,16],[9,19]],s[3]);p.poly([[20,10],[24,14],[25,23],[21,23],[18,20]],s[1]);
  p.poly([[8,19],[16,17],[23,18],[23,22],[17,21],[10,23]],s[0]);
  p.poly([[15,17],[18,17],[19,26],[16,28],[15,24]],s[2],s[0]);p.stroke([[16,18],[17,25]],s[3]);
  p.put(8,24,s[1]);p.put(23,24,s[1]);return p;
}
function hat(){
  const p=new Pixels(),b=P.blue,v=P.violet;
  p.poly([[7,22],[10,16],[12,8],[16,3],[24,5],[20,7],[18,11],[23,22]],b[2],b[0]);
  p.poly([[12,16],[13,9],[16,4],[20,5],[16,8],[16,14]],b[3]);p.poly([[18,10],[21,16],[23,22],[17,22]],b[1]);
  p.poly([[5,21],[13,18],[22,20],[28,23],[27,26],[18,28],[7,26],[3,24]],b[2],b[0]);
  p.poly([[5,21],[12,19],[16,20],[9,23],[5,23]],b[3]);p.poly([[10,24],[22,23],[27,24],[25,26],[18,27]],b[1]);
  p.stroke([[11,18],[16,19],[21,19]],v[2],3,v[0]);p.stroke([[12,18],[17,19]],v[3]);return p;
}
function headband(){
  const p=new Pixels(),w=P.wood;
  p.ellipse(14,15,11,7,w[2],w[0]);p.ellipse(14,13,8,4,null,w[0]);
  p.poly([[5,13],[10,10],[19,10],[22,12],[18,12],[10,12],[6,15]],w[3]);
  p.poly([[5,17],[12,20],[21,18],[20,21],[12,23],[6,20]],w[1]);
  p.poly([[22,15],[25,14],[28,18],[25,21],[22,19]],w[2],w[0]);p.put(25,16,w[3]);
  p.poly([[25,20],[28,23],[26,28],[23,24]],w[2],w[0]);p.poly([[22,20],[23,26],[19,28],[20,22]],w[1],w[0]);
  return p;
}
function armor(){
  const p=new Pixels(),s=P.steel,r=P.red;
  p.poly([[9,6],[13,8],[19,8],[23,6],[25,11],[23,23],[21,27],[10,27],[7,23],[7,11]],s[2],s[0]);
  p.poly([[9,7],[13,9],[16,9],[14,17],[9,18]],s[3]);p.poly([[17,10],[22,8],[23,18],[20,24],[16,23]],s[1]);
  p.poly([[4,8],[9,6],[11,13],[8,16],[3,14]],s[2],s[0]);p.stroke([[5,8],[8,7],[9,10]],s[3]);
  p.poly([[22,6],[27,8],[29,14],[24,16],[21,12]],s[2],s[0]);p.stroke([[23,7],[26,9]],s[3]);
  p.stroke([[10,19],[16,21],[22,18]],s[0]);p.stroke([[10,20],[16,22],[21,20]],s[2]);
  p.poly([[9,24],[21,24],[23,27],[16,29],[9,28]],r[2],r[0]);p.stroke([[11,25],[20,25]],r[3]);return p;
}
function robe(tunic=false){
  const p=new Pixels(),b=tunic?P.wood:P.blue,v=tunic?P.wood:P.violet;
  p.poly([[12,5],[15,8],[18,8],[21,5],[25,8],[28,17],[23,19],[21,15],[23,28],[17,29],[14,27],[7,28],[9,15],[6,19],[3,17],[6,8]],b[2],b[0]);
  p.poly([[7,9],[11,7],[13,10],[11,17],[7,16],[5,16]],b[3]);
  p.poly([[19,8],[22,7],[26,15],[23,17],[20,12]],b[1]);
  p.poly([[12,12],[15,11],[14,25],[10,26]],b[3]);p.poly([[18,12],[20,15],[22,27],[18,27],[16,24]],b[1]);
  p.stroke([[11,5],[15,9],[18,9],[21,5]],b[0]);
  p.poly([[9,17],[22,17],[22,20],[8,21]],v[1],v[0]);
  if(tunic){p.rect(15,17,4,4,b[3]);p.rect(16,18,2,2,b[0]);p.stroke([[10,23],[12,24]],b[0]);p.stroke([[19,22],[21,23]],b[0]);}
  else {p.stroke([[10,17],[19,17]],v[3]);p.poly([[17,20],[21,19],[20,28],[16,25]],v[2],v[0]);}
  return p;
}
function greaves(cloth=false){
  const p=new Pixels(),s=cloth?P.wood:P.steel;
  if(cloth){
    p.poly([[7,5],[24,5],[25,13],[23,28],[17,28],[15,16],[12,28],[6,28],[6,15]],s[2],s[0]);
    p.poly([[8,8],[13,8],[11,25],[8,26]],s[3]);p.poly([[18,8],[23,7],[23,17],[21,27],[18,26]],s[1]);
    p.stroke([[7,8],[23,8]],s[0],1);p.stroke([[8,6],[22,6]],s[3]);p.stroke([[15,7],[17,10],[15,14]],s[3]);
  }else{
    for(const dx of [0,13]){
      p.poly([[6+dx,5],[13+dx,6],[13+dx,12],[12+dx,26],[9+dx,28],[5+dx,26],[5+dx,13]],s[2],s[0]);
      p.poly([[6+dx,7],[9+dx,7],[8+dx,25],[6+dx,25]],s[3]);
      p.poly([[10+dx,7],[12+dx,8],[11+dx,25],[9+dx,27]],s[1]);
      p.poly([[4+dx,12],[9+dx,10],[14+dx,13],[13+dx,17],[8+dx,18],[4+dx,16]],s[2],s[0]);
      p.stroke([[5+dx,13],[9+dx,12],[12+dx,14]],s[3]);
    }
  }
  return p;
}
function boots(iron=false){
  const p=new Pixels(),b=iron?P.steel:P.wood,r=P.red;
  for(const dx of [0,13]){
    p.poly([[6+dx,6],[13+dx,6],[12+dx,18],[15+dx,22],[14+dx,27],[5+dx,27],[3+dx,24],[4+dx,20]],b[2],b[0]);
    p.poly([[6+dx,10],[8+dx,9],[8+dx,22],[5+dx,23]],b[3]);
    p.poly([[10+dx,10],[12+dx,10],[11+dx,20],[14+dx,22],[13+dx,25],[10+dx,23]],b[1]);
    p.stroke([[5+dx,25],[13+dx,25]],b[0]);
    if(iron){p.poly([[5+dx,5],[13+dx,5],[13+dx,9],[5+dx,10]],r[2],r[0]);p.stroke([[6+dx,6],[11+dx,6]],r[3]);p.stroke([[7+dx,18],[11+dx,18]],b[0]);}
    else {p.poly([[5+dx,5],[13+dx,5],[14+dx,10],[5+dx,11]],b[2],b[0]);p.stroke([[6+dx,6],[12+dx,6]],b[3]);}
  }
  return p;
}
function ring(sapphire=false){
  const p=new Pixels(),m=sapphire?P.steel:P.gold,g=sapphire?P.cyan:P.red;
  p.ellipse(15,19,10,10,m[2],m[0]);p.ellipse(15,18,6,6,null,m[0]);
  p.stroke([[7,18],[8,24],[12,27]],m[3]);p.stroke([[22,15],[24,19],[23,24],[20,27]],m[1]);
  p.poly([[12,4],[20,3],[25,8],[21,14],[13,16],[8,10]],m[2],m[0]);
  p.poly([[13,5],[20,4],[23,8],[20,12],[13,14],[10,10]],g[2],g[0]);
  p.poly([[13,5],[19,5],[15,9],[11,10]],g[3]);p.poly([[16,9],[23,8],[20,12],[13,14]],g[1]);return p;
}
function jelly(purple=false){
  const p=new Pixels(),b=purple?P.violet:P.green;
  p.poly([[7,10],[20,7],[27,12],[26,24],[21,28],[8,27],[4,23],[5,14]],b[2],b[0]);
  p.poly([[7,10],[20,8],[25,12],[13,16],[5,14]],b[3]);p.poly([[13,16],[26,12],[25,24],[21,27],[13,26]],b[1]);
  p.poly([[7,15],[11,17],[10,23],[6,22]],b[3]);p.stroke([[8,12],[11,11]],P.cyan[3],1);
  if(purple){p.ellipse(23,5,3,3,P.green[2],P.green[0]);p.put(22,4,P.green[3]);p.put(27,9,P.green[2]);}
  else{p.ellipse(21,22,2,2,b[2]);p.put(20,21,b[3]);}
  return p;
}
function crownShard(){
  const p=new Pixels(),g=P.gold,r=P.red;
  // Only one crown point survives; both ends of the band have exposed, jagged breaks.
  p.poly([[6,14],[11,15],[14,5],[18,14],[23,14],[21,17],[24,20],[20,21],[21,25],[17,24],[14,29],[10,26],[6,25],[8,21],[4,19]],g[2],g[0]);
  p.poly([[7,15],[11,16],[14,7],[15,12],[12,21],[8,22],[5,19]],g[3]);
  p.poly([[17,14],[22,15],[20,17],[23,20],[19,21],[20,24],[17,23],[14,28],[12,25]],g[1]);
  p.stroke([[21,15],[20,17],[22,19]],g[3]);
  p.stroke([[19,21],[20,24],[17,23]],g[3]);
  p.stroke([[8,24],[11,23],[14,25]],g[0]);
  p.poly([[11,17],[15,16],[17,20],[14,24],[10,22]],r[2],r[0]);p.put(12,18,r[3]);
  p.stroke([[25,9],[29,9]],g[3]);p.stroke([[27,7],[27,11]],g[3]);return p;
}
function ore(){
  const p=new Pixels(),s=P.steel,b=P.cyan;
  p.poly([[6,11],[11,5],[18,4],[26,10],[28,19],[22,27],[11,28],[4,21]],s[1],s[0]);
  p.poly([[6,11],[12,6],[18,5],[22,10],[16,15],[9,16]],s[2]);
  p.poly([[9,17],[16,16],[17,23],[12,27],[5,21]],s[2]);p.poly([[19,15],[26,11],[27,19],[22,26],[18,24]],s[0]);
  p.stroke([[10,9],[13,13],[12,18],[17,22],[17,26]],b[1],3,b[0]);
  p.stroke([[10,9],[13,13],[12,18],[17,22],[17,26]],b[3]);
  p.stroke([[13,14],[20,12],[23,8]],b[2],1,b[0]);p.put(21,11,b[3]);return p;
}
function sun(p,cx,cy,c){
  p.ellipse(cx,cy,2,2,c);
  for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]])p.put(cx+dx*4,cy+dy*4,c);
  for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]])p.put(cx+dx*3,cy+dy*3,c);
}
function coin(){
  const p=new Pixels(),g=P.gold;
  p.ellipse(17,17,11,12,g[1],g[0]);p.ellipse(14,15,11,12,g[2],g[0]);
  p.ellipse(14,15,8,9,g[1]);p.ellipse(14,14,7,8,g[2]);
  p.stroke([[6,12],[7,8],[10,5],[14,4]],g[3]);p.stroke([[6,20],[8,24]],g[3]);
  sun(p,14,14,g[0]);p.put(13,13,g[1]);return p;
}
function coinPile(){
  const p=new Pixels(),g=P.gold;
  for(const [cx,cy]of [[19,19],[19,23],[13,26]]){
    p.ellipse(cx,cy,9,3,g[1],g[0]);p.ellipse(cx,cy-1,9,3,g[2],g[0]);p.stroke([[cx-5,cy-2],[cx,cy-3],[cx+4,cy-2]],g[3]);
  }
  p.ellipse(10,13,6,10,g[1],g[0]);p.ellipse(9,12,5,9,g[2],g[0]);p.stroke([[6,8],[7,5],[9,4]],g[3]);
  // Eight short rays fit the face of the upright coin, matching the single coin.
  p.ellipse(9,12,1,2,g[0]);
  for(const [dx,dy]of [[0,-4],[0,4],[-3,0],[3,0],[-2,-3],[2,-3],[-2,3],[2,3]])p.put(9+dx,12+dy,g[0]);
  return p;
}
const items=[
  ['icon_gear_sword_iron','WEAPONS','SWORD',sword()],['icon_gear_greatsword_iron','WEAPONS','GREAT',sword(true)],
  ['icon_gear_wand_oak','WEAPONS','WAND',wand()],['icon_gear_staff_oak','WEAPONS','STAFF',wand(true)],
  ['icon_gear_shield_wood','OFF HAND','SHIELD',shield()],['icon_gear_spellbook','OFF HAND','BOOK',spellbook()],
  ['icon_gear_helm_iron','HEAD','HELM',helm()],['icon_gear_hat_cloth','HEAD','HAT',hat()],['icon_gear_headband_leather','HEAD','BAND',headband()],
  ['icon_gear_armor_iron','BODY','ARMOR',armor()],['icon_gear_robe_cloth','BODY','ROBE',robe()],['icon_gear_tunic_leather','BODY','TUNIC',robe(true)],
  ['icon_gear_greaves_iron','LEGS','GREAVES',greaves()],['icon_gear_pants_cloth','LEGS','PANTS',greaves(true)],
  ['icon_gear_boots_iron','FEET','IRON',boots(true)],['icon_gear_boots_leather','FEET','LEATHER',boots()],
  ['icon_gear_ring_ruby','RINGS','RUBY',ring()],['icon_gear_ring_sapphire','RINGS','SAPPHIRE',ring(true)],
  ['icon_mat_jelly_green','MATERIALS','GREEN',jelly()],['icon_mat_jelly_purple','MATERIALS','PURPLE',jelly(true)],
  ['icon_mat_crown_shard','MATERIALS','SHARD',crownShard()],['icon_mat_enhance_stone','MATERIALS','ORE',ore()],
  ['icon_coin','COINS','COIN',coin()],['icon_coin_pile','COINS','PILE',coinPile()],
];
const crcTable=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let i=0;i<8;i++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function chunk(name,data){const out=Buffer.alloc(data.length+12);out.writeUInt32BE(data.length,0);out.write(name,4);data.copy(out,8);let c=0xffffffff;for(const b of out.subarray(4,data.length+8))c=crcTable[(c^b)&255]^(c>>>8);out.writeUInt32BE((c^0xffffffff)>>>0,data.length+8);return out;}
function save(file,p){fs.mkdirSync(path.dirname(file),{recursive:true});const hd=Buffer.alloc(13);hd.writeUInt32BE(p.width,0);hd.writeUInt32BE(p.height,4);hd[8]=8;hd[9]=6;const raw=Buffer.alloc((p.width*4+1)*p.height);for(let y=0;y<p.height;y++)raw.set(p.rgba.subarray(y*p.width*4,(y+1)*p.width*4),y*(p.width*4+1)+1);fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hd),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]));}
function scale(p,n){const out=new Pixels(p.width*n,p.height*n);for(let y=0;y<out.height;y++)for(let x=0;x<out.width;x++)out.put(x,y,p.get(Math.floor(x/n),Math.floor(y/n)));return out;}
function blit(dst,src,dx,dy){for(let y=0;y<src.height;y++)for(let x=0;x<src.width;x++){const c=src.get(x,y);if(c[3])dst.put(dx+x,dy+y,c);}}
function inspect(p,name){const colors=new Set();let left=32,top=32,right=-1,bottom=-1;for(let y=0;y<32;y++)for(let x=0;x<32;x++){const c=p.get(x,y);assert(c[3]===0||c[3]===255);if(c[3]){colors.add(Array.from(c).join(','));left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}}assert(colors.size<=12,`${name}: ${colors.size} colors`);assert(left>=1&&top>=1&&right<=30&&bottom<=30,`${name}: transparent padding`);return{colors:colors.size,bounds:[left,top,right,bottom]};}
const manifest=[];
for(const [name,group,label,p]of items){const detail=inspect(p,name);save('art/incoming/'+name+'.png',scale(p,32));manifest.push({file:name+'.png',group,grid:[32,32],output:[1024,1024],scale:32,...detail});}
fs.mkdirSync('docs/art-previews',{recursive:true});fs.writeFileSync('docs/art-previews/x8-gear-material-icons.json',JSON.stringify({date:'2026-12-05',method:'Original pixel drawings authored in code; no external art; exact 32x32 grid upscaled x32',reference:'X3 swift, power and potion used for broad shading and outline weight only',assets:manifest},null,2)+'\n');

const glyphs={A:['01110','10001','10001','11111','10001','10001','10001'],B:['11110','10001','10001','11110','10001','10001','11110'],C:['01111','10000','10000','10000','10000','10000','01111'],D:['11110','10001','10001','10001','10001','10001','11110'],E:['11111','10000','10000','11110','10000','10000','11111'],F:['11111','10000','10000','11110','10000','10000','10000'],G:['01111','10000','10000','10111','10001','10001','01110'],H:['10001','10001','10001','11111','10001','10001','10001'],I:['11111','00100','00100','00100','00100','00100','11111'],J:['00111','00010','00010','00010','10010','10010','01100'],K:['10001','10010','10100','11000','10100','10010','10001'],L:['10000','10000','10000','10000','10000','10000','11111'],M:['10001','11011','10101','10101','10001','10001','10001'],N:['10001','11001','10101','10011','10001','10001','10001'],O:['01110','10001','10001','10001','10001','10001','01110'],P:['11110','10001','10001','11110','10000','10000','10000'],R:['11110','10001','10001','11110','10100','10010','10001'],S:['01111','10000','10000','01110','00001','00001','11110'],T:['11111','00100','00100','00100','00100','00100','00100'],U:['10001','10001','10001','10001','10001','10001','01110'],V:['10001','10001','10001','10001','10001','01010','00100'],W:['10001','10001','10001','10101','10101','10101','01010'],X:['10001','10001','01010','00100','01010','10001','10001'],Y:['10001','10001','01010','00100','00100','00100','00100'],'0':['01110','10001','10011','10101','11001','10001','01110'],'1':['00100','01100','00100','00100','00100','00100','01110'],'2':['01110','10001','00001','00010','00100','01000','11111'],'3':['11110','00001','00001','01110','00001','00001','11110'],'4':['00010','00110','01010','10010','11111','00010','00010'],'5':['11111','10000','10000','11110','00001','00001','11110'],'6':['01110','10000','10000','11110','10001','10001','01110'],'7':['11111','00001','00010','00100','01000','01000','01000'],'8':['01110','10001','10001','01110','10001','10001','01110'],'9':['01110','10001','10001','01111','00001','00001','01110'],'-':['00000','00000','00000','11111','00000','00000','00000']};
const preview=new Pixels(660,624,'#18202e');
function text(s,x,y,n=1,color='#e9f4f4'){for(const ch of s){const rows=glyphs[ch];if(rows)for(let j=0;j<7;j++)for(let i=0;i<5;i++)if(rows[j][i]==='1')preview.rect(x+i*n,y+j*n,n,n,color);x+=6*n;}}
text('X8 - GEAR AND MATERIAL ICONS',24,18,2);text('24 ORIGINAL ICONS - NATIVE 32 PX SHOWN AT 2X',24,44);text('PHASE 2 PREPARATION',24,58,1,'#a8bdca');
const groups=[['WEAPONS',24,92],['OFF HAND',430,92],['HEAD',24,224],['BODY',340,224],['LEGS',24,356],['FEET',240,356],['RINGS',456,356],['MATERIALS',24,488],['COINS',430,488]];
for(const [group,x,y]of groups){text(group,x,y,1,'#e9b64f');let col=0;for(let i=0;i<items.length;i++)if(items[i][1]===group){const px=x+col*86;blit(preview,scale(items[i][3],2),px,y+18);text(String(i+1).padStart(2,'0')+' '+items[i][2],px,y+90,1);col++;}}
save('docs/art-previews/x8-gear-material-icons.png',preview);
console.log('X8: 24 original icons written, each 32x32 at exact x32, 12 colors maximum, binary alpha.');
