#!/usr/bin/env node
// N9: original item UI extending the code-native X9 brass/wood kit.
// Run from repository root: node art/source/18-item-ui.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';

// Shared X9 metals, outline, wood and lighting are intentionally identical.
const C={outline:'#211828',gold:'#ffd166',goldHi:'#fff0b5',goldMid:'#e4af49',goldShade:'#b8862a',goldDeep:'#725029',inner:'#503546',dark:'#241d38',inset:'#14111c',wood:'#6b4426',woodHi:'#a77740',woodShade:'#493023',cream:'#fbf3e2',red:'#cf3f37',redHi:'#ef6a50',redMid:'#a52e35',redDeep:'#712735'};
const rgba=c=>c===null?[0,0,0,0]:[...c.slice(1).match(/../g).map(v=>parseInt(v,16)),255];
class Pixels{
 constructor(w,h,c=null){this.width=w;this.height=h;this.rgba=new Uint8Array(w*h*4);this.rect(0,0,w,h,c);}
 get(x,y){return this.rgba.slice((y*this.width+x)*4,(y*this.width+x)*4+4);}
 put(x,y,c){assert(Number.isInteger(x)&&Number.isInteger(y));assert(x>=0&&y>=0&&x<this.width&&y<this.height,`${x},${y} inside ${this.width}x${this.height}`);this.rgba.set(typeof c==='string'||c===null?rgba(c):c,(y*this.width+x)*4);}
 rect(x,y,w,h,c){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)this.put(i,j,c);}
 round(d,c,cut=2){const w=this.width-2*d,h=this.height-2*d;for(let y=0;y<h;y++){const skip=y<cut?cut-y:y>=h-cut?cut-(h-1-y):0;this.rect(d+skip,d+y,w-2*skip,1,c);}}
 mask(m,fill,outline=null,width=1){const has=(x,y)=>x>=0&&y>=0&&x<this.width&&y<this.height&&m[y*this.width+x];for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++)if(has(x,y)){let edge=false;if(outline)for(let d=1;d<=width;d++)if(!has(x+d,y)||!has(x-d,y)||!has(x,y+d)||!has(x,y-d))edge=true;this.put(x,y,edge?outline:typeof fill==='function'?fill(x,y):fill);}}
 ellipse(cx,cy,rx,ry,fill,outline=null,width=1){const m=new Uint8Array(this.width*this.height);for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++)if(x>=0&&y>=0&&x<this.width&&y<this.height&&((x-cx)/rx)**2+((y-cy)/ry)**2<=1)m[y*this.width+x]=1;this.mask(m,fill,outline,width);}
 polygon(points,fill,outline=null,width=1){const m=new Uint8Array(this.width*this.height);for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const[xi,yi]=points[i],[xj,yj]=points[j];if((yi>y+.5)!==(yj>y+.5)&&x+.5<(xj-xi)*(y+.5-yi)/(yj-yi)+xi)inside=!inside;}if(inside)m[y*this.width+x]=1;}this.mask(m,fill,outline,width);}
 line(x0,y0,x1,y1,c,width=1){let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,e=dx+dy;for(;;){for(let y=0;y<width;y++)for(let x=0;x<width;x++)this.put(x0+x,y0+y,c);if(x0===x1&&y0===y1)break;const q=e*2;if(q>=dy){e+=dy;x0+=sx;}if(q<=dx){e+=dx;y0+=sy;}}}
}
const metals={gold:{base:C.gold,hi:C.goldHi,mid:C.goldMid,shade:C.goldShade,deep:C.goldDeep},wood:{base:C.wood,hi:C.woodHi,mid:C.wood,shade:C.woodShade,deep:C.woodShade}};
function bevel(p,d,m,cut=2){p.round(d,m.shade,cut);const x1=d+cut,x2=p.width-d-cut-1,y2=p.height-d-1;p.rect(x1,d,x2-x1+1,1,m.hi);p.rect(d,d+cut,1,p.height-2*d-2*cut,m.hi);p.rect(x1,y2,x2-x1+1,1,m.deep);p.rect(p.width-d-1,d+cut,1,p.height-2*d-2*cut,m.deep);}
function corners(p,f){for(const[ox,oy,sx,sy]of[[0,0,1,1],[p.width-1,0,-1,1],[0,p.height-1,1,-1],[p.width-1,p.height-1,-1,-1]])f((x,y,c)=>p.put(ox+sx*x,oy+sy*y,c),sx,sy);}
const rarities=[
 {name:'common',bg:'#5a5866',hi:'#767180',shade:'#403d4d',metal:metals.gold},
 {name:'good',bg:'#2f7a43',hi:'#52985d',shade:'#225632',metal:{...metals.gold,base:'#c8cf72',mid:'#abb75f'}},
 {name:'rare',bg:'#2d5fa8',hi:'#5485c5',shade:'#234575',metal:{base:'#a7c8e5',hi:'#d8f3ff',mid:'#7cadda',shade:'#527ea6',deep:'#304e70'}},
 {name:'epic',bg:'#6b3aa0',hi:'#9259bd',shade:'#48286f',metal:metals.gold},
 {name:'legendary',bg:'#c7861f',hi:'#ffd166',shade:'#91501c',metal:metals.gold},
];
function itemSlot(r){
 const p=new Pixels(32,32),m=r.metal;p.round(0,C.outline,3);bevel(p,1,m,2);p.round(2,m.base,1);p.round(3,r.shade,0);p.round(4,r.bg,0);
 // Two hard color steps make a light top-left band inside the 2px metal rim.
 p.rect(3,3,26,1,r.hi);p.rect(3,3,1,26,r.hi);
 if(r.name==='epic')corners(p,put=>{put(2,2,'#54277e');put(2,1,'#b27be0');put(1,2,'#d5adf5');put(3,2,'#9259bd');});
 if(r.name==='legendary'){
  p.rect(3,3,26,1,C.goldHi);p.rect(3,3,1,26,C.goldHi);p.rect(3,28,26,1,C.goldShade);p.rect(28,3,1,26,C.goldShade);
  corners(p,put=>{put(2,2,C.goldHi);put(1,2,C.gold);put(2,1,C.gold);put(3,2,C.gold);put(2,3,C.gold);});
 }
 return p;
}
function windowPanel(){
 const p=new Pixels(48,48);p.round(0,C.outline,3);bevel(p,1,metals.wood,2);p.round(2,C.wood,1);bevel(p,3,metals.wood,1);p.round(4,C.woodShade,0);bevel(p,5,metals.gold,0);p.round(6,C.inner,0);p.round(7,'#2a1f1a',0);
 corners(p,put=>{for(let x=3;x<=9;x++){put(x,3,C.goldMid);put(3,x,C.goldMid);}put(4,4,C.goldHi);put(8,4,C.goldShade);put(4,8,C.goldShade);});
 for(const[cx,cy]of[[6,6],[41,6],[6,41],[41,41]]){p.rect(cx-1,cy-2,3,5,C.goldDeep);p.rect(cx-2,cy-1,5,3,C.goldDeep);p.rect(cx-1,cy-1,3,3,C.gold);p.put(cx-1,cy-1,C.goldHi);p.put(cx+1,cy+1,C.goldShade);}
 return p;
}
function tooltip(){
 const p=new Pixels(48,48);p.round(0,C.outline,3);bevel(p,1,metals.gold,2);p.round(2,C.goldShade,1);p.round(3,C.inner,0);p.round(4,'#16121c',0);
 for(const[cx,cy]of[[5,5],[42,5],[5,42],[42,42]]){p.rect(cx-1,cy-1,3,3,C.goldDeep);p.put(cx,cy,C.goldMid);p.put(cx-1,cy-1,C.goldHi);}
 return p;
}
const items=[...rarities.map(r=>({name:'ui_item_slot_'+r.name,p:itemSlot(r),scale:24,corner:4,center:r.bg})),{name:'ui_window',p:windowPanel(),scale:16,corner:12,center:'#2a1f1a'},{name:'ui_tooltip',p:tooltip(),scale:16,corner:12,center:'#16121c'}];

const crcTable=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function chunk(name,data){const out=Buffer.alloc(data.length+12);out.writeUInt32BE(data.length,0);out.write(name,4);data.copy(out,8);let c=0xffffffff;for(const b of out.subarray(4,data.length+8))c=crcTable[(c^b)&255]^(c>>>8);out.writeUInt32BE((c^0xffffffff)>>>0,data.length+8);return out;}
function save(file,p){fs.mkdirSync(path.dirname(file),{recursive:true});const head=Buffer.alloc(13);head.writeUInt32BE(p.width,0);head.writeUInt32BE(p.height,4);head[8]=8;head[9]=6;const raw=Buffer.alloc((p.width*4+1)*p.height);for(let y=0;y<p.height;y++)raw.set(p.rgba.subarray(y*p.width*4,(y+1)*p.width*4),y*(p.width*4+1)+1);fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]));}
function read(file){const b=fs.readFileSync(file);let at=8,w,h;const blocks=[];while(at<b.length){const n=b.readUInt32BE(at),name=b.toString('ascii',at+4,at+8),q=b.subarray(at+8,at+8+n);if(name==='IHDR'){w=q.readUInt32BE(0);h=q.readUInt32BE(4);assert.equal(q[8],8);assert.equal(q[9],6);}if(name==='IDAT')blocks.push(q);at+=n+12;}const raw=zlib.inflateSync(Buffer.concat(blocks)),p=new Pixels(w,h),stride=w*4,paeth=(a,b,c)=>{const z=a+b-c,da=Math.abs(z-a),db=Math.abs(z-b),dc=Math.abs(z-c);return da<=db&&da<=dc?a:db<=dc?b:c;};for(let y=0;y<h;y++)for(let x=0;x<stride;x++){const f=raw[y*(stride+1)],a=x>=4?p.rgba[y*stride+x-4]:0,b=y?p.rgba[(y-1)*stride+x]:0,c=y&&x>=4?p.rgba[(y-1)*stride+x-4]:0;p.rgba[y*stride+x]=(raw[y*(stride+1)+x+1]+[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][f])&255;}return p;}
function scale(p,n){const o=new Pixels(p.width*n,p.height*n);for(let y=0;y<o.height;y++)for(let x=0;x<o.width;x++)o.put(x,y,p.get(Math.floor(x/n),Math.floor(y/n)));return o;}
function native(file,w,h=w){const p=read(file),o=new Pixels(w,h);assert.equal(p.width/w,p.height/h);assert(Number.isInteger(p.width/w));const f=p.width/w;for(let y=0;y<h;y++)for(let x=0;x<w;x++)o.put(x,y,p.get(x*f,y*f));return o;}
function blit(dst,src,dx,dy){for(let y=0;y<src.height;y++)for(let x=0;x<src.width;x++){const c=src.get(x,y);if(c[3])dst.put(dx+x,dy+y,c);}}
function sliced(src,w,h,c){const p=new Pixels(w,h),map=(v,o,i)=>v<c?v:v>=o-c?i-(o-v):c+Math.floor((v-c)*(i-2*c)/(o-2*c));for(let y=0;y<h;y++)for(let x=0;x<w;x++)p.put(x,y,src.get(map(x,w,src.width),map(y,h,src.height)));return p;}
function verify(a){
 const p=a.p,colors=new Set();for(let i=0;i<p.rgba.length;i+=4){assert([0,255].includes(p.rgba[i+3]));if(p.rgba[i+3])colors.add(p.rgba.subarray(i,i+4).join(','));}assert(colors.size<=16,`${a.name} palette ${colors.size}`);
 if(a.corner){const c=a.corner,eq=(x,y,u,v)=>assert.deepEqual(p.get(x,y),p.get(u,v),a.name+' uniform stretch band');for(let y=0;y<p.height;y++)for(let x=c+1;x<p.width-c;x++)eq(c,y,x,y);for(let x=0;x<p.width;x++)for(let y=c+1;y<p.height-c;y++)eq(x,c,x,y);}
 if(a.center){for(let y=a.corner;y<p.height-a.corner;y++)for(let x=a.corner;x<p.width-a.corner;x++)assert.deepEqual(p.get(x,y),Uint8Array.from(rgba(a.center)),a.name+' flat center');}
 return{file:a.name+'.png',grid:[p.width,p.height],scale:a.scale,output:[p.width*a.scale,p.height*a.scale],slice:a.corner?{left:a.corner,right:a.corner,top:a.corner,bottom:a.corner}:null,colors:colors.size};
}
const manifest=[];for(const a of items){manifest.push(verify(a));save('art/incoming/'+a.name+'.png',scale(a.p,a.scale));}
fs.mkdirSync('docs/art-previews',{recursive:true});fs.writeFileSync('docs/art-previews/n9-item-ui.json',JSON.stringify({date:'2026-12-05',task:'N9',method:'Original code-native extension of X9; exact integer pixels',complete:false,assets:manifest},null,2)+'\n');

const alphabet={A:'010101111101101',B:'110101110101110',C:'111100100100111',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'111100101101111',H:'101101111101101',I:'111010010010111',J:'001001001101111',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'101111111111101',O:'010101101101010',P:'110101110100100',Q:'010101101111011',R:'110101110101101',S:'111100111001111',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010','0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001001001001','8':'111101111101111','9':'111101111001111','/':'001001010100100','-':'000000111000000'};
function label(p,s,x,y,n=2,c=C.cream){for(const ch of s){const bits=alphabet[ch];if(bits)for(let j=0;j<5;j++)for(let i=0;i<3;i++)if(bits[j*3+i]==='1')p.rect(x+i*n,y+j*n,n,n,c);x+=4*n;}}
const by=Object.fromEntries(items.map(a=>[a.name,a])),preview=new Pixels(860,760,'#12121b'),sword=native('art/incoming/icon_gear_sword_iron.png',32);
label(preview,'UP CLASS ONLINE / ITEM UI',24,20,3);label(preview,'N9 / CHECKPOINT 7 OF 19',24,46);
for(let i=0;i<5;i++){const x=24+i*105;label(preview,rarities[i].name.toUpperCase(),x,82);blit(preview,scale(items[i].p,2),x,100);blit(preview,scale(sword,2),x,100);blit(preview,items[i].p,x,176);}
label(preview,'WINDOW / 360 X 300 / CORNERS 12',24,232);blit(preview,sliced(by.ui_window.p,360,300,12),24,254);
for(let y=0;y<4;y++)for(let x=0;x<5;x++){blit(preview,scale(items[(x+y)%5].p,2),40+x*66,279+y*66);blit(preview,scale(sword,2),40+x*66,279+y*66);}
label(preview,'TOOLTIP / 220 X 160 / CORNERS 12',420,232);blit(preview,sliced(by.ui_tooltip.p,220,160,12),420,254);blit(preview,items[3].p,432,266);blit(preview,sword,432,266);
for(const[y,w,c]of[[272,116,C.gold],[284,84,'#a897b4'],[319,148,'#b8b0c4'],[331,124,'#b8b0c4'],[353,136,'#729c72']])preview.rect(476,y,w,2,c);
label(preview,'NATIVE 32 / 48 / EXACT INTEGER UPSCALE',24,702);label(preview,'NO TEXT IN DELIVERED PIECES',24,722);save('docs/art-previews/n9-item-ui.png',scale(preview,2));
console.log('N9 checkpoint: '+manifest.length+' pieces; <=16 colors, binary alpha, uniform bands and flat centers verified.');
