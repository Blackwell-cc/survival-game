#!/usr/bin/env node
// N37 UI1: assemble actual delivered pixel components; never change runtime art.
// node art/source/47-ui-hud-mockups.mjs [--town-only]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';

// Reuse the repository's PNG codec read-only. Do not execute its conversion CLI.
const codecSource = fs.readFileSync('tools/pixelate.mjs', 'utf8').replace(
  'main(); // last, so every constant above is initialized first',
  'export { readPng, writePng };',
);
assert(codecSource.includes('export { readPng, writePng };'));
const {readPng, writePng} = await import('data:text/javascript;base64,' + Buffer.from(codecSource).toString('base64'));
const W = 1280, H = 720;
const C = {ink:'#1c1725', inset:'#1a1526', dark:'#241d38', cream:'#fbf3e2', muted:'#9e91a9', gold:'#ffd166', shade:'#b8862a', deep:'#7a5418'};
const color = c => [...c.slice(1).match(/../g).map(x=>parseInt(x,16)),255];
class Image {
  constructor(w,h,fill=null) {
    this.width=w; this.height=h; this.rgba=new Uint8Array(w*h*4);
    if(fill) this.rect(0,0,w,h,fill);
  }
  get(x,y) { const i=(y*this.width+x)*4; return this.rgba.subarray(i,i+4); }
  put(x,y,c) { if(x>=0&&y>=0&&x<this.width&&y<this.height)this.rgba.set(c,(y*this.width+x)*4); }
  rect(x,y,w,h,c) {
    const v=typeof c==='string'?color(c):c;
    for(let j=Math.max(0,y);j<Math.min(this.height,y+h);j++)for(let i=Math.max(0,x);i<Math.min(this.width,x+w);i++)this.put(i,j,v);
  }
}
const load = file => Object.assign(new Image(1,1),readPng(file));
const save = (file,p) => {fs.mkdirSync(path.dirname(file),{recursive:true});writePng(file,p.width,p.height,p.rgba);};
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const inputs = new Map();
function input(file) { if(!inputs.has(file))inputs.set(file,{file,sha256:hash(file)});return load(file); }
function crop(p,x,y,w,h) { assert(x>=0&&y>=0&&x+w<=p.width&&y+h<=p.height);const q=new Image(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++)q.put(i,j,p.get(x+i,y+j));return q; }
function resize(p,w,h) {const q=new Image(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)q.put(x,y,p.get(Math.floor(x*p.width/w),Math.floor(y*p.height/h)));return q;}
const scale = (p,n) => {assert(Number.isInteger(n)&&n>0);return resize(p,p.width*n,p.height*n);};
function blit(dst,p,x,y,opacity=1) {
  for(let j=0;j<p.height;j++)for(let i=0;i<p.width;i++){
    const c=p.get(i,j); if(!c[3]||x+i<0||y+j<0||x+i>=dst.width||y+j>=dst.height)continue;
    if(opacity===1&&c[3]===255)dst.put(x+i,y+j,c);
    else {const a=c[3]/255*opacity,b=dst.get(x+i,y+j);dst.put(x+i,y+j,[...c.slice(0,3).map((v,k)=>Math.round(v*a+b[k]*(1-a))),255]);}
  }
}
function masked(dst,p,x,y,cx,cy,rx,ry) {
  for(let j=0;j<p.height;j++)for(let i=0;i<p.width;i++)if(((i-cx)/rx)**2+((j-cy)/ry)**2<=1&&p.get(i,j)[3])dst.put(x+i,y+j,p.get(i,j));
}
function circle(dst,cx,cy,rx,ry,c) {const v=color(c);for(let y=Math.ceil(cy-ry);y<=cy+ry;y++)for(let x=Math.ceil(cx-rx);x<=cx+rx;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1)dst.put(x,y,v);}
const runtimeCache = new Map();
function runtime(name){if(!runtimeCache.has(name))runtimeCache.set(name,input('public/assets/'+name+'.png'));return runtimeCache.get(name);}
function placed(dst,name,x,y,n=1){blit(dst,scale(runtime(name),n),x,y);}

// The supplied hub-village.png is an asset contact sheet, not a game screenshot.
// Start from a clean grass crop of that exact file (no baked labels), then arrange
// existing town art on top. No outside source or new replacement world asset.
const town = new Image(W,H);
const contact = input('docs/art-previews/hub-village.png');
const grass = crop(contact,1000,300,80,60);
blit(town,resize(grass,W,H),0,0);
const paving=runtime('tile_cobble_a'),dirt=runtime('tile_dirt_a');
function road(x,y){return ((x-663)/205)**2+((y-377)/127)**2<=1 || (x>=625&&x<701&&y>100) || (y>343&&y<413&&x>140&&x<1150);}
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  if(road(x,y))town.put(x,y,paving.get(x%paving.width,y%paving.height));
  else if(road(x-7,y)||road(x+7,y)||road(x,y-7)||road(x,y+7))town.put(x,y,dirt.get(x%dirt.width,y%dirt.height));
}
// Ground decorations are existing canonical assets, at integer display scales.
for(let i=0;i<48;i++){
  const x=(i*179+63)%1248,y=(i*103+71)%690;
  if(!road(x+16,y+15))placed(town,i%4===0?'prop_flowers':'prop_grass_tuft',x,y);
}
const props=[
 ['prop_hub_house_red',76,217],['prop_hub_house_blue',1104,245],
 ['prop_hub_inn',235,94],['prop_hub_potion_shop',820,114],
 ['prop_hub_guild_hall',530,-105],['prop_hub_smithy',962,425],
 ['prop_hub_stall_red',130,472],['prop_hub_stall_green',812,496],
 ['prop_hub_fountain',560,220],['prop_hub_planter',424,292],
 ['prop_hub_planter',835,308],['prop_hub_bench',760,446],
 ['prop_hub_quest_board',336,360],['prop_hub_lamp',472,342],
 ['prop_hub_lamp',882,358],['prop_hub_signpost',716,485],
 ['prop_tree_pine_a',-36,130],['prop_tree_round',-42,365],
 ['prop_tree_pine_b',1191,120],['prop_tree_pine_a',1196,416],
 ['prop_tree_round',351,16],['prop_tree_round',970,23],
 ['prop_tree_pine_a',398,505],['prop_tree_round',32,569],
];
// Bottom-to-top occlusion is determined by each actual sprite's baseline.
props.sort((a,b)=>(a[2]+runtime(a[0]).height)-(b[2]+runtime(b[0]).height));
for(const [name,x,y] of props)placed(town,name,x,y);
const hero=runtime('hero_warrior_default_idle_2f');
blit(town,crop(hero,0,0,64,64),651,410);
save('art/.scratch/n37-ui1/town-composite.png',town);
if(process.argv.includes('--town-only')){console.log('Built read-only existing-asset town composite.');process.exit(0);}

const kit=JSON.parse(fs.readFileSync('docs/art-previews/n37-ui-hud-kit.json','utf8'));
assert.equal(kit.assets.length,26,'receive all N37 pieces before producing final mockups');
const specs=new Map(kit.assets.map(a=>[a.file.replace(/\.png$/,''),a]));
// Independently check the delivery against prompt 47, not only its own manifest.
const expected=[
  ['ui_hud_portrait',40,40,16,null],['ui_hud_level',16,16,32,null],['ui_hud_plate',48,24,16,8],
  ['ui_bar_fill_hp',8,6,32,0],['ui_bar_fill_exp',8,6,32,0],['ui_bar_fill_mp',8,6,32,0],
  ['ui_bar_track',32,8,24,4],['ui_skillbar',64,32,12,10],
  ['ui_menu_btn',32,32,24,8],['ui_menu_btn_hover',32,32,24,8],['ui_menu_btn_pressed',32,32,24,8],
  ['ui_minimap_frame',64,64,12,null],['ui_pill',32,12,24,6],['ui_chat_panel',32,32,24,8],
  ['ui_window_header',96,24,8,24],['ui_round_btn',24,24,32,null],
  ['ui_toggle_off',24,12,32,null],['ui_toggle_on',24,12,32,null],['ui_slider_track',32,8,24,4],
  ['ui_slider_knob',12,14,32,null],['ui_check_off',12,12,32,null],['ui_check_on',12,12,32,null],
  ['ui_button_danger',48,16,16,6],['ui_button_danger_pressed',48,16,16,6],
  ['ui_tab',48,16,16,6],['ui_tab_active',48,16,16,6],
];
const horizontalOnly=new Set(['ui_bar_track','ui_pill','ui_window_header','ui_slider_track']);
const qa=[];
for(const [name,w,h,n,cap] of expected){
  const spec=specs.get(name);assert(spec,name);assert.deepEqual(spec.grid,[w,h]);assert.equal(spec.scale,n);
  const wantedSlice=cap?{left:cap,right:cap,top:horizontalOnly.has(name)?0:cap,bottom:horizontalOnly.has(name)?0:cap}:null;
  assert.deepEqual(spec.slice,wantedSlice,`${name}: correct native slice`);
  const file='art/incoming/'+name+'.png',p=input(file),small=resize(p,w,h);
  assert.equal(p.width,w*n);assert.equal(p.height,h*n);
  const palette=new Set();
  for(let i=0;i<small.rgba.length;i+=4)if(small.rgba[i+3])palette.add(Buffer.from(small.rgba.subarray(i,i+3)).toString('hex'));
  const rawWords=new Uint32Array(p.rgba.buffer,p.rgba.byteOffset,p.rgba.byteLength/4);
  const nativeWords=new Uint32Array(small.rgba.buffer,small.rgba.byteOffset,small.rgba.byteLength/4);
  for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){
    const i=y*p.width+x,k=Math.floor(y/n)*w+Math.floor(x/n),a=p.rgba[i*4+3];
    if(a!==0&&a!==255)throw new Error(`${name}: non-binary alpha at ${x},${y}`);
    if(rawWords[i]!==nativeWords[k])throw new Error(`${name}: nonuniform ${n}px block at ${x},${y}`);
  }
  assert(palette.size<=16,`${name}: ${palette.size} opaque colors`);
  assert.equal(hash(file),spec.sha256,`${name}: current manifest hash`);
  if(wantedSlice){
    const s=wantedSlice;
    for(let y=0;y<h;y++)for(let x=s.left+1;x<w-s.right;x++)assert.deepEqual(small.get(x,y),small.get(s.left,y),`${name}: ornament-free horizontal stretch`);
    if(s.top)for(let x=0;x<w;x++)for(let y=s.top+1;y<h-s.bottom;y++)assert.deepEqual(small.get(x,y),small.get(x,s.top),`${name}: ornament-free vertical stretch`);
  }
  if(name.startsWith('ui_bar_fill'))for(let y=0;y<h;y++)for(let x=1;x<w;x++)assert.deepEqual(small.get(x,y),small.get(0,y),`${name}: horizontally flat fill`);
  const converted=load('art/.scratch/n37-ui1/check/'+name+'.png');
  assert.equal(converted.width,w);assert.equal(converted.height,h);
  assert.equal(Buffer.compare(Buffer.from(converted.rgba),Buffer.from(small.rgba)),0,`${name}: full RGBA matches npm run art result`);
  qa.push({file:name+'.png',grid:[w,h],scale:n,colors:palette.size,checkedRawPixels:p.width*p.height,pipelineMatchesNativeRGBA:true,sha256:hash(file)});
}
const uiCache=new Map();
function ui(name){
  if(!uiCache.has(name)){
    const s=specs.get(name);assert(s,`missing N37 specification ${name}`);
    const p=input('art/incoming/'+name+'.png');
    assert.equal(p.width,s.grid[0]*s.scale);assert.equal(p.height,s.grid[1]*s.scale);
    uiCache.set(name,resize(p,...s.grid));
  }
  return uiCache.get(name);
}
function sliced(p,w,h,s){
  if(typeof s==='number')s={left:s,right:s,top:s,bottom:s};
  assert(w>=s.left+s.right&&h>=s.top+s.bottom);
  const axis=(v,n,m,a,b)=>v<a?v:v>=n-b?m-n+v:a+Math.floor((v-a)*(m-a-b)/(n-a-b));
  const q=new Image(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)q.put(x,y,p.get(axis(x,w,p.width,s.left,s.right),axis(y,h,p.height,s.top,s.bottom)));return q;
}
const placements=[];
function piece(dst,name,x,y,n=2,w=null,h=null){
  let p=ui(name);const s=specs.get(name);
  if(w!==null){assert(w%n===0&&h%n===0);const logical=[w/n,h/n];p=s.slice?sliced(p,...logical,s.slice):resize(p,...logical);}
  p=scale(p,n);blit(dst,p,x,y);placements.push({screen:dst===hub?'hub':'settings',file:name+'.png',rect:[x,y,p.width,p.height],displayScale:n,nativeSlice:s.slice});
}
// Word placeholders only: no text, letters or numbers anywhere in either mockup.
function word(dst,x,y,w,h=4,c=C.cream){dst.rect(x,y,w,h,c);}
function sentence(dst,x,y,widths,c=C.cream,h=4,gap=6){for(const w of widths){word(dst,x,y,w,h,c);x+=w+gap;}}
function bar(dst,name,x,y,w,ratio){
  piece(dst,'ui_bar_track',x,y,2,w,16);
  const fill=scale(resize(ui(name),Math.floor((w-16)/2*ratio),6),2);blit(dst,fill,x+8,y+2);
}
const menuNames=['character','bag','skills','worldmap','quests','friends','guild','settings'];
function menuIcon(name){
  const file='art/incoming/icon_menu_'+name+'.png';
  return fs.existsSync(file)?resize(input(file),32,32):null;
}

const hub=new Image(W,H);blit(hub,town,0,0);
// Plate is behind the circular portrait. The narrow end is deliberately plain.
piece(hub,'ui_hud_plate',72,20,2,292,100);
circle(hub,64,58,29,29,C.dark);
const head=crop(hero,18,7,24,24);masked(hub,scale(head,3),28,22,36,36,28,28);
piece(hub,'ui_hud_portrait',24,22,2);
piece(hub,'ui_hud_level',20,82,2);
word(hub,30,96,12,4);
word(hub,116,34,126,6);word(hub,116,45,63,3,C.muted);
bar(hub,'ui_bar_fill_hp',116,56,224,.87);
bar(hub,'ui_bar_fill_exp',116,82,224,.55);
word(hub,194,62,44,3);word(hub,194,88,35,3);
// Power beneath the name plate is a pill with bars for its localized label/value.
piece(hub,'ui_pill',24,130,3,180,36);
const powerPath='art/incoming/icon_hud_power.png';
if(fs.existsSync(powerPath))blit(hub,resize(input(powerPath),32,32),30,132);
word(hub,72,145,30,4,C.gold);word(hub,114,145,66,4);
piece(hub,'ui_pill',1046,20,3,210,36);
blit(hub,runtime('icon_coin'),1052,22);word(hub,1094,36,136,4);
// Minimap is a circular, nearest-neighbour overview of this same town scene.
const map=resize(town,152,152);masked(hub,map,1074,92,76,76,75,75);
piece(hub,'ui_minimap_frame',1054,72,3);
circle(hub,1150,168,3,3,C.cream);circle(hub,1150,168,1,1,C.gold);
for(let i=0;i<2;i++){
  const y=326+i*58;piece(hub,'ui_round_btn',1208,y,2);
  const f='art/incoming/icon_menu_'+(i===0?'mail':'gift')+'.png';
  if(fs.existsSync(f))blit(hub,resize(input(f),32,32),1216,y+8);
}
// Chat stays below the world interaction area, aligned with the bottom dock.
piece(hub,'ui_chat_panel',24,548,2,288,148);
sentence(hub,42,566,[28,20,34],C.gold);word(hub,42,584,236,2,C.muted);
for(let i=0;i<4;i++){
  word(hub,42,600+i*18,8,4,i%2===0?C.gold:'#5ad16a');
  sentence(hub,60,600+i*18,[30+i*4,64-i*5,42],i===0?C.cream:C.muted);
}
word(hub,42,678,172,3,C.muted);
piece(hub,'ui_skillbar',408,592,2,464,104);
const skills=['broad_slash','blade_orbit','charge','fireball','frost_ring','chain_lightning'];
for(let i=0;i<6;i++){
  const x=428+i*72,y=612;const slot=scale(runtime('ui_slot_skill'),2);blit(hub,slot,x,y);
  blit(hub,resize(runtime('icon_skill_'+skills[i]),48,48),x+8,y+8);
}
for(let i=0;i<8;i++){
  const x=976+(i%4)*72,y=560+Math.floor(i/4)*72;
  piece(hub,i===7?'ui_menu_btn_hover':'ui_menu_btn',x,y,2);
  const icon=menuIcon(menuNames[i]);if(icon)blit(hub,icon,x+16,y+7);
  word(hub,x+16,y+48,32,4,i===7?C.gold:C.cream);
  if(i>=4&&i<=6)word(hub,x+24,y+55,16,2,C.muted);
}
save('docs/art-previews/n37-mockup-hub.png',hub);

const settings=new Image(W,H);blit(settings,hub,0,0);
// This is only the screenshot's modal scrim, not an asset shadow or alpha fringe.
const scrim=new Image(W,H,C.inset);blit(settings,scrim,0,0,.72);
const parchment=runtime('ui_panel_parchment');
assert.deepEqual(ui('ui_tab_active').get(24,15),parchment.get(24,24),'Active tab foot matches the actual window field');
const body=sliced(parchment,376,250,12);
blit(settings,scale(body,2),264,122);
piece(settings,'ui_window_header',316,92,2,648,48);
word(settings,548,112,184,6);
// The active tab's open foot overlaps the body and visually joins its flat field.
for(let i=0;i<4;i++){
  const x=308+i*166;piece(settings,i===0?'ui_tab_active':'ui_tab',x,164,2,156,32);
  word(settings,x+46,176,64,4,i===0?C.cream:C.gold);
}
piece(settings,'ui_round_btn',934,104,2);
blit(settings,scale(runtime('ui_close'),2),942,112);
// Three roomy control rows with a clear horizontal baseline and reading order.
for(const y of [222,318,414]){
  word(settings,312,y+63,656,2,'#dbc5a2');
  word(settings,330,y+13,188,5,C.ink);word(settings,330,y+29,252,3,'#8d735d');
}
piece(settings,'ui_toggle_off',778,232,3);
piece(settings,'ui_toggle_on',880,232,3);
piece(settings,'ui_slider_track',650,340,2,284,16);
blit(settings,scale(resize(ui('ui_bar_fill_exp'),88,6),2),658,342);
piece(settings,'ui_slider_knob',818,334,2);
piece(settings,'ui_check_off',792,432,3);
piece(settings,'ui_check_on',890,432,3);
// Existing primary has a ruby face in X9, despite the prompt calling it gold.
// Gold Done is a documented palette tint of that SAME actual pixel geometry.
const primary=sliced(runtime('ui_button_primary'),112,18,6);
const tinted=new Image(primary.width,primary.height);
const tint=new Map([['cf3f37',C.gold],['ef6a50','#fff0b5'],['a52e35',C.shade],['712735',C.deep]]);
for(let y=0;y<primary.height;y++)for(let x=0;x<primary.width;x++){
  const c=primary.get(x,y),hex=Buffer.from(c.subarray(0,3)).toString('hex');tinted.put(x,y,tint.has(hex)?color(tint.get(hex)):c);
}
blit(settings,scale(tinted,2),720,546);word(settings,798,562,64,4,C.ink);
piece(settings,'ui_button_danger',328,546,2,224,36);word(settings,396,562,84,4);
word(settings,312,600,76,3,'#8d735d');
save('docs/art-previews/n37-mockup-settings.png',settings);

const provenance={task:'N37',date:'2026-12-05',size:[W,H],method:'Actual PNG component assembly on integer display scales; placeholders are short bars, no fonts.',
  portraitCrop:{source:'public/assets/hero_warrior_default_idle_2f.png',rect:[18,7,24,24],scale:3,maskCenter:[36,36],maskRadii:[28,28],reason:'Visual QA moved crop down4px from y3 so face and mouth remain inside the circle.'},
  background:{requested:'docs/art-previews/hub-village.png',kind:'asset contact sheet, not a screenshot',crop:[1000,300,80,60],resolution:[W,H],adaptation:'Clean grass crop from the requested file with existing canonical town pieces and tiled path; contact-sheet labels excluded. Not a runtime capture.'},
  goldenDone:'Four ruby FACE colors of existing ui_button_primary are tinted to X9 gold in the mockup only; original geometry and all source files unchanged.',
  inputs:[...inputs.values()],qa:{passed:qa.length,assets:qa,totalRawPixels:qa.reduce((sum,a)=>sum+a.checkedRawPixels,0),command:'npm run art -- --min-grid=6 --out=art/.scratch/n37-ui1/check '+expected.map(a=>'art/incoming/'+a[0]+'.png').join(' ')},placements,menuIcons:menuNames.map(name=>({name,present:fs.existsSync('art/incoming/icon_menu_'+name+'.png')})),
  integrated:false,outputs:['n37-mockup-hub.png','n37-mockup-settings.png'].map(name=>({file:name,sha256:hash('docs/art-previews/'+name)}))};
fs.writeFileSync('docs/art-previews/n37-mockup-assembly.json',JSON.stringify(provenance,null,2)+'\n');
console.log('N37 actual-piece mockups built: 1280x720 x2. Read-only source provenance recorded.');
