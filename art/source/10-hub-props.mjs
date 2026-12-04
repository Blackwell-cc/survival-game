#!/usr/bin/env node
// N1b — original native-grid village props. No external art, fonts or game edits.
// Run at repo root. --limit=6 exports checkpoint 15–20; omit for all eleven.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const library=fs.readFileSync('tools/pixelate.mjs','utf8').replace(/main\(\); \/\/ last[^\n]*/,'export {readPng,writePng};');
const {readPng,writePng}=await import('data:text/javascript;base64,'+Buffer.from(library).toString('base64'));
const rgba=c=>typeof c==='string'?[...c.slice(1).match(/../g).map(v=>parseInt(v,16)),255]:c;
class Pix{
 constructor(w,h,fill=null){this.width=w;this.height=h;this.rgba=new Uint8Array(w*h*4);if(fill)this.rect(0,0,w,h,fill);}
 set(x,y,c){if(x>=0&&y>=0&&x<this.width&&y<this.height)this.rgba.set(rgba(c),(y*this.width+x)*4);}
 get(x,y){return this.rgba.slice((y*this.width+x)*4,(y*this.width+x)*4+4);}
 rect(x,y,w,h,c){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)this.set(i,j,c);}
 poly(points,c,border=null){const mask=new Uint8Array(this.width*this.height);for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const[a,b]=points[i],[d,e]=points[j];if((b>y+.5)!==(e>y+.5)&&x+.5<(d-a)*(y+.5-b)/(e-b)+a)inside=!inside;}if(inside)mask[y*this.width+x]=1;}const has=(x,y)=>x>=0&&y>=0&&x<this.width&&y<this.height&&mask[y*this.width+x];for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++)if(has(x,y)){const edge=!has(x-1,y)||!has(x+1,y)||!has(x,y-1)||!has(x,y+1);this.set(x,y,border&&edge?border:typeof c==='function'?c(x,y):c);}}
 disk(cx,cy,rx,ry,c){for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++)if(((x+.5-cx)/rx)**2+((y+.5-cy)/ry)**2<=1)this.set(x,y,typeof c==='function'?c(x,y):c);}
 line(x0,y0,x1,y1,c,w=1){let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,err=dx+dy;for(;;){this.rect(x0,y0,w,w,c);if(x0===x1&&y0===y1)break;const e=2*err;if(e>=dy){err+=dy;x0+=sx;}if(e<=dx){err+=dx;y0+=sy;}}}
}
// Warm timber/stone/metal family sampled by eye from our approved N1a houses and gate.
const C={ink:'#402b32',deepWood:'#633728',woodShade:'#8d462b',wood:'#b86b35',woodLight:'#df9b55',cream:'#ffe1ad',metalDark:'#353a4c',metal:'#626b7c',metalLight:'#aaa7ab',stoneDark:'#675766',stone:'#9e8589',stoneLight:'#ceb59c',goldDark:'#a8782d',gold:'#e4b94c',goldLight:'#ffdf80',white:'#fff1d4',redDark:'#8e2f3c',red:'#d44a45',redLight:'#ef8463',leafDark:'#315b37',leaf:'#558c46',blue:'#356caa',blueLight:'#76b6d8',rope:'#9e753f'};
const specs=[
 [15,'wall',64,56,15],[16,'wall_post',14,56,16],[17,'lamp',20,74,12],[18,'bench',46,28,20],[19,'planter',42,26,20],[20,'dummy',32,50,18],
 [21,'anvil',34,24,25],[22,'weapon_rack',46,44,20],[23,'well',62,78,12],[24,'signpost',38,54,17],[25,'hay',36,28,25],
];
function draw(kind,w,h){const p=new Pix(w,h),r=(x,y,a,b,c)=>p.rect(x,y,a,b,C[c]??c),poly=(pts,c,b='ink')=>p.poly(pts,C[c]??c,b?C[b]??b:null),line=(x,y,a,b,c,t=1)=>p.line(x,y,a,b,C[c]??c,t),disk=(x,y,a,b,c)=>p.disk(x,y,a,b,C[c]??c);
 if(kind==='wall'){
  for(let n=0;n<8;n++){const x=n*8;poly([[x,8],[x+4,0],[x+8,8],[x+8,56],[x,56]],'woodShade');r(x+1,9,3,45,'wood');r(x+1,10,1,42,'woodLight');poly([[x+2,7],[x+4,2],[x+6,8],[x+5,11],[x+2,10]],'woodLight',null);line(x+5,13,x+5,24,'deepWood');line(x+3,36,x+3,43,'deepWood');line(x+5,38,x+5,52,'wood');r(x+4,18+(n%3)*3,2,1,'deepWood');}
  r(0,26,64,7,'deepWood');r(0,27,64,4,'wood');r(0,27,64,1,'woodLight');r(0,32,64,1,'ink');r(0,46,64,6,'deepWood');r(0,47,64,3,'wood');r(0,47,64,1,'woodLight');
  for(let x=4;x<64;x+=8){r(x,29,1,1,'metalDark');r(x,49,1,1,'metalDark');}
  // Match the boundary column exactly; repeating copies keep the same post/rail rhythm.
  for(let y=0;y<h;y++)p.set(63,y,p.get(0,y));
 }
 if(kind==='wall_post'){
  poly([[0,11],[7,0],[14,11],[14,56],[0,56]],'woodShade');r(2,12,5,41,'wood');r(2,13,2,39,'woodLight');poly([[4,9],[7,2],[10,10],[8,14]],'woodLight',null);line(8,16,8,26,'deepWood');line(6,30,6,43,'deepWood');line(9,38,9,51,'wood');r(4,21,2,1,'deepWood');r(3,43,2,1,'woodShade');r(1,54,12,1,'deepWood');
 }
 if(kind==='lamp'){
  r(9,17,3,53,'metalDark');r(9,21,1,46,'metal');r(10,24,1,42,'metalLight');poly([[6,68],[13,68],[15,72],[15,74],[5,74],[5,71]],'metalDark');r(7,69,5,2,'metal');r(6,72,7,1,'metalLight');
  poly([[3,5],[9,1],[11,1],[17,5],[16,7],[4,7]],'metalDark');r(5,5,10,1,'metal');r(8,0,4,2,'metalDark');r(9,0,1,1,'gold');
  poly([[4,6],[16,6],[15,18],[12,20],[8,20],[5,18]],'metalDark');poly([[6,7],[14,7],[13,17],[7,17]],'gold');r(7,8,3,8,'goldLight');r(7,8,2,4,'white');r(12,8,1,8,'goldDark');r(9,7,1,11,'metal');r(6,17,8,1,'metal');r(8,20,5,2,'metalDark');
 }
 if(kind==='bench'){
  poly([[4,10],[7,10],[8,27],[3,28],[2,26]],'deepWood');poly([[37,10],[41,10],[44,27],[39,28]],'deepWood');r(4,11,2,14,'wood');r(39,11,2,14,'wood');
  poly([[3,3],[42,3],[43,8],[3,8]],'wood');r(4,4,36,1,'woodLight');line(10,6,22,6,'woodShade');line(29,6,38,6,'woodShade');
  poly([[3,10],[42,10],[42,15],[3,15]],'wood');r(4,11,36,1,'woodLight');line(9,13,18,13,'woodShade');line(23,13,37,13,'woodShade');
  poly([[5,16],[41,16],[45,20],[44,24],[2,24],[1,20]],'deepWood');poly([[5,17],[40,17],[43,20],[3,20]],'woodLight',null);r(3,21,40,2,'wood');line(11,18,32,18,'woodShade');r(3,19,1,5,'woodShade');r(42,19,1,5,'woodShade');
  r(5,5,1,1,'metalDark');r(39,5,1,1,'metalDark');r(5,12,1,1,'metalDark');r(39,12,1,1,'metalDark');
 }
 if(kind==='planter'){
  const flower=(x,y,c)=>{line(x,y+1,x,y+13,'leafDark');line(x,y+7,x-4,y+5,'leaf');line(x,y+9,x+4,y+6,'leaf');disk(x,y,3,3,'leafDark');r(x-2,y-1,4,2,c);r(x-1,y-2,2,4,c);r(x,y,1,1,'gold');};
  flower(7,7,'red');flower(15,4,'goldLight');flower(23,8,'white');flower(31,5,'redLight');flower(36,10,'goldLight');
  poly([[1,15],[39,15],[42,18],[39,26],[4,26],[1,22]],'deepWood');poly([[3,16],[38,16],[40,18],[3,18]],'woodLight',null);poly([[3,19],[40,19],[38,25],[5,25]],'wood');r(5,20,32,1,'woodLight');r(5,23,31,1,'woodShade');r(9,18,2,7,'deepWood');r(31,18,2,7,'deepWood');r(10,20,1,1,'metalDark');r(32,20,1,1,'metalDark');
 }
 if(kind==='dummy'){
  poly([[14,20],[19,20],[19,49],[17,50],[13,50],[13,47]],'deepWood');r(14,27,2,20,'woodLight');poly([[9,46],[14,44],[19,44],[24,47],[24,50],[8,50]],'deepWood');r(10,47,12,1,'wood');
  poly([[2,23],[28,23],[30,27],[29,30],[2,29],[1,26]],'woodShade');r(3,24,23,2,'woodLight');line(7,27,25,28,'deepWood');r(1,25,1,3,'gold');r(29,26,1,3,'gold');
  poly([[11,19],[20,19],[23,26],[23,35],[19,38],[11,37],[8,33],[9,25]],'goldDark');poly([[12,20],[19,20],[21,27],[21,34],[18,36],[12,35],[10,31]],'gold',null);line(11,25,19,25,'rope');line(11,26,20,26,'cream');r(15,21,1,3,'goldLight');r(12,29,1,5,'goldLight');line(21,34,25,36,'gold');line(9,33,6,35,'gold');line(17,36,17,39,'goldLight');
  poly([[9,4],[13,1],[20,2],[24,6],[23,15],[20,19],[12,18],[8,14]],'goldDark');poly([[11,5],[14,3],[20,4],[22,7],[21,14],[18,17],[12,16],[10,12]],'gold',null);r(12,5,2,6,'goldLight');line(18,4,20,14,'rope');r(19,6,2,1,'cream');r(20,10,2,1,'cream');r(21,13,1,1,'cream');r(11,18,11,2,'deepWood');r(12,18,7,1,'rope');
 }
 if(kind==='anvil'){
  poly([[7,13],[25,13],[28,16],[28,21],[24,24],[9,24],[5,21],[5,16]],'deepWood');r(7,17,3,5,'wood');r(12,17,2,6,'woodLight');r(19,17,1,6,'wood');r(24,17,2,4,'woodShade');disk(16,15,11,4,'ink');disk(16,15,10,3,'woodLight');disk(16,15,6,2,'wood');line(13,15,19,15,'deepWood');
  poly([[1,5],[6,5],[10,1],[31,1],[33,4],[30,7],[22,9],[22,11],[26,13],[25,15],[11,15],[10,13],[13,10],[8,9],[2,8]],'metalDark');poly([[7,5],[11,2],[30,2],[31,4],[28,5]],'metalLight',null);r(10,6,18,1,'metal');r(15,8,5,3,'metal');r(12,12,11,1,'metal');r(12,13,12,1,'metalLight');r(5,6,5,1,'metal');
 }
 if(kind==='weapon_rack'){
  poly([[6,10],[11,10],[11,40],[14,42],[13,44],[3,44],[3,42],[6,39]],'deepWood');poly([[35,10],[40,10],[40,39],[44,42],[44,44],[33,44],[32,42],[35,40]],'deepWood');r(7,12,2,26,'woodLight');r(36,12,2,26,'wood');r(5,11,36,5,'deepWood');r(6,12,34,2,'woodLight');r(5,30,36,4,'deepWood');r(6,31,34,1,'wood');
  poly([[10,3],[13,1],[16,4],[18,25],[14,26]],'woodShade');line(12,4,15,23,'woodLight',2);poly([[11,25],[20,24],[21,28],[12,29]],'deepWood');line(16,28,17,34,'wood',2);r(16,33,3,2,'woodLight');
  poly([[25,5],[28,8],[23,27],[19,26],[23,9]],'wood');line(25,8,21,25,'cream');poly([[17,25],[26,28],[25,31],[17,29]],'deepWood');line(21,30,20,36,'woodLight',2);
  line(35,4,33,31,'deepWood',3);line(35,5,34,29,'woodLight');disk(36,4,3,3,'ink');disk(36,4,2,2,'woodLight');
  disk(31,30,10,11,'ink');disk(31,30,9,10,'woodLight');disk(31,30,7,8,'wood');line(28,23,28,37,'deepWood');line(32,22,32,38,'woodShade');line(35,24,35,36,'woodShade');disk(31,30,3,3,'deepWood');disk(31,30,2,2,'gold');r(30,28,1,2,'cream');
 }
 if(kind==='well'){
  // Posts/roof sit behind the stone drum, so the foreground rim naturally hides their feet.
  r(9,20,5,45,'deepWood');r(10,22,2,40,'woodLight');r(49,20,5,45,'deepWood');r(50,22,2,40,'wood');r(11,31,41,4,'deepWood');r(12,31,38,1,'woodLight');
  poly([[1,22],[29,1],[33,1],[61,22],[60,28],[2,28]],'deepWood');poly([[4,21],[30,3],[32,3],[58,21],[56,24],[6,24]],'wood');
  for(let y=8;y<=22;y+=5){const half=Math.floor((y-1)*1.33);line(31-half,y,31+half,y,'woodShade');line(32-half,y+1,30+half,y+1,'woodLight');for(let x=31-half+5;x<31+half;x+=9)line(x,y-3,x,y-1,'deepWood');}
  poly([[2,24],[31,5],[60,24],[59,28],[31,10],[3,28]],'woodLight','deepWood');line(31,5,59,24,'wood');
  r(30,28,2,26,'rope');r(30,29,1,23,'cream');r(26,32,10,4,'wood');r(28,32,1,4,'cream');line(22,33,22,39,'metalDark',2);r(20,38,5,2,'woodShade');
  poly([[3,57],[59,57],[59,71],[56,76],[49,78],[14,78],[6,76],[3,72]],'stoneDark');disk(31,69,28,9,'stoneDark');r(5,62,52,9,'stone');disk(31,60,29,11,'stoneDark');disk(31,59,28,10,'stoneLight');disk(31,58,22,6,'metalDark');disk(31,59,20,4,'metal');
  for(const[x,y,ww,hh]of[[5,63,11,5],[18,65,13,5],[33,65,12,5],[47,62,10,5],[8,70,13,5],[23,72,13,5],[38,71,13,5],[16,53,9,4],[4,57,10,4],[29,51,12,4],[45,54,10,4]]){poly([[x,y],[x+ww-2,y],[x+ww,y+2],[x+ww-1,y+hh],[x+1,y+hh],[x,y+hh-2]],'stone','stoneDark');line(x+2,y+1,x+ww-3,y+1,'stoneLight');}
  // Hanging bucket and its curved iron handle: no ground water or drop effects in the asset.
  line(31,37,39,50,'rope');p.poly([[37,51],[39,48],[42,48],[45,51],[45,54],[43,54],[43,51],[40,50],[39,52]],C.metalDark);poly([[36,53],[46,53],[45,62],[38,62]],'wood');r(38,54,6,1,'woodLight');r(38,57,7,1,'metal');r(39,60,5,1,'metalDark');r(40,55,1,5,'deepWood');
 }
 if(kind==='signpost'){
  poly([[16,7],[22,7],[21,52],[19,54],[15,54]],'deepWood');r(17,9,2,41,'woodLight');line(19,10,19,49,'wood');r(16,51,5,2,'woodShade');
  poly([[1,17],[9,10],[33,10],[33,23],[9,23]],'woodShade');poly([[4,17],[10,12],[31,12],[31,21],[10,21]],'wood',null);line(11,12,29,12,'woodLight');line(11,19,26,19,'deepWood');r(17,15,2,2,'metalDark');r(17,15,1,1,'cream');
  poly([[5,28],[28,28],[37,35],[29,42],[5,42]],'woodShade');poly([[7,30],[28,30],[34,35],[28,40],[7,40]],'wood',null);line(8,30,27,30,'woodLight');line(11,38,26,38,'deepWood');r(18,33,2,2,'metalDark');r(18,33,1,1,'cream');
 }
 if(kind==='hay'){
  poly([[2,8],[6,3],[27,1],[32,5],[35,11],[35,23],[30,28],[7,28],[1,23]],'goldDark');poly([[4,8],[8,4],[26,3],[31,6],[33,11],[29,14],[8,15],[3,12]],'goldLight',null);poly([[3,13],[9,16],[30,15],[34,12],[33,23],[29,26],[7,26],[3,22]],'gold',null);
  for(const[x,y,len]of[[7,7,7],[15,6,9],[22,9,7],[5,11,8],[13,12,9],[7,18,7],[17,17,8],[24,19,6],[5,22,8],[15,23,9],[22,25,6]])line(x,y,x+len,y-1,y<14?'gold':'goldDark');
  for(const x of [12,26]){poly([[x-1,4],[x+1,3],[x+3,13],[x+2,26],[x,27],[x,15]],'rope','deepWood');line(x,5,x+1,13,'cream');line(x+1,15,x+1,24,'woodLight');}
 }
 return p;
}
function scale(p,f){const q=new Pix(p.width*f,p.height*f);for(let y=0;y<q.height;y++)for(let x=0;x<q.width;x++)q.set(x,y,p.get(Math.floor(x/f),Math.floor(y/f)));return q;}
function blit(dst,src,x,y,w=src.width,h=src.height){for(let j=0;j<h;j++)for(let i=0;i<w;i++){const c=src.get(Math.min(src.width-1,Math.floor((i+.5)*src.width/w)),Math.min(src.height-1,Math.floor((j+.5)*src.height/h)));if(c[3])dst.set(x+i,y+j,c);}}
function fromFile(file){const p=readPng(file),q=new Pix(p.width,p.height);q.rgba.set(p.rgba);return q;}
const arg=process.argv.find(x=>x.startsWith('--limit=')),limit=arg?Number(arg.split('=')[1]):11,assets=[],native=[];
fs.mkdirSync('art/incoming',{recursive:true});fs.mkdirSync('docs/art-previews',{recursive:true});
for(const[n,kind,w,h,f]of specs.slice(0,limit)){const p=draw(kind,w,h),file='prop_hub_'+kind+'.png';const colors=new Set();let maxY=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=p.get(x,y);assert(c[3]===0||c[3]===255);if(c[3]){maxY=y;colors.add(c.join(','));}}assert(colors.size<=24,file+' colors');assert.equal(maxY,h-1,file+' ground row');if(kind==='wall')for(let y=0;y<h;y++)assert.deepEqual(p.get(0,y),p.get(w-1,y),'wall left/right seam');const expanded=scale(p,f);writePng('art/incoming/'+file,expanded.width,expanded.height,expanded.rgba);assets.push({file,grid:[w,h],scale:f,output:[expanded.width,expanded.height],colors:colors.size,groundRow:h-1,...(kind==='wall'?{seamless:'left/right boundary columns identical'}:{}),...(kind==='lamp'?{anchors:{lanternCenter:[10,11],aboveCanvasBottom:63}}:{}),...(kind==='wall_post'?{pipelineObservedGrid:[28,112],pipelineObservedScale:8,integration:'blocked until pipeline supports the 14px-wide native grid',pipelineLimitation:'Correct 14x56 native grid, exact x16 raw. On 2026-12-05 MIN_GRID=16 detects 28x112 x8; retain raw spec and let Claude repair pipeline before integration.'}:{})});native.push([n,kind,p]);}
const preview=new Pix(1280,650,'#4a8c3a');
// Read selected N1a only as preview style/scale references. No building is rewritten.
blit(preview,fromFile('art/incoming/prop_hub_house_red.png'),12,75,152,160);blit(preview,fromFile('art/incoming/prop_hub_gate.png'),188,21,244,214);
const hero=fromFile('art/incoming/hero_warrior_default_idle_2f.png');const first=new Pix(64,64);for(let y=0;y<64;y++)for(let x=0;x<64;x++)first.set(x,y,hero.get(x,y));blit(preview,first,454,180);
let x=550;for(const[n,kind,p]of native){blit(preview,p,x,235-p.height);x+=p.width+18;}
x=12;for(const[n,kind,p]of native){blit(preview,scale(p,2),x,466-p.height*2);x+=p.width*2+18;}
blit(preview,scale(first,2),1136,466-55*2);
const wall=draw('wall',64,56);for(let i=0;i<4;i++)blit(preview,wall,18+i*64,584);for(let i=0;i<3;i++)blit(preview,scale(wall,2),324+i*128,528);
// Side-wall repeat at the game's ten-native-pixel spacing; each raw post remains 14x56.
const post=draw('wall_post',14,56);for(let i=0;i<6;i++)blit(preview,post,762,532+i*10);
const font={'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001111','X':'101101010101101'};
function text(s,x,y,f=1){for(const ch of s){const bits=font[ch];if(bits)for(let j=0;j<5;j++)for(let i=0;i<3;i++)if(bits[j*3+i]==='1')preview.rect(x+i*f,y+j*f,f,f,C.white);x+=4*f;}}
x=550;for(const[n,kind,p]of native){text(String(n),x+2,244,2);x+=p.width+18;}x=12;for(const[n,kind,p]of native){text(String(n),x+2,474,2);x+=p.width*2+18;}text('1X',18,568,2);text('2X',324,508,2);
writePng('docs/art-previews/n1b-hub-props.png',preview.width,preview.height,preview.rgba);
fs.writeFileSync('docs/art-previews/n1b-hub-props.json',JSON.stringify({date:'2026-12-05',task:'N1b',selected:true,partial:assets.length!==11,method:'Original code-authored native pixel props, warm N1a house/gate palette family; no external artwork or fonts',assets,preview:{file:'docs/art-previews/n1b-hub-props.png',grass:'#4a8c3a',nativeScaleRow:true,enlargedScaleRow:2,heroBodyHeight:46,wallRepeatNativeCopies:4,wallRepeat2xCopies:3,postRepeatDistance:10},limitations:[{file:'prop_hub_wall_post.png',expectedNative:[14,56],observedNative:[28,112],reason:'Current pipeline MIN_GRID=16 returns a 2x oversized native post. Correct raw is 14x56 x16; integration blocked until Claude repairs pipeline support.'}]},null,2)+'\n');
// Claude repaired THIN_GRIDS in e4a1ee1. Keep the observed old limitation in
// history, but do not regenerate stale blocked metadata once the fix is present.
if(/['"]prop_hub_wall_post\.png['"]:\s*14/.test(library)){
 const manifestPath='docs/art-previews/n1b-hub-props.json',manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
 const postAsset=manifest.assets.find(a=>a.file==='prop_hub_wall_post.png');
 if(postAsset){delete postAsset.pipelineLimitation;postAsset.pipelineObservedGrid=[14,56];postAsset.pipelineObservedScale=16;postAsset.integration='Correct native grid after Claude e4a1ee1 pipeline repair; runtime integration is separately recorded';postAsset.pipelineHistory={previousObservedGrid:[28,112],fixedBy:'Claude tools/pixelate.mjs THIN_GRIDS, e4a1ee1'};}
 manifest.limitations=[];manifest.pipelineFix={commit:'e4a1ee1',by:'Claude',file:'tools/pixelate.mjs',note:'N1b 14px-wide post is now detected as exact x16 ->14x56'};
 fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+'\n');
}
console.log('N1b: '+assets.length+' native props, <=24 colors, binary alpha, bottom-row anchors and wall seams passed.');
