#!/usr/bin/env node
// N5: original, deterministic pixel ground. No model images, external art or packages.
// node art/source/14-ground-tiles.mjs [--part=first] (first seven images for a handoff checkpoint)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';

const rgba=c=>c===null?[0,0,0,0]:[...c.slice(1).match(/../g).map(v=>parseInt(v,16)),255];
class Image {
  constructor(w,h,c=null){this.width=w;this.height=h;this.rgba=new Uint8Array(w*h*4);this.rect(0,0,w,h,c);}
  get(x,y){return this.rgba.slice((y*this.width+x)*4,(y*this.width+x)*4+4);}
  put(x,y,c){if(x<0||y<0||x>=this.width||y>=this.height)return;assert(Number.isInteger(x)&&Number.isInteger(y));this.rgba.set(typeof c==='string'||c===null?rgba(c):c,(y*this.width+x)*4);}
  rect(x,y,w,h,c){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)this.put(i,j,c);}
  line(x0,y0,x1,y1,c){let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,err=dx+dy;for(;;){this.put(x0,y0,c);if(x0===x1&&y0===y1)break;const e=2*err;if(e>=dy){err+=dy;x0+=sx;}if(e<=dx){err+=dx;y0+=sy;}}}
  disc(cx,cy,rx,ry,c){for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1)this.put(x,y,c);}
}
function scale(p,n){const o=new Image(p.width*n,p.height*n);for(let y=0;y<o.height;y++)for(let x=0;x<o.width;x++)o.put(x,y,p.get(Math.floor(x/n),Math.floor(y/n)));return o;}
function paste(dst,src,dx,dy){for(let y=0;y<src.height;y++)for(let x=0;x<src.width;x++){const c=src.get(x,y);if(c[3])dst.put(dx+x,dy+y,c);}}
const palettes={
  grass:['#3e7d36','#448439','#4a8c3a','#50913f','#579744','#5d9b48','#c2bf7e','#d9dbb1'],
  forest:['#293f33','#2c4436','#2f4a3a','#35503e','#3b5742','#435d48','#746c50','#54838e'],
  dirt:['#8d7254','#977b59','#a18460','#aa8c67','#b39570','#bc9f79','#c3a782','#7e6c53'],
  cobble:['#62665f','#6e7269','#7c8075','#888d80','#94998a','#a1a593','#acaf9d','#777d71'],
  dark:['#315535','#375d39','#3c643d','#426b41','#487247','#50794d','#68845b','#8c9972'],
};
const mod=(n,m)=>(n%m+m)%m,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function random(seed){let n=seed>>>0;return()=>{n=(1664525*n+1013904223)>>>0;return n/4294967296;};}
function hash(x,y,seed){let n=Math.imul(x+17,374761393)^Math.imul(y+31,668265263)^seed;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295;}
const smooth=t=>t*t*(3-2*t);
function noise(x,y,seed,cells=8){
  // Coordinates repeat every 63px: samples at 0 and 63 match exactly.
  const u=x/63*cells,v=y/63*cells,ix=Math.floor(u),iy=Math.floor(v),tx=smooth(u-ix),ty=smooth(v-iy);
  const n=(a,b)=>hash(mod(a,cells),mod(b,cells),seed);
  const a=n(ix,iy)*(1-tx)+n(ix+1,iy)*tx,b=n(ix,iy+1)*(1-tx)+n(ix+1,iy+1)*tx;
  return a*(1-ty)+b*ty;
}
function seamWeight(x,y){const d=Math.min(x,y,63-x,63-y);return smooth(clamp(d/9,0,1));}
function organic(material,variant){
  const p=new Image(64,64),pal=palettes[material],baseSeed={grass:503,forest:907,dirt:1709,dark:2609}[material];
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const common=.62*noise(x,y,baseSeed,7)+.38*noise(x,y,baseSeed+1,17);
    const variation=(noise(x,y,baseSeed+31+variant*61,9)-.5)*.42*seamWeight(x,y);
    let shade=Math.floor(clamp((common+variation)*5.2,.2,4.99));
    p.put(x,y,pal[shade]);
  }
  // Tiny shared blade/soil clusters cross the torus edges without a discontinuity.
  const seed=baseSeed+13,rng=random(seed);
  for(let i=0;i<44;i++){
    const x=Math.floor(rng()*63),y=Math.floor(rng()*63),light=rng()>.5;
    const color=pal[light?4:1],shape=material==='dirt'?[[0,0],[1,0],[2,0],[0,1]]:[[0,0],[1,-1],[1,0],[2,0]];
    for(const[dx,dy]of shape)p.put(mod(x+dx,63),mod(y+dy,63),color);
  }
  // Variant details stay inside: no feature is abruptly clipped at a tile boundary.
  const r=random(baseSeed+variant*113+517);
  for(let i=0;i<23;i++){
    const x=10+Math.floor(r()*43),y=10+Math.floor(r()*43);
    if(material==='dirt'){
      p.disc(x,y,2,1,pal[7]);p.line(x-1,y-1,x+1,y-1,pal[5]);
    }else if(material==='forest'){
      if(variant===1&&i<5){p.put(x,y,pal[7]);p.put(x-1,y+1,pal[4]);}
      else if(i<12){p.line(x-1,y,x+1,y+1,pal[6]);p.put(x,y,pal[5]);}
    }else{
      p.line(x-1,y,x,y-2,pal[4]);p.line(x,y,x+2,y-1,pal[3]);
    }
  }
  if(material==='grass'&&variant===2){
    for(let i=0;i<6;i++){const x=12+Math.floor(r()*40),y=12+Math.floor(r()*40);p.put(x,y,pal[i%2?7:6]);if(i<2)p.put(x+1,y,pal[6]);}
  }
  // Duplicate seam samples after all toroidal marks: shared edges for every variant.
  for(let i=0;i<63;i++){p.put(63,i,p.get(0,i));p.put(i,63,p.get(i,0));}p.put(63,63,p.get(0,0));
  return p;
}
function cobble(variant){
  const p=new Image(64,64),pal=palettes.cobble,r=random(2719),sites=[];
  for(let j=0;j<6;j++)for(let i=0;i<6;i++)sites.push({x:i*10.5+3+(r()-.5)*4,y:j*10.5+3+(r()-.5)*4,id:j*6+i});
  const cell=(x,y)=>{
    let near=null,d1=Infinity,d2=Infinity;
    for(const s of sites){let dx=Math.abs(x-s.x),dy=Math.abs(y-s.y);dx=Math.min(dx,63-dx);dy=Math.min(dy,63-dy);const d=dx*dx+dy*dy;if(d<d1){d2=d1;d1=d;near=s;}else if(d<d2)d2=d;}
    return {site:near,d1,d2};
  };
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const xx=mod(x,63),yy=mod(y,63),c=cell(xx,yy),edge=c.d2-c.d1;
    const stoneBase=2+Math.floor(hash(c.site.id,1,391)*2);
    const variation=seamWeight(x,y)*(hash(c.site.id,3,variant*79+617)-.5)*1.3;
    let shade=stoneBase+variation;
    if(edge<8)shade=0;else if(edge<20)shade=1;else{
      const gx=cell(mod(xx-1,63),yy).site.id!==c.site.id,gy=cell(xx,mod(yy-1,63)).site.id!==c.site.id;
      if(gx||gy)shade+=1.5;
      if(xx+yy<c.site.x+c.site.y-3)shade+=.7;
    }
    p.put(x,y,pal[clamp(Math.round(shade),0,6)]);
  }
  for(let i=0;i<63;i++){p.put(63,i,p.get(0,i));p.put(i,63,p.get(i,0));}p.put(63,63,p.get(0,0));
  return p;
}
function decals(kind){
  const p=new Image(32,32);
  if(kind==='grass_tuft'){
    for(const[cx,cy]of[[9,23],[23,18],[17,11]]){
      p.line(cx-4,cy,cx-6,cy-5,'#3f7638');p.line(cx-2,cy,cx-3,cy-8,'#5f9c49');p.line(cx,cy,cx+1,cy-9,'#69a650');p.line(cx+2,cy,cx+5,cy-5,'#4f8c40');p.line(cx-2,cy,cx+2,cy,'#4a833c');
    }
  }else if(kind==='pebbles'){
    for(const[x,y,rx]of[[8,21,4],[21,12,3],[24,24,3],[12,9,2]]){
      p.disc(x,y,rx,rx*.55,'#59645b');p.disc(x,y-1,rx-1,Math.max(1,rx*.45),'#859182');p.line(x-rx+2,y-2,x+1,y-2,'#a4ad98');
    }
  }else if(kind==='leaves'){
    for(const[x,y,flip]of[[8,11,1],[23,20,-1],[10,25,-1]]){
      p.line(x-4,y+2,x+4,y-2,'#71583a');p.disc(x,y,4,2,'#9b7946');p.line(x-3,y+1,x+3,y-1,'#b28d52');p.line(x+2*flip,y,x+5*flip,y+2,'#71583a');
    }
  }else{
    for(let y=3;y<30;y++)for(let x=3;x<30;x++){
      const dx=(x-16)/13,dy=(y-17)/10;
      const n=noise(x*2,y*2,3207,9),boundary=.82+(n-.5)*.42;
      if(dx*dx+dy*dy<boundary){const level=Math.floor(noise(x*2,y*2,3209,7)*4);p.put(x,y,['#8d7254','#977b59','#a18460','#aa8c67'][level]);}
    }
  }
  return p;
}
const items=[
  ['tile_grass_a','grass',organic('grass',0),8],['tile_grass_b','grass',organic('grass',1),8],['tile_grass_c','grass',organic('grass',2),8],
  ['tile_forest_a','forest',organic('forest',0),8],['tile_forest_b','forest',organic('forest',1),8],
  ['tile_dirt_a','dirt',organic('dirt',0),8],['tile_dirt_b','dirt',organic('dirt',1),8],
  ['tile_cobble_a','cobble',cobble(0),8],['tile_cobble_b','cobble',cobble(1),8],['tile_grass_dark','dark',organic('dark',0),8],
  ...['grass_tuft','pebbles','leaves','dirt_edge'].map(k=>['tile_decal_'+k,'decal',decals(k),16]),
];

const crc=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function chunk(name,data){const p=Buffer.alloc(data.length+12);p.writeUInt32BE(data.length,0);p.write(name,4);data.copy(p,8);let c=0xffffffff;for(const b of p.subarray(4,data.length+8))c=crc[(c^b)&255]^(c>>>8);p.writeUInt32BE((c^0xffffffff)>>>0,data.length+8);return p;}
function write(file,p){fs.mkdirSync(path.dirname(file),{recursive:true});const head=Buffer.alloc(13);head.writeUInt32BE(p.width,0);head.writeUInt32BE(p.height,4);head[8]=8;head[9]=6;const raw=Buffer.alloc((p.width*4+1)*p.height);for(let y=0;y<p.height;y++)raw.set(p.rgba.subarray(y*p.width*4,(y+1)*p.width*4),y*(p.width*4+1)+1);fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]));}
function read(file){
  const b=fs.readFileSync(file);let at=8,w,h,type;const data=[];while(at<b.length){const n=b.readUInt32BE(at),name=b.toString('ascii',at+4,at+8),p=b.subarray(at+8,at+8+n);if(name==='IHDR'){w=p.readUInt32BE(0);h=p.readUInt32BE(4);assert.equal(p[8],8);type=p[9];}if(name==='IDAT')data.push(p);at+=n+12;}assert.equal(type,6);
  const raw=zlib.inflateSync(Buffer.concat(data)),p=new Image(w,h),stride=w*4;
  const paeth=(a,b,c)=>{const z=a+b-c,da=Math.abs(z-a),db=Math.abs(z-b),dc=Math.abs(z-c);return da<=db&&da<=dc?a:db<=dc?b:c;};
  for(let y=0;y<h;y++)for(let x=0;x<stride;x++){const filter=raw[y*(stride+1)],a=x>=4?p.rgba[y*stride+x-4]:0,b=y?p.rgba[(y-1)*stride+x]:0,c=y&&x>=4?p.rgba[(y-1)*stride+x-4]:0;p.rgba[y*stride+x]=(raw[y*(stride+1)+x+1]+[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][filter])&255;}
  return p;
}
function validate(){
  for(const[name,material,p]of items){
    const colors=new Set();for(let i=0;i<p.rgba.length;i+=4){assert([0,255].includes(p.rgba[i+3]));if(p.rgba[i+3])colors.add(p.rgba.subarray(i,i+4).join(','));}
    assert(colors.size<=8,name+' exceeds 8 colors');
    if(material!=='decal')for(let i=0;i<64;i++){assert.deepEqual(p.get(0,i),p.get(63,i),name+' horizontal seam');assert.deepEqual(p.get(i,0),p.get(i,63),name+' vertical seam');}
  }
  for(const group of ['grass','forest','dirt','cobble']){
    const variants=items.filter(i=>i[1]===group);
    for(const a of variants)for(const b of variants)for(let i=0;i<64;i++){assert.deepEqual(a[2].get(63,i),b[2].get(0,i),group+' mixed horizontal seam');assert.deepEqual(a[2].get(i,63),b[2].get(i,0),group+' mixed vertical seam');}
  }
}
validate();
const selected=process.argv.includes('--part=first')?items.slice(0,7):items;
for(const[name,,p,f]of selected)write('art/incoming/'+name+'.png',scale(p,f));
const manifest=selected.map(([name,material,p,scale])=>{const colors=new Set();for(let i=0;i<p.rgba.length;i+=4)if(p.rgba[i+3])colors.add(p.rgba.subarray(i,i+4).join(','));return{file:name+'.png',material,grid:[p.width,p.height],scale,output:[p.width*scale,p.height*scale],colors:colors.size};});
fs.mkdirSync('docs/art-previews',{recursive:true});
fs.writeFileSync('docs/art-previews/n5-ground-tiles.json',JSON.stringify({date:'2026-12-05',task:'N5',method:'Original script-authored pixel tiles; no external imagery; periodic common borders with interior variants',seams:'matching opposite edge pixels and matching edges across every same-material variant pair',assets:manifest},null,2)+'\n');
if(!process.argv.includes('--part=first')){
  const preview=new Image(960,1258,'#172820');
  const font={A:'010101111101101',B:'110101110101110',C:'111100100100111',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'111100101101111',I:'111010010010111',K:'101101110101101',L:'100100100100111',N:'101111111111101',O:'010101101101010',P:'110101110100100',R:'110101110101101',S:'111100111001111',T:'111010010010010',U:'101101101101111',V:'101101101101010',X:'101101010101101','0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001001001001','8':'111101111101111','9':'111101111001111','/':'001001010100100','-':'000000111000000'};
  const text=(s,x,y,n=2)=>{for(const ch of s){const bits=font[ch];if(bits)for(let j=0;j<5;j++)for(let i=0;i<3;i++)if(bits[j*3+i]==='1')preview.rect(x+i*n,y+j*n,n,n,'#e3e6cc');x+=4*n;}};
  text('N5 / GROUND TILES',20,14,3);text('4 X 3 MIXED AT 1X / INDIVIDUAL TILES AT 2X',20,38);
  const warriorSheet=read('public/assets/hero_warrior_default_idle_2f.png'),warrior=new Image(64,64);for(let y=0;y<64;y++)for(let x=0;x<64;x++)warrior.put(x,y,warriorSheet.get(x,y));
  const slime=read('public/assets/mon_slime_green.png'),gem=read('public/assets/icon_item_big_gem.png');
  const groups=[['grass','GRASS'],['forest','FOREST'],['dirt','DIRT'],['cobble','COBBLE'],['dark','DARK GRASS']];
  for(let j=0;j<groups.length;j++){
    const[material,label]=groups[j],variants=items.filter(i=>i[1]===material),y=72+j*214;
    text(label,20,y-15);const rng=random(301+j);
    for(let row=0;row<3;row++)for(let col=0;col<4;col++){const tile=variants[Math.floor(rng()*variants.length)][2];paste(preview,tile,20+col*64,y+row*64);}
    paste(preview,warrior,78,y+77);paste(preview,slime,150,y+90);paste(preview,gem,218,y+106);
    for(let k=0;k<variants.length;k++){const x=310+k*170;paste(preview,scale(variants[k][2],2),x,y+13);text(variants[k][0].replace('tile_','').toUpperCase(),x,y+154,1);}
  }
  text('DECALS / TRANSPARENT / 2X',20,1157);
  for(let i=0;i<4;i++){const[name,,p]=items[10+i],x=32+i*226;paste(preview,scale(p,2),x,1180);text(name.replace('tile_decal_','').toUpperCase(),x+74,1204,1);}
  write('docs/art-previews/n5-ground-tiles.png',preview);
}
console.log(`N5: wrote ${selected.length} exact pixel-grid images; <=8 colors; binary alpha; self and mixed-variant seams checked.`);
