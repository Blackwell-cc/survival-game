#!/usr/bin/env node
// N41: deterministic original extension of editable project X9/N37 UI.
// node art/source/51-dialog-talk-window.mjs --batch=1 or --batch=2 (default all).
// Only writes N41 assigned assets/previews. Native pixel units; slices [top,right,bottom,left].
import fs from 'node:fs';import path from 'node:path';import zlib from 'node:zlib';import crypto from 'node:crypto';import assert from 'node:assert/strict';
const C={ink:'#1c1725',deep:'#33283f',dark:'#241d38',inset:'#1a1526',face:'#302742',
  gold:'#ffd166',hi:'#fff0b5',mid:'#e4af49',shade:'#b8862a',brass:'#7a5418',
  cream:'#fbf3e2',paper:'#dbc5a2',wood:'#6b4426',woodHi:'#a77740',woodDark:'#493023',
  red:'#e04a4a',redHi:'#ff9b86',redDark:'#9d303f',exp:'#ffc93c',expHi:'#fff3a3',expDark:'#b47d27',
  blue:'#4aa8ff',blueHi:'#b3e5ff',blueDark:'#3067ac',green:'#5ad16a',greenDark:'#286a49',grass:'#4a8c3a'};
const rgba=c=>c===null?[0,0,0,0]:[...c.slice(1).match(/../g).map(x=>parseInt(x,16)),255];
class Pixels {
  constructor(w,h,color=null){this.width=w;this.height=h;this.rgba=new Uint8Array(w*h*4);this.rect(0,0,w,h,color);}
  get(x,y){return this.rgba.slice((y*this.width+x)*4,(y*this.width+x)*4+4);}
  put(x,y,c){assert(Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<this.width&&y<this.height,`pixel ${x},${y}`);this.rgba.set(typeof c==='string'||c===null?rgba(c):c,(y*this.width+x)*4);}
  rect(x,y,w,h,c){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)this.put(xx,yy,c);}
  round(d,c,cut=2){const w=this.width-2*d,h=this.height-2*d;for(let y=0;y<h;y++){const skip=y<cut?cut-y:y>=h-cut?cut-(h-1-y):0;this.rect(d+skip,d+y,w-2*skip,1,c);}}
  ellipse(cx,cy,rx,ry,c){for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1)this.put(x,y,c);}
}
function bevel(p,d=1,pressed=false,cut=2){
  p.round(d,C.shade,cut);const light=pressed?C.brass:C.hi,shadow=pressed?C.hi:C.brass;
  p.rect(d+cut,d,p.width-2*d-2*cut,1,light);p.rect(d,d+cut,1,p.height-2*d-2*cut,light);
  p.rect(d+cut,p.height-d-1,p.width-2*d-2*cut,1,shadow);p.rect(p.width-d-1,d+cut,1,p.height-2*d-2*cut,shadow);
}
const crcTable=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function chunk(name,data){const out=Buffer.alloc(data.length+12);out.writeUInt32BE(data.length);out.write(name,4);data.copy(out,8);let c=0xffffffff;for(const b of out.subarray(4,data.length+8))c=crcTable[(c^b)&255]^(c>>>8);out.writeUInt32BE((c^0xffffffff)>>>0,data.length+8);return out;}
function save(file,p){fs.mkdirSync(path.dirname(file),{recursive:true});const header=Buffer.alloc(13);header.writeUInt32BE(p.width);header.writeUInt32BE(p.height,4);header[8]=8;header[9]=6;const raw=Buffer.alloc((p.width*4+1)*p.height);for(let y=0;y<p.height;y++)raw.set(p.rgba.subarray(y*p.width*4,(y+1)*p.width*4),y*(p.width*4+1)+1);fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]));}
function resize(p,w,h){const q=new Pixels(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)q.put(x,y,p.get(Math.floor(x*p.width/w),Math.floor(y*p.height/h)));return q;}
const scale=(p,n)=>resize(p,p.width*n,p.height*n);
function blit(dst,src,dx,dy){for(let y=0;y<src.height;y++)for(let x=0;x<src.width;x++){const c=src.get(x,y);if(c[3]&&dx+x>=0&&dy+y>=0&&dx+x<dst.width&&dy+y<dst.height)dst.put(dx+x,dy+y,c);}}
function sliced(p,w,h,s){if(!s)return resize(p,w,h);const c=typeof s==='number'?{left:s,right:s,top:s,bottom:s}:s;const map=(v,n,m,a,b)=>v<a?v:v>=n-b?m-(n-v):a+Math.floor((v-a)*(m-a-b)/(n-a-b));const q=new Pixels(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)q.put(x,y,p.get(map(x,w,p.width,c.left,c.right),map(y,h,p.height,c.top,c.bottom)));return q;}
function readPng(file) {
  const buf = fs.readFileSync(file);
  if (buf.length < 8 || buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG file');
  let width = 0, height = 0, depth = 0, type = 0, interlace = 0;
  let palette = null, trns = null;
  const idat = [];
  for (let pos = 8; pos + 8 <= buf.length; ) {
    const len = buf.readUInt32BE(pos);
    const name = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (name === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      depth = data[8];
      type = data[9];
      interlace = data[12];
    } else if (name === 'PLTE') palette = data;
    else if (name === 'tRNS') trns = data;
    else if (name === 'IDAT') idat.push(data);
    else if (name === 'IEND') break;
    pos += 12 + len;
  }
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type];
  if (depth !== 8 || !channels || interlace !== 0 || (type === 3 && !palette)) {
    throw new Error(`unsupported PNG (bit depth ${depth}, color type ${type}); re-save it as a normal 8-bit PNG`);
  }

  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const px = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const src = y * (stride + 1) + 1;
    const row = y * stride;
    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? px[row + x - channels] : 0;
      const up = y > 0 ? px[row - stride + x] : 0;
      const upLeft = x >= channels && y > 0 ? px[row - stride + x - channels] : 0;
      let v = raw[src + x];
      if (filter === 1) v += left;
      else if (filter === 2) v += up;
      else if (filter === 3) v += (left + up) >> 1;
      else if (filter === 4) v += paeth(left, up, upLeft);
      px[row + x] = v & 0xff;
    }
  }

  const rgba = new Uint8Array(width * height * 4);
  // For gray/RGB images, tRNS names one fully transparent color (16-bit values; low byte at 8-bit depth).
  const keyGray = type === 0 && trns ? trns[1] : -1;
  const keyRgb = type === 2 && trns ? [trns[1], trns[3], trns[5]] : null;
  for (let i = 0; i < width * height; i++) {
    const s = i * channels, d = i * 4;
    if (type === 6) {
      rgba[d] = px[s]; rgba[d + 1] = px[s + 1]; rgba[d + 2] = px[s + 2]; rgba[d + 3] = px[s + 3];
    } else if (type === 2) {
      rgba[d] = px[s]; rgba[d + 1] = px[s + 1]; rgba[d + 2] = px[s + 2];
      rgba[d + 3] = keyRgb && px[s] === keyRgb[0] && px[s + 1] === keyRgb[1] && px[s + 2] === keyRgb[2] ? 0 : 255;
    } else if (type === 3) {
      const p = px[s];
      rgba[d] = palette[p * 3]; rgba[d + 1] = palette[p * 3 + 1]; rgba[d + 2] = palette[p * 3 + 2];
      rgba[d + 3] = trns && p < trns.length ? trns[p] : 255;
    } else {
      rgba[d] = rgba[d + 1] = rgba[d + 2] = px[s];
      rgba[d + 3] = type === 4 ? px[s + 1] : px[s] === keyGray ? 0 : 255;
    }
  }
  return { width, height, rgba };
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

const letters={
  A:['01110','10001','10001','11111','10001','10001','10001'],B:['11110','10001','10001','11110','10001','10001','11110'],C:['01111','10000','10000','10000','10000','10000','01111'],D:['11110','10001','10001','10001','10001','10001','11110'],E:['11111','10000','10000','11110','10000','10000','11111'],F:['11111','10000','10000','11110','10000','10000','10000'],G:['01111','10000','10000','10111','10001','10001','01110'],H:['10001','10001','10001','11111','10001','10001','10001'],I:['11111','00100','00100','00100','00100','00100','11111'],J:['00111','00010','00010','00010','10010','10010','01100'],K:['10001','10010','10100','11000','10100','10010','10001'],L:['10000','10000','10000','10000','10000','10000','11111'],M:['10001','11011','10101','10101','10001','10001','10001'],N:['10001','11001','10101','10011','10001','10001','10001'],O:['01110','10001','10001','10001','10001','10001','01110'],P:['11110','10001','10001','11110','10000','10000','10000'],Q:['01110','10001','10001','10001','10101','10010','01101'],R:['11110','10001','10001','11110','10100','10010','10001'],S:['01111','10000','10000','01110','00001','00001','11110'],T:['11111','00100','00100','00100','00100','00100','00100'],U:['10001','10001','10001','10001','10001','10001','01110'],V:['10001','10001','10001','10001','10001','01010','00100'],W:['10001','10001','10001','10101','10101','10101','01010'],X:['10001','10001','01010','00100','01010','10001','10001'],Y:['10001','10001','01010','00100','00100','00100','00100'],Z:['11111','00001','00010','00100','01000','10000','11111'],
  '0':['01110','10001','10011','10101','11001','10001','01110'],'1':['00100','01100','00100','00100','00100','00100','01110'],'2':['01110','10001','00001','00010','00100','01000','11111'],'3':['11110','00001','00001','01110','00001','00001','11110'],'4':['00010','00110','01010','10010','11111','00010','00010'],'5':['11111','10000','10000','11110','00001','00001','11110'],'6':['01110','10000','10000','11110','10001','10001','01110'],'7':['11111','00001','00010','00100','01000','01000','01000'],'8':['01110','10001','10001','01110','10001','10001','01110'],'9':['01110','10001','10001','01111','00001','00001','01110'],
  '-':['00000','00000','00000','11111','00000','00000','00000'],'/':['00001','00010','00010','00100','01000','01000','10000'],'.':['00000','00000','00000','00000','00000','00100','00100'],
};

const P={ruby:'#a8262b',rubyLight:'#d94b46',rubyShade:'#6e1418',rubyHover:'#c93638',
  paper:'#fbf3e2',paperRim:'#dbc5a2',quiet:'#f2e1c1',quietHover:'#fff6e6',
  choice:'#f2e6cd',choiceHover:'#ffe8a8',read:'#e5ddce',disabled:'#c5b7a0',disabledEdge:'#86745c'};
function sun(p,x,y,color=C.gold){
  // Original eight-short-ray emblem: ring centre plus cardinal/diagonal rays.
  p.rect(x-1,y-1,3,3,C.brass);p.put(x,y,color);
  for(const[dx,dy]of[[0,-3],[0,3],[-3,0],[3,0],[-2,-2],[2,-2],[-2,2],[2,2]])p.put(x+dx,y+dy,color);
}
function rivet(p,x,y){p.rect(x-1,y-1,3,3,C.brass);p.put(x-1,y-1,C.hi);p.put(x,y,C.gold);}
function dialogFrame(){
  const p=new Pixels(48,48);p.round(0,C.ink,3);p.round(1,C.woodDark,2);
  p.rect(3,1,42,1,C.woodHi);p.rect(1,3,1,42,C.woodHi);p.round(2,C.wood,1);
  bevel(p,3,false,1);p.round(4,C.gold,0);p.round(5,C.brass,0);p.round(6,C.ink,0);
  p.round(7,P.paperRim,0);p.round(9,P.paper,0);
  for(const[ox,oy,sx,sy]of[[0,0,1,1],[47,0,-1,1],[0,47,1,-1],[47,47,-1,-1]]){
    for(let a=2;a<=10;a++){p.put(ox+sx*a,oy+sy*2,C.gold);p.put(ox+sx*2,oy+sy*a,C.gold);}
  }
  sun(p,6,6);for(const[x,y]of[[41,6],[6,41],[41,41]])rivet(p,x,y);return p;
}
function portraitFrame(){
  const p=new Pixels(32,32);p.round(0,C.ink,3);p.round(1,C.woodDark,2);p.round(2,C.wood,1);
  bevel(p,3,false,1);p.round(4,C.gold,0);p.round(5,C.ink,0);p.round(6,null,0);
  for(const[x,y]of[[4,4],[27,4],[4,27],[27,27]])rivet(p,x,y);return p;
}
function nameplate(){
  const p=new Pixels(64,16);
  // All folds stay in 16px caps. Middle y=4..11 also invariant vertically.
  for(let y=2;y<=13;y++){const cut=y<4?4-y:y>11?y-11:0;p.rect(cut,y,14-cut,1,C.ink);p.rect(50,y,14-cut,1,C.ink);if(y>2&&y<13){p.rect(cut+1,y,13-cut,1,P.rubyShade);p.rect(50,y,13-cut,1,P.rubyShade);}}
  p.rect(10,0,44,16,C.ink);p.rect(11,1,42,14,C.brass);p.rect(12,2,40,12,C.gold);
  p.rect(12,2,40,1,C.hi);p.rect(13,3,38,10,P.rubyShade);p.rect(14,4,36,8,P.ruby);
  p.put(12,2,C.hi);p.put(51,2,C.hi);p.rect(11,13,3,1,C.woodDark);p.rect(50,13,3,1,C.woodDark);return p;
}
function townButton(secondary=false,state='normal'){
  const p=new Pixels(48,16),pressed=state==='pressed',hover=state==='hover',disabled=state==='disabled';
  const face=disabled?P.disabled:secondary?(pressed?P.paperRim:hover?P.quietHover:P.quiet):(pressed?'#8f2028':hover?P.rubyHover:P.ruby);
  p.round(0,C.ink,3);bevel(p,1,pressed,2);p.round(2,disabled?P.disabledEdge:secondary?C.woodDark:P.rubyShade,1);
  // Second brass bevel step plus wood/ruby inner outline.
  p.rect(3,2,42,1,disabled?P.disabledEdge:pressed?C.brass:C.gold);p.rect(2,3,1,10,secondary?C.woodHi:C.mid);p.rect(45,3,1,10,secondary?C.woodDark:C.brass);
  p.rect(3,3,42,11,face);
  if(pressed){p.rect(3,3,42,1,secondary?C.woodDark:P.rubyShade);p.rect(3,4,42,1,secondary?P.quiet:P.ruby);}
  else if(!disabled){p.rect(3,3,42,1,secondary?P.quietHover:hover?'#f66b5b':P.rubyLight);p.rect(3,12,42,2,secondary?C.woodDark:P.rubyShade);}
  else{p.rect(3,3,42,1,P.disabled);p.rect(3,12,42,2,P.disabled);}
  // Corner-confined studs add finish without entering the text/stretch field.
  if(!disabled)for(const x of[4,43]){p.put(x,4,pressed?C.brass:C.hi);p.put(x,11,secondary?C.woodHi:C.shade);}
  else for(let i=0;i<p.rgba.length;i+=4){if(!p.rgba[i+3])continue;const k='#'+Buffer.from(p.rgba.subarray(i,i+3)).toString('hex'),next=({[C.hi]:'#e1d3b8',[C.shade]:'#9e8a6c',[C.brass]:'#6d5f50',[C.mid]:'#b6a184'})[k];if(next)p.rgba.set(rgba(next),i);}
  return p;
}
function choice(state='normal'){
  const p=new Pixels(64,16),read=state==='read',hover=state==='hover',face=read?P.read:hover?P.choiceHover:P.choice;
  p.round(0,C.ink,2);p.round(1,read?P.disabledEdge:C.shade,1);p.round(2,face,0);p.rect(2,13,60,1,read?P.disabledEdge:C.wood);
  // Compact marker belongs wholly to the fixed top-left 14x5 corner.
  // A centre-left 7px emblem would intrude into the 5px top/bottom stretch bands.
  if(read){for(const[x,y]of[[4,2],[5,3],[6,4],[7,3],[8,2],[9,1]])p.put(x,y,C.green);p.put(5,2,C.greenDark);}
  else{p.put(7,2,C.brass);for(const[dx,dy]of[[0,-2],[0,2],[-2,0],[2,0],[-1,-1],[1,-1],[-1,1],[1,1]])p.put(7+dx,2+dy,hover?C.hi:C.gold);}
  return p;
}
function note(){
  const p=new Pixels(32,32);p.round(0,C.ink,2);p.round(1,C.brass,1);p.round(2,C.gold,0);p.round(3,C.greenDark,0);p.round(4,P.quietHover,0);
  p.rect(2,2,6,6,C.brass);p.rect(3,3,4,4,C.gold);sun(p,4,4,C.hi);return p;
}
function next(){const p=new Pixels(16,16);for(let y=3;y<=11;y++){const half=y<7?5:11-y;for(let x=7-half;x<=8+half;x++)p.put(x,y,C.ink);}p.rect(4,4,8,3,C.gold);p.rect(4,4,8,1,C.hi);for(let y=7;y<=10;y++)p.rect(7-(10-y),y,2+2*(10-y),1,y===10?C.brass:C.gold);return p;}
const items=[
 {key:'ui_dialog_frame',p:dialogFrame(),scale:16,slice:[12,12,12,12],center:P.paper},
 {key:'ui_dialog_nameplate',p:nameplate(),scale:12,slice:[4,16,4,16],center:P.ruby,horizontalOnly:true},
 {key:'ui_dialog_portrait_frame',p:portraitFrame(),scale:24,slice:[8,8,8,8],center:null},
 {key:'ui_button_town_primary',p:townButton(),scale:16,slice:[6,6,6,6],center:P.ruby},
 {key:'ui_button_town_primary_hover',p:townButton(false,'hover'),scale:16,slice:[6,6,6,6],center:P.rubyHover},
 {key:'ui_button_town_primary_pressed',p:townButton(false,'pressed'),scale:16,slice:[6,6,6,6],center:'#8f2028'},
 {key:'ui_button_town_secondary',p:townButton(true),scale:16,slice:[6,6,6,6],center:P.quiet},
 {key:'ui_button_town_secondary_hover',p:townButton(true,'hover'),scale:16,slice:[6,6,6,6],center:P.quietHover},
 {key:'ui_button_town_secondary_pressed',p:townButton(true,'pressed'),scale:16,slice:[6,6,6,6],center:P.paperRim},
 {key:'ui_button_town_disabled',p:townButton(false,'disabled'),scale:16,slice:[6,6,6,6],center:P.disabled},
 {key:'ui_dialog_choice',p:choice(),scale:12,slice:[5,6,5,14],center:P.choice},
 {key:'ui_dialog_choice_hover',p:choice('hover'),scale:12,slice:[5,6,5,14],center:P.choiceHover},
 {key:'ui_dialog_choice_read',p:choice('read'),scale:12,slice:[5,6,5,14],center:P.read},
 {key:'ui_dialog_note',p:note(),scale:24,slice:[8,8,8,8],center:P.quietHover},
 {key:'ui_dialog_next',p:next(),scale:24},
];
function slice(p,w,h,s){const[t,r,b,l]=s;return sliced(p,w,h,{top:t,right:r,bottom:b,left:l});}
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
function verify(a){const p=a.p,w=p.width,h=p.height,colors=new Set();for(let i=0;i<p.rgba.length;i+=4){assert([0,255].includes(p.rgba[i+3]));if(p.rgba[i+3])colors.add('#'+Buffer.from(p.rgba.subarray(i,i+3)).toString('hex'));}assert(colors.size<=16,a.key+' colors '+colors.size);
  if(a.slice){const[t,r,b,l]=a.slice;for(let y=0;y<h;y++)for(let x=l+1;x<w-r;x++)assert.deepEqual(p.get(x,y),p.get(l,y),a.key+' horizontal edge');
    if(!a.edgePeriod)for(let x=0;x<w;x++)for(let y=t+1;y<h-b;y++)assert.deepEqual(p.get(x,y),p.get(x,t),a.key+' vertical edge');
    const expected=Uint8Array.from(rgba(a.center));for(let y=t;y<h-b;y++)for(let x=l;x<w-r;x++)assert.deepEqual(p.get(x,y),expected,a.key+' flat center');
  }
  return{file:a.key+'.png',path:'art/incoming/'+a.key+'.png',grid:[w,h],scale:a.scale,output:[w*a.scale,h*a.scale],colors:colors.size,palette:[...colors].sort(),...(a.slice?{slice:a.slice}:{}),flatCenter:a.slice?a.center:undefined,checks:{binaryAlpha:true,palette:true,flatCenter:!!a.slice,horizontalEdgeUniform:!!a.slice,verticalEdgeUniform:!!a.slice&&!a.edgePeriod},edgePeriod:a.edgePeriod?'Left cap contains the topic bullet; vertical stretch intentionally unsupported. Keep native 16px height and stretch only horizontally.':undefined};
}
const batch=Number(process.argv.find(a=>a.startsWith('--batch='))?.split('=')[1]||0),start=batch===2?7:0,end=batch===1?7:15;
const assets=[];for(const[i,a]of items.entries()){if(i>=end)continue;const spec=verify(a);if(i>=start)save(spec.path,scale(a.p,a.scale));assert(fs.existsSync(spec.path));spec.sha256=hash(spec.path);assets.push(spec);fs.mkdirSync('art/.scratch/n41',{recursive:true});save('art/.scratch/n41/native-'+spec.file,a.p);}
const ready=new Set(assets.map(a=>a.file)),by=Object.fromEntries(items.map(a=>[a.key,a]));
function text(dst,s,x,y,n=2,color='#3b2414'){for(const ch of s.toUpperCase()){const rows=letters[ch];if(rows)for(let j=0;j<7;j++)for(let i=0;i<5;i++)if(rows[j][i]==='1')dst.rect(x+i*n,y+j*n,n,n,color);x+=6*n;}}
function draw(dst,key,x,y,w,h,n=1){if(!ready.has(key+'.png'))return;const a=by[key];blit(dst,scale(a.slice?slice(a.p,w,h,a.slice):resize(a.p,w,h),n),x,y);}
const colorSheet={text:'#3b2414',textSoft:'#7a5a3e',name:'#fff6e6',nameShadow:P.rubyShade,primaryText:'#fff6e6',primaryTextShadow:P.rubyShade,secondaryText:'#3b2414',disabledText:'#8a7a68',choiceText:'#3b2414',choiceReadText:'#8a7a68',noteText:'#2b4a40',highlight:P.ruby,backdropDim:'rgba(30, 18, 8, 0.45)',slices:Object.fromEntries(items.filter(a=>a.slice).map(a=>[a.key+'.png',a.slice]))};
function png(file){const q=readPng(file),p=new Pixels(q.width,q.height);p.rgba.set(q.rgba);return p;}
const elderPath='art/incoming/portrait_npc_elder.png',elder=png(elderPath),n40Path='docs/art-previews/n40-npc-portraits-redo.json';
const n40Record=fs.existsSync(n40Path)?JSON.parse(fs.readFileSync(n40Path,'utf8')).assets.find(a=>a.file==='portrait_npc_elder.png'&&a.sha256===hash(elderPath)):null;
// N40 worker/root supplied this checked, frozen hash before its 8-piece manifest.
const frozenN40Hash='b1cb3be9e7555956b8535ab4b7957f33335accd85e6f57acbd9c78997dfe1a21';
const n40=n40Record||(hash(elderPath)===frozenN40Hash?{grid:[64,64]}:null);
const elderGrid=n40?.grid[0]||48,portraitStatus=n40?'Actual N40 elder, native64 grid. Matches checked frozen N40 hash or its current handoff manifest.':'N14 project elder placeholder; N40 elder is not yet in its handoff manifest.';
function screen(ending=false){const p=new Pixels(480,270,'#315129');
  // Quiet dimmed grass stands in for the village, as explicitly allowed.
  text(p,ending?'A CLEAR END TO THE CONVERSATION':'VILLAGE JOURNAL - TALK',12,10,1,C.cream);
  draw(p,'ui_dialog_frame',16,37,448,216);draw(p,'ui_dialog_nameplate',32,29,198,16);text(p,'VILLAGE ELDER',62,33,1,colorSheet.name);
  p.rect(38,62,68,68,P.paperRim);blit(p,resize(elder,elderGrid,elderGrid),72-elderGrid/2,96-elderGrid/2);draw(p,'ui_dialog_portrait_frame',32,56,80,80);
  if(!ending){text(p,'WELCOME, TRAVELLER.',118,66,1);text(p,'THE EAST MEADOW NEEDS YOUR HELP.',118,82,1);text(p,'WHAT WOULD YOU LIKE TO KNOW?',118,100,1);
    draw(p,'ui_dialog_next',430,112,16,16);const ks=['ui_dialog_choice_hover','ui_dialog_choice_read','ui_dialog_choice'],ts=['ABOUT THIS VILLAGE','WHERE SHOULD I GO','ANY ADVICE FOR THE MEADOW'];ks.forEach((k,i)=>{draw(p,k,38,137+i*24,404,16);if(ready.has(k+'.png'))text(p,ts[i],58,141+i*24,1,i===1?colorSheet.choiceReadText:colorSheet.choiceText);});
    draw(p,'ui_button_town_secondary',324,221,118,16);text(p,'GOODBYE',360,225,1);
  }else{draw(p,'ui_dialog_note',118,60,324,112);if(ready.has('ui_dialog_note.png')){text(p,'WHAT I LEARNED',135,76,1,colorSheet.noteText);text(p,'THE MEADOW IS TO THE EAST.',135,100,1,colorSheet.noteText);text(p,'SLIMES ARE WEAK TO FIRE.',135,118,1,colorSheet.noteText);text(p,'I AM READY TO EXPLORE.',135,144,1,colorSheet.noteText);}
    draw(p,'ui_button_town_primary',292,190,150,16);text(p,'END TALK',344,194,1,colorSheet.primaryText);draw(p,'ui_button_town_secondary',132,190,142,16);text(p,'ASK AGAIN',176,194,1);draw(p,'ui_button_town_disabled',292,220,150,16);if(ready.has('ui_button_town_disabled.png'))text(p,'COMING SOON',331,224,1,colorSheet.disabledText);
  }return scale(p,2);
}
const preview=new Pixels(1920,1080,'#f6e7c1');blit(preview,screen(),0,0);blit(preview,screen(true),960,0);text(preview,'N41 - ORIGINAL WOOD / PARCHMENT / BRASS DIALOG UI',32,568,3);
for(const[i,a]of items.filter(a=>ready.has(a.key+'.png')).entries()){const x=32+(i%5)*378,y=620+Math.floor(i/5)*142;text(preview,a.key.replace('ui_','').replaceAll('_',' '),x,y,1);blit(preview,scale(a.p,a.p.height>32?2:3),x,y+22);text(preview,a.p.width+' X '+a.p.height+'  /  '+assets.find(s=>s.file===a.key+'.png').colors+' COLORS',x,y+126,1);}
save('docs/art-previews/n41-dialog-ui.png',preview);
const stretch=new Pixels(1920,1840,'#f6e7c1');text(stretch,'N41 - FIXED CAPS / FLAT CENTERS - NATIVE PIXEL STRETCH',24,20,2);
let sy=60;for(const key of['ui_dialog_frame','ui_dialog_portrait_frame','ui_dialog_choice','ui_dialog_note']){if(!ready.has(key+'.png'))continue;text(stretch,key,24,sy,2);sy+=24;const a=by[key],sizes=key==='ui_dialog_choice'?[[96,16],[240,16],[96,48]]:[[64,48],[240,56],[72,112]];for(let i=0;i<3;i++){const[w,h]=sizes[i];draw(stretch,key,24+i*580,sy,w,h,2);text(stretch,w+' X '+h,24+i*580,sy+h*2+10,1);}sy+=key==='ui_dialog_choice'?145:260;}
for(const key of items.filter(a=>a.key.startsWith('ui_button_')&&ready.has(a.key+'.png')).map(a=>a.key)){text(stretch,key,24,sy,1);sy+=16;[64,128,224].forEach((w,i)=>draw(stretch,key,24+i*580,sy,w,16,2));sy+=56;}
save('docs/art-previews/n41-dialog-ui-stretch.png',stretch);
const manifest={task:'N41',date:'2026-12-05',method:'Original code-native pixel extension of editable X9/N37. No external images/fonts; preview alphabet from project 09-ui-kit.mjs.',delivered:assets.length,total:15,selected:false,integrated:false,previewLayout:'1920x1080: two 960x540 screens side by side in upper half, lower half is piece/state sheet. Each screen authored480x270 and upscaled x2.',portrait:{path:elderPath,sha256:hash(elderPath),grid:[elderGrid,elderGrid],displayScale:2,status:portraitStatus},assets};
fs.writeFileSync('docs/art-previews/n41-dialog-ui.json',JSON.stringify(manifest,null,2)+'\n');fs.writeFileSync('docs/art-previews/n41-dialog-ui-colors.json',JSON.stringify(colorSheet,null,2)+'\n');
const md=['# N41 — หน้าต่างคุยและปุ่มเมือง','',`ส่ง ${assets.length}/15 ชิ้น · ต้นฉบับแก้ได้ที่ art/source/51-dialog-talk-window.mjs · ยังไม่ลงทะเบียน/รวมเกม`,'','![ภาพสนทนาและจบสนทนา](n41-dialog-ui.png)','','![ทดสอบยืด](n41-dialog-ui-stretch.png)','','ต่อจากโค้ดกริด X9/N37 ของโครงการ ใช้ wood/cream/brass สองชั้น เส้นในเข้ม แสงซ้ายบนและวัสดุตรง N37; ทำ dialog frame ก่อนเป็น style anchor. ไม่ใช้ stock/ภาพเกมอื่น/ฟอนต์ภายนอก ตัวอักษรใน mockup เท่านั้น ใช้ bitmap alphabet เดิมของ prompt09. PNG ชิ้นส่วนไม่มีข้อความ','', '| ไฟล์ | กริด | ขยาย | slice บน/ขวา/ล่าง/ซ้าย | สี |','|---|---|---|---|---|',...assets.map(a=>`| ${a.file} | ${a.grid.join('×')} | ×${a.scale} | ${a.slice?.join('/')||'ไม่ยืด'} | ${a.colors}/16 |`),'',`ภาพ mockup ตามขนาด 1920×1080 ใช้สองจอ 960×540 วางคู่ครึ่งบน และแสดงชิ้นส่วนครึ่งล่าง เพื่อแก้ข้อขัดกันของขนาดรวมใน prompt แต่ละจอวาดที่480×270 ขยาย×2 ไม่ smoothing. ฉากหลังหญ้าหม่นใช้ตัวเลือกสีเรียบที่ prompt อนุญาต รูป elder: ${portraitStatus} ลง native${elderGrid}×${elderGrid} ในจอจำลองก่อนขยาย×2 จึงคงพิกเซลเดิม · SHA256 ${hash(elderPath)}`,'', 'สี HTML และ slice ทุก14ชิ้นอยู่ใน n41-dialog-ui-colors.json (arrow ไม่มี slice). Nameplate ใช้ความสูง native16px แล้วยืดเฉพาะแนวนอนตาม prompt. Choice bullet/tick ย่อให้พอดี fixed top-left cap14×5 (สัญลักษณ์อยู่บนซ้าย ไม่กลางความสูงแถบ) เพื่อให้ slice5/6/5/14 และขอบกลางทุกแกนยืดได้โดยไม่ smear. กรอบอื่นและปุ่มตรวจขอบแนวตั้ง/แนวนอนคงที่ ตรงกลางสีเดียว; portrait centre โปร่งใส. เก็บ2px darker parchment rim ใน edge band ของ frame','', 'X9 ปุ่มเดิมเรียบกว่าและ red face สว่างกว่า N41 จึงควรใช้ N41 เป็นครอบครัวปุ่มในเมืองตาม scope ส่วน X9 ในรอบไม่แก้. สีแดง ruby เรียบหลังข้อความ, secondary cream/wood ให้ความสำคัญน้อยกว่า, hoverสว่าง pressedหน้าเลื่อนลง1px/ไม่มีlip disabledเรียบ','', 'การตรวจ pipeline/fullRGBA จะเติมผลจริงหลังรัน npm run art.'];
fs.writeFileSync('docs/art-previews/n41-dialog-ui.md',md.join('\n')+'\n');console.log(`N41 ${assets.length}/15; palette, alpha, flat centers and slice bands verified.`);

