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
function tab(active){
 const p=new Pixels(48,16),face=active?C.wood:C.woodShade;
 // Top corners are round; the vertical rails end without a bottom crossbar.
 for(let y=0;y<16;y++){const skip=y<3?3-y:0;p.rect(skip,y,48-2*skip,1,C.outline);}
 p.rect(3,1,42,1,active?C.goldHi:C.gold);p.rect(2,2,44,1,C.goldMid);p.rect(1,3,2,13,C.goldShade);p.rect(45,3,2,13,C.goldDeep);
 p.rect(1,3,1,13,active?C.goldHi:C.gold);p.rect(3,3,42,13,face);p.rect(3,3,42,1,active?C.woodHi:C.wood);
 return p;
}
function closeButton(){
 const p=new Pixels(16,16);p.ellipse(7.5,7.5,7.5,7.5,C.goldDeep,C.outline);p.ellipse(7.5,7.5,6.5,6.5,(x,y)=>x+y<13?C.goldHi:C.gold);p.ellipse(7.5,7.5,5.5,5.5,(x,y)=>x+y<13?C.redHi:y>9?C.redMid:C.red,C.redDeep);
 p.line(5,5,9,9,C.cream,2);p.line(9,5,5,9,C.cream,2);return p;
}
const ghost='#8a83a3',ghostEdge='#5a536f';
function silhouette(type){
 const shape=new Pixels(32,32);
 if(type==='weapon'){
  shape.polygon([[12,16],[23,5],[26,5],[26,8],[15,20]],ghost);shape.polygon([[7,17],[9,15],[20,25],[18,27]],ghost);shape.polygon([[7,23],[11,19],[14,22],[10,26]],ghost);shape.ellipse(7,25,2,2,ghost);
 }else if(type==='offhand')shape.ellipse(15.5,16,10.5,10,ghost);
 else if(type==='hat'){
  shape.ellipse(15.5,14,10.5,9,ghost);shape.polygon([[5,13],[26,13],[26,24],[21,27],[20,18],[11,18],[11,27],[5,24]],ghost);shape.rect(11,17,10,8,null);
 }else if(type==='armor'){
  shape.polygon([[10,6],[13,8],[18,8],[21,6],[27,12],[24,17],[22,15],[22,27],[9,27],[9,15],[7,17],[4,12]],ghost);shape.polygon([[12,7],[19,7],[18,11],[14,11]],null);
 }else if(type==='pants')shape.polygon([[7,5],[25,5],[25,14],[23,27],[17,27],[16,17],[14,27],[8,27],[6,15]],ghost);
 else if(type==='boots'){
  shape.polygon([[8,5],[15,5],[15,18],[20,22],[19,25],[7,25],[6,22],[8,17]],ghost,ghostEdge);
  shape.polygon([[18,7],[24,7],[24,19],[28,23],[27,27],[16,27],[15,24],[18,19]],ghost,ghostEdge);return shape;
 }else if(type==='ring'){
  shape.ellipse(15,19,9,8,ghost);shape.ellipse(15,19,5,4,null);shape.polygon([[15,4],[21,10],[18,14],[12,14],[9,10]],ghost);
 }
 const out=new Pixels(32,32),m=Uint8Array.from({length:1024},(_,i)=>shape.rgba[i*4+3]?1:0);out.mask(m,ghost,ghostEdge);
 if(type==='offhand')out.ellipse(15.5,16,3.5,3.5,ghost,ghostEdge);
 if(type==='ring')out.line(12,11,18,11,ghostEdge);
 return out;
}
// Pixel redraw of our own generated design guides, not a downsampled model bitmap.
// Both reward states reuse exactly the same lower body and sun lock geometry.
const T={edge:C.outline,shadow:'#17121f',deep:'#292443',woodDark:'#3c305e',wood:'#57427f',woodHi:'#8063ad',gold:C.gold,goldHi:C.goldHi,goldMid:C.goldMid,goldShade:C.goldShade,goldDeep:C.goldDeep,orange:'#e59b31',inside:'#3a2527'};
function metalPlate(p,points,highlight=true){p.polygon(points,T.goldMid,T.edge);if(highlight){const[x,y]=points[0];p.line(x+1,y+1,Math.min(x+4,60),y+1,T.goldHi);}}
function stud(p,x,y){p.ellipse(x,y,1.5,1.5,T.gold,T.goldDeep);p.put(x,y-1,T.goldHi);}
function sunLock(p){
 p.ellipse(27,39,8,8,T.goldMid,T.edge);p.ellipse(27,39,6,6,T.goldDeep);p.line(23,34,28,33,T.goldHi);p.ellipse(27,39,2,2,T.gold);
 // Exactly 8 separated short rays around the center, our own sun motif.
 for(const[x0,y0,x1,y1]of[[27,34,27,35],[30,35,31,36],[31,39,32,39],[30,42,31,43],[27,43,27,44],[23,42,24,43],[22,39,23,39],[23,35,24,36]])p.line(x0,y0,x1,y1,T.gold);
}
function chestBody(p){
 p.polygon([[8,35],[44,37],[44,58],[8,56]],(x,y)=>y<45?T.wood:T.woodDark,T.edge);
 p.polygon([[44,37],[58,30],[58,52],[44,58]],(x,y)=>y<45?T.woodDark:T.deep,T.edge);
 // Broad planks and hard upper-left highlights remain legible at native 64px.
 p.line(13,43,39,45,T.deep);p.line(14,42,39,44,T.woodHi);p.line(13,49,39,51,T.deep);p.line(14,48,39,50,T.wood);
 p.line(47,43,54,40,T.deep);p.line(47,49,54,46,T.deep);p.line(47,42,54,39,T.wood);p.line(47,48,54,45,T.woodDark);
 p.polygon([[9,36],[14,36],[14,55],[9,55]],T.goldMid,T.edge);p.line(10,38,10,53,T.goldHi);p.line(13,39,13,54,T.goldShade);
 p.polygon([[39,37],[44,37],[44,57],[39,56]],T.goldMid,T.edge);p.line(40,40,40,54,T.goldHi);p.line(43,40,43,55,T.goldShade);
 p.polygon([[54,33],[58,31],[58,51],[54,53]],T.goldShade,T.edge);p.line(55,35,55,50,T.goldMid);
 p.polygon([[12,53],[41,55],[44,58],[12,56]],T.goldShade,T.edge);p.line(15,54,39,56,T.goldMid);
 p.polygon([[45,54],[56,49],[58,52],[46,58]],T.goldShade,T.edge);p.line(47,55,54,52,T.goldMid);
 // The solid top band ties the two faces together and holds the lock.
 p.polygon([[8,34],[43,36],[58,30],[58,35],[44,41],[8,39]],T.goldMid,T.edge);p.line(12,35,40,37,T.goldHi);p.line(47,36,55,32,T.gold);
 metalPlate(p,[[6,34],[13,34],[15,37],[14,42],[7,41],[6,38]]);metalPlate(p,[[39,36],[45,36],[47,39],[46,44],[39,43]]);
 metalPlate(p,[[54,30],[59,30],[60,32],[59,36],[54,37]],false);p.line(55,31,58,31,T.gold);
 metalPlate(p,[[6,52],[14,53],[16,56],[15,58],[7,58],[6,56]]);metalPlate(p,[[39,54],[46,54],[48,57],[46,58],[39,58]]);
 metalPlate(p,[[54,49],[58,48],[59,51],[58,54],[54,55]],false);p.line(55,50,57,49,T.goldMid);
 for(const[x,y]of[[11,45],[11,50],[41,47],[41,52],[56,39],[56,45],[17,38],[36,39]])stud(p,x,y);
 sunLock(p);
 p.line(8,58,14,58,T.edge);p.line(40,58,46,58,T.edge);
}
function chest(open){
 const p=new Pixels(64,64);p.ellipse(33,57,28,1,T.shadow);
 if(!open){
  p.polygon([[8,35],[9,28],[13,23],[20,20],[39,22],[44,28],[44,37]],(x,y)=>y<27?T.woodHi:y<32?T.wood:T.woodDark,T.edge);
  p.polygon([[44,37],[58,30],[58,25],[54,19],[48,17],[39,22],[44,28]],(x,y)=>x<50?T.woodDark:T.deep,T.edge);
  p.line(16,26,36,27,T.woodHi);p.line(15,30,39,31,T.deep);p.line(47,28,53,25,T.woodDark);p.line(47,33,55,29,T.deep);
  p.polygon([[8,35],[9,28],[13,23],[19,20],[23,21],[16,25],[13,29],[13,36]],T.goldMid,T.edge);p.line(11,28,15,24,T.goldHi);p.line(10,30,10,34,T.gold);
  p.polygon([[36,22],[40,22],[45,28],[45,37],[40,38],[40,29]],T.goldMid,T.edge);p.line(38,24,42,29,T.goldHi);p.line(41,30,41,34,T.gold);
  p.polygon([[48,17],[54,19],[59,25],[59,31],[55,33],[55,25],[51,21],[45,20]],T.goldShade,T.edge);p.line(49,19,53,21,T.gold);p.line(56,25,56,29,T.goldMid);
  stud(p,14,25);stud(p,41,28);stud(p,51,20);
 }else{
  // Lifted lid, fully within the grid; common body below is unchanged.
  p.polygon([[11,13],[16,9],[43,11],[50,7],[56,10],[59,17],[57,31],[44,37],[18,31]],T.goldShade,T.edge);
  p.polygon([[14,14],[18,12],[43,15],[52,11],[56,16],[54,29],[43,33],[20,28]],T.woodDark,T.edge);
  p.polygon([[17,14],[42,17],[52,14],[54,18],[43,22],[19,20]],T.wood);
  p.line(20,22,42,24,T.deep);p.line(24,27,42,29,T.deep);p.line(17,12,41,14,T.goldHi);p.line(46,12,51,9,T.gold);
  metalPlate(p,[[16,10],[21,10],[18,14],[15,15],[13,13]]);metalPlate(p,[[43,11],[49,8],[53,9],[47,13]],false);stud(p,18,12);stud(p,48,10);
  p.polygon([[8,34],[26,28],[58,30],[44,38]],T.gold,T.edge);p.polygon([[13,33],[27,30],[53,31],[43,35]],T.inside);
  p.polygon([[20,34],[28,31],[47,32],[42,36]],T.orange);p.polygon([[24,34],[32,32],[43,33],[40,36]],T.goldHi);
  // Three opaque, stepped rays rather than a soft glow outside the pixel grid.
  p.polygon([[29,34],[25,17],[28,16],[31,33]],T.gold);p.polygon([[33,34],[35,10],[38,10],[35,34]],T.goldHi);p.polygon([[36,34],[45,20],[47,20],[39,35]],T.gold);
 }
 chestBody(p);
 if(open){for(const[x,y]of[[15,33],[44,34]]){p.ellipse(x,y,3,2,T.gold,T.goldDeep);p.line(x-1,y-1,x+1,y-1,T.goldHi);p.put(x+1,y,T.goldMid);}}
 return p;
}
const items=[...rarities.map(r=>({name:'ui_item_slot_'+r.name,p:itemSlot(r),scale:24,corner:4,center:r.bg})),{name:'ui_window',p:windowPanel(),scale:16,corner:12,center:'#2a1f1a'},{name:'ui_tooltip',p:tooltip(),scale:16,corner:12,center:'#16121c'},
 {name:'ui_tab',p:tab(false),scale:16,corner:6},{name:'ui_tab_active',p:tab(true),scale:16,corner:6},{name:'ui_close',p:closeButton(),scale:48,corner:0},
 ...['weapon','offhand','hat','armor','pants','boots','ring'].map(type=>({name:'icon_slot_'+type,p:silhouette(type),scale:24,corner:0})),
 {name:'prop_chest_reward_closed',p:chest(false),scale:12,corner:0,baseline:58},{name:'prop_chest_reward_open',p:chest(true),scale:12,corner:0,baseline:58}];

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
 if(a.baseline){let bottom=-1,bodyBottom=-1;for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++)if(p.get(x,y)[3]){bottom=Math.max(bottom,y);if(!p.get(x,y).every((c,i)=>c===rgba(T.shadow)[i]))bodyBottom=Math.max(bodyBottom,y);assert(x>0&&x<p.width-1&&y>0&&y<p.height-1);}assert.equal(bottom,a.baseline);assert.equal(bodyBottom,a.baseline);}
 return{file:a.name+'.png',grid:[p.width,p.height],scale:a.scale,output:[p.width*a.scale,p.height*a.scale],slice:a.corner?{left:a.corner,right:a.corner,top:a.corner,bottom:a.corner}:null,colors:colors.size,...(a.baseline?{baseline:a.baseline}:{})};
}
const manifest=[];for(const a of items){manifest.push(verify(a));save('art/incoming/'+a.name+'.png',scale(a.p,a.scale));}
fs.mkdirSync('docs/art-previews',{recursive:true});fs.writeFileSync('docs/art-previews/n9-item-ui.json',JSON.stringify({date:'2026-12-05',task:'N9',method:'Original code-native extension of X9; chests manually pixel-redrawn from own built-in image_gen concept guides; exact integer pixels',complete:true,assets:manifest},null,2)+'\n');

const alphabet={A:'010101111101101',B:'110101110101110',C:'111100100100111',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'111100101101111',H:'101101111101101',I:'111010010010111',J:'001001001101111',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'101111111111101',O:'010101101101010',P:'110101110100100',Q:'010101101111011',R:'110101110101101',S:'111100111001111',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010','0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001001001001','8':'111101111101111','9':'111101111001111','/':'001001010100100','-':'000000111000000'};
function label(p,s,x,y,n=2,c=C.cream){for(const ch of s){const bits=alphabet[ch];if(bits)for(let j=0;j<5;j++)for(let i=0;i<3;i++)if(bits[j*3+i]==='1')p.rect(x+i*n,y+j*n,n,n,c);x+=4*n;}}
const by=Object.fromEntries(items.map(a=>[a.name,a])),preview=new Pixels(860,1120,'#12121b'),sword=native('art/incoming/icon_gear_sword_iron.png',32);
label(preview,'UP CLASS ONLINE / ITEM UI',24,20,3);label(preview,'N9 / ALL 19 PIECES / X9 BRASS AND WOOD',24,46);
for(let i=0;i<5;i++){const x=24+i*105;label(preview,rarities[i].name.toUpperCase(),x,82);blit(preview,scale(items[i].p,2),x,100);blit(preview,scale(sword,2),x,100);blit(preview,items[i].p,x,176);}
label(preview,'WINDOW / 360 X 300 / CORNERS 12',24,232);blit(preview,sliced(by.ui_window.p,360,300,12),24,254);
for(let y=0;y<4;y++)for(let x=0;x<5;x++){blit(preview,scale(items[(x+y)%5].p,2),40+x*66,279+y*66);blit(preview,scale(sword,2),40+x*66,279+y*66);}
label(preview,'TOOLTIP / 220 X 160 / CORNERS 12',420,232);blit(preview,sliced(by.ui_tooltip.p,220,160,12),420,254);blit(preview,items[3].p,432,266);blit(preview,sword,432,266);
for(const[y,w,c]of[[272,116,C.gold],[284,84,'#a897b4'],[319,148,'#b8b0c4'],[331,124,'#b8b0c4'],[353,136,'#729c72']])preview.rect(476,y,w,2,c);
label(preview,'TABS / OPEN BOTTOM / CORNERS 6',420,446);blit(preview,sliced(by.ui_tab.p,110,22,6),420,468);blit(preview,sliced(by.ui_tab_active.p,110,22,6),536,468);blit(preview,scale(by.ui_close.p,3),676,458);
label(preview,'NORMAL',420,500);label(preview,'ACTIVE',536,500);label(preview,'CLOSE',676,514);
label(preview,'EQUIPMENT SILHOUETTES / 2X AND NATIVE 32',24,582);
for(let i=0;i<7;i++){const type=['weapon','offhand','hat','armor','pants','boots','ring'][i],x=24+i*116,p=by['icon_slot_'+type].p;label(preview,type.toUpperCase(),x,606);blit(preview,scale(p,2),x,626);blit(preview,p,x+16,704);}
label(preview,'REWARD CHEST / CLOSED',24,770);label(preview,'OPEN / SAME BODY POSITION',344,770);blit(preview,scale(by.prop_chest_reward_closed.p,4),24,794);blit(preview,scale(by.prop_chest_reward_open.p,4),344,794);
label(preview,'NATIVE 64',650,794);blit(preview,by.prop_chest_reward_closed.p,650,824);blit(preview,by.prop_chest_reward_open.p,746,824);
for(let x=24;x<600;x++)if(x%8<4)preview.put(x,794+59*4,'#4d5863');label(preview,'BASELINE 58 / EXACT SAME FEET',24,1060);label(preview,'NO TEXT IN DELIVERED PIECES / 9SLICE CENTERS FLAT',24,1090);save('docs/art-previews/n9-item-ui.png',scale(preview,2));
console.log('N9: '+manifest.length+' pieces; <=16 colors, binary alpha, uniform bands, flat centers and chest baseline verified.');
