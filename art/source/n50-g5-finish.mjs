// N50 G5: deterministic finishing of X1's fresh raster guides into native candidates.
// Only this namespace is written. Canonical importer/publisher remains n34.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {Raster,read,write,scale,color,paste} from './n50-raster.mjs';
import {nearest,bounds} from './n50-normalize.mjs';

const OUT='art/source/n50-g5-pixels', MANIFEST='art/source/n50-g5-candidates.json';
const SCRATCH='art/.scratch/n50-g5-pixels';
const PRODUCER='D:/UPCLASS-N50-PREVIEW', CANONICAL='D:/UPCLASS-CODEX';
const plan=JSON.parse(fs.readFileSync('art/source/n50-plan.json')).assets.filter(a=>a.group==='small-props');
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const copy=p=>{const q=new Raster(p.width,p.height);q.rgba.set(p.rgba);return q;};
const PAL={
  lamp_post:['#392925','#572a29','#744325','#75502f','#916334','#ad7839','#c4934a','#d7aa60','#e7a52d','#f5cb54','#fae69c','#f5edc9','#4f4a47','#625650','#817166','#9c8b7a','#b7a38d','#cbb69f','#deccb4','#ead9be','#8b7059','#b28f6b','#caa47c'],
  bench:['#392925','#553b29','#744325','#75502f','#916334','#ad7839','#c4934a','#d7aa60','#b28f6b','#caa47c','#dcba92','#4f4a47','#817166','#b7a38d'],
  planter:['#392925','#744325','#75502f','#916334','#ad7839','#c4934a','#d7aa60','#4f4a47','#8b7059','#b28f6b','#384c32','#536733','#71853c','#91a451','#adba64','#bb527c','#dd7599','#ef9daf','#e7a52d','#f5cb54','#fae69c','#f5edc9','#f3d4cc'],
  flower_bed:['#392925','#4f4a47','#625650','#817166','#9c8b7a','#b7a38d','#cbb69f','#deccb4','#ead9be','#553b29','#384c32','#536733','#71853c','#91a451','#adba64','#bb527c','#dd7599','#ef9daf','#e7a52d','#f5cb54','#fae69c','#f5edc9','#f3d4cc'],
  herb_garden_bed:['#392925','#75502f','#916334','#ad7839','#c4934a','#d7aa60','#384c32','#536733','#71853c','#91a451','#adba64','#d3d78a','#553b29','#744325','#5c3d60','#936692','#bd8aaf','#b7a38d','#ead9be','#f5edc9','#b87121','#e7a52d','#f5cb54'],
  barrel_group:['#392925','#553b29','#744325','#75502f','#916334','#ad7839','#c4934a','#d7aa60','#b28f6b','#caa47c','#dcba92','#4c4447','#625650','#8b7059','#b7a38d','#b87121','#e7a52d'],
  crate_group:['#392925','#553b29','#744325','#75502f','#916334','#ad7839','#c4934a','#d7aa60','#b28f6b','#caa47c','#dcba92','#4f4a47','#817166','#b7a38d'],
  sacks:['#392925','#553b29','#744325','#75502f','#916334','#ad7839','#c4934a','#d7aa60','#8b7059','#b28f6b','#caa47c','#dcba92','#e8cda8','#f2ddbd','#b87121','#e7a52d','#f5cb54','#fae69c'],
  hay_bale:['#392925','#553b29','#744325','#75502f','#916334','#ad7839','#c4934a','#d7aa60','#b87121','#e7a52d','#f5cb54','#fae69c','#f5edc9','#dcba92'],
  hand_cart:['#392925','#553b29','#744325','#75502f','#916334','#ad7839','#c4934a','#d7aa60','#b28f6b','#caa47c','#dcba92','#e8cda8','#4c4447','#625650','#817166','#b7a38d','#b87121','#e7a52d'],
  training_dummy:['#392925','#553b29','#744325','#75502f','#916334','#ad7839','#c4934a','#d7aa60','#b28f6b','#caa47c','#dcba92','#e8cda8','#f2ddbd','#b87121','#e7a52d','#f5cb54','#fae69c','#f5edc9'],
  weapon_rack:['#392925','#553b29','#744325','#75502f','#916334','#ad7839','#c4934a','#d7aa60','#4c4447','#625650','#817166','#9c8b7a','#b7a38d','#cbb69f','#ead9be','#b87121','#e7a52d','#f5cb54','#dcba92','#e8cda8','#f2ddbd'],
  anvil:['#392925','#393c4f','#4c4c5d','#626270','#787a84','#95959b','#c2b6a1','#ead9be','#553b29','#744325','#75502f','#916334','#ad7839','#c4934a','#d7aa60','#b28f6b','#caa47c','#dcba92','#b87121','#e7a52d'],
  vegetable_patch:['#392925','#553b29','#744325','#75502f','#916334','#ad7839','#c4934a','#d7aa60','#384c32','#536733','#71853c','#91a451','#adba64','#d3d78a','#9b3f2a','#b94e2d','#cf6032','#df773b','#ec9149','#e7a52d','#f5cb54','#fae69c'],
  chicken_coop:['#392925','#572a29','#7d3328','#9b3f2a','#b94e2d','#cf6032','#df773b','#ec9149','#75502f','#916334','#ad7839','#c4934a','#d7aa60','#b28f6b','#caa47c','#dcba92','#e8cda8','#f2ddbd','#625650','#817166','#b7a38d','#e7a52d','#f5cb54'],
  inn_table_set:['#392925','#553b29','#744325','#75502f','#916334','#ad7839','#c4934a','#d7aa60','#b28f6b','#caa47c','#dcba92','#e8cda8','#b87121','#e7a52d','#f5cb54'],
  market_rug:['#392925','#572a29','#7d3328','#9b3f2a','#b94e2d','#cf6032','#df773b','#ec9149','#744325','#916334','#ad7839','#c4934a','#d7aa60','#b87121','#e7a52d','#f5cb54','#fae69c','#e8cda8','#f2ddbd'],
  signpost:['#392925','#572a29','#744325','#75502f','#916334','#ad7839','#c4934a','#d7aa60','#b28f6b','#caa47c','#dcba92','#625650','#817166','#9c8b7a','#b7a38d','#cbb69f','#deccb4','#b87121','#e7a52d','#f5cb54','#fae69c','#f5edc9','#b94e2d'],
  lantern_string:['#392925','#572a29','#744325','#75502f','#916334','#ad7839','#c4934a','#d7aa60','#b87121','#e7a52d','#f5cb54','#fae69c','#f5edc9','#b28f6b','#dcba92'],
  fence_h:['#392925','#553b29','#744325','#75502f','#916334','#ad7839','#c4934a','#d7aa60','#b28f6b','#caa47c','#dcba92','#4f4a47','#817166','#b7a38d'],
  fence_v:['#392925','#553b29','#744325','#75502f','#916334','#ad7839','#c4934a','#d7aa60','#b28f6b','#caa47c','#dcba92','#4f4a47','#817166','#b7a38d'],
};
const CONFIG={
  lamp_post:{foot:[17,110,19,9],lanterns:[[12,39]],floorRule:'source mauve-grey cast shadow below lower85% removed by local material rule',visual:'Complete slender lamp, brass/glass and stone foot; native silhouette and warm upper-left materials inspected.'},
  bench:{foot:[16,43,89,16],floorStart:.65,floorRule:'mauve-grey external guide floor shadow removed below lower65%',visual:'Fresh warm oak bench, three back slats, seat and legs; blank surfaces, no attached ground.'},
  planter:{foot:[17,55,31,12],floorStart:.65,floorRule:'mauve-grey external guide floor shadow removed below lower65%',visual:'Single wooden flower planter; yellow, cream and pink flowers, leaves, two iron bands.'},
  flower_bed:{foot:[7,41,108,18],floorStart:.55,floorRule:'mauve-grey external guide floor shadow removed below lower55%',visual:'Low oval grey-beige masonry flower bed, multicolour flowers, soil and leaves; no extra environment.'},
  herb_garden_bed:{foot:[6,60,108,19],floorStart:.7,floorRule:'mauve-grey external guide floor shadow removed below lower70%',visual:'Separate framed apothecary herb garden with six plant clusters; sage, lavender, rosemary, basil and daisies retained, no shop baked in.'},
  barrel_group:{foot:[10,72,92,15],floorStart:.7,floorRule:'mauve-grey external guide floor shadow removed below lower70%',visual:'Exactly three fresh wooden barrels, one large rear, one smaller upright and one lying at front; metal hoops and rivets.'},
  crate_group:{foot:[10,71,92,16],floorStart:.65,floorRule:'mauve-grey external guide floor shadow removed below lower65%',visual:'Three plank supply crates with diagonal braces and small metal corner/rivet details. No labels or symbols.'},
  sacks:{foot:[9,45,70,14],floorStart:.65,floorRule:'mauve-grey external guide floor shadow removed below lower65%',visual:'Three woven supply sacks, two tied with rope and one open grain sack. No readable marks; fine source weave filtered to native clusters.'},
  hay_bale:{foot:[8,55,80,16],floorStart:.65,floorRule:'mauve-grey external guide floor shadow removed below lower65%',visual:'One rectangular golden dry hay bale with exactly two brown rope bindings, visible straw tufts retained as clean native clusters.'},
  hand_cart:{foot:[8,74,104,21],floorStart:.55,floorRule:'desaturated external guide floor shadow removed below lower55%; warm iron/wood silhouette retained',visual:'Empty wooden handcart with two spoked wheels and two long handles. Handles form the low front contact; floor footprint includes wheel and resting handles, excludes raised cart box.'},
  training_dummy:{foot:[9,97,42,14],floorStart:.85,floorRule:'mauve-grey external guide floor shadow removed below lower85%',visual:'Simple timber crossbar/post training dummy wrapped in straw and plain burlap, no face or marks. Blocking box contains only wooden stand, excludes horizontal arms.'},
  weapon_rack:{foot:[8,90,104,17],floorStart:.75,floorRule:'mauve-grey external guide floor shadow removed below lower75%; warm steel blades retained',visual:'Timber training rack with exactly two swords, a wooden staff and round wooden shield. No writing; sharp steel highlights and brass fittings retained.'},
  anvil:{foot:[14,45,52,14],floorStart:.65,floorRule:'light warm-mauve guide floor shadow removed below lower65% with source-material RGB guard r>135,g>115; dark blue-grey stump band preserved',visual:'One steel anvil on a round oak stump, cool iron planes with warm upper-left highlights, a single intact metal stump band. No marks or labels.'},
  vegetable_patch:{foot:[8,75,104,20],floorStart:.25,floorRule:'mauve-grey external guide floor shadow removed behind the full shallow bed below lower25%; warm wood and green plants retained',visual:'Separate framed vegetable garden, four cabbages and four carrots retained as two readable rows. Only the soil bed and frame, no fence or landscape.'},
  chicken_coop:{foot:[15,95,90,24],floorStart:.7,floorRule:'mauve-grey external guide floor shadow removed below lower70%; warm foundation stones retained',visual:'Small raised cream/timber chicken coop with terracotta roof, straw in plain doorway, ramp and four stone-supported legs. No birds, eggs, lettering or surroundings baked in. Footprint covers legs and ramp, excludes roof.'},
  inn_table_set:{foot:[8,69,104,26],floorStart:.65,floorRule:'mauve-grey external guide floor shadow removed below lower65%; all three disconnected furniture components retained',visual:'One round plank inn table in three-quarter view and EXACTLY TWO separate matching stools, one on each side. No third stool, dishes, writing or people; uniform fit preserves the round tabletop projection.'},
  market_rug:{foot:[6,40,108,39],floorStart:.1,blocking:false,floorRule:'mauve-grey external guide floor shadow removed along the complete shallow carpet edge; red/gold weave retained',shadowMethod:'flat carpet thickness floor-shadow from native floor silhouette shifted3right1down, front contact last2rows left clear by design; no black above rug',visual:'Flat red market carpet, gold trim, tassels and original eight-ray sun picture. No letters/numbers. Carpet is walkable floor decoration; footprint box is coverage, not a collision blocker.'},
  signpost:{foot:[13,101,42,10],floorStart:.85,lanterns:[[22,35]],floorRule:'mauve-grey external guide floor shadow removed below lower85%',visual:'Timber signpost with EXACTLY THREE BLANK arrow boards, small cap, brass fasteners and one warm lantern; stone foot. No writing or number-like marks on arrows.'},
  lantern_string:{overhead:true,floorStart:1,lanterns:[[29,32],[59,36],[92,32]],floorRule:'no floor was baked into source; all three lamps and entire rope retained',shadowMethod:'proposed contained floor projection of native hanging silhouette: +3x, height flattened into rows39..40 with40% binary coverage threshold; rope-only upper band omitted as subpixel so three clean lamp projections remain; independent of overhead attachment/collision anchors',visual:'Three amber lanterns on one hanging rope, no posts or ground collider. Proposed flattened floor-shadow is supplied for parent/Head review; overhead groundOrigin/blockingFootprint are null.'},
  fence_h:{wrap:'LR',floorStart:0,floorRule:'external mauve-grey source floor shadow removed throughout tile; all warm timber retained',shadowMethod:'short contained down-right floor wedges adjacent to each actual post at rows57..60; no shadow from raised rails and no ground slab',visual:'Continuous two-rail timber fence with two complete posts per120px tile, rails cross left/right boundaries with no endcaps. Native repeated4times and exact LR RGBA boundary checked.'},
  fence_v:{wrap:'TB',floorStart:0,floorRule:'external mauve-grey source floor shadow removed throughout tile; all warm timber retained',shadowMethod:'periodic rightward4px/downward2px floor projection of fence floor strip; wraps TB with the tile, body occluded; intentional tiled boundary contact documented',visual:'North-south timber fence retains generated narrow continuous spine and repeated post/rail projections; no top/bottom endcaps. Native repeated4times and exact TB RGBA boundary checked; diagonal rail wings are source geometry.'},
};

function components(mask,w,h){
  const label=new Int32Array(w*h),items=[],queue=new Int32Array(w*h);let id=0;
  for(let i=0;i<mask.length;i++)if(mask[i]&&!label[i]){id++;let head=0,tail=0;queue[tail++]=i;label[i]=id;const b=[w,h,-1,-1];
    while(head<tail){const j=queue[head++],x=j%w,y=Math.floor(j/w);b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y);
      for(const k of[x?j-1:-1,x<w-1?j+1:-1,y?j-w:-1,y<h-1?j+w:-1])if(k>=0&&mask[k]&&!label[k]){label[k]=id;queue[tail++]=k;}}
    items.push({id,count:tail,bounds:b});}
  return{label,items};
}

function sourceBody(source,key){
  const p=read(source),b=bounds(p,c=>c[3]>=180),mask=new Uint8Array(p.width*p.height);
  let floorRemoved=0;
  for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){
    const c=p.get(x,y);if(c[3]<180)continue;
    const[r,g,bl]=c;
    // Lamp guide's floor shadow is a desaturated mauve, visually separate from warm stone.
    const floor=y>b[1]+(b[3]-b[1])*(CONFIG[key].floorStart??.85)&&bl>=g*.96&&r<g*1.45&&(key!=='anvil'||r>135&&g>115);
    if(floor){floorRemoved++;continue;}mask[y*p.width+x]=1;
  }
  const cc=components(mask,p.width,p.height),largest=Math.max(...cc.items.map(c=>c.count)),keep=new Set(cc.items.filter(c=>c.count>=Math.max(20,largest*.0007)).map(c=>c.id));
  const cleaned=new Raster(p.width,p.height);
  for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++)if(keep.has(cc.label[y*p.width+x])){const c=p.get(x,y);cleaned.put(x,y,[c[0],c[1],c[2],255]);}
  const crop=bounds(cleaned),out=new Raster(crop[2]-crop[0]+1,crop[3]-crop[1]+1);
  for(let y=0;y<out.height;y++)for(let x=0;x<out.width;x++)out.put(x,y,cleaned.get(x+crop[0],y+crop[1]));
  return {body:out,sourceSize:[p.width,p.height],sourceCrop:crop,cleanup:{alphaThreshold:180,keptComponents:keep.size,removedFloorPixels:floorRemoved,discardedSpecks:cc.items.filter(c=>!keep.has(c.id)).reduce((s,c)=>s+c.count,0)}};
}

// Uniform square-footprint sampling: RGB is averaged only over occupied guide pixels.
// Coverage selects a hard binary native silhouette; all output colours come from clean ramps.
function sampleUniform(source,W,H,f){
  const out=new Raster(W,H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const x0=x/f,x1=(x+1)/f,y0=y/f,y1=(y+1)/f,sum=[0,0,0];let occupied=0,total=(x1-x0)*(y1-y0);
    for(let sy=Math.floor(y0);sy<Math.ceil(y1);sy++)for(let sx=Math.floor(x0);sx<Math.ceil(x1);sx++){
      if(sx<0||sy<0||sx>=source.width||sy>=source.height)continue;
      const weight=Math.max(0,Math.min(sx+1,x1)-Math.max(sx,x0))*Math.max(0,Math.min(sy+1,y1)-Math.max(sy,y0)),c=source.get(sx,sy);
      if(c[3]){occupied+=weight;for(let k=0;k<3;k++)sum[k]+=c[k]*weight;}}
    if(occupied/total>=.44)out.put(x,y,[...sum.map(c=>Math.round(c/occupied)),255]);
  }return out;
}

function localOutline(p,pal,wrap=null){
  const coolSteel=pal.some(c=>c[0]===57&&c[1]===60&&c[2]===79),out=copy(p),has=(x,y)=>{if(wrap==='LR')x=(x+p.width)%p.width;if(wrap==='TB')y=(y+p.height)%p.height;return x>=0&&y>=0&&x<p.width&&y<p.height&&p.get(x,y)[3];};
  for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){
    const c=p.get(x,y);if(!c[3]||has(x-1,y)&&has(x+1,y)&&has(x,y-1)&&has(x,y+1))continue;
    const[r,g,b]=c;let edge='#392925';
    if(coolSteel&&b>r*1.04&&b>g*1.03)edge='#393c4f';else if(g>r*1.08)edge='#384c32';else if(r>g*1.15&&g>b*1.35)edge='#75502f';else if(Math.max(r,g,b)-Math.min(r,g,b)<48)edge='#625650';else if(r>g*1.25)edge='#572a29';
    const target=color(edge),luma=q=>q[0]*.30+q[1]*.59+q[2]*.11;
    out.put(x,y,luma(c)<luma(target)?c:nearest(target,pal));
  }return out;
}

function fitBody(clean,a,pal){
  const[W,H]=a.grid,f=Math.min((W-12)/clean.body.width,(H-5)/clean.body.height),sw=Math.ceil(clean.body.width*f),sh=Math.ceil(clean.body.height*f),sampled=sampleUniform(clean.body,sw,sh,f),b=bounds(sampled);
  let left=sampled.width,right=-1;
  for(let y=Math.max(0,b[3]-Math.ceil((b[3]-b[1]+1)*.22));y<=b[3];y++)for(let x=0;x<sampled.width;x++)if(sampled.get(x,y)[3]){left=Math.min(left,x);right=Math.max(right,x);}
  const desired=Math.round(W/2-(left+right)/2),ox=Math.min(W-3-b[2],Math.max(2-b[0],desired)),oy=H-2-b[3],out=new Raster(W,H);
  for(let y=0;y<sampled.height;y++)for(let x=0;x<sampled.width;x++)if(sampled.get(x,y)[3]){const xx=x+ox,yy=y+oy;assert(xx>0&&xx<W-1&&yy>0&&yy<H-1,'standalone body cannot clip');out.put(xx,yy,nearest(sampled.get(x,y),pal));}
  return{body:localOutline(out,pal),fit:{uniform:true,scale:f,sourceCrop:clean.sourceCrop,placement:[ox,oy],sampledSize:[sw,sh],method:'alpha-coverage square-footprint uniform sampling, hard24-colour material ramps,1nativepixel local dark outline'}};
}

function makeShadow(body,foot,key){
  if(key==='lantern_string'){
    const s=new Raster(body.width,body.height),b=bounds(body),dx=Math.min(3,body.width-2-b[2]);assert(dx>0);
    for(let band=1;band<3;band++){const y0=b[1]+Math.floor(band*(b[3]-b[1]+1)/3),y1=b[1]+Math.floor((band+1)*(b[3]-b[1]+1)/3),yy=body.height-6+band;
      for(let x=b[0];x<=b[2];x++){let covered=0;for(let y=y0;y<y1;y++)if(body.get(x,y)[3])covered++;if(covered/(y1-y0)>=.4&&!body.get(x+dx,yy)[3])s.put(x+dx,yy,'#000000');}}
    return s;
  }
  if(key==='market_rug'){
    const s=new Raster(body.width,body.height);
    // A flat carpet casts a tiny thickness shadow, down-right from its own floor
    // silhouette. Keep the front contact clear on the last2 rows by design.
    for(let y=0;y<body.height-4;y++)for(let x=0;x<body.width-4;x++)if(body.get(x,y)[3]&&!body.get(x+3,y+1)[3])s.put(x+3,y+1,'#000000');
    return s;
  }
  const shadow=new Raster(body.width,body.height),[x,y,w,d]=foot,dx=Math.min(body.width-2-(x+w-1),8,Math.max(3,Math.round(w*.22))),dy=Math.min(body.height-3-y,5,Math.max(2,Math.round(d*.25)));
  // Short down-right projection from the REAR floor edge. Its displacement is chosen
  // to fit the available margins before rasterizing; no off-canvas mask is cropped.
  assert(dx>0&&dy>0,'shadow requires real right/bottom room');
  shadow.polygon([[x,y],[x+w-1,y],[x+w-1+dx,y+dy],[x+dx,y+dy]],'#000000');
  for(let yy=0;yy<body.height;yy++)for(let xx=0;xx<body.width;xx++)if(body.get(xx,yy)[3])shadow.put(xx,yy,null);
  return shadow;
}

function floorFootprint(body,cfg){
  const y=cfg.blocking===false?bounds(body)[1]:cfg.foot[1];let left=body.width,right=-1;
  for(let yy=y;yy<body.height;yy++)for(let x=0;x<body.width;x++)if(body.get(x,yy)[3]){left=Math.min(left,x);right=Math.max(right,x);}
  assert(right>=left,'actual body footprint must exist');return[left,y,right-left+1,body.height-1-y];
}

function runs(flags){const out=[];let start=-1;for(let i=0;i<=flags.length;i++){if(flags[i]&&start<0)start=i;if(!flags[i]&&start>=0){out.push([start,i-1]);start=-1;}}return out;}
function finishFence(clean,a,pal){
  const horizontal=a.key==='fence_h',[W,H]=a.grid,p=clean.body,flags=[];
  if(horizontal){for(let x=0;x<p.width;x++){let top=p.height;for(let y=0;y<p.height;y++)if(p.get(x,y)[3]){top=y;break;}flags.push(top<p.height*.14);}}
  else{for(let y=0;y<p.height;y++){let right=-1;for(let x=0;x<p.width;x++)if(p.get(x,y)[3])right=x;flags.push(right>=p.width*.88);}}
  const postRuns=runs(flags).filter(r=>r[1]-r[0]>3),centres=postRuns.map(r=>(r[0]+r[1])/2);assert(centres.length>=3,'fence guide requires3 discernible posts');
  const spacing=(centres[2]-centres[0])/2,span=Math.round(spacing*2),axisLength=horizontal?p.width:p.height;
  const start=Math.max(0,Math.min(axisLength-span,Math.round(centres[0]+spacing/2))),window=new Raster(horizontal?span:p.width,horizontal?p.height:span);
  for(let y=0;y<window.height;y++)for(let x=0;x<window.width;x++)window.put(x,y,p.get(x+(horizontal?start:0),y+(horizontal?0:start)));
  const f=(horizontal?W:H)/span,sw=horizontal?W:Math.ceil(window.width*f),sh=horizontal?Math.ceil(window.height*f):H,sampled=sampleUniform(window,sw,sh,f),raw=new Raster(W,H),b=bounds(sampled),ox=horizontal?0:Math.round(W/2-(b[0]+b[2])/2),oy=horizontal?H-2-b[3]:0;
  assert(horizontal?sh<H-1:sw<W-8,'uniform fence material must fit cross axis');
  for(let y=0;y<sh;y++)for(let x=0;x<sw;x++)if(sampled.get(x,y)[3])raw.put(x+ox,y+oy,nearest(sampled.get(x,y),pal));
  let body=localOutline(raw,pal,horizontal?'LR':'TB');
  if(horizontal)for(let y=0;y<H;y++)body.put(W-1,y,body.get(0,y));else for(let x=0;x<W;x++)body.put(x,H-1,body.get(x,0));
  const shadow=new Raster(W,H);let foot;
  if(horizontal){
    const baseRuns=runs(Array.from({length:W},(_,x)=>body.get(x,H-2)[3]>0));assert.equal(baseRuns.length,2,'H tile contains exactly2 complete ground posts');
    for(const [l,r]of baseRuns){
      const cx=(l+r)/2;for(let y=H-7;y<=H-4;y++){let right=r;for(let x=Math.max(0,Math.floor(cx-16));x<=Math.min(W-1,Math.ceil(cx+16));x++)if(body.get(x,y)[3])right=Math.max(right,x);for(let d=1;d<=y-(H-7)+2;d++)shadow.put(right+d,y,'#000000');}
    }
    for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(body.get(x,y)[3])shadow.put(x,y,null);
    foot=[0,H-8,W,7];
  }else{
    for(let y=0;y<H;y++){let right=-1;for(let x=0;x<W;x++)if(body.get(x,y)[3])right=x;for(let d=1;d<=4;d++)if(right>=0&&right+d<W-1&&!body.get(right+d,(y+2)%H)[3])shadow.put(right+d,(y+2)%H,'#000000');}
    const core=Array.from({length:W},(_,x)=>{let n=0;for(let y=0;y<H;y++)if(body.get(x,y)[3])n++;return n/H>.92;});const rr=runs(core).sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]))[0];assert(rr,'V continuous timber spine');foot=[rr[0],0,rr[1]-rr[0]+3,H];
  }
  if(horizontal)for(let y=0;y<H;y++)shadow.put(W-1,y,shadow.get(0,y));else for(let x=0;x<W;x++)shadow.put(x,H-1,shadow.get(x,0));
  return{body,shadow,foot,fit:{uniform:true,scale:f,sourcePostRuns:postRuns,sourcePostSpacing:spacing,sourceWindow:{axis:horizontal?'LR':'TB',start,span,sourceCrop:clean.sourceCrop},placement:[ox,oy],method:'own fresh guide sampled uniformly to two-post period; cropped only along intended tile axis; wrapped1pixel local outline; exact identical edge pixels from same original rail bitmap',tileEdgeException:horizontal?'Intentional LR rail/outline connection reaches canvas edges; no endcaps. Ground posts remain last2rows.':'Intentional TB continuous fence spine and periodic floor shadow reach canvas edges; bottom ground origin uses last row; no top/bottom endcaps.'}};
}

function inspect(p){
  const palette=new Set,alphas=new Set;let opaque=0,black=0;
  for(let i=0;i<p.rgba.length;i+=4){const c=p.rgba.subarray(i,i+4);alphas.add(c[3]);if(c[3]){opaque++;const h='#'+[...c.subarray(0,3)].map(v=>v.toString(16).padStart(2,'0')).join('');palette.add(h);if(h==='#000000')black++;}}
  return{palette:[...palette].sort(),colourCount:palette.size,alpha:[...alphas].sort((a,b)=>a-b),opaquePixels:opaque,blackShadowPixels:black};
}

function pipeline(a,p){
  const expanded=`${SCRATCH}/expanded/${a.file}`,out=`${SCRATCH}/converted`;
  write(expanded,scale(p,a.scale));fs.mkdirSync(out,{recursive:true});
  const args=['run','art','--',`--min-grid=${Math.min(...a.grid)}`,`--out=${out}`,expanded];
  const run=process.platform==='win32'?spawnSync(process.env.ComSpec||'cmd.exe',['/d','/s','/c','npm '+args.join(' ')],{encoding:'utf8'}):spawnSync('npm',args,{encoding:'utf8'});
  assert.equal(run.status,0,run.stdout+'\n'+run.stderr);const converted=read(`${out}/${a.file}`);
  assert.deepEqual([converted.width,converted.height],a.grid,'pipeline native dimensions');assert.deepEqual(converted.rgba,p.rgba,'pipeline must copy full native RGBA unchanged');
  return{command:'npm '+args.join(' '),output:run.stdout.trim(),nativeDimensions:a.grid,fullRGBAEquality:true,expandedSHA256:sha(expanded),convertedSHA256:sha(`${out}/${a.file}`)};
}

function finish(key){
  const a=plan.find(a=>a.key===key);assert(a,`unknown small-prop ${key}`);
  if(fs.existsSync(`${CANONICAL}/art/incoming/${a.file}`)){console.log(`SKIPPED ${key}: canonical already exists`);return{skip:key};}
  const generationPath=[`${PRODUCER}/art/source/n50-g5-generation.json`,'art/source/n50-g5-generation.json'].find(p=>fs.existsSync(p)&&JSON.parse(fs.readFileSync(p)).some(g=>g.key===key));
  if(!generationPath){console.log(`MISSING ${key}: no guide record`);return{missing:key};}
  const generated=JSON.parse(fs.readFileSync(generationPath)),g=generated.find(g=>g.key===key);
  const source=fs.existsSync(g.guide)?g.guide:path.join(PRODUCER,g.guide);if(!fs.existsSync(source)){console.log(`MISSING ${key}: no guide PNG`);return{missing:key};}
  assert(CONFIG[key]&&PAL[key],`${key} requires source visual review and native material/anchor configuration`);
  const sourceSHA=sha(source);assert.equal(sourceSHA,g.sha256,'raw source hash must match X1 record');
  const clean=sourceBody(source,key),pal=PAL[key].map(c=>color(c).slice(0,3)),cfg=CONFIG[key],parts=cfg.wrap?finishFence(clean,a,pal):fitBody(clean,a,pal),body=parts.body,foot=cfg.overhead?null:parts.foot||floorFootprint(body,cfg),shadow=parts.shadow||makeShadow(body,foot,key),p=copy(shadow);paste(p,body);
  const info=inspect(p);assert(info.colourCount<=a.colorLimit);assert.deepEqual(info.alpha,[0,255]);assert(info.blackShadowPixels>0,'floor shadow required');
  const bb=bounds(body),sb=bounds(shadow),base=cfg.wrap==='TB'?a.grid[1]-1:a.grid[1]-2;
  assert.equal(bb[3],base);
  if(cfg.wrap==='LR')assert(bb[0]===0&&bb[2]===a.grid[0]-1&&bb[1]>0);
  else if(cfg.wrap==='TB')assert(bb[1]===0&&bb[0]>0&&bb[2]<a.grid[0]-1);
  else assert(bb[0]>0&&bb[1]>0&&bb[2]<a.grid[0]-1);
  assert(sb[0]>0&&sb[2]<a.grid[0]-1&&(cfg.wrap==='TB'||sb[1]>0&&sb[3]<a.grid[1]-1));
  let seamQA=null;
  if(cfg.wrap){const len=cfg.wrap==='LR'?p.height:p.width;for(let i=0;i<len;i++)assert.deepEqual(cfg.wrap==='LR'?p.get(0,i):p.get(i,0),cfg.wrap==='LR'?p.get(p.width-1,i):p.get(i,p.height-1));seamQA={axis:cfg.wrap,boundaryRGBAEqual:true,comparedPixelPairs:len,repeatCount:4,exception:parts.fit.tileEdgeException};}
  const nativePath=`${OUT}/${a.file}`;write(nativePath,p);write(`${SCRATCH}/masks/${key}-body.png`,body);write(`${SCRATCH}/masks/${key}-shadow.png`,shadow);write(`${SCRATCH}/zoom/${key}.png`,scale(p,4));
  const test=pipeline(a,p),[fx,fy,fw,fd]=foot||[0,0,0,0];
  return{...a,nativePath,plannedTarget:`art/incoming/${a.file}`,sha256:sha(nativePath),status:'native candidate',canonical:false,acceptance:'requires n34 importer + independent X4 QA; no owner approval or runtime integration claimed',
    anchors:{units:'nativeGridPixels',origin:[Math.floor(a.grid[0]/2),base],groundOrigin:cfg.overhead?null:[cfg.wrap==='TB'?Math.round(fx+(fw-1)/2):Math.floor(a.grid[0]/2),base],frontBaseRow:base,lanterns:cfg.lanterns||[],windowLights:[],blockingFootprint:cfg.overhead?null:{x:fx,y:fy,width:fw,depth:fd,bottom:fy+fd,...(cfg.blocking===false?{blocking:false,reason:'walkable floor decoration'}:{})},...(cfg.overhead?{attachmentPoints:[[bb[0]+1,bb[1]+1],[bb[2]-1,bb[1]+1]],overheadBounds:bb,anchorNote:'local placement origin at lowest lamp; overhead rope attaches to external scene supports. Floor projection is visual shadow only, not a collider.'}:{})},
    bodyBounds:bb,visibleShadowBounds:sb,nativePalette:info.palette,nativeColourCount:info.colourCount,nativeAlpha:info.alpha,blackShadowPixels:info.blackShadowPixels,bodyBlackPixels:0,
    rawGuide:{guide:g.guide,sha256:sourceSHA,sourceKind:g.sourceKind,sourceSize:clean.sourceSize,prompt:g.prompt,referenceRole:g.referenceRole,refs:g.refs,generationRecordSHA256:sha(generationPath)},
    processing:{...clean.cleanup,...parts.fit,floorSourceCleanup:cfg.floorRule,shadow:cfg.shadowMethod||'exact pureblack binary mask projected down-right from rear floor edge of measured base footprint; displacement fits real margins before rasterizing; occluded by opaque body, never in body',outline:'1 native pixel local dark hue, no black',dither:false,blur:false},
    pipelineQA:test,seamQA,visualQA:{status:cfg.overhead?'proposed overhead floor projection; parent/Head review pending':'inspected candidate; independent X4/n34 review pending',notes:cfg.visual,scaleProof:`${SCRATCH}/native-atlas.png`,noClippedBody:true,noClippedShadow:true,approvedConceptPixelsUsed:false}};
}

function atlas(assets){
  const p=new Raster(1400,1000,'#8b9960');paste(p,read('public/assets/prop_town_house_red.png'),20,30);
  const hero=read('art/style-test/n47/hero_warrior_default_idle_2f.png'),frame=new Raster(128,128);for(let y=0;y<128;y++)for(let x=0;x<128;x++)frame.put(x,y,hero.get(x,y));paste(p,frame,340,240);
  let x=490,base=348;for(const a of assets){if(x+a.grid[0]>1385){x=20;base+=170;}paste(p,read(a.nativePath),x,base-(a.grid[1]-2));x+=a.grid[0]+24;}
  write(`${SCRATCH}/native-atlas.png`,p);
}

const keys=process.argv.slice(2).filter(a=>!a.startsWith('--'));
assert(keys.length,'Pass visually inspected guide keys explicitly.');
const prior=fs.existsSync(MANIFEST)?JSON.parse(fs.readFileSync(MANIFEST)):null,assets=prior?.assets||[],missing=[],skipped=[];
for(const key of keys){const a=finish(key);if(a.missing)missing.push(key);else if(a.skip)skipped.push(key);else{const idx=assets.findIndex(x=>x.key===key);if(idx>=0)assets[idx]=a;else assets.push(a);console.log(`READY ${key}: ${a.grid.join('x')}, ${a.nativeColourCount}colours, RGBA roundtrip exact`);}}
assets.sort((a,b)=>plan.findIndex(p=>p.key===a.key)-plan.findIndex(p=>p.key===b.key));
fs.writeFileSync(MANIFEST,JSON.stringify({task:'N50',group:'small-props',expectedCount:21,status:'native candidates only; not canonical',assets,missingSourceKeys:plan.map(a=>a.key).filter(k=>!assets.some(a=>a.key===k)&&!skipped.includes(k)),skippedCanonicalKeys:[...new Set([...(prior?.skippedCanonicalKeys||[]),...skipped])],provenance:'Fresh X1 raster guides only, approved N48/N50 used as identity/material reference, no crop/trace/paste of concept pixels',canonicalOwner:'n34 D:/UPCLASS-CODEX',lastUpdated:new Date().toISOString()},null,2)+'\n');
atlas(assets);
