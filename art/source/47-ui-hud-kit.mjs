#!/usr/bin/env node
// N37: original code-native extension of the project's X9 pixel UI.
// Run: node art/source/47-ui-hud-kit.mjs --batch=1 (1..4), or --all.
// All measurements and slice caps are native pixels. No external imagery/fonts.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';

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
function gem(p,x,y,color=C.blue,hi=C.blueHi){
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(Math.abs(dx)+Math.abs(dy)<=2)p.put(x+dx,y+dy,Math.abs(dx)+Math.abs(dy)===2?C.brass:dx+dy<0?hi:color);
  p.put(x,y-1,hi);p.put(x+1,y,C.deep);
}
function rivet(p,x,y){p.rect(x-1,y-1,3,3,C.brass);p.put(x-1,y-1,C.hi);p.put(x,y,C.gold);}
function panel(w,h,{ornament=true,pressed=false,face=C.inset}={}){
  const p=new Pixels(w,h);p.round(0,C.ink,3);bevel(p,1,pressed,2);p.round(2,C.gold,1);bevel(p,3,pressed,1);p.round(4,C.ink,0);p.round(5,face,0);
  if(ornament)for(const[x,y]of[[5,5],[w-6,5],[5,h-6],[w-6,h-6]])rivet(p,x,y);
  return p;
}
function portrait(){
  const p=new Pixels(40,40),cx=20,cy=18;
  p.ellipse(cx,cy,18,18,C.ink);p.ellipse(cx,cy,17,17,C.brass);p.ellipse(cx,cy,16,16,C.gold);
  // Directional facets keep a hard pixel edge and a genuinely transparent face.
  for(let y=1;y<36;y++)for(let x=3;x<38;x++){
    const r=(x-cx)**2+(y-cy)**2;if(r<=16**2&&r>=15**2)p.put(x,y,x+y<37?C.hi:C.shade);
  }
  p.ellipse(cx,cy,15,15,C.ink);p.ellipse(cx,cy,14,14,null);
  gem(p,20,2,C.red,C.redHi);gem(p,36,18);gem(p,20,34,C.green,C.cream);gem(p,4,18);
  // Badge socket remains empty; its larger frame is behind the separate badge.
  p.ellipse(7,32,7,7,C.ink);p.ellipse(7,32,6,6,C.shade);p.ellipse(7,32,5,5,C.gold);p.ellipse(7,32,4,4,C.ink);p.ellipse(7,32,3,3,null);
  return p;
}
function badge(){const p=new Pixels(16,16);for(let y=1;y<15;y++){const cut=y<4?4-y:y>11?y-11:0;p.rect(1+cut,y,14-2*cut,1,C.ink);if(y>1&&y<14)p.rect(2+cut,y,12-2*cut,1,C.gold);}p.rect(4,4,8,8,C.red);p.rect(4,3,8,1,C.redHi);p.rect(4,12,8,1,C.redDark);return p;}
function hudPlate(){const p=panel(48,24,{ornament:false});for(const[x,y]of[[42,5],[42,18]])rivet(p,x,y);return p;}
function fill(base,hi,shade){const p=new Pixels(8,6,base);p.rect(0,0,8,1,hi);p.rect(0,5,8,1,shade);return p;}
function track(){const p=new Pixels(32,8);p.round(0,C.ink,3);p.round(1,C.shade,2);p.round(2,C.inset,1);p.rect(4,1,24,1,C.gold);p.rect(4,2,24,1,C.ink);return p;}
function skillbar(){const p=panel(64,32,{ornament:false});p.rect(5,5,54,22,C.woodDark);p.rect(6,6,52,20,C.dark);for(const x of[5,58]){p.rect(x,7,1,18,C.gold);rivet(p,x,8);rivet(p,x,23);}return p;}
function menu(state=0){const p=panel(32,32,{ornament:false,pressed:state===2,face:state===1?'#3d3452':state===2?C.inset:C.dark});if(state===1)for(let i=0;i<p.rgba.length;i+=4){if(!p.rgba[i+3])continue;const hex='#'+Buffer.from(p.rgba.subarray(i,i+3)).toString('hex');const next=({[C.brass]:C.shade,[C.shade]:C.gold,[C.gold]:C.hi,[C.hi]:C.cream})[hex];if(next)p.rgba.set(rgba(next),i);}gem(p,5,5);gem(p,26,5);return p;}
function minimap(){const p=new Pixels(64,64);p.ellipse(32,33,30,30,C.ink);p.ellipse(32,33,29,29,C.brass);p.ellipse(32,33,28,28,C.gold);for(let y=4;y<63;y++)for(let x=3;x<62;x++){const r=(x-32)**2+(y-33)**2;if(r>=27**2&&r<=28**2)p.put(x,y,x+y<65?C.hi:C.shade);}p.ellipse(32,33,26,26,C.ink);p.ellipse(32,33,25,25,null);for(const[x,y]of[[21,7],[43,7],[57,22],[57,44],[43,59],[21,59],[7,44],[7,22]])rivet(p,x,y);for(let y=0;y<=10;y++)for(let x=27;x<=37;x++)if(Math.abs(x-32)+Math.abs(y-5)<=3||x===32||y===5){p.put(x,y,C.ink);if(Math.abs(x-32)+Math.abs(y-5)<=2||(x===32&&y>0&&y<10)||(y===5&&x>27&&x<37))p.put(x,y,x+y<37?C.hi:C.gold);}return p;}
function pill(){const p=new Pixels(32,12);p.round(0,C.ink,5);p.round(1,C.brass,4);p.round(2,C.gold,3);p.round(3,C.ink,2);p.round(4,C.inset,1);p.rect(6,1,20,1,C.hi);return p;}
function chat(){const p=new Pixels(32,32);p.round(0,C.ink,2);p.round(1,C.shade,1);p.round(2,C.ink,0);p.round(3,C.inset,0);for(const[ox,oy,sx,sy]of[[0,0,1,1],[31,0,-1,1],[0,31,1,-1],[31,31,-1,-1]])for(let i=2;i<=6;i++){p.put(ox+sx*i,oy+sy*2,C.gold);p.put(ox+sx*2,oy+sy*i,C.gold);}return p;}
function header(){const p=new Pixels(96,24);p.rect(11,2,74,20,C.ink);p.rect(12,3,72,18,C.brass);p.rect(12,3,72,1,C.hi);p.rect(13,4,70,16,C.gold);p.rect(14,5,68,14,C.woodDark);p.rect(15,6,66,12,C.wood);p.rect(15,6,66,1,C.woodHi);for(const side of[0,1]){const X=x=>side?95-x:x;for(let y=4;y<=19;y++)for(let x=3;x<=14;x++){const dx=Math.abs(x-8),dy=Math.abs(y-11);if(dx+Math.max(0,dy-4)<8)p.put(X(x),y,C.ink);}for(let y=5;y<=18;y++)for(let x=5;x<=12;x++)p.put(X(x),y,y===5?C.hi:y===18?C.brass:C.gold);for(let y=7;y<=16;y++)for(let x=7;x<=11;x++)p.put(X(x),y,C.wood);for(const[x,y]of[[8,8],[9,8],[10,9],[10,10],[9,11],[8,11]])p.put(X(x),y,C.woodDark);rivet(p,side?78:17,7);rivet(p,side?78:17,16);}return p;}
function roundButton(){const p=new Pixels(24,24);p.ellipse(11.5,11.5,11.5,11.5,C.ink);p.ellipse(11.5,11.5,10.5,10.5,C.brass);p.ellipse(11.5,11.5,9.5,9.5,C.gold);p.ellipse(11.5,11.5,8.5,8.5,C.ink);p.ellipse(11.5,11.5,7.5,7.5,C.dark);for(const[x,y]of[[6,3],[4,5],[3,7],[9,2]])p.put(x,y,C.hi);return p;}
function toggle(on){const p=new Pixels(24,12);p.round(0,C.ink,5);p.round(1,on?C.greenDark:C.deep,4);p.round(2,on?C.green:C.face,3);const cx=on?18:5;p.ellipse(cx,5.5,5,5,C.ink);p.ellipse(cx,5,4,4,C.brass);p.ellipse(cx,4.5,3,3,C.gold);p.put(cx-1,3,C.hi);p.put(cx,3,C.hi);return p;}
function slider(){const p=track();p.rect(4,3,24,2,C.ink);p.rect(4,5,24,1,C.deep);return p;}
function knob(){const p=new Pixels(12,14);for(let y=0;y<14;y++)for(let x=0;x<12;x++){if(Math.abs(x-5.5)/5.5+Math.abs(y-6.5)/6.5<=1){p.put(x,y,C.ink);if(Math.abs(x-5.5)/4.2+Math.abs(y-6.5)/5.2<=1)p.put(x,y,x+y<12?C.hi:C.shade);if(Math.abs(x-5.5)/2.7+Math.abs(y-6.5)/3.7<=1)p.put(x,y,C.gold);}}return p;}
function check(on){const p=new Pixels(12,12);p.round(0,C.ink,1);bevel(p,1,false,1);p.round(2,C.brass,0);p.round(3,C.inset,0);if(on){for(const[x,y]of[[3,6],[4,7],[5,8],[6,7],[7,6],[8,5],[9,4]]){p.put(x,y,C.green);if(y>3)p.put(x,y-1,C.green);}}return p;}
function danger(pressed=false){const p=new Pixels(48,16);p.round(0,C.ink,3);bevel(p,1,false,2);p.round(2,'#712735',1);p.rect(3,3,42,11,pressed?'#a52e35':'#cf3f37');if(pressed){p.rect(3,3,42,1,'#712735');p.rect(3,4,42,1,'#cf3f37');}else{p.rect(3,3,42,1,'#ef6a50');p.rect(3,12,42,2,'#712735');}p.rect(2,6,1,4,C.mid);p.rect(45,6,1,4,C.shade);return p;}
function tab(active){const p=new Pixels(48,16),face=active?C.wood:C.woodDark;for(let y=0;y<16;y++){const skip=y<3?3-y:0;p.rect(skip,y,48-2*skip,1,C.ink);}p.rect(3,1,42,1,active?C.hi:C.gold);p.rect(2,2,44,1,C.gold);p.rect(1,3,2,13,C.shade);p.rect(45,3,2,13,C.brass);p.rect(1,3,1,13,active?C.hi:C.gold);p.rect(3,3,42,13,face);p.rect(3,3,42,1,C.ink);p.rect(4,4,40,1,active?C.woodHi:C.wood);if(active)p.rect(3,14,42,2,C.cream);else p.rect(3,14,42,2,C.woodDark);for(const x of[4,43]){p.put(x,4,C.hi);p.put(x,5,C.gold);}return p;}

const items=[
  {key:'ui_hud_portrait',scale:16,p:portrait(),slice:null,note:'Transparent 28px clear face inside 30px dark inner ring; separate empty level socket.'},
  {key:'ui_hud_level',scale:32,p:badge(),slice:null},
  {key:'ui_hud_plate',scale:16,p:hudPlate(),slice:8},
  {key:'ui_bar_fill_hp',scale:32,p:fill(C.red,C.redHi,C.redDark),horizontalFill:true},
  {key:'ui_bar_fill_exp',scale:32,p:fill(C.exp,C.expHi,C.expDark),horizontalFill:true},
  {key:'ui_bar_fill_mp',scale:32,p:fill(C.blue,C.blueHi,C.blueDark),horizontalFill:true},
  {key:'ui_bar_track',scale:24,p:track(),slice:{left:4,right:4,top:0,bottom:0}},
  {key:'ui_skillbar',scale:12,p:skillbar(),slice:10},
  {key:'ui_menu_btn',scale:24,p:menu(),slice:8},
  {key:'ui_menu_btn_hover',scale:24,p:menu(1),slice:8},
  {key:'ui_menu_btn_pressed',scale:24,p:menu(2),slice:8},
  {key:'ui_minimap_frame',scale:12,p:minimap(),slice:null,note:'Transparent inner map circle; eight rivets and abstract compass star, no lettering.'},
  {key:'ui_pill',scale:24,p:pill(),slice:{left:6,right:6,top:0,bottom:0}},
  {key:'ui_chat_panel',scale:24,p:chat(),slice:8},
  {key:'ui_window_header',scale:8,p:header(),slice:{left:24,right:24,top:0,bottom:0}},
  {key:'ui_round_btn',scale:32,p:roundButton(),slice:null},
  {key:'ui_toggle_off',scale:32,p:toggle(false),slice:null},
  {key:'ui_toggle_on',scale:32,p:toggle(true),slice:null},
  {key:'ui_slider_track',scale:24,p:slider(),slice:{left:4,right:4,top:0,bottom:0}},
  {key:'ui_slider_knob',scale:32,p:knob(),slice:null},
  {key:'ui_check_off',scale:32,p:check(false),slice:null},
  {key:'ui_check_on',scale:32,p:check(true),slice:null},
  {key:'ui_button_danger',scale:16,p:danger(),slice:6,note:'48x16 and 6px caps; same X9 primary geometry, ruby face.'},
  {key:'ui_button_danger_pressed',scale:16,p:danger(true),slice:6},
  {key:'ui_tab',scale:16,p:tab(false),slice:6},
  {key:'ui_tab_active',scale:16,p:tab(true),slice:6,note:'48x16 / 6px caps as N9; open bottom cream foot joins parchment window body.'},
];

const crcTable=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function chunk(name,data){const out=Buffer.alloc(data.length+12);out.writeUInt32BE(data.length);out.write(name,4);data.copy(out,8);let c=0xffffffff;for(const b of out.subarray(4,data.length+8))c=crcTable[(c^b)&255]^(c>>>8);out.writeUInt32BE((c^0xffffffff)>>>0,data.length+8);return out;}
function save(file,p){fs.mkdirSync(path.dirname(file),{recursive:true});const header=Buffer.alloc(13);header.writeUInt32BE(p.width);header.writeUInt32BE(p.height,4);header[8]=8;header[9]=6;const raw=Buffer.alloc((p.width*4+1)*p.height);for(let y=0;y<p.height;y++)raw.set(p.rgba.subarray(y*p.width*4,(y+1)*p.width*4),y*(p.width*4+1)+1);fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]));}
function resize(p,w,h){const q=new Pixels(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)q.put(x,y,p.get(Math.floor(x*p.width/w),Math.floor(y*p.height/h)));return q;}
const scale=(p,n)=>resize(p,p.width*n,p.height*n);
function blit(dst,src,dx,dy){for(let y=0;y<src.height;y++)for(let x=0;x<src.width;x++){const c=src.get(x,y);if(c[3]&&dx+x>=0&&dy+y>=0&&dx+x<dst.width&&dy+y<dst.height)dst.put(dx+x,dy+y,c);}}
function sliced(p,w,h,s){if(!s)return resize(p,w,h);const c=typeof s==='number'?{left:s,right:s,top:s,bottom:s}:s;const map=(v,n,m,a,b)=>v<a?v:v>=n-b?m-(n-v):a+Math.floor((v-a)*(m-a-b)/(n-a-b));const q=new Pixels(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)q.put(x,y,p.get(map(x,w,p.width,c.left,c.right),map(y,h,p.height,c.top,c.bottom)));return q;}
function verify(a){const p=a.p,w=p.width,h=p.height,colors=new Set();for(let i=0;i<p.rgba.length;i+=4){assert([0,255].includes(p.rgba[i+3]));if(p.rgba[i+3])colors.add(Buffer.from(p.rgba.subarray(i,i+3)).toString('hex'));}assert(colors.size<=16,`${a.key}: palette ${colors.size}`);const s=typeof a.slice==='number'?{left:a.slice,right:a.slice,top:a.slice,bottom:a.slice}:a.slice;
  if(s){for(let y=0;y<h;y++)for(let x=s.left+1;x<w-s.right;x++)assert.deepEqual(p.get(s.left,y),p.get(x,y),`${a.key}: horizontal stretch seam`);if(s.top&&s.bottom)for(let x=0;x<w;x++)for(let y=s.top+1;y<h-s.bottom;y++)assert.deepEqual(p.get(x,s.top),p.get(x,y),`${a.key}: vertical stretch seam`);}
  return{file:a.key+'.png',path:'art/incoming/'+a.key+'.png',grid:[w,h],scale:a.scale,output:[w*a.scale,h*a.scale],slice:s||null,colors:colors.size,palette:[...colors].map(c=>'#'+c),horizontalFill:!!a.horizontalFill,note:a.note||null};}
const only=process.argv.find(x=>x.startsWith('--only='))?.slice(7).split(',');
const previewOnly=process.argv.includes('--preview-only');
const requested=process.argv.includes('--all')?null:Number(process.argv.find(x=>x.startsWith('--batch='))?.split('=')[1]||1);
const ranges=[[0,8],[8,14],[14,20],[20,26]];
const range=requested?ranges[requested-1]:[0,items.length];assert(range,'batch must be 1..4');
const manifest=[];
for(const [i,a]of items.entries()){const spec=verify(a);if(!previewOnly&&(only?only.includes(a.key):i>=range[0]&&i<range[1]))save(spec.path,scale(a.p,a.scale));if(fs.existsSync(spec.path)){spec.sha256=crypto.createHash('sha256').update(fs.readFileSync(spec.path)).digest('hex');manifest.push(spec);}}
fs.mkdirSync('docs/art-previews',{recursive:true});
fs.writeFileSync('docs/art-previews/n37-ui-hud-kit.json',JSON.stringify({task:'N37',method:'Original deterministic pixel drawings; extension of editable X9 code, no external art or fonts',delivered:manifest.length,total:26,selected:false,integrated:false,assets:manifest},null,2)+'\n');
const letters={
  A:['01110','10001','10001','11111','10001','10001','10001'],B:['11110','10001','10001','11110','10001','10001','11110'],C:['01111','10000','10000','10000','10000','10000','01111'],D:['11110','10001','10001','10001','10001','10001','11110'],E:['11111','10000','10000','11110','10000','10000','11111'],F:['11111','10000','10000','11110','10000','10000','10000'],G:['01111','10000','10000','10111','10001','10001','01110'],H:['10001','10001','10001','11111','10001','10001','10001'],I:['11111','00100','00100','00100','00100','00100','11111'],J:['00111','00010','00010','00010','10010','10010','01100'],K:['10001','10010','10100','11000','10100','10010','10001'],L:['10000','10000','10000','10000','10000','10000','11111'],M:['10001','11011','10101','10101','10001','10001','10001'],N:['10001','11001','10101','10011','10001','10001','10001'],O:['01110','10001','10001','10001','10001','10001','01110'],P:['11110','10001','10001','11110','10000','10000','10000'],Q:['01110','10001','10001','10001','10101','10010','01101'],R:['11110','10001','10001','11110','10100','10010','10001'],S:['01111','10000','10000','01110','00001','00001','11110'],T:['11111','00100','00100','00100','00100','00100','00100'],U:['10001','10001','10001','10001','10001','10001','01110'],V:['10001','10001','10001','10001','10001','01010','00100'],W:['10001','10001','10001','10101','10101','10101','01010'],X:['10001','10001','01010','00100','01010','10001','10001'],Y:['10001','10001','01010','00100','00100','00100','00100'],Z:['11111','00001','00010','00100','01000','10000','11111'],
  '0':['01110','10001','10011','10101','11001','10001','01110'],'1':['00100','01100','00100','00100','00100','00100','01110'],'2':['01110','10001','00001','00010','00100','01000','11111'],'3':['11110','00001','00001','01110','00001','00001','11110'],'4':['00010','00110','01010','10010','11111','00010','00010'],'5':['11111','10000','10000','11110','00001','00001','11110'],'6':['01110','10000','10000','11110','10001','10001','01110'],'7':['11111','00001','00010','00100','01000','01000','01000'],'8':['01110','10001','10001','01110','10001','10001','01110'],'9':['01110','10001','10001','01111','00001','00001','01110'],
  '-':['00000','00000','00000','11111','00000','00000','00000'],'/':['00001','00010','00010','00100','01000','01000','10000'],'.':['00000','00000','00000','00000','00000','00100','00100'],
};

function label(dst,s,x,y){for(const ch of s.toUpperCase()){const rows=letters[ch];if(rows)for(let j=0;j<7;j++)for(let i=0;i<5;i++)if(rows[j][i]==='1')dst.put(x+i,y+j,C.cream);x+=6;}}
const sheet=new Pixels(1280,Math.ceil(manifest.length/4)*190+40,C.grass);
for(const[i,a]of items.filter(x=>manifest.some(m=>m.file===x.key+'.png')).entries()){const x=20+(i%4)*315,y=40+Math.floor(i/4)*190;label(sheet,a.key.replaceAll('_',' '),x,y-15);blit(sheet,scale(a.p,2),x,y);if(a.slice||a.horizontalFill){blit(sheet,sliced(a.p,Math.max(a.p.width+24,130),a.p.height,a.slice),x,y+80);blit(sheet,sliced(a.p,Math.max(a.p.width+44,170),a.p.height,a.slice),x,y+125);}}
save('docs/art-previews/n37-ui-hud-kit.png',sheet);
console.log(`N37 ${manifest.length}/26; palette/binary alpha/stretch invariance verified. Wrote ${previewOnly?'preview only':only?only.join(','):'batch '+(requested||'all')}.`);
