#!/usr/bin/env node
// N2: original image_gen terrain guide -> exact native pixel grid, aligned marker clearings.
// No external artwork or fonts. Run from repository root.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const codecSource=fs.readFileSync('tools/pixelate.mjs','utf8').replace(/main\(\); \/\/ last[^\n]*/,'export {readPng,writePng,quantize};');
const {readPng,writePng,quantize}=await import('data:text/javascript;base64,'+Buffer.from(codecSource).toString('base64'));
const guideFile='art/source/n2-world-map-guide.png',guide=readPng(guideFile);
const W=320,H=200;
const markers=[
 {id:'hub',point:[160,150],guideClearing:[165,158],color:[161,178,64]},
 {id:'slimeField',point:[105,128],guideClearing:[103,112],color:[157,180,62]},
 {id:'mushroomForest',point:[222,112],guideClearing:[224,108],color:[140,168,59]},
 {id:'graveyard',point:[68,72],guideClearing:[64,64],color:[157,145,147]},
 {id:'canyon',point:[172,52],guideClearing:[175,53],color:[189,146,80]},
 {id:'fort',point:[272,38],guideClearing:[274,38],color:[191,164,96]},
];
const native={width:W,height:H,rgba:new Uint8Array(W*H*4)};
const put=(p,x,y,c)=>{if(x>=0&&y>=0&&x<p.width&&y<p.height)p.rgba.set(c,(y*p.width+x)*4);};
const get=(p,x,y)=>p.rgba.slice((y*p.width+x)*4,(y*p.width+x)*4+4);
// Broad cell averages remove sub-pixel drawing noise before the single palette quantization.
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
 let r=0,g=0,b=0,n=0;
 const x0=Math.floor(x*guide.width/W),x1=Math.floor((x+1)*guide.width/W),y0=Math.floor(y*guide.height/H),y1=Math.floor((y+1)*guide.height/H);
 for(let sy=y0;sy<y1;sy++)for(let sx=x0;sx<x1;sx++){const i=(sy*guide.width+sx)*4;r+=guide.rgba[i];g+=guide.rgba[i+1];b+=guide.rgba[i+2];n++;}
 put(native,x,y,[Math.round(r/n),Math.round(g/n),Math.round(b/n),255]);
}
// Reposition each district gently to the fixed UI coordinate, preserving nearby landmarks.
const before=native.rgba.slice();
for(let y=8;y<H-8;y++)for(let x=8;x<W-8;x++){
 let strongest=0,dx=0,dy=0;
 for(const m of markers){const d=Math.hypot(x-m.point[0],y-m.point[1]),radius=m.id==='slimeField'?34:30;let weight=d<=12?1:d<radius?((radius-d)/(radius-12))**2:0;if(weight>strongest){strongest=weight;dx=(m.guideClearing[0]-m.point[0])*weight;dy=(m.guideClearing[1]-m.point[1])*weight;}}
 if(strongest){const sx=Math.max(0,Math.min(W-1,Math.round(x+dx))),sy=Math.max(0,Math.min(H-1,Math.round(y+dy)));put(native,x,y,before.slice((sy*W+sx)*4,(sy*W+sx)*4+4));}
}
// Sample the district's actual ground color so clearings belong to the painted terrain.
// r=10 stays completely quiet, while an irregular multi-tone outer apron avoids UI-like circles.
for(let index=0;index<markers.length;index++){
 const m=markers[index],[cx,cy]=m.point,bins=new Map();
 for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
  const c=get(native,cx+dx,cy+dy),key=c.slice(0,3).map(v=>v>>4).join(',');
  const b=bins.get(key)??{n:0,sum:[0,0,0]};b.n++;for(let k=0;k<3;k++)b.sum[k]+=c[k];bins.set(key,b);
 }
 const mode=[...bins.values()].sort((a,b)=>b.n-a.n)[0];m.color=mode.sum.map(v=>Math.round(v/mode.n));
 for(let y=cy-16;y<=cy+16;y++)for(let x=cx-16;x<=cx+16;x++){
  const dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
  const outer=13.2+1.6*Math.sin(a*3+index*.9)+1.1*Math.cos(a*5-index*.6);
  if(d<=10)put(native,x,y,[...m.color,255]);
  else if(d<outer){const old=get(native,x,y),mix=Math.max(.25,Math.min(.85,(outer-d)/(outer-10)));put(native,x,y,[...m.color.map((v,k)=>Math.round(v*mix+old[k]*(1-mix))),255]);}
 }
}
// A small enclosing village wall, with an open north-west gate and a river-side gate.
const line=(x0,y0,x1,y1,color)=>{let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,err=dx+dy;for(;;){put(native,x0,y0,color);if(x0===x1&&y0===y1)break;const e=2*err;if(e>=dy){err+=dy;x0+=sx;}if(e<=dx){err+=dx;y0+=sy;}}};
const wall=[[141,131],[154,126],[176,129],[190,142],[192,149],[192,158],[192,164],[181,178],[156,183],[138,175],[130,158],[132,143]];
for(let i=0;i<wall.length-1;i++){
 if(i===4)continue;
 const[a,b]=wall[i],[c,d]=wall[i+1];line(a,b+1,c,d+1,[87,75,61,255]);line(a,b,c,d,[211,193,138,255]);
}
for(const[x,y]of[[141,131],[190,142],[181,178],[138,175]]){for(let dy=0;dy<4;dy++)for(let dx=-1;dx<=1;dx++)put(native,x+dx,y+dy,[87,75,61,255]);for(let dx=-1;dx<=1;dx++)put(native,x+dx,y,[211,193,138,255]);}
// Rebuild the tiny compass inside the border so no generated ray is cropped by the rim.
for(let y=161;y<=193;y++)for(let x=281;x<=313;x++)put(native,x,y,[238,211,157,255]);
// Parchment has an exact calm 7px rim with a single dark outline, not a baked UI label.
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
 const d=Math.min(x,y,W-1-x,H-1-y);
 if(d===0)put(native,x,y,[80,52,37,255]);
 else if(d<=2)put(native,x,y,[196,158,103,255]);
 else if(d<=6)put(native,x,y,[238,211,157,255]);
}
const colors=quantize(native.rgba,32);
// Pixel-native sun compass, using only colors already in the quantized map palette.
const palette=[...new Map(Array.from({length:W*H},(_,i)=>[native.rgba.slice(i*4,i*4+3).join(','),native.rgba.slice(i*4,i*4+4)])).values()];
const nearest=rgb=>palette.reduce((best,c)=>!best||rgb.reduce((s,v,k)=>s+(v-c[k])**2,0)<rgb.reduce((s,v,k)=>s+(v-best[k])**2,0)?c:best,null);
const ink=nearest([65,42,29]),gold=nearest([218,169,64]),shade=nearest([160,115,45]),shine=nearest([251,225,161]);
const compassMask=new Uint8Array(W*H),cx=298,cy=177;
const tri=(px,py,a,b,c)=>{const cross=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);const p=[px+.5,py+.5],u=cross(a,b,p),v=cross(b,c,p),w=cross(c,a,p);return(u>=0&&v>=0&&w>=0)||(u<=0&&v<=0&&w<=0)};
for(let y=cy-11;y<=cy+11;y++)for(let x=cx-11;x<=cx+11;x++){
 let inside=(x-cx)**2+(y-cy)**2<=25;
 for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,dx=Math.cos(a),dy=Math.sin(a),tx=-dy,ty=dx;if(tri(x,y,[cx+dx*4+tx*2,cy+dy*4+ty*2],[cx+dx*10,cy+dy*10],[cx+dx*4-tx*2,cy+dy*4-ty*2]))inside=true;}
 if(inside)compassMask[y*W+x]=1;
}
for(let y=cy-12;y<=cy+12;y++)for(let x=cx-12;x<=cx+12;x++)if(compassMask[y*W+x]){
 for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])if(!compassMask[(y+dy)*W+x+dx])put(native,x+dx,y+dy,ink);
 put(native,x,y,x+y<cx+cy-2?shine:y>cy+2?shade:gold);
}
// All marker interiors remain a single palette color after quantization.
for(const m of markers){const[cx,cy]=m.point,center=get(native,cx,cy);for(let y=cy-10;y<=cy+10;y++)for(let x=cx-10;x<=cx+10;x++)if((x-cx)**2+(y-cy)**2<=100)assert.deepEqual(get(native,x,y),center,m.id+' marker clearing');}
const scale=(p,f)=>{const out={width:p.width*f,height:p.height*f,rgba:new Uint8Array(p.width*p.height*f*f*4)};for(let y=0;y<out.height;y++)for(let x=0;x<out.width;x++)put(out,x,y,get(p,Math.floor(x/f),Math.floor(y/f)));return out;};
fs.mkdirSync('art/incoming',{recursive:true});fs.mkdirSync('docs/art-previews',{recursive:true});
writePng('art/incoming/ui_worldmap.png',W*3,H*3,scale(native,3).rgba);
const preview={width:1000,height:448,rgba:new Uint8Array(1000*448*4)};
for(let y=0;y<preview.height;y++)for(let x=0;x<preview.width;x++)put(preview,x,y,[28,47,39,255]);
const marked={width:W,height:H,rgba:native.rgba.slice()};
for(const m of markers){const[x,y]=m.point;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx*dx+dy*dy<=1)put(marked,x+dx,y+dy,[224,61,58,255]);}
for(const[p,ox,oy]of[[marked,12,16],[scale(marked,2),348,16]])for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++)put(preview,ox+x,oy+y,get(p,x,y));
// Six small map-coordinate dots are annotation only; runtime image has no baked marker dots.
writePng('docs/art-previews/n2-world-map.png',preview.width,preview.height,preview.rgba);
const stats={date:'2026-12-05',method:'built-in image_gen original terrain guide; deterministic native-grid layout alignment and 32-color palette in code',assets:[{file:'ui_worldmap.png',grid:[W,H],scale:3,output:[W*3,H*3],colors}],markers:markers.map(m=>({id:m.id,point:m.point,clearRadius:10})),guide:{file:guideFile,sha256:crypto.createHash('sha256').update(fs.readFileSync(guideFile)).digest('hex')}};
fs.writeFileSync('docs/art-previews/n2-world-map.json',JSON.stringify(stats,null,2)+'\n');
console.log('N2: world map 320x200 -> x3; '+colors+' colors; 6 flat radius-10 marker clearings; preview x1/x2.');
