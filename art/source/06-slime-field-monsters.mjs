#!/usr/bin/env node
// X6 pixel authoring. Pose layouts follow the image_gen guides stored alongside this file.
// Reuse the game's own original pixels/palettes so the animation cannot change character design.
// Run at repository root: node art/source/06-slime-field-monsters.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';

function read(file) {
  const b=fs.readFileSync(file); let at=8,w,h,depth,type; const blocks=[];
  assert.equal(b.readUInt32BE(0),0x89504e47);
  while(at<b.length) {
    const n=b.readUInt32BE(at),name=b.toString('ascii',at+4,at+8),data=b.subarray(at+8,at+8+n);
    if(name==='IHDR') {w=data.readUInt32BE(0);h=data.readUInt32BE(4);depth=data[8];type=data[9];}
    if(name==='IDAT') blocks.push(data); at+=n+12;
  }
  assert(depth===8&&type===6,'RGBA8 source required');
  const raw=zlib.inflateSync(Buffer.concat(blocks)),p=new Pixels(w,h),stride=w*4;
  const paeth=(a,b,c)=>{const d=a+b-c,da=Math.abs(d-a),db=Math.abs(d-b),dc=Math.abs(d-c);return da<=db&&da<=dc?a:db<=dc?b:c};
  for(let y=0;y<h;y++) {
    const filter=raw[y*(stride+1)]; assert(filter<=4);
    for(let x=0;x<stride;x++) {
      const a=x>=4?p.data[y*stride+x-4]:0,b=y?p.data[(y-1)*stride+x]:0,c=y&&x>=4?p.data[(y-1)*stride+x-4]:0;
      p.data[y*stride+x]=(raw[y*(stride+1)+1+x]+[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][filter])&255;
    }
  }
  return p;
}
class Pixels {
  constructor(w,h) {this.width=w;this.height=h;this.data=new Uint8Array(w*h*4);}
  get(x,y) {return this.data.slice((y*this.width+x)*4,(y*this.width+x)*4+4);}
  set(x,y,c) {assert(Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<this.width&&y<this.height,`in bounds ${x},${y}`);this.data.set(c,(y*this.width+x)*4);}
  copy() {const p=new Pixels(this.width,this.height);p.data.set(this.data);return p;}
}
const clear=[0,0,0,0];
function bounds(p,predicate=c=>c[3]!==0) {
  let x0=p.width,y0=p.height,x1=-1,y1=-1;
  for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++)if(predicate(p.get(x,y),x,y)){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
  assert(x1>=x0&&y1>=y0,'nonempty pixels');return {x:x0,y:y0,w:x1-x0+1,h:y1-y0+1,bottom:y1};
}
function paste(dst,src,dx,dy) {
  for(let y=0;y<src.height;y++)for(let x=0;x<src.width;x++){const c=src.get(x,y);if(c[3])dst.set(dx+x,dy+y,c);}
}
function crop(p,box=bounds(p)) {
  const out=new Pixels(box.w,box.h);for(let y=0;y<box.h;y++)for(let x=0;x<box.w;x++)out.set(x,y,p.get(box.x+x,box.y+y));return out;
}
function resize(p,w,h) {
  const out=new Pixels(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)out.set(x,y,p.get(Math.min(p.width-1,Math.floor((x+.5)*p.width/w)),Math.min(p.height-1,Math.floor((y+.5)*p.height/h))));
  return out;
}
function placed(p,cell,w,h,bottom) {
  const out=new Pixels(cell,cell),body=resize(crop(p),w,h);paste(out,body,Math.floor((cell-w)/2),bottom-h+1);return out;
}
function squintSmall(p,poison) {
  const out=p.copy(),dark=poison?[7,41,6,255]:[7,74,16,255];
  const skin=poison?[106,52,121,255]:[162,243,32,255];
  for(const [x0,y0,x1,y1] of [[26,31,28,34],[34,30,38,34]]) {
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++) {
      const c=out.get(x,y);if(c[0]<20&&c[1]<90&&c[2]<50)out.set(x,y,skin);
    }
  }
  for(const [x,y] of [[26,33],[27,32],[28,33],[35,33],[36,32],[37,33]])out.set(x,y,dark);
  return out;
}
function small(source,poison=false) {
  const original=read(source),body=squintSmall(original,poison),wisps=new Pixels(48,48);
  if(poison) for(let y=0;y<20;y++)for(let x=0;x<48;x++){wisps.set(x,y,original.get(x,y));body.set(x,y,clear);}
  const b=bounds(body);assert.equal(b.w,36);
  const next=placed(body,48,38,b.h-3,45);
  if(poison) for(let y=2;y<20;y++)for(let x=0;x<48;x++) {const c=wisps.get(x,y);if(c[3])next.set(x,y-2,c);}
  return [original,next];
}
function separateCrown(p) {
  const mask=new Uint8Array(p.width*p.height);
  for(let y=25;y<79;y++)for(let x=60;x<120;x++) {
    const [r,g,b,a]=p.get(x,y);
    if(a&&r>g*.8&&b<g*.5)mask[y*p.width+x]=1;
  }
  const warm=mask.slice();
  // Include the original dark boundary, plus highlight pixels enclosed by the gold.
  for(let y=26;y<78;y++)for(let x=61;x<119;x++)if(p.get(x,y)[3]) {
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(warm[(y+dy)*p.width+x+dx])mask[y*p.width+x]=1;
  }
  const outside=new Uint8Array(mask.length),queue=[[0,0]];outside[0]=1;
  while(queue.length){const [x,y]=queue.pop();for(const [dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
    const nx=x+dx,ny=y+dy,i=ny*p.width+nx;
    if(nx>=0&&ny>=0&&nx<p.width&&ny<p.height&&!mask[i]&&!outside[i]){outside[i]=1;queue.push([nx,ny]);}
  }}
  const body=p.copy(),crown=new Pixels(p.width,p.height);
  for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){
    const i=y*p.width+x;
    if(mask[i]||!outside[i]){crown.set(x,y,p.get(x,y));body.set(x,y,clear);}
    else if(y<53)body.set(x,y,clear); // the only artwork above the body is the crown
  }
  return {body,crown:crop(crown)};
}
function tilted(p,radians) {
  const out=new Pixels(p.width+8,p.height+8),cx=(out.width-1)/2,cy=(out.height-1)/2;
  const cos=Math.cos(radians),sin=Math.sin(radians);
  for(let y=0;y<out.height;y++)for(let x=0;x<out.width;x++){
    const sx=Math.round((x-cx)*cos+(y-cy)*sin+(p.width-1)/2),sy=Math.round(-(x-cx)*sin+(y-cy)*cos+(p.height-1)/2);
    if(sx>=0&&sy>=0&&sx<p.width&&sy<p.height)out.set(x,y,p.get(sx,sy));
  }
  return crop(out);
}
function bosses() {
  const original=read('public/assets/boss_slime_king.png'),{body,crown}=separateCrown(original),b=bounds(body);
  assert.equal(b.w,144);assert.equal(b.bottom,154);assert.equal(b.y,53);
  function pose(w,h,bottom,crownTop,angle=0) {
    const p=placed(body,160,w,h,bottom),c=angle?tilted(crown,angle):crown;
    // Crown follows the same head anchor horizontally but retains its rigid original size.
    const headX=Math.round((160-w)/2+(91-b.x)*w/b.w);
    paste(p,c,headX-Math.floor(c.width/2),crownTop);
    return p;
  }
  const squash=pose(150,b.h-8,154,43,.065);
  const crouch=pose(152,b.h-20,154,55);
  const airborne=pose(120,118,140,1);
  return {move:[original,squash],jump:[crouch,airborne],bodyBounds:b,crownBounds:[crown.width,crown.height]};
}
const crcTable=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function chunk(name,data){const out=Buffer.alloc(data.length+12);out.writeUInt32BE(data.length,0);out.write(name,4);data.copy(out,8);let c=0xffffffff;for(const b of out.subarray(4,data.length+8))c=crcTable[(c^b)&255]^(c>>>8);out.writeUInt32BE((c^0xffffffff)>>>0,data.length+8);return out;}
function save(file,p){fs.mkdirSync(path.dirname(file),{recursive:true});const head=Buffer.alloc(13);head.writeUInt32BE(p.width,0);head.writeUInt32BE(p.height,4);head[8]=8;head[9]=6;const raw=Buffer.alloc((p.width*4+1)*p.height);for(let y=0;y<p.height;y++)raw.set(p.data.subarray(y*p.width*4,(y+1)*p.width*4),y*(p.width*4+1)+1);fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]));}
function sheet(frames){const p=new Pixels(frames[0].width*frames.length,frames[0].height);frames.forEach((f,i)=>paste(p,f,i*f.width,0));return p;}
const boss=bosses();
const sets=[
  ['mon_slime_green_move_2f',small('public/assets/mon_slime_green.png'),[45,45]],
  ['mon_slime_poison_move_2f',small('public/assets/mon_slime_poison.png',true),[45,45]],
  ['boss_slime_king_move_2f',boss.move,[154,154]],
  ['boss_slime_king_jump_2f',boss.jump,[154,140]],
];
const manifest=[];
for(const [name,frames,floors]of sets){
  const expectedWidths=name.startsWith('mon_')?[36,38]:name.includes('jump')?[152,120]:[144,150];
  const frameInfo=frames.map((p,i)=>{const b=bounds(p);assert.equal(b.bottom,floors[i],name+' baseline');assert.equal(b.w,expectedWidths[i],name+' width');for(let at=3;at<p.data.length;at+=4)assert(p.data[at]===0||p.data[at]===255);return b;});
  const p=sheet(frames);save('art/incoming/'+name+'.png',p);
  manifest.push({file:name+'.png',size:[p.width,p.height],cell:frames[0].width,frames:frameInfo});
}
// Contact sheet: all four sheets at exactly x4; annotations stay outside delivered PNGs.
const bg=[29,43,38,255],fg=[220,231,208,255];
function canvas(w,h) {const p=new Pixels(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)p.set(x,y,bg);return p;}
const font={
  A:'010101111101101',B:'110101110101110',E:'111100110100111',F:'111100110100100',G:'111100101101111',I:'111010010010111',J:'001001001101010',M:'101111111101101',N:'101111111111101',O:'010101101101010',P:'110101110100100',R:'110101110101101',S:'111100111001111',U:'101101101101111',V:'101101101101010',X:'101101010101101',
  '0':'111101101101111','1':'010110010010111','2':'110001010100111','3':'110001010001110','4':'101101111001001','6':'111100111101111','8':'111101111101111','/':'001001010100100','-':'000000111000000',
};
function label(dst,s,x,y,n=3) {for(const ch of s){const bits=font[ch];if(bits)for(let j=0;j<5;j++)for(let i=0;i<3;i++)if(bits[j*3+i]==='1')for(let dy=0;dy<n;dy++)for(let dx=0;dx<n;dx++)dst.set(x+i*n+dx,y+j*n+dy,fg);x+=4*n;}}
const preview=canvas(1344,1664),positions=[[32,48],[704,48],[32,332],[32,988]];
const labels=['01 GREEN / 48X48','02 POISON / 48X48','03 BOSS MOVE / 160X160','04 BOSS JUMP / 160X160'];
for(let i=0;i<sets.length;i++){
  const [,frames]=sets[i],[x,y]=positions[i];label(preview,labels[i],x,y-26);
  paste(preview,resize(sheet(frames),frames[0].width*8,frames[0].height*4),x,y);
  for(let f=0;f<2;f++){
    const left=x+f*frames[0].width*4,baseline=y+sets[i][2][f]*4+4;
    for(let px=left;px<left+frames[0].width*4;px++)if(px%8<4)preview.set(px,baseline,[106,141,101,255]);
  }
}
save('docs/art-previews/x6-slime-monster-frames.png',preview);

// Lossless GIF preview: palette comes straight from the original RGBA colors. Literal LZW
// blocks reset before the code width changes, avoiding any palette reduction or dithering.
function gif(file,frames) {
  const colors=[],indices=new Map();
  for(const p of frames)for(let i=0;i<p.data.length;i+=4){const key=p.data.subarray(i,i+3).join(',');if(!indices.has(key)){indices.set(key,colors.length);colors.push(p.data.slice(i,i+3));}}
  const bits=Math.max(2,Math.ceil(Math.log2(colors.length))),tableSize=1<<bits;
  assert(tableSize<=256);const global=Buffer.alloc(tableSize*3);colors.forEach((c,i)=>global.set(c,i*3));
  const screen=Buffer.alloc(7);screen.writeUInt16LE(frames[0].width,0);screen.writeUInt16LE(frames[0].height,2);screen[4]=0xf0|(bits-1);
  const pieces=[Buffer.from('GIF89a'),screen,global,Buffer.from([33,255,11]),Buffer.from('NETSCAPE2.0'),Buffer.from([3,1,0,0,0])];
  for(const p of frames){
    pieces.push(Buffer.from([33,249,4,4,28,0,0,0])); // 280 ms per frame, looping
    const desc=Buffer.alloc(10);desc[0]=44;desc.writeUInt16LE(p.width,5);desc.writeUInt16LE(p.height,7);pieces.push(desc,Buffer.from([bits]));
    const clear=1<<bits,end=clear+1,width=bits+1,maxLiterals=clear-4,bytes=[];let pending=0,used=0,count=0;
    const emit=code=>{pending|=code<<used;used+=width;while(used>=8){bytes.push(pending&255);pending>>>=8;used-=8;}};
    emit(clear);
    for(let i=0;i<p.data.length;i+=4){if(count===maxLiterals){emit(clear);count=0;}emit(indices.get(p.data.subarray(i,i+3).join(',')));count++;}
    emit(end);if(used)bytes.push(pending&255);const data=Buffer.from(bytes);
    for(let i=0;i<data.length;i+=255){const block=data.subarray(i,i+255);pieces.push(Buffer.from([block.length]),block);}pieces.push(Buffer.from([0]));
  }
  pieces.push(Buffer.from([59]));fs.writeFileSync(file,Buffer.concat(pieces));
}
const animation=[0,1].map(f=>{
  const p=canvas(688,492);label(p,'GREEN',20,12,2);label(p,'POISON',164,12,2);
  paste(p,resize(sets[0][1][f],96,96),20,28);paste(p,resize(sets[1][1][f],96,96),164,28);
  label(p,'BOSS MOVE',20,142,2);label(p,'BOSS JUMP',356,142,2);
  paste(p,resize(sets[2][1][f],320,320),20,164);paste(p,resize(sets[3][1][f],320,320),356,164);return p;
});
gif('docs/art-previews/x6-slime-animation.gif',animation);
const sourceFiles=['mon_slime_green','mon_slime_poison','boss_slime_king'].map(n=>({file:'public/assets/'+n+'.png',sha256:crypto.createHash('sha256').update(fs.readFileSync('public/assets/'+n+'.png')).digest('hex')}));
fs.writeFileSync('docs/art-previews/x6-slime-monster-frames.json',JSON.stringify({date:'2026-12-05',method:'image_gen pose guides; final frames authored on the native grid using the existing original monster pixels and palettes',sourceFiles,assets:manifest,bossBody:boss.bodyBounds,bossCrown:boss.crownBounds},null,2)+'\n');
console.log(JSON.stringify(manifest,null,2));
