// Original N42 meadow ground overlays, continuing the script-authored N5 workflow.
// node art/source/52-stage-meadow-ground.mjs --group=patches|roads|all
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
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


const GRASS=['#3e7d36','#448439','#4a8c3a','#50913f','#579744'];
const SUN=['#4f853b','#5a8c3f','#629344','#6e9b4b','#7aa153'];
const LUSH=['#375d39','#3c643d','#426b41','#487247','#50794d'];
const CLOVER=['#3e7446','#487e4e','#528756','#5d905d'];
const DIRT=['#8d7254','#977b59','#a18460','#aa8c67','#b39570'];
const CREAM='#969873',YELLOW='#9e9459',PINK='#a6848e';
const floor=read('public/assets/tile_grass_a.png');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function random(seed){let n=seed>>>0;return()=>{n=(1664525*n+1013904223)>>>0;return n/4294967296;};}
function hash(x,y,s){let v=Math.imul(x+43,374761393)^Math.imul(y+19,668265263)^s;v=Math.imul(v^(v>>>13),1274126177);return((v^(v>>>16))>>>0)/4294967295;}
function noise(x,y,s){const ix=Math.floor(x),iy=Math.floor(y),t=x-ix,u=y-iy,tx=t*t*(3-2*t),ty=u*u*(3-2*u);return(hash(ix,iy,s)*(1-tx)+hash(ix+1,iy,s)*tx)*(1-ty)+(hash(ix,iy+1,s)*(1-tx)+hash(ix+1,iy+1,s)*tx)*ty;}
function inside(x,y,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
function maskBlob(w,h,bw,bh,seed){
  const rng=random(seed),ph=rng()*Math.PI*2,poly=[];
  for(let i=0;i<96;i++){const t=i/96*Math.PI*2,r=1+.12*Math.sin(t*3+ph)+.075*Math.sin(t*5-ph)+.025*Math.sin(t*13+ph);poly.push([Math.cos(t)*r,Math.sin(t)*r]);}
  const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]),minx=Math.min(...xs),miny=Math.min(...ys),dx=Math.max(...xs)-minx,dy=Math.max(...ys)-miny;
  const shaped=poly.map(([x,y])=>[(w-bw)/2+(x-minx)/dx*(bw-1),(h-bh)/2+(y-miny)/dy*(bh-1)]);
  const mask=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(inside(x+.3,y+.3,shaped))mask[y*w+x]=1;return mask;
}
function inward(mask,w,h,steps){let a=mask;for(let n=0;n<steps;n++){const b=new Uint8Array(w*h);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;b[i]=a[i]&&a[i-1]&&a[i+1]&&a[i-w]&&a[i+w]?1:0;}a=b;}return a;}
function flower(p,x,y,c){for(const[dx,dy]of[[-1,0],[1,0],[0,-1],[0,1]])p.put(x+dx,y+dy,c);p.put(x,y,YELLOW);}
function patch(kind,bw,bh,seed,w=128,h=128,customMask=null){
  const p=new Image(w,h),mask=customMask??maskBlob(w,h,bw,bh,seed),inner=inward(mask,w,h,4),safe=inward(mask,w,h,8),rng=random(seed+7);
  const pal=kind==='sun'?SUN:kind==='lush'?LUSH:kind==='clover'?CLOVER:kind==='dirt'||kind==='road'?DIRT:GRASS;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x;if(!mask[i])continue;
    if(!inner[i]||(!safe[i]&&noise(x/3,y/3,seed+102)>.32))p.put(x,y,floor.get((x+seed)%64,(y+seed)%64));
    else{const n=.75*noise(x/13,y/13,seed)+.25*noise(x/4,y/4,seed+3);p.put(x,y,pal[clamp(Math.floor(n*pal.length),0,pal.length-1)]);}
  }
  // Blade clusters break the material edge; their colours are copied from the existing grass palette.
  const rim=[];for(let y=4;y<h-4;y++)for(let x=4;x<w-4;x++)if(inner[y*w+x]&&!safe[y*w+x])rim.push([x,y]);
  for(let n=0;n<48&&rim.length;n++){const[x,y]=rim[Math.floor(rng()*rim.length)],c=GRASS[2+Math.floor(rng()*3)];p.line(x,y,x+1,y-3,c);p.line(x,y,x+3,y-1,c);}
  if(kind==='clover'){
    for(let n=0;n<220;n++){const x=5+Math.floor(rng()*(w-10)),y=5+Math.floor(rng()*(h-10));if(!safe[y*w+x]||rng()>.48)continue;const c=CLOVER[1+Math.floor(rng()*3)];p.disc(x-1,y,1,1,c);p.disc(x+1,y,1,1,c);p.disc(x,y-1,1,1,c);}
    for(const[x,y]of[[53,51],[74,76],[47,86]])if(safe[y*w+x])flower(p,x,y,CREAM);
  }
  if(kind==='flowers'){
    let count=0;for(let n=0;n<350&&count<37;n++){const x=5+Math.floor(rng()*(w-10)),y=5+Math.floor(rng()*(h-10)),dx=(x-w/2)/(bw/2),dy=(y-h/2)/(bh/2);if(!safe[y*w+x]||rng()>Math.max(0,.9-dx*dx-dy*dy))continue;flower(p,x,y,[CREAM,YELLOW,PINK][count++%3]);}
  }
  if(kind==='sun'||kind==='lush')for(let n=0;n<40;n++){const x=5+Math.floor(rng()*(w-10)),y=5+Math.floor(rng()*(h-10));if(!safe[y*w+x])continue;p.line(x,y,x+1,y-2,pal[3]);p.put(x+2,y-1,pal[2]);}
  if(kind==='dirt')for(let n=0;n<8;n++){const x=8+Math.floor(rng()*(w-16)),y=8+Math.floor(rng()*(h-16));if(safe[y*w+x]){p.disc(x,y,2,1,'#7e8069');p.put(x,y-1,'#959678');}}
  return p;
}
function road(variant){
  // Broad rounded caps overlap without a repeating circle silhouette; the fringe stays ragged.
  const roadMask=new Uint8Array(4096),phase=variant*1.7;
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){const qx=Math.abs(x-31.5)-19,qy=Math.abs(y-31.5)-16,d=Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-8,edge=Math.sin(x/6+phase)+.7*Math.sin(y/7+phase);if(d<=edge)roadMask[y*64+x]=1;}
  const p=patch('road',56,52,4208+variant,64,64,roadMask),base=DIRT[2];
  const mask=new Uint8Array(4096);for(let y=0;y<64;y++)for(let x=0;x<64;x++)mask[y*64+x]=p.get(x,y)[3]?1:0;const inner=inward(mask,64,64,3);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++)if(inner[y*64+x]){const n=noise(x/11,y/8,4240+variant*3);p.put(x,y,n<.38?DIRT[1]:n>.64?DIRT[3]:base);}
  if(variant===1)for(const[x,y]of[[19,24],[39,41],[45,29]]){p.disc(x,y,2,1,'#7e8069');p.put(x,y-1,'#959678');}
  if(variant===2)for(let x=11;x<=50;x++){const y0=25+Math.floor((x-11)/40),y1=39-Math.floor((x-11)/40);if(inner[y0*64+x])p.put(x,y0,DIRT[1]);if(inner[y1*64+x])p.put(x,y1,DIRT[1]);}
  p.rect(24,29,17,7,base);return p;
}
function decal(kind){
  const p=new Image(32,32);
  if(kind==='daisies'){for(const[x,y]of[[7,13],[15,7],[23,14],[13,23],[25,25]]){p.line(x,y+2,x-1,y+4,GRASS[1]);flower(p,x,y,CREAM);}}
  if(kind==='twigs'){p.line(5,23,23,13,'#745f43');p.line(10,20,9,15,'#745f43');p.line(12,6,25,11,'#8d7254');p.disc(7,11,3,1,'#7a8a4b');p.put(7,10,'#8d995e');}
  if(kind==='pebbles_path'){for(const[x,y,rx,ry]of[[7,10,3,2],[18,7,2,1],[24,20,3,2],[12,24,2,1]]){p.disc(x,y,rx,ry,'#7e8069');p.line(x-rx+1,y-1,x+1,y-1,'#959678');}}
  if(kind==='shrooms_tiny'){for(const[x,y,r]of[[11,21,4],[22,17,3]]){p.rect(x-1,y,2,4,'#9f9877');p.disc(x,y-1,r,2,'#816a49');p.line(x-r+1,y-2,x+1,y-2,'#a08c62');}}
  return p;
}
function cloud(){const p=new Image(128,96),m=maskBlob(128,96,120,70,4230);for(let i=0;i<m.length;i++)if(m[i])p.put(i%128,Math.floor(i/128),'#22352b');return p;}
function luma(c){const a=[c[0],c[1],c[2]].map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return a[0]*.2126+a[1]*.7152+a[2]*.0722;}
function details(p){
  const colors=new Set();let x0=p.width,y0=p.height,x1=-1,y1=-1,maxL=0;
  for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){const c=p.get(x,y);assert([0,255].includes(c[3]));if(c[3]){colors.add('#'+Buffer.from(c.slice(0,3)).toString('hex'));x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);maxL=Math.max(maxL,luma(c));}}
  assert(colors.size<=32);assert(maxL<=.33,'Ground exceeds luminance budget');
  return{colors:colors.size,palette:[...colors].sort(),bounds:{x0,y0,x1,y1},maxLuminance:maxL};
}
const items=[
  [1,'tile_patch_md_sungrass_a.png',patch('sun',110,102,4201),6,'patch'],
  [2,'tile_patch_md_sungrass_b.png',patch('sun',120,80,4202),6,'patch'],
  [3,'tile_patch_md_lushgrass_a.png',patch('lush',110,106,4203),6,'patch'],
  [4,'tile_patch_md_clover_a.png',patch('clover',90,84,4204),6,'patch'],
  [5,'tile_patch_md_flowers_a.png',patch('flowers',110,100,4205),6,'patch'],
  [6,'tile_patch_md_dirt_a.png',patch('dirt',100,90,4206),6,'patch'],
  [7,'tile_patch_md_dirt_b.png',patch('dirt',120,70,4207),6,'patch'],
  ...['a','b','c'].map((v,i)=>[8+i,'tile_road_md_'+v+'.png',road(i),8,'road']),
  ...['daisies','twigs','pebbles_path','shrooms_tiny'].map((v,i)=>[11+i,'tile_decal_md_'+v+'.png',decal(v),16,'decal']),
  [30,'tile_fx_md_cloud_shadow.png',cloud(),6,'fx'],
];
const group=process.argv.find(a=>a.startsWith('--group='))?.split('=')[1]??'all';
const selected=items.filter(i=>group==='all'||(group==='patches'?i[0]<=7:i[0]>7));
const manifestPath='docs/art-previews/n42-stage-kit.json',old=fs.existsSync(manifestPath)?JSON.parse(fs.readFileSync(manifestPath,'utf8')):{assets:[]};
const records=new Map(old.assets.map(a=>[a.file,a]));
for(const[order,file,p,f,kind]of selected){
  const meta=details(p);write('art/incoming/'+file,scale(p,f));
  records.set(file,{file,order,grid:[p.width,p.height],scale:f,size:[p.width*f,p.height*f],kind,...meta,alpha:[0,255],source:'art/source/52-stage-meadow-ground.mjs',sourceMode:'Original script-authored native pixels extending the N5 ground workflow; no external images',sha256:crypto.createHash('sha256').update(fs.readFileSync('art/incoming/'+file)).digest('hex')});
  console.log(file,meta.colors+'colors',p.width+'x'+p.height+' x'+f,meta.bounds);
}
for(const[,file,p,,kind]of items.filter(i=>i[4]==='road'))for(let y=29;y<=35;y++)for(let x=24;x<=40;x++)assert.deepEqual([...p.get(x,y)],rgba(DIRT[2]),file+' shared centre');
const assets=[...records.values()].sort((a,b)=>a.order-b.order);
fs.mkdirSync('docs/art-previews',{recursive:true});fs.writeFileSync(manifestPath,JSON.stringify({...old,task:'N42',date:'2026-12-05',status:assets.length===30?'art complete; owner mockup review pending':'in progress',required:30,delivered:assets.length,selected:false,integrated:false,groundLuminanceCap:.33,expGemDimLightTone:'#d77cff',expGemDimLightLuminance:luma(rgba('#d77cff')),roadComposite:{spacing:36,jitter:2,grassPalette:GRASS,passes:['all grass-colour pixels of all stamps','all remaining opaque pixels of all stamps'],reason:'Keep overlapping grass fringes underneath the shared dirt road centre'},assets},null,2)+'\n');
console.log('N42 wrote',selected.length,'native-ground assets; binary alpha, <=32 colors, groundL<=.33, all road centres identical.');
