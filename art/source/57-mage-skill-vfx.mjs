// N52 original, code-drawn HD pixel VFX. Canonical pixels are binary-alpha;
// smooth scaling / additive blending below belong only to review composites.
// Run: node art/source/57-mage-skill-vfx.mjs --group=cast|frost-a|frost-b|fire|all
// --preview-only rebuilds review files from the current manifest without redrawing art.
// --gif generates only the optional 3s Max-domain animation; PNG assets stay unchanged.
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const codec=fs.readFileSync('tools/pixelate.mjs','utf8').replace(/main\(\); \/\/ last[^\n]*/,'export {readPng,writePng,quantize};');
const {readPng,writePng,quantize}=await import('data:text/javascript;base64,'+Buffer.from(codec).toString('base64'));
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const hex=h=>[...h.replace('#','').match(/../g).map(x=>parseInt(x,16)),255];
const ICE=['#142a5c','#1d4f8f','#2f86c8','#5cc8f0','#a8ecff','#e6fbff','#ffffff'];
const FIRE=['#5a1e1e','#b8301e','#f05a28','#ff9a2e','#ffd34d','#fff3b0','#ffffff'];
const LIGHT={frost:['#5cc8f0','#a8ecff','#e6fbff','#ffffff'],fire:['#ff9a2e','#ffd34d','#fff3b0','#ffffff'],arcane:['#b9a6ff','#e8ddff','#ffffff'],storm:['#ffd34d','#fff27a','#fffbd0','#ffffff']};
class Pixels{
 constructor(w,h,c){this.width=w;this.height=h;this.rgba=Buffer.alloc(w*h*4);if(c)this.rect(0,0,w,h,c);}
 put(x,y,c){x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<this.width&&y<this.height)this.rgba.set(typeof c==='string'?hex(c):c,(y*this.width+x)*4);}
 rect(x,y,w,h,c){for(let yy=Math.ceil(y);yy<y+h;yy++)for(let xx=Math.ceil(x);xx<x+w;xx++)this.put(xx,yy,c);}
 ellipse(cx,cy,rx,ry,c){for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1)this.put(x,y,c);}
 line(x0,y0,x1,y1,c,w=1){const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));for(let i=0;i<=Math.ceil(n);i++){const t=n?i/Math.ceil(n):0,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;if(w<=1)this.put(x,y,c);else this.ellipse(x,y,w/2,w/2,c);}}
 polygon(points,c){let minY=Math.min(...points.map(p=>p[1])),maxY=Math.max(...points.map(p=>p[1]));for(let y=Math.ceil(minY);y<=maxY;y++)for(let x=Math.floor(Math.min(...points.map(p=>p[0])));x<=Math.max(...points.map(p=>p[0]));x++){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const [a,b]=points[i],[u,v]=points[j];if((b>y)!==(v>y)&&x<(u-a)*(y-b)/(v-b)+a)inside=!inside;}if(inside)this.put(x,y,c);}}
 ring(cx,cy,r,c,w=1,ry=r,start=0,end=Math.PI*2){for(let y=Math.floor(cy-ry-w);y<=cy+ry+w;y++)for(let x=Math.floor(cx-r-w);x<=cx+r+w;x++){const dx=(x-cx)/r,dy=(y-cy)/ry,dist=Math.sqrt(dx*dx+dy*dy),a=(Math.atan2(dy,dx)+Math.PI*2)%(Math.PI*2);if(Math.abs(dist-1)<=w/(2*r)&&a>=start&&a<=end)this.put(x,y,c);}}
}
const crop=(p,x,y,w,h)=>{const d=new Pixels(w,h);for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const i=((y+yy)*p.width+x+xx)*4;d.put(xx,yy,p.rgba.subarray(i,i+4));}return d;};
function blit(d,s,dx,dy,k=1,mode='normal',opacity=1,ky=k){for(let y=0;y<Math.round(s.height*ky);y++)for(let x=0;x<Math.round(s.width*k);x++){const i=(Math.min(s.height-1,Math.floor(y/ky))*s.width+Math.min(s.width-1,Math.floor(x/k)))*4,a=s.rgba[i+3]/255*opacity,xx=Math.round(dx+x),yy=Math.round(dy+y);if(!a||xx<0||yy<0||xx>=d.width||yy>=d.height)continue;const j=(yy*d.width+xx)*4;if(mode==='add'){for(let c=0;c<3;c++)d.rgba[j+c]=Math.min(255,d.rgba[j+c]+s.rgba[i+c]*a);d.rgba[j+3]=255;}else if(opacity<1&&d.rgba[j+3]){for(let c=0;c<3;c++)d.rgba[j+c]=Math.round(d.rgba[j+c]*(1-a)+s.rgba[i+c]*a);d.rgba[j+3]=255;}else d.rgba.set(s.rgba.subarray(i,i+4),j);}}
function scaled(p,k){const d=new Pixels(p.width*k,p.height*k);blit(d,p,0,0,k);return d;}
function blitSmooth(d,s,dx,dy,k=1,mode='normal',opacity=1,ky=k){
 const w=Math.round(s.width*k),h=Math.round(s.height*ky),px0=Math.round(dx),py0=Math.round(dy),opaque=s.rgba.every((v,i)=>i%4!==3||v===255);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const xx=px0+x,yy=py0+y;if(xx<0||yy<0||xx>=d.width||yy>=d.height)continue;const u=(x+.5)/k-.5,v=(y+.5)/ky-.5,x0=Math.floor(u),y0=Math.floor(v),fx=u-x0,fy=v-y0;let a=0,r=0,g=0,b=0;
  for(let oy=0;oy<2;oy++)for(let ox=0;ox<2;ox++){let sx=x0+ox,sy=y0+oy;if(opaque){sx=Math.max(0,Math.min(s.width-1,sx));sy=Math.max(0,Math.min(s.height-1,sy));}else if(sx<0||sy<0||sx>=s.width||sy>=s.height)continue;const j=(sy*s.width+sx)*4,weight=(ox?fx:1-fx)*(oy?fy:1-fy)*s.rgba[j+3]/255;a+=weight;r+=s.rgba[j]*weight;g+=s.rgba[j+1]*weight;b+=s.rgba[j+2]*weight;}
  if(!a)continue;const j=(yy*d.width+xx)*4,vals=[r,g,b];for(let c=0;c<3;c++)d.rgba[j+c]=mode==='add'?Math.min(255,Math.round(d.rgba[j+c]+vals[c]*opacity)):Math.round(d.rgba[j+c]*(1-a*opacity)+vals[c]*opacity);d.rgba[j+3]=255;
 }
}
function diamond(p,cx,cy,rx,ry,c){p.polygon([[cx,cy-ry],[cx+rx,cy],[cx,cy+ry],[cx-rx,cy]],c);}
function sparkle(p,x,y,r,c){p.line(x-r,y,x+r,y,c);p.line(x,y-r,x,y+r,c);if(r>3)diamond(p,x,y,2,2,c);}
function spoke(p,cx,cy,r,a,c,w=1){p.line(cx,cy,cx+Math.cos(a)*r,cy+Math.sin(a)*r,c,w);}
function snowflake(p,cx,cy,r,c,w=1){for(let i=0;i<6;i++){const a=i*Math.PI/3,ex=cx+Math.cos(a)*r,ey=cy+Math.sin(a)*r;p.line(cx,cy,ex,ey,c,w);for(const t of [.52,.78])for(const side of [-1,1]){const bx=cx+Math.cos(a)*r*t,by=cy+Math.sin(a)*r*t;p.line(bx,by,bx+Math.cos(a+side*2.1)*r*.19,by+Math.sin(a+side*2.1)*r*.19,c,w);}}}
function star(p,cx,cy,r,n,c,inner=.42,rotation=-Math.PI/2){const pts=[];for(let i=0;i<n*2;i++){const rr=i%2?r*inner:r,a=rotation+i*Math.PI/n;pts.push([cx+Math.cos(a)*rr,cy+Math.sin(a)*rr]);}p.polygon(pts,c);}
function drawCastCircle(element){const p=new Pixels(128,128),r=LIGHT[element],cx=64,cy=64;p.ring(cx,cy,57,r[1],1.2);p.ring(cx,cy,39,r[0],1);for(let i=0;i<12;i++){const a=i*Math.PI/6;const x=cx+Math.cos(a)*47,y=cy+Math.sin(a)*47;if(i%2)diamond(p,x,y,2,3,r.at(-1));else{p.line(cx+Math.cos(a)*44,cy+Math.sin(a)*44,cx+Math.cos(a)*50,cy+Math.sin(a)*50,r[1]);p.ring(cx,cy,53,r[0],1,53,(a+.04)%(Math.PI*2),Math.min(Math.PI*2,a+.25));}}
 if(element==='frost'){snowflake(p,cx,cy,24,r[1]);diamond(p,cx,cy,6,8,r.at(-1));}
 if(element==='fire'){for(let i=0;i<3;i++){const x=49+i*15;p.polygon([[x-6,77],[x-7,65],[x,52-i%2*7],[x-1,64],[x+7,68],[x+6,77]],r[0]);p.polygon([[x-3,76],[x,62],[x+4,73],[x+2,78]],r[2]);}}
 if(element==='arcane'){star(p,cx,cy,25,8,r[0],.22);star(p,cx,cy,14,4,r[2],.25);for(let i=0;i<4;i++)diamond(p,cx+Math.cos(i*Math.PI/2)*28,cy+Math.sin(i*Math.PI/2)*28,2,2,r[1]);}
 if(element==='storm'){p.polygon([[68,39],[48,66],[61,65],[55,87],[80,57],[66,58]],r[1]);p.line(68,42,56,62,r[3]);for(let i=0;i<4;i++)sparkle(p,46+i%2*35,46+Math.floor(i/2)*35,3,r[2]);}
 return p;}
function drawOrb(element,fi){const p=new Pixels(64,64),r=LIGHT[element],cx=32,cy=32;const phase=['drifting sparks','converging streams','broken orbit and seed','condensed elemental core','peak gathering aura','release flash'][fi];
 const angles=[-.8,.5,1.8,2.8,4.0,5.0];
 if(fi<3){for(let i=0;i<6;i++){const a=angles[i]+fi*.22,rr=[25,21,17][fi],x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr;if(fi===0)diamond(p,x,y,i%2?1:2,i%2?2:1,r[1]);else{p.line(x+Math.cos(a+.5)*7,y+Math.sin(a+.5)*7,x,y,r[0]);diamond(p,x,y,2,2,r[2]);}}}
 if(fi===1){sparkle(p,cx,cy,4,r[1]);}
 if(fi===2){p.ring(cx,cy,11,r[1],1,10,.25,2.7);p.ring(cx,cy,14,r[0],1,14,3.4,5.8);diamond(p,cx,cy,6,8,r[2]);diamond(p,cx-1,cy-2,2,3,r.at(-1));}
 if(fi===3){if(element==='frost'){star(p,cx,cy,13,6,r[0],.58);diamond(p,cx,cy,8,10,r[1]);diamond(p,cx-2,cy-3,4,5,r[3]);snowflake(p,cx,cy,18,r[1]);}else{p.polygon([[20,42],[18,31],[26,17],[25,28],[33,14],[35,28],[43,23],[45,37],[38,45],[27,46]],r[0]);p.polygon([[25,40],[27,28],[32,23],[37,34],[35,42]],r[2]);p.ellipse(31,36,3,5,r[3]);}for(let i=0;i<4;i++){const a=i*Math.PI/2+.3;diamond(p,cx+Math.cos(a)*23,cy+Math.sin(a)*23,2,3,r[1]);}}
 if(fi===4){if(element==='frost'){star(p,cx,cy,21,6,r[0],.28);p.ring(cx,cy,25,r[1],1,25,.2,1.7);p.ring(cx,cy,24,r[1],1,24,3.3,5.7);diamond(p,cx,cy,11,15,r[2]);diamond(p,cx-2,cy-3,6,8,r[3]);}else{for(let i=0;i<5;i++){const a=i*Math.PI*2/5-1.4,x=cx+Math.cos(a)*13,y=cy+Math.sin(a)*13;p.polygon([[cx,cy],[x+Math.cos(a+1.2)*7,y+Math.sin(a+1.2)*7],[cx+Math.cos(a+.3)*26,cy+Math.sin(a+.3)*26],[x+Math.cos(a-1.2)*6,y+Math.sin(a-1.2)*6]],r[0]);}p.ellipse(cx,cy,12,14,r[1]);p.ellipse(cx-2,cy-3,8,10,r[2]);p.ellipse(cx-3,cy-4,4,6,r[3]);}}
 if(fi===5){star(p,cx,cy,28,8,r[1],.17);star(p,cx,cy,19,4,r[2],.3,.35);diamond(p,cx,cy,9,12,r[3]);for(let i=0;i<6;i++){const a=i*Math.PI/3+.2;diamond(p,cx+Math.cos(a)*26,cy+Math.sin(a)*26,1,2,r[2]);}}
 return {p,phase};}
const manifestPath='docs/art-previews/n52-mage-vfx.json';
let manifest=fs.existsSync(manifestPath)?JSON.parse(fs.readFileSync(manifestPath,'utf8')):{task:'N52',status:'pilot for owner review',source:'art/source/57-mage-skill-vfx.mjs',method:'original code-drawn pixel shapes; no external image sources',targetFileCount:28,numberingNote:'Prompt has26 numbered entries plus unnumbered frost_hit and frost_ground =28files.',assets:[]};
function save(file,frames,{grid,scale=1,kind,element,group,phases,peakFrame=0,notes=''}={}){const sheet=frames.length>1;const p=sheet?new Pixels(frames[0].width*frames.length,frames[0].height):scaled(frames[0],scale);if(sheet)frames.forEach((f,i)=>blit(p,f,i*f.width,0));const path='art/incoming/'+file;writePng(path,p.width,p.height,p.rgba);const colors=new Set(),meta=[];for(let i=0;i<p.rgba.length;i+=4){assert(p.rgba[i+3]===0||p.rgba[i+3]===255);if(p.rgba[i+3])colors.add('#'+p.rgba.subarray(i,i+3).toString('hex'));}assert(colors.size<=32);for(const [index,f]of frames.entries()){let count=0,b=[f.width,f.height,-1,-1];for(let y=0;y<f.height;y++)for(let x=0;x<f.width;x++)if(f.rgba[(y*f.width+x)*4+3]){count++;b=[Math.min(b[0],x),Math.min(b[1],y),Math.max(b[2],x),Math.max(b[3],y)];}meta.push({index,phase:phases?.[index]||'static',opaquePixels:count,bounds:b,rgbaSha256:crypto.createHash('sha256').update(f.rgba).digest('hex')});}const a={file,path,kind,element,group,grid:sheet?[p.width,p.height]:grid||[frames[0].width,frames[0].height],scale:sheet?1:scale,cell:sheet?frames[0].width:null,frameCount:frames.length,frames:meta,peakFrame,colors:colors.size,palette:[...colors],size:[p.width,p.height],sha256:sha(path),notes};manifest.assets=manifest.assets.filter(x=>x.file!==file);manifest.assets.push(a);console.log('N52 '+file+' '+p.width+'x'+p.height+' '+colors.size+'colors '+kind);}
const arg=process.argv.find(x=>x.startsWith('--group='))?.slice(8)||'all';
if(!process.argv.includes('--preview-only')&&!process.argv.includes('--gif')&&(arg==='cast'||arg==='all')){
 for(const e of ['frost','fire','arcane','storm'])save('fx_cast_circle_'+e+'.png',[drawCastCircle(e)],{grid:[128,128],scale:4,kind:'light',element:e,group:'cast',notes:'Thin ring, abstract marks, element-specific centre motif; additive at runtime.'});
 for(const e of ['frost','fire']){const frames=Array.from({length:6},(_,i)=>drawOrb(e,i));save('fx_cast_orb_'+e+'_6f.png',frames.map(x=>x.p),{kind:'light',element:e,group:'cast',phases:frames.map(x=>x.phase),peakFrame:5,notes:'Convergence streams, elemental condensation, release star are separately drawn poses, not scaled copies.'});}
}
function radialLine(p,cx,cy,r0,r1,a,c,w=1){p.line(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0,cx+Math.cos(a)*r1,cy+Math.sin(a)*r1,c,w);}
function radialDiamond(p,cx,cy,r,a,len,width,c){const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r,ux=Math.cos(a),uy=Math.sin(a),vx=-uy,vy=ux;p.polygon([[x+ux*len,y+uy*len],[x+vx*width,y+vy*width],[x-ux*len,y-uy*len],[x-vx*width,y-vy*width]],c);}
function drawFrostRune(level,inner=false){const n=inner?256:384,p=new Pixels(n,n),c=n/2,r=inner?112:174,blue='#5cc8f0',pale='#a8ecff',white='#e6fbff',gold='#ffd34d';
 if(level===1){p.ring(c,c,r,pale,1.5);p.ring(c,c,r-5,blue,1);for(let i=0;i<24;i++){const a=i*Math.PI/12;radialLine(p,c,c,r-12,i%2?r-8:r-4,a,i%2?blue:white,i%2?1:2);}for(let i=0;i<6;i++)radialDiamond(p,c,c,r-20,i*Math.PI/3,4,2,white);return p;}
 if(level===3&&!inner){p.ring(c,c,r,pale,2);p.ring(c,c,r-13,blue,1);for(let i=0;i<6;i++){const a=i*Math.PI/3;radialLine(p,c,c,83,r-16,a,pale,2);for(const rr of [110,132,151])for(const s of [-1,1]){const x=c+Math.cos(a)*rr,y=c+Math.sin(a)*rr;p.line(x,y,x+Math.cos(a+s*2.2)*17,y+Math.sin(a+s*2.2)*17,white);}radialDiamond(p,c,c,r-4,a,11,4,white);}for(let i=0;i<36;i++)radialLine(p,c,c,r-7,r-3,i*Math.PI/18,white);return p;}
 if(level===3&&inner){p.ring(c,c,r,white,1.5);p.ring(c,c,r-10,blue,1);for(let i=0;i<12;i++){const a=i*Math.PI/6;radialDiamond(p,c,c,r-20,a,4,2,pale);if(i%2===0){radialLine(p,c,c,48,r-32,a,blue);radialDiamond(p,c,c,60,a,5,3,white);}}return p;}
 if(!inner){p.ring(c,c,r+3,white,2);p.ring(c,c,r-9,blue,1);p.ring(c,c,r-28,pale,1.5);for(let i=0;i<6;i++){const a=i*Math.PI/3;radialLine(p,c,c,72,r-35,a,white,2);for(const rr of [96,120,140])for(const s of [-1,1]){const x=c+Math.cos(a)*rr,y=c+Math.sin(a)*rr;p.line(x,y,x+Math.cos(a+s*2.18)*18,y+Math.sin(a+s*2.18)*18,pale,2);}radialDiamond(p,c,c,r+4,a,12,5,white);radialDiamond(p,c,c,r+6,a,6,2,'#ffffff');}
  for(let i=0;i<36;i++){const a=i*Math.PI/18;radialDiamond(p,c,c,r-18,a,3,i%3?1:2,i%3?white:gold);if(i%3===1)radialLine(p,c,c,r-35,r-31,a,white);}
  for(let i=0;i<12;i++){const a=i*Math.PI/6+.26;radialDiamond(p,c,c,r-42,a,4,2,white);if(i%2===0)radialDiamond(p,c,c,r+4,a,3,2,gold);}
 }else{p.ring(c,c,r,white,2);p.ring(c,c,r-12,blue,1);p.ring(c,c,64,pale,1);for(let i=0;i<6;i++){const a=i*Math.PI/3;radialLine(p,c,c,40,81,a,white);for(const s of [-1,1]){const x=c+Math.cos(a)*68,y=c+Math.sin(a)*68;p.line(x,y,x+Math.cos(a+s*2.2)*12,y+Math.sin(a+s*2.2)*12,pale);}radialDiamond(p,c,c,89,a,10,4,pale);radialDiamond(p,c,c,106,a+Math.PI/6,5,2,gold);}for(let i=0;i<24;i++)radialLine(p,c,c,r-6,r-3,i*Math.PI/12,white);}
 return p;}
function crystal(p,cx,base,w,h,{whiteLine=false,goldTip=false}={}){const shape=new Pixels(p.width,p.height),tip=base-h,points=[[cx,tip],[cx+w*.48,tip+h*.25],[cx+w*.35,base],[cx-w*.31,base],[cx-w*.5,tip+h*.3]];shape.polygon(points,ICE[3]);const inside=(x,y)=>x>=0&&y>=0&&x<shape.width&&y<shape.height&&shape.rgba[(y*shape.width+x)*4+3]>0;
 for(let y=Math.max(0,Math.floor(tip));y<=Math.min(p.height-1,base);y++)for(let x=Math.max(0,Math.floor(cx-w/2));x<=Math.min(p.width-1,cx+w/2);x++)if(inside(x,y)){const edge=!inside(x-1,y)||!inside(x+1,y)||!inside(x,y-1)||!inside(x,y+1);let col=edge?ICE[0]:x<cx-w*.17?ICE[4]:x<cx+w*.06?ICE[3]:ICE[2];if(!edge&&x<cx&&y<tip+h*.4)col=ICE[4];if(!edge&&Math.abs(x-(cx-w*.05))<Math.max(1,w*.07)&&y<base-2)col=ICE[6];p.put(x,y,col);}
 if(whiteLine)p.line(cx,tip+6,cx-1,base-6,ICE[6]);if(goldTip){p.line(cx-3,tip+2,cx+3,tip+2,'#fff3b0');p.line(cx,tip-1,cx,tip+7,'#ffd34d');p.put(cx,tip+2,'#ffffff');}}
function drawCrystal(size){let p;if(size==='small'){p=new Pixels(32,48);crystal(p,8,43,12,22);crystal(p,24,45,12,18);crystal(p,17,46,16,41);}if(size==='mid'){p=new Pixels(48,72);crystal(p,10,66,14,34);crystal(p,37,69,15,39);crystal(p,27,70,19,64);crystal(p,19,70,12,28);}if(size==='max'){p=new Pixels(64,128);crystal(p,16,123,15,33);crystal(p,48,125,16,42);crystal(p,33,126,31,119,{whiteLine:true,goldTip:true});}return p;}
if(!process.argv.includes('--preview-only')&&!process.argv.includes('--gif')&&(arg==='frost-a'||arg==='all')){
 save('fx_frost_rune_lv1.png',[drawFrostRune(1)],{grid:[384,384],scale:2,kind:'light',element:'frost',group:'frost-a',notes:'Single thin ring with small alternating ticks; empty centre.'});
 for(const lv of [3,'max'])for(const inner of [false,true])save('fx_frost_rune_'+(lv===3?'lv3':'max')+(inner?'_inner':'')+'.png',[drawFrostRune(lv,inner)],{grid:inner?[256,256]:[384,384],scale:inner?3:2,kind:'light',element:'frost',group:'frost-a',notes:inner?'Separate inner texture for counterrotation.':'Six-fold snowflake boughs; max adds crystal points, layered abstract marks and limited gold.'});
 for(const size of ['small','mid','max']){const name=size==='max'?'fx_frost_spire_max.png':'fx_frost_crystal_'+size+'.png',p=drawCrystal(size);save(name,[p],{grid:[p.width,p.height],scale:size==='small'?8:size==='mid'?6:4,kind:'solid',element:'frost',group:'frost-a',notes:'Standing faceted cluster, elemental1px outline; ground anchor at actual lowest opaque native row. Max gold-white tip glint.'});}
}

function borderPolygon(p,points,fill,edge=ICE[0]){const m=new Pixels(p.width,p.height);m.polygon(points,fill);const inside=(x,y)=>x>=0&&y>=0&&x<m.width&&y<m.height&&m.rgba[(y*m.width+x)*4+3];for(let y=0;y<m.height;y++)for(let x=0;x<m.width;x++)if(inside(x,y))p.put(x,y,!inside(x-1,y)||!inside(x+1,y)||!inside(x,y-1)||!inside(x,y+1)?edge:fill);return m;}
function iceShard(p,x,y,len,w,a=0){const ux=Math.cos(a),uy=Math.sin(a),vx=-uy,vy=ux,points=[[x+ux*len/2,y+uy*len/2],[x+vx*w/2,y+vy*w/2],[x-ux*len/2,y-uy*len/2],[x-vx*w/2,y-vy*w/2]];const mask=borderPolygon(p,points,ICE[3]);for(let yy=0;yy<p.height;yy++)for(let xx=0;xx<p.width;xx++)if(mask.rgba[(yy*p.width+xx)*4+3]&&Math.abs((xx-x)*vx+(yy-y)*vy)<1&&Math.abs((xx-x)*ux+(yy-y)*uy)<len*.3)p.put(xx,yy,ICE[6]);}
function drawGem(fi){const p=new Pixels(48,48),shapes=[[[24,9],[35,17],[37,27],[24,38],[11,27],[13,17]],[[21,10],[31,16],[34,27],[26,38],[15,30],[13,19]],[[24,10],[30,18],[30,31],[24,38],[18,29],[18,17]],[[27,10],[35,19],[33,30],[22,38],[14,27],[17,16]],[[24,9],[37,19],[35,29],[24,38],[11,29],[12,17]],[[23,10],[33,17],[34,29],[25,38],[15,28],[14,18]]],pts=shapes[fi],mask=borderPolygon(p,pts,ICE[3]),center=[24+(fi%3-1)*2,23+(fi%2)],colors=[ICE[4],ICE[3],ICE[2],ICE[3],ICE[4],ICE[6]];
 for(let i=0;i<6;i++){const tri=new Pixels(48,48);tri.polygon([pts[i],pts[(i+1)%6],center],colors[(i+fi)%6]);for(let y=0;y<48;y++)for(let x=0;x<48;x++){const j=(y*48+x)*4;if(tri.rgba[j+3]&&mask.rgba[j+3]&&x>0&&y>0&&mask.rgba[j-4+3]&&mask.rgba[j+4+3]&&mask.rgba[j-48*4+3]&&mask.rgba[j+48*4+3])p.put(x,y,tri.rgba.subarray(j,j+4));}}
 const glints=[[17,18],[23,14],[27,20],[29,27],[23,31],[17,25]],g=glints[fi];sparkle(p,g[0],g[1],2,ICE[6]);return p;}
function drawFlake(which){const p=new Pixels(24,24);if(which==='a'){snowflake(p,12,12,10,'#a8ecff');sparkle(p,12,12,2,'#ffffff');}if(which==='b'){star(p,12,12,11,8,'#a8ecff',.28);star(p,12,12,6,4,'#e6fbff',.24);p.put(12,12,'#ffffff');}if(which==='c'){sparkle(p,12,12,8,'#e6fbff');for(const [x,y]of [[8,8],[16,8],[8,16],[16,16]])p.put(x,y,'#a8ecff');diamond(p,12,12,2,3,'#ffffff');}return p;}
function drawSpikes(fi){const p=new Pixels(128,128),base=64;if(fi<4){p.ring(64,64,25+fi*4,ICE[2],1,8+fi*2);const heights=[[6,11,5],[24,39,20],[42,57,36],[41,56,37]][fi],widths=fi<2?[10+fi*4,13+fi*4,9+fi*4]:[21,26,20];for(let i=0;i<3;i++)crystal(p,[41,65,89][i]+(fi===3&&i===0?1:0),base+(i%2)*2,widths[i],heights[i]);if(fi===1){iceShard(p,25,55,10,5,-.7);iceShard(p,102,52,9,4,-2.5);}if(fi===2){sparkle(p,64,12,4,'#ffffff');for(const [x,y]of [[28,45],[105,39],[53,75]])diamond(p,x,y,2,3,ICE[4]);}if(fi===3){p.line(63,18,67,33,ICE[6]);p.line(67,33,61,45,ICE[6]);p.line(44,42,39,50,ICE[4]);iceShard(p,22,48,9,5,-.5);iceShard(p,110,51,10,5,-2.6);}}
 else{p.ring(64,64,fi===4?35:44,ICE[2],1,fi===4?13:16,.3,2.7);p.ring(64,64,fi===4?35:44,ICE[3],1,fi===4?13:16,3.6,5.9);if(fi===4){crystal(p,44,65,16,13);crystal(p,65,66,18,21);crystal(p,86,64,15,10);}const shards=fi===4?[[31,29,16,7,-1.9],[57,12,17,8,-1.4],[89,21,18,8,-.8],[106,46,14,7,-.2],[72,78,12,6,.8],[37,82,12,6,2.2],[96,94,10,5,1.0]]:[[15,25,10,5,-2],[46,12,10,4,-1.4],[105,18,12,5,-.7],[115,55,9,4,.1],[85,99,8,4,1.1],[32,105,8,4,2],[16,77,9,4,2.6]];for(const s of shards)iceShard(p,...s);if(fi===5)for(const [x,y]of [[27,43],[91,66],[55,91]])sparkle(p,x,y,2,ICE[4]);}return p;}
function drawFreeze(fi){const p=new Pixels(96,96),outer=[[48,10],[79,24],[85,65],[71,83],[25,83],[10,65],[17,25]],inner=[[48,17],[73,29],[79,63],[67,77],[29,77],[16,62],[23,29]];
 if(fi===0){p.ring(48,68,29,ICE[0],3,12);p.ring(48,68,26,ICE[4],2,10);p.line(19,63,22,40,ICE[0],3);p.line(20,63,23,40,ICE[4],1);p.line(76,64,73,35,ICE[0],3);p.line(75,64,72,35,ICE[4],1);crystal(p,25,77,9,15);crystal(p,68,77,10,20);iceShard(p,40,20,9,4,-1.1);iceShard(p,59,15,8,4,-1.7);}
 if(fi===1||fi===2){borderPolygon(p,outer,ICE[4]);p.polygon(inner,[0,0,0,0]);p.line(23,30,18,59,ICE[6]);p.line(73,31,78,59,ICE[3]);p.line(29,77,67,77,ICE[3]);p.line(29,79,66,79,ICE[2]);for(const [x,y]of [[24,27],[34,21],[45,17],[56,20],[67,25]]){p.ellipse(x,y,5,2,ICE[6]);p.line(x-2,y+2,x-2,y+5,ICE[4]);}p.line(31,38,27,56,ICE[4]);p.line(65,43,68,60,ICE[4]);
  if(fi===2){p.line(49,19,43,34,ICE[0]);p.line(43,34,53,44,ICE[0]);p.line(53,44,44,61,ICE[0]);p.line(44,61,48,77,ICE[0]);p.line(53,44,68,40,ICE[2]);p.line(43,34,32,31,ICE[2]);p.polygon([[73,25],[81,29],[78,42],[72,36]],[0,0,0,0]);iceShard(p,86,25,10,5,-.7);iceShard(p,10,46,8,4,2.8);}}
 if(fi===3){for(const s of [[48,9,14,7,-1.5],[75,18,13,6,-.8],[88,43,13,7,-.1],[80,74,12,6,.7],[56,86,10,6,1.4],[26,82,14,7,2.1],[10,57,12,6,2.8],[16,26,14,7,-2.4],[33,15,9,5,-1.8]])iceShard(p,...s);p.line(29,80,42,80,ICE[3]);p.line(55,81,65,81,ICE[3]);}return p;}
function drawFrostHit(fi){const p=new Pixels(64,64),c=32;if(fi===0){diamond(p,c,c,5,9,ICE[0]);diamond(p,c,c,3,7,ICE[6]);p.line(22,32,42,32,ICE[3]);}if(fi===1){star(p,c,c,17,6,ICE[0],.24);star(p,c,c,14,6,ICE[4],.25);diamond(p,c,c,5,7,ICE[6]);}if(fi===2){for(let i=0;i<7;i++){const a=i*Math.PI*2/7-.4;iceShard(p,c+Math.cos(a)*17,c+Math.sin(a)*17,13,6,a);}diamond(p,c,c,5,5,ICE[6]);}if(fi>=3){const r=[0,0,0,23,27,28][fi];for(let i=0;i<(fi===5?4:7);i++){const a=i*Math.PI*2/(fi===5?4:7)+fi*.12;iceShard(p,c+Math.cos(a)*r,c+Math.sin(a)*r,fi===3?10:fi===4?7:4,fi===3?5:3,a);}if(fi===3)p.ring(c,c,12,ICE[3],1,9,.2,2.6);if(fi===4)for(const [x,y]of [[22,19],[40,41]])sparkle(p,x,y,2,ICE[4]);}return p;}
function drawFrostGround(){const p=new Pixels(128,128),mask=new Pixels(128,128);for(let y=16;y<114;y++)for(let x=8;x<121;x++){const nx=(x-64)/54,ny=(y-65)/39,r=Math.hypot(nx,ny),a=Math.atan2(ny,nx),outer=.87+.08*Math.sin(a*5)+.055*Math.sin(a*9+1),inner=outer-.13-.04*Math.cos(a*7);if(r<outer&&r>inner)mask.put(x,y,ICE[3]);}
 const inside=(x,y)=>x>=0&&y>=0&&x<128&&y<128&&mask.rgba[(y*128+x)*4+3];for(let y=0;y<128;y++)for(let x=0;x<128;x++)if(inside(x,y)){const edge=!inside(x-1,y)||!inside(x+1,y)||!inside(x,y-1)||!inside(x,y+1);p.put(x,y,edge?ICE[0]:y<61?ICE[4]:ICE[3]);if(!edge&&((x+2*y)%17<3))p.put(x,y,ICE[6]);}
 for(const [x,y,w,h]of [[39,49,13,7],[72,75,17,8],[57,82,12,6]]){const pts=[[x-w/2,y-2],[x-3,y-h/2],[x+3,y-h/2+2],[x+w/2,y],[x+4,y+h/2],[x-5,y+h/2-1]];borderPolygon(p,pts,ICE[4]);p.line(x-3,y-1,x+3,y-2,ICE[6]);}
 for(let i=0;i<5;i++){const a=i*Math.PI*2/5+.2,x=64+Math.cos(a)*32,y=65+Math.sin(a)*24;p.line(64,65,x,y,ICE[2]);p.line(x,y,x+Math.cos(a+.8)*12,y+Math.sin(a+.8)*9,ICE[4]);}
 for(const s of [[26,37,8,4,-.4],[103,55,7,4,.3],[79,98,8,5,1.1]])iceShard(p,...s);return p;}

if(!process.argv.includes('--preview-only')&&!process.argv.includes('--gif')&&(arg==='frost-b'||arg==='all')){
 save('fx_frost_gem_6f.png',Array.from({length:6},(_,i)=>drawGem(i)),{kind:'solid',element:'frost',group:'frost-b',phases:['broad front facets','left facet turns forward','narrow side face','right facet emerging','broad back facets','return angled face'],peakFrame:4,notes:'Six separately tessellated spinning profiles; moving white glint; not a resized diamond.'});
 for(const s of ['a','b','c'])save('fx_frost_flake_'+s+'.png',[drawFlake(s)],{grid:[24,24],scale:16,kind:'light',element:'frost',group:'frost-b',notes:'Distinct six-spoke / eight-point star / four-ray sparkle.'});
 save('fx_frost_spikes_6f.png',Array.from({length:6},(_,i)=>drawSpikes(i)),{kind:'solid',element:'frost',group:'frost-b',phases:['crack and tips','uneven rising columns','full three-spike burst','held facets fracture','stumps and detached shards','outward fragments fade'],peakFrame:2,notes:'Ground anchor64,64. Separately drawn emergence, fracture and fragment poses.'});
 save('fx_frost_freeze_4f.png',Array.from({length:4},(_,i)=>drawFreeze(i)),{kind:'solid',element:'frost',group:'frost-b',phases:['corner ice forming','hollow frozen casing','zigzag cracks and missing corner','block gone outward shards'],peakFrame:1,notes:'Transparent central opening, bright outer facets; monster foot anchor48,83. Runtime may add translucency.'});
 save('fx_frost_hit_6f.png',Array.from({length:6},(_,i)=>drawFrostHit(i)),{kind:'solid',element:'frost',group:'frost-b',phases:['contact glint','angular flash','detached shard burst','expanding shards','small fragments','last four chips'],peakFrame:2});
 save('fx_frost_ground.png',[drawFrostGround()],{grid:[128,128],scale:4,kind:'solid',element:'frost',group:'frost-b',notes:'Ground anchor64,64; ragged rime plates and six branching cracks, transparent gaps.'});
}

const SMOKE=['#2c2533','#4a3f4f','#6b5a66'];
function fillMasked(p,mask,shape,c){const t=new Pixels(p.width,p.height);t.polygon(shape,c);for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){const i=(y*p.width+x)*4;if(t.rgba[i+3]&&mask.rgba[i+3]&&mask.rgba[i-4+3]&&mask.rgba[i+4+3]&&mask.rgba[i-p.width*4+3]&&mask.rgba[i+p.width*4+3])p.put(x,y,t.rgba.subarray(i,i+4));}}
function drawFireball(fi,max=false){const p=new Pixels(max?128:96,max?128:96);if(!max){const shapes=[[[89,47],[84,31],[70,25],[52,31],[43,25],[31,30],[16,20],[23,37],[7,43],[25,49],[14,66],[35,62],[42,74],[52,66],[70,72],[84,62]],[[89,49],[84,32],[70,26],[54,31],[37,20],[39,33],[20,29],[8,20],[18,40],[5,48],[29,52],[19,72],[38,64],[51,73],[69,72],[84,62]],[[90,48],[83,30],[70,24],[55,30],[39,27],[21,14],[26,34],[9,32],[20,47],[5,58],[26,59],[21,76],[42,63],[54,69],[70,72],[84,62]],[[89,46],[84,30],[70,25],[53,31],[41,18],[38,35],[15,25],[23,42],[5,48],[27,53],[14,67],[37,61],[45,74],[56,67],[71,71],[85,60]]],mask=borderPolygon(p,shapes[fi],FIRE[2],FIRE[0]);
 fillMasked(p,mask,[[18,43+fi%2*4],[42,40],[35,31],[57,36],[68,29],[82,38],[84,52],[75,65],[60,64],[41,56],[29,61],[36,49]],FIRE[3]);
 fillMasked(p,mask,[[31,46],[53,42],[63,33],[75,35],[82,45],[79,58],[68,64],[56,58],[46,57],[51,49]],FIRE[4]);
 p.ellipse(69,48,10,13,FIRE[5]);p.ellipse(71,46,6,9,FIRE[6]);p.line(47,47+fi%2,61,46,FIRE[5],2);
 }else{const wave=[0,4,-3,2][fi],shape=[[5,61+wave],[35,53],[26,35+wave],[51,40],[43,9+wave],[67,29],[83,35],[101,39],[115,61],[111,81],[96,93],[74,92],[48,117-wave],[53,94],[28,103-wave],[43,82],[21,83],[34,72]],mask=borderPolygon(p,shape,FIRE[2],FIRE[0]);
 fillMasked(p,mask,[[15,63],[51,57],[42,42],[64,45],[53,23+wave],[77,42],[92,40],[108,56],[107,75],[93,87],[73,83],[57,104-wave],[62,81],[42,91],[52,72]],FIRE[3]);
 fillMasked(p,mask,[[33,63],[67,53],[62,39],[81,48],[95,46],[105,61],[101,78],[83,84],[69,77],[61,93],[65,72]],FIRE[4]);
 p.ellipse(88,64,17,20,FIRE[5]);p.ellipse(91,62,11,14,FIRE[6]);p.line(53,64-wave*.2,79,63,FIRE[5],3);p.line(69,43,59,29+wave,FIRE[5],2);p.line(70,83,59,101-wave,FIRE[5],2);
 }
 return p;}
function smokePuff(p,x,y,r,seed=0){const pts=[];for(let i=0;i<14;i++){const a=i*Math.PI/7,rr=r*(i%2?.87:1)+(i%3-1)*2;pts.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr*.82]);}borderPolygon(p,pts,SMOKE[1],SMOKE[0]);const hi=new Pixels(p.width,p.height);hi.polygon([[x-r*.65,y],[x-r*.55,y-r*.4],[x,y-r*.62],[x+r*.4,y-r*.3],[x+r*.15,y-r*.03],[x-r*.2,y+r*.12]],SMOKE[2]);for(let yy=0;yy<p.height;yy++)for(let xx=0;xx<p.width;xx++){const i=(yy*p.width+xx)*4;if(hi.rgba[i+3]&&p.rgba[i+3]&&p.rgba[i]!==44)p.put(xx,yy,SMOKE[2]);}}
function ember(p,x,y,r=2,a=0){const mask=borderPolygon(p,[[x-r,y],[x,y-r*1.7],[x+r,y],[x,y+r]],FIRE[3],FIRE[0]);if(r>2)p.line(x,y-r+1,x,y,FIRE[5]);}
function fireBloom(p,cx,base,w,h,phase=0,white=true){const pts=[[cx-w*.5,base-h*.14],[cx-w*.46,base-h*.46],[cx-w*.35,base-h*.66],[cx-w*.32,base-h*.42],[cx-w*.16,base-h*.88],[cx-w*.06,base-h*.64],[cx+w*.02,base-h],[cx+w*.14,base-h*.63],[cx+w*.28,base-h*.84],[cx+w*.31,base-h*.47],[cx+w*.44,base-h*.6],[cx+w*.5,base-h*.24],[cx+w*.38,base],[cx+w*.08,base+h*.06],[cx-w*.24,base+h*.02]],mask=borderPolygon(p,pts,FIRE[2],FIRE[0]);
 fillMasked(p,mask,[[cx-w*.38,base-h*.12],[cx-w*.27,base-h*.51],[cx-w*.17,base-h*.37],[cx-w*.05,base-h*.72],[cx+w*.04,base-h*.45],[cx+w*.2,base-h*.66],[cx+w*.29,base-h*.33],[cx+w*.4,base-h*.18],[cx+w*.2,base-h*.01],[cx-w*.12,base]],FIRE[3]);
 fillMasked(p,mask,[[cx-w*.24,base-h*.1],[cx-w*.15,base-h*.32],[cx-w*.08,base-h*.25],[cx+w*.01,base-h*.6],[cx+w*.12,base-h*.3],[cx+w*.22,base-h*.4],[cx+w*.27,base-h*.13],[cx+w*.07,base-h*.01]],FIRE[4]);
 if(white){fillMasked(p,mask,[[cx-w*.11,base-h*.06],[cx-w*.09,base-h*.21],[cx+w*.01,base-h*.39],[cx+w*.06,base-h*.22],[cx+w*.13,base-h*.1],[cx+w*.04,base-h*.015]],FIRE[5]);fillMasked(p,mask,[[cx-w*.04,base-h*.05],[cx+w*.015,base-h*.25],[cx+w*.06,base-h*.07]],FIRE[6]);}}
function flash(p,cx,cy,r,n=8){const pts=[];for(let i=0;i<n*2;i++){const rr=i%2?r*.18:r,a=-Math.PI/2+i*Math.PI/n;pts.push([cx+Math.cos(a)*rr,cy+Math.sin(a)*rr]);}borderPolygon(p,pts,FIRE[5],FIRE[0]);star(p,cx,cy,r*.65,4,FIRE[6],.23);diamond(p,cx,cy,r*.18,r*.21,FIRE[6]);}
function flameRing(p,cx,cy,rx,ry,phase=0){p.ring(cx,cy,rx,FIRE[0],6,ry);p.ring(cx,cy,rx,FIRE[3],4,ry);p.ring(cx,cy,rx-1,FIRE[4],1,Math.max(1,ry-1));for(let i=0;i<9;i++){const a=i*Math.PI*2/9,xx=cx+Math.cos(a)*rx,yy=cy+Math.sin(a)*ry,h=10+(i+phase)%3*5;fireBloom(p,xx,yy,12,h,phase,false);}}
function fireDome(p,cx,base,w,h){const cap=(width,height,y)=>{const pts=[[cx-width/2,y]];for(let i=1;i<16;i++){const a=Math.PI+i*Math.PI/16,bulge=(i===5||i===11)?height*.06:0;pts.push([cx+Math.cos(a)*width/2,y+Math.sin(a)*height-bulge]);}pts.push([cx+width/2,y],[cx+width*.24,y+height*.04],[cx-width*.26,y+height*.025]);return pts;},mask=borderPolygon(p,cap(w,h,base),FIRE[2],FIRE[0]);fillMasked(p,mask,cap(w*.88,h*.82,base-3),FIRE[3]);fillMasked(p,mask,cap(w*.67,h*.61,base-5),FIRE[4]);fillMasked(p,mask,cap(w*.38,h*.37,base-7),FIRE[5]);fillMasked(p,mask,cap(w*.19,h*.23,base-8),FIRE[6]);}

function drawFireExplosion(fi,max=false){const n=max?256:192,p=new Pixels(n,n),cx=n/2,cy=n/2,base=max?177:134;
 if(!max){
  if(fi===0)flash(p,cx,cy,36,8);
  if(fi===1)fireBloom(p,cx,base-15,79,66,fi);
  if(fi===2)fireBloom(p,cx,base,131,113,fi);
  if(fi===3){for(const s of [[49,61,23],[137,54,25],[158,90,20]])smokePuff(p,...s,fi);fireBloom(p,cx,base+2,142,119,fi);for(let i=0;i<7;i++){const a=i*Math.PI*2/7;ember(p,cx+Math.cos(a)*76,cy+Math.sin(a)*68,3);}}
  if(fi===4){for(const s of [[47,65,28],[133,49,30],[155,91,24],[73,40,23]])smokePuff(p,...s,fi);fireBloom(p,cx,base+4,103,82,fi,false);for(let i=0;i<7;i++){const a=i*Math.PI*2/7+.2;ember(p,cx+Math.cos(a)*84,cy+Math.sin(a)*78,3);}}
  if(fi===5){for(const s of [[43,62,23],[125,40,26],[154,79,22],[88,89,31]])smokePuff(p,...s,fi);fireBloom(p,cx,base,63,38,fi,false);for(const [x,y]of [[25,112],[172,114],[104,19],[55,154]])ember(p,x,y,2);}
  if(fi===6){for(const s of [[39,56,17],[127,35,20],[157,77,16],[82,91,18],[105,118,14]])smokePuff(p,...s,fi);for(const [x,y]of [[20,120],[174,105],[106,18]])ember(p,x,y,2);}
  if(fi===7){for(const s of [[36,49,9],[133,29,11],[159,69,8]])smokePuff(p,...s,fi);ember(p,103,110,2);ember(p,70,126,1);}
 }else{
  if(fi===0)flash(p,cx,cy,56,8);
  if(fi===1){fireDome(p,cx,base-15,112,73);p.ring(cx,base-12,68,FIRE[4],2,18);}
  if(fi===2){fireDome(p,cx,base,196,137);flameRing(p,cx,base-2,92,27,fi);}
  if(fi===3){for(const s of [[48,96,26],[201,89,25],[62,48,21]])smokePuff(p,...s,fi);fireBloom(p,cx,base+3,187,100,fi);fireBloom(p,cx+3,base-14,77,151,fi);flameRing(p,cx,base+2,106,30,fi);for(const [x,y]of [[19,109],[235,122],[68,26],[190,26]])ember(p,x,y,4);}
  if(fi===4){for(const s of [[40,91,30],[205,79,29],[75,43,27],[174,37,24]])smokePuff(p,...s,fi);fireBloom(p,cx,base,118,145,fi);flameRing(p,cx,base+6,108,31,fi);for(let i=0;i<10;i++){const a=i*Math.PI/5;ember(p,cx+Math.cos(a)*116,cy+Math.sin(a)*103,3);}}
  if(fi===5){for(const s of [[41,89,29],[208,75,26],[74,40,25],[175,35,26],[128,69,28]])smokePuff(p,...s,fi);fireBloom(p,cx,base+1,80,90,fi,false);flameRing(p,cx,base+4,106,29,fi);for(const [x,y]of [[21,160],[236,154],[33,40],[226,34]])ember(p,x,y,3);}
  if(fi===6){for(const s of [[36,84,23],[213,68,21],[68,32,21],[180,29,22],[124,75,26]])smokePuff(p,...s,fi);for(const [x,y]of [[53,171],[105,187],[156,183],[202,162]])fireBloom(p,x,y,20,27+(x%3)*5,fi,false);p.ring(cx,base,92,FIRE[2],2,24,.4,2.8);}
  if(fi===7){for(const s of [[29,76,17],[220,59,16],[61,24,15],[188,23,16],[123,66,18],[166,120,15]])smokePuff(p,...s,fi);for(const [x,y]of [[38,161],[99,188],[171,182],[220,144]])ember(p,x,y,3);}
  if(fi===8){for(const s of [[25,66,11],[224,49,10],[56,18,10],[191,17,10],[121,56,12]])smokePuff(p,...s,fi);for(const [x,y]of [[60,157],[155,177],[210,129]])ember(p,x,y,2);}
  if(fi===9){smokePuff(p,121,47,7,fi);smokePuff(p,195,15,6,fi);ember(p,75,151,1);ember(p,167,165,2);ember(p,206,117,1);}
 }
 return p;}
function drawScorch(){const p=new Pixels(128,128),pts=[];for(let i=0;i<24;i++){const a=i*Math.PI/12,r=45+5*Math.sin(i*1.9)+3*(i%2);pts.push([64+Math.cos(a)*r,67+Math.sin(a)*r*.55]);}borderPolygon(p,pts,SMOKE[1],SMOKE[0]);p.ellipse(64,67,31,14,SMOKE[0]);for(let i=0;i<7;i++){const a=i*Math.PI*2/7;p.line(64,67,64+Math.cos(a)*35,67+Math.sin(a)*18,FIRE[1]);}for(const [x,y,r]of [[41,60,2],[78,72,2],[66,57,1],[88,65,2],[48,77,1],[59,71,1]])ember(p,x,y,r);return p;}
function drawFireGround(fi){const p=drawScorch();const tongues=[[29,66,17,25],[47,76,19,29],[68,62,20,34],[91,69,19,27],[75,80,15,20]];for(let i=0;i<tongues.length;i++){const [x,y,w,h]=tongues[i],delta=((i+fi)%4-1)*4;fireBloom(p,x+((fi+i)%2?2:-1),y,w,Math.max(12,h+delta),fi,false);}for(let i=0;i<3;i++)ember(p,32+i*28+fi*2,37+((i+fi)%3)*5,2);return p;}
if(!process.argv.includes('--preview-only')&&!process.argv.includes('--gif')&&(arg==='fire'||arg==='all')){
 save('fx_fireball_4f.png',Array.from({length:4},(_,i)=>drawFireball(i)),{kind:'solid',element:'fire',group:'fire',phases:['upper fork flame','split left tail','low tail curl','high tongue rebound'],peakFrame:2,notes:'Faces right. Four separately drawn tail contours around white-yellow head.'});
 save('fx_fireball_explode_8f.png',Array.from({length:8},(_,i)=>drawFireExplosion(i)),{kind:'solid',element:'fire',group:'fire',phases:['white contact flash','fire bloom opening','full angular bloom','licking flames and smoke','fire retracts embers fly','low flame smoke islands','smoke breaks apart','last smoke chips and embers'],peakFrame:3});
 save('fx_fireball_max_4f.png',Array.from({length:4},(_,i)=>drawFireball(i,true)),{kind:'solid',element:'fire',group:'fire',phases:['white-gold core two wings','upper wing unfurls','lower wing flares','wings recoil'],peakFrame:1,notes:'New winged design with long tail, not enlarged normal fireball.'});
 save('fx_fireball_max_explode_10f.png',Array.from({length:10},(_,i)=>drawFireExplosion(i,true)),{kind:'solid',element:'fire',group:'fire',phases:['large gold-white flash','dome forms','broad fire dome','short central pillar and ground ring','pillar retracts ring flares','flame ring and smoke lobes','ring breaks into low tongues','separated smoke and embers','small smoke fragments','last embers'],peakFrame:3});
 save('fx_fire_ground_4f.png',Array.from({length:4},(_,i)=>drawFireGround(i)),{kind:'solid',element:'fire',group:'fire',phases:['left tongues high','centre flare','right tongues rise','low staggered flame'],peakFrame:1,notes:'Looping low flame on centred scorched oval; ground anchor64,64.'});
 save('fx_fire_scorch.png',[drawScorch()],{grid:[128,128],scale:4,kind:'solid',element:'fire',group:'fire',notes:'Ragged scorch oval with coal cracks and small glowing embers; ground anchor64,64.'});
}

// All28 PartA files are original code-drawn pixel assets.

// Review bitmap labels reuse the project's own original tiny UI alphabet.
const art=fs.readFileSync('art/source/08-gear-icons.mjs','utf8'),gs=art.indexOf('const glyphs='),ge=art.indexOf('\nconst preview=',gs);
const {glyphs}=await import('data:text/javascript;base64,'+Buffer.from(art.slice(0,art.indexOf('const items=['))+art.slice(gs,ge)+'\nexport {glyphs};').toString('base64'));
function text(p,str,x,y,k=1,c='#e6fbff'){for(const ch of str.toUpperCase()){const a=glyphs[ch];if(a)for(let yy=0;yy<7;yy++)for(let xx=0;xx<5;xx++)if(a[yy][xx]==='1')p.rect(x+xx*k,y+yy*k,k,k,c);x+=6*k;}}
function native(a,frame=0){const p=readPng(a.path);if(a.frameCount>1)return crop(p,frame*a.cell,0,a.cell,a.cell);return cropScaled(p,a.grid[0],a.grid[1]);}
function cropScaled(p,w,h){const d=new Pixels(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(Math.floor(y*p.height/h)*p.width+Math.floor(x*p.width/w))*4;d.put(x,y,p.rgba.subarray(i,i+4));}return d;}
function floor(w,h){const d=new Pixels(w,h),p=readPng('public/assets/tile_grass_a.png');for(let y=0;y<h;y+=p.height)for(let x=0;x<w;x+=p.width)blit(d,p,x,y);return d;}
function makeCastPreview(){const d=new Pixels(1240,780,'#1a1526');text(d,'N52 CAST PIECES - NATIVE PIXELS',24,18,2);text(d,'LIGHT FILES - BRIGHT PALETTE - ADDITIVE IN GAME',24,44,1);let i=0;for(const e of ['frost','fire','arcane','storm']){const a=manifest.assets.find(x=>x.file==='fx_cast_circle_'+e+'.png');if(!a)continue;const x=30+i*200;text(d,e+' 128 PX',x,78,1);blit(d,native(a),x+10,101);i++;}for(const [e,y]of [['frost',274],['fire',390]]){const a=manifest.assets.find(x=>x.file==='fx_cast_orb_'+e+'_6f.png');if(!a)continue;text(d,e+' ORB - CHARGE TO RELEASE 6 X 64',30,y,1);for(let f=0;f<6;f++){blit(d,native(a,f),30+f*85,y+22);text(d,String(f+1),57+f*85,y+91,1);}}
 const scene=floor(1190,220),heroFile=fs.existsSync('art/style-test/n47/hero_mage_default_idle_2f.png')?'art/style-test/n47/hero_mage_default_idle_2f.png':'public/assets/hero_mage_default_idle_2f.png',pilot=heroFile.includes('style-test'),cell=pilot?128:64,h=crop(readPng(heroFile),0,0,cell,cell),k=pilot?.84375:1.6875,feet=pilot?[64,108]:[32,54];
 for(let j=0;j<4;j++){const e=['frost','fire','arcane','storm'][j],cx=140+j*290,cy=162,a=manifest.assets.find(x=>x.file==='fx_cast_circle_'+e+'.png');if(a)blit(scene,native(a),cx-54,cy-54,.84375,'add',.55);blit(scene,h,cx-feet[0]*k,cy-feet[1]*k,k);const orb=manifest.assets.find(x=>x.file==='fx_cast_orb_'+e+'_6f.png');if(orb)blit(scene,native(orb,4),cx-27-27,cy-60-27,.84375,'add',.8);text(scene,e,cx-35,189,1,'#ffffff');}
 blit(d,scene,24,531);text(d,pilot?'N47 APPROVED HD PILOT - REVIEW COMPOSITE':'CURRENT MAGE - SCALE 1.6875',24,510,1);writePng('docs/art-previews/n52-mage-vfx-frost.png',d.width,d.height,d.rgba);manifest.previewMage={path:heroFile,sha256:sha(heroFile),pilotUnapproved:false,pilotApproval:pilot?'owner-approved-2026-12-05-20:20':'not-applicable',runtimeIntegration:pilot?'HD pilot sheet runtime integration not asserted':'current runtime source',cell,scale:k,feet};}
function atlas(assets,w=1920,title='N52 FROST AND CAST - EACH PIXEL AT NATIVE 1X'){const placements=[];let x=24,y=65,row=0;for(const a of assets){const p=a.frameCount>1?readPng(a.path):native(a),pw=Math.max(p.width,a.file.length*6+8);if(x+pw>w-24){x=24;y+=row+34;row=0;}placements.push({a,p,x,y});x+=pw+24;row=Math.max(row,p.height+23);}const d=new Pixels(w,y+row+28,'#1a1526');text(d,title,24,20,2);for(const {a,p,x,y}of placements){text(d,a.file.replace('fx_','').replace('.png','').replaceAll('_','-'),x,y,1);blit(d,p,x,y+18);}return d;}
let frostFloorCache=null;
function rotatePreview(p,a){const d=new Pixels(p.width,p.height),cx=p.width/2,cy=p.height/2,co=Math.cos(a),si=Math.sin(a);for(let y=0;y<d.height;y++)for(let x=0;x<d.width;x++){const xx=x-cx,yy=y-cy,sx=Math.round(cx+xx*co+yy*si),sy=Math.round(cy-xx*si+yy*co);if(sx>=0&&sy>=0&&sx<p.width&&sy<p.height){const j=(sy*p.width+sx)*4;d.put(x,y,p.rgba.subarray(j,j+4));}}return d;}
async function makeFrostGif(){const protectedPaths=[...manifest.assets.map(a=>a.path),...fs.readdirSync('docs/art-previews').filter(f=>f.startsWith('n52-mage-vfx')&&f.endsWith('.png')).map(f=>'docs/art-previews/'+f)],protectedHashes=protectedPaths.map(path=>({path,sha256:sha(path)}));
 const gifSource=fs.readFileSync('art/source/15-hero-actions.mjs','utf8').split('\n').find(s=>s.startsWith('function gif(file,frames,delays)'));
 const {gif}=await import('data:text/javascript;base64,'+Buffer.from("import fs from 'node:fs';import assert from 'node:assert/strict';\n"+gifSource+'\nexport {gif};').toString('base64'));
 fs.mkdirSync('art/.scratch/n52/gif-samples',{recursive:true});const frames=[],samples=[];
 for(let t=0;t<30;t++){const full=frostGameView(t,true),p=crop(full,1280,195,640,640);if([0,10,18,26].includes(t)){const file='art/.scratch/n52/gif-samples/frame-'+String(t).padStart(2,'0')+'.png';writePng(file,p.width,p.height,p.rgba);samples.push({frame:t,path:file});}
  frames.push(p);if(t%5===0)console.log('N52 GIF frame '+t+'/30');
 }
 const all=Buffer.concat(frames.map(p=>p.rgba)),frameBytes=640*640*4;console.log('N52 GIF adaptive palette');quantize(all,256);frames.forEach((p,i)=>p.rgba.set(all.subarray(i*frameBytes,(i+1)*frameBytes)));
 const file='docs/art-previews/n52-mage-vfx-frost.gif';gif(file,frames,Array(30).fill(10));for(const a of protectedHashes)assert.equal(sha(a.path),a.sha256,'GIF changed protected asset '+a.path);
 manifest.optionalFrostGif={file,size:[640,640],frameCount:30,delayMs:100,durationMs:3000,loop:true,sha256:sha(file),palette:'global adaptive median-cut review-only quantization, <=256colours; no dithering',source:'same native textures as static review; no canonical redraw',timeline:'one spike pulse: tips0–3/rise4–7/peak8–11/hold12–15/shatter16–19/fragments20–23/aftermath24–29; freeze forms/holds/cracks/shatters',motions:'outer rune rotates60deg, inner counterrotates60deg; gems orbit60deg and spin6facets; flakes sway; two freeze casings animate',samples,protectedFileCount:protectedHashes.length,protectedHashesUnchanged:true};
 if(manifest.finalCheck)manifest.finalCheck.optionalGif='generated30x100ms; canonical and static PNG hashes unchanged';fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+'\n');writeNotes();console.log('N52 optional frost GIF ready '+sha(file));
}

function frostGameView(t=0,animated=false){const d=new Pixels(1920,1080);if(frostFloorCache)d.rgba.set(frostFloorCache.rgba);else{const base=readPng('public/assets/tile_grass_a.png');for(let y=0;y<1080;y+=108)for(let x=0;x<1920;x+=108)blitSmooth(d,base,x,y,1.6875);frostFloorCache=new Pixels(1920,1080);frostFloorCache.rgba.set(d.rgba);}const mageSource=manifest.previewMage.path,mageCell=manifest.previewMage.cell,mage=crop(readPng(mageSource),0,0,mageCell,mageCell),mk=manifest.previewMage.scale,mageFeet=manifest.previewMage.feet;
 const find=f=>manifest.assets.find(x=>x.file===f),smallSlime=fs.existsSync('public/assets/mon_slime_green_hop_8f.png')?'public/assets/mon_slime_green_hop_8f.png':'public/assets/mon_slime_green_move_2f.png',slime=crop(readPng(smallSlime),0,0,48,48),gems=find('fx_frost_gem_6f.png'),flakeFiles=['fx_frost_flake_a.png','fx_frost_flake_b.png','fx_frost_flake_c.png'].map(find),spikes=find('fx_frost_spikes_6f.png'),freeze=find('fx_frost_freeze_4f.png');
 const levels=[{name:'LV 1 - FROST RING',lv:1,r:80,n:6,solid:'fx_frost_crystal_small.png'},{name:'LV 3 - DOUBLE SNOWFLAKE',lv:3,r:100,n:8,solid:'fx_frost_crystal_mid.png'},{name:'MAX - FROST DOMAIN',lv:'max',r:135,n:10,solid:'fx_frost_spire_max.png'}],panels=[];
 for(let panel=animated?2:0;panel<3;panel++){const v=levels[panel],cx=panel*640+320,cy=565,r=v.r*1.6875,a=find('fx_frost_rune_'+(v.lv===1?'lv1':v.lv===3?'lv3':'max')+'.png'),inner=find('fx_frost_rune_'+(v.lv===3?'lv3':'max')+'_inner.png'),outerNative=v.lv===1?174:v.lv===3?185:190,rs=r/outerNative;
  if(panel)d.rect(panel*640,0,2,1080,'#283a35');text(d,v.name,panel*640+24,25,2,'#ffffff');text(d,'RADIUS '+v.r+' WORLD PX',panel*640+24,54,1,'#e6fbff');
  blitSmooth(d,animated?rotatePreview(native(a),t*Math.PI/90):native(a),cx-192*rs,cy-192*rs,rs,'add',v.lv===1?.52:.62);
  if(v.lv!==1&&inner){const is=rs*(v.lv===3?1.04:1.1);blitSmooth(d,animated?rotatePreview(native(inner),-t*Math.PI/90):native(inner),cx-128*is,cy-128*is,is,'add',.7);}
  const crystalAsset=find(v.solid),cp=native(crystalAsset),anchors=[];
  for(let i=0;i<v.n;i++){const angle=i*Math.PI*2/v.n+.19,px=cx+Math.cos(angle)*r,py=cy+Math.sin(angle)*r;anchors.push({px,py,angle});}
  if(animated&&panel===2&&(t>=24||t<2)){const ground=find('fx_frost_ground.png');if(ground)for(const o of [anchors[1],anchors[3],anchors[7]])blitSmooth(d,native(ground),o.px-64*.84375,o.py-64*.84375,.84375,'normal',t>=24?(t-23)/6*.55:t===0?.55:.3);}
  const crystalAt=o=>blitSmooth(d,cp,o.px-cp.width*.84375/2,o.py-crystalAsset.frames[0].bounds[3]*.84375,.84375);
  anchors.filter(o=>Math.sin(o.angle)<0).forEach(crystalAt);
  const monsters=[[-52,35],[58,27],[-29,-67],[52,-53]];
  for(let mi=0;mi<monsters.length;mi++){const [wx,wy]=monsters[mi],mx=cx+wx*1.6875,my=cy+wy*1.6875;blitSmooth(d,slime,mx-24*1.6875,my-45*1.6875,1.6875);if(panel===2&&freeze&&mi<2)blitSmooth(d,native(freeze,animated?(t<4?0:t<16?1:t<22?2:3):1),mx-48*.84375,my-83*.84375,.84375,'normal',.62);}
  blitSmooth(d,mage,cx-mageFeet[0]*mk,cy-mageFeet[1]*mk,mk);
  anchors.filter(o=>Math.sin(o.angle)>=0).forEach(crystalAt);
  if(gems&&panel>0)for(let i=0;i<(panel===2?12:6);i++){const a=i*Math.PI*2/(panel===2?12:6)+.4+(animated?t*Math.PI/90:t*.055),rr=r-15,g=native(gems,animated?(i%2+Math.floor(t/5))%6:(i+Math.floor(t/2))%6);blitSmooth(d,g,cx+Math.cos(a)*rr-24*.84375,cy+Math.sin(a)*rr-24*.84375,.84375);}
  if(panel===2&&spikes&&(!animated||t<24))for(const o of [anchors[1],anchors[3],anchors[7]])blitSmooth(d,native(spikes,animated?Math.floor(t/4):(2+Math.floor(t/3))%6),o.px-64*.84375,o.py-64*.84375,.84375);
  for(let i=0;i<(panel+1)*7;i++){const fa=flakeFiles[i%3];if(!fa)continue;const a=i*2.399+(animated?.1*Math.sin(t*Math.PI/15):.1*t),rr=r*(.28+.65*((i*7)%13)/13),f=native(fa);blitSmooth(d,f,cx+Math.cos(a)*rr-12*.84375,cy+Math.sin(a)*rr-12*.84375-12,.84375,'add',.5);}
  text(d,panel===0?'THIN RUNE - 6 SMALL CRYSTALS':panel===1?'COUNTER RINGS - 8 CLUSTERS - GEMS':'LAYERED DOMAIN - SPIRES - GEMS - SPIKE PULSE',panel*640+24,917,1,'#ffffff');text(d,'SAME MAGE AND SAME FOUR SLIMES',panel*640+24,941,1,'#ffffff');text(d,'N47 APPROVED HD PILOT - REVIEW ONLY',panel*640+24,966,1,'#e6fbff');
  panels.push({level:v.lv,radiusWorld:v.r,screenRadius:r,outerRuneNativeRadius:outerNative,runeScale:rs,crystalCount:v.n,crystalFile:v.solid,mageScreenFeet:[cx,cy],monsterCount:4});
 }
 if(!animated)manifest.frostPreview={file:'docs/art-previews/n52-mage-vfx-frost-gameview.png',size:[1920,1080],worldScale:1.6875,hdArtScale:.84375,lightBlend:'additive',monstersSource:smallSlime,panels,notGameplayCapture:true};return d;}
function makeFrostPreview(){const current=manifest.assets.filter(x=>x.group!=='fire'),a=atlas(current),g=frostGameView(),d=new Pixels(1920,a.height+g.height+25,'#1a1526');blit(d,a,0,0);blit(d,g,0,a.height+25);writePng('docs/art-previews/n52-mage-vfx-frost.png',d.width,d.height,d.rgba);writePng('docs/art-previews/n52-mage-vfx-frost-atlas.png',a.width,a.height,a.rgba);writePng('docs/art-previews/n52-mage-vfx-frost-gameview.png',g.width,g.height,g.rgba);}
function fireGameView(){const d=new Pixels(1920,1080),base=readPng('public/assets/tile_grass_a.png');for(let y=0;y<1080;y+=108)for(let x=0;x<1920;x+=108)blitSmooth(d,base,x,y,1.6875);const find=f=>manifest.assets.find(a=>a.file===f),mage=crop(readPng(manifest.previewMage.path),0,0,manifest.previewMage.cell,manifest.previewMage.cell),mk=manifest.previewMage.scale,mf=manifest.previewMage.feet,slimeFile=fs.existsSync('public/assets/mon_slime_green_hop_8f.png')?'public/assets/mon_slime_green_hop_8f.png':'public/assets/mon_slime_green_move_2f.png',slime=crop(readPng(slimeFile),0,0,48,48),stages=['CHARGE','RELEASE','IMPACT','AFTERMATH'],rows=[];
 for(let row=0;row<2;row++){const max=row===1,oy=row*540;d.rect(0,oy,1920,2,'#34453a');text(d,max?'MAX - WHITE GOLD CORE':'LV 1 - FIREBALL',24,oy+18,2,'#ffffff');for(let stage=0;stage<4;stage++){const ox=stage*480,mx=ox+96,my=oy+355,tx=ox+411,ty=oy+354;if(stage)d.rect(ox,oy+2,2,538,'#34453a');text(d,stages[stage],ox+24,oy+53,2,'#ffffff');
   if(stage===0){const circle=native(find('fx_cast_circle_fire.png'));blitSmooth(d,circle,mx-54,my-54,.84375,'add',.55);}
   if(stage===3){const scorch=native(find('fx_fire_scorch.png'));blitSmooth(d,scorch,ox+306-54,oy+350-54,.84375);if(max)blitSmooth(d,native(find('fx_fire_ground_4f.png'),1),ox+306-54,oy+350-54,.84375);else{const smoke=native(find('fx_fireball_explode_8f.png'),6);blitSmooth(d,smoke,ox+306-81,oy+288-81,.84375);}}
   blitSmooth(d,slime,tx-24*1.6875,ty-45*1.6875,1.6875);
   if(stage===1){const a=find(max?'fx_fireball_max_4f.png':'fx_fireball_4f.png'),p=native(a,1);blitSmooth(d,p,ox+286-p.width*.84375/2,oy+285-p.height*.84375/2,.84375);}
   if(stage===2){const a=find(max?'fx_fireball_max_explode_10f.png':'fx_fireball_explode_8f.png'),p=native(a,a.peakFrame);blitSmooth(d,p,ox+306-p.width*.84375/2,oy+285-p.height*.84375/2,.84375);}
   blitSmooth(d,mage,mx-mf[0]*mk,my-mf[1]*mk,mk);
   if(stage===0||stage===1){const orb=native(find('fx_cast_orb_fire_6f.png'),stage===0?4:5);blitSmooth(d,orb,mx-27-27,my-60-27,.84375,'add',stage===0?.8:.7);}
   text(d,max?(stage===2?'PILLAR - FIRE RING - SMOKE':stage===1?'TWO FLAME WINGS - WHITE GOLD CORE':stage===3?'LOW FLAME LOOP AND SCORCH':'RUNE AND STAFF TIP GATHER'):(stage===2?'ANGULAR BLOOM - SMOKE - EMBERS':stage===1?'ROUND CORE - FLICKERING LEFT TAIL':stage===3?'BREAKING SMOKE AND SCORCH':'RUNE AND STAFF TIP GATHER'),ox+24,oy+460,1,'#ffffff');text(d,'SAME MAGE SCALE - WORLD X1.6875',ox+24,oy+486,1,'#e6fbff');
  }rows.push({level:max?'max':1,stages,projectile:max?'fx_fireball_max_4f.png':'fx_fireball_4f.png',impact:max?'fx_fireball_max_explode_10f.png':'fx_fireball_explode_8f.png',peakFrame:3});}
 manifest.firePreview={file:'docs/art-previews/n52-mage-vfx-fire-gameview.png',size:[1920,1080],worldScale:1.6875,hdArtScale:.84375,normalBlend:'normal',chargeLightBlend:'additive',mageSource:manifest.previewMage.path,slimeSource:slimeFile,rows,notGameplayCapture:true};return d;}
function makeFirePreview(){const assets=manifest.assets.filter(a=>a.group==='fire'||a.file==='fx_cast_circle_fire.png'||a.file==='fx_cast_orb_fire_6f.png'),a=atlas(assets,2608,'N52 FIRE - NATIVE 1X - ALL FRAMES'),g=fireGameView(),d=new Pixels(2608,a.height+g.height+25,'#1a1526');blit(d,a,0,0);blit(d,g,344,a.height+25);writePng('docs/art-previews/n52-mage-vfx-fire.png',d.width,d.height,d.rgba);writePng('docs/art-previews/n52-mage-vfx-fire-atlas.png',a.width,a.height,a.rgba);writePng('docs/art-previews/n52-mage-vfx-fire-gameview.png',g.width,g.height,g.rgba);}
manifest.assets.sort((a,b)=>a.group.localeCompare(b.group)||a.file.localeCompare(b.file));
if(!process.argv.includes('--gif')){makeCastPreview();
if(manifest.assets.some(a=>a.file==='fx_frost_rune_lv1.png'))makeFrostPreview();
if(manifest.assets.some(a=>a.file==='fx_fireball_4f.png'))makeFirePreview();}
for(const a of manifest.assets){const w=a.cell||a.grid[0],h=a.cell||a.grid[1];a.centre=[w/2,h/2];a.runtimeBlend=a.kind==='light'?'additive':'normal';if(/crystal_small|crystal_mid|spire_max/.test(a.file))a.groundAnchor=[w/2,a.frames[0].bounds[3]];if(a.file==='fx_frost_spikes_6f.png')a.groundAnchor=[64,64];if(a.file==='fx_frost_freeze_4f.png')a.monsterFootAnchor=[48,83];if(/frost_ground|fire_ground|fire_scorch/.test(a.file))a.groundAnchor=[64,64];if(a.file==='fx_fireball_4f.png')a.projectileHead=[69,48];if(a.file==='fx_fireball_max_4f.png')a.projectileHead=[88,64];}
manifest.productionComplete=manifest.assets.length===28;
manifest.reviewState='owner approval pending; not integrated';
fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+'\n');

console.log('N52 manifest '+manifest.assets.length+'/28; preview ready.');

function writeNotes(){const hasFrost=manifest.assets.some(a=>a.group==='frost-a'),hasFrostB=manifest.assets.some(a=>a.group==='frost-b'),hasFire=manifest.assets.some(a=>a.group==='fire');let out=`# N52 — เอฟเฟกต์จอมเวทนำร่อง

วาดพิกเซลต้นฉบับด้วยสคริปต์ art/source/57-mage-skill-vfx.mjs ส่งแล้ว **${manifest.assets.length}/28 ไฟล์** (promptนับ26รายการและมี frost hit/ground ที่ไม่ใส่เลขอีก2ไฟล์) ยังรอเจ้าของดู ไม่อ้างว่าใช้ในเกมแล้ว ไม่แก้ registry หรือ runtime

## ภาพตรวจงาน

- [Frost + cast รวม atlas และเกมจำลอง](n52-mage-vfx-frost.png)
${hasFrost?'- [Atlas พิกเซล native1×](n52-mage-vfx-frost-atlas.png)\n- [เกมจำลอง1920×1080 เปรียบเทียบ Lv1/Lv3/Max](n52-mage-vfx-frost-gameview.png)\n':''}${hasFire?'- [ลูกไฟ: native atlas และ charge→release→impact→aftermath](n52-mage-vfx-fire.png)\n':''}
ใช้ Mage จาก N47 ที่เจ้าของผ่านแล้ว2026-12-05 20:20 เป็นแผ่น128×128 วาด×0.84375เพื่อเทียบขนาดในภาพตรวจงาน การใช้ pilot ใน preview ไม่ใช่หลักฐานว่า HD sheets ถูกนำเข้า runtime แล้ว

## รูปทรงและการประกอบ

- Light: เฉพาะสีสว่างของธาตุ ไม่มีขอบมืด ใช้ ADD ในเกม วงเป็นเส้นโปร่ง ไม่ใช่จานทึบ รูปกลางวงชาร์จแยกเป็นเกล็ดหิมะ/เปลวไฟ/ดาว8แฉก/สายฟ้า ไม่มีอักษรรูนจริงหรือสัญลักษณ์ศาสนา
- Solid: ผลึก น้ำแข็ง ไฟ ควัน และพื้น มีเส้นขอบ1พิกเซลสีเข้มของธาตุ ภาพจริงมี alpha0/255 เท่านั้น ไม่มีblur/noise/dither การย่อเนียนหรือโปร่งบางในภาพเกมจำลองเป็นขั้นประกอบภาพ ไม่อยู่ในcanonical
- แสงหลักซ้ายบน ผลึกแต่ละก้อนวาดfacetซ้ายสว่าง/ขวามืด ลูกแสงชาร์จมี6keyposes: sparks→streams→seed/orbit→elemental core→charged aura→release flash ไม่ได้ย่อขยายภาพเดียว
- ${hasFrost?'Lv1 วงบางและผลึกเล็ก6กลุ่ม; Lv3 เพิ่มลายหิมะหกfold วงในแยกหมุนสวน ผลึก8กลุ่ม; Max มีวงหลายชั้น ลายผลึกและทองเล็กน้อย ยอดน้ำแข็งสูง10แท่ง':'วงน้ำแข็งและผลึกอยู่ในชุดส่งถัดไป'}
- ${hasFrostB?'เม็ดผลึกหมุน6มุม มีglintย้ายfacet, เกล็ดหิมะ3รูป, หนามพุ่ง/ค้าง/แตก, ก้อนแช่แข็งมีขอบและกลางโปร่ง, hitกับfrost groundครบ':'เม็ดผลึก เกล็ดหิมะ หนาม ก้อนแช่แข็ง hit และfrost groundยังอยู่ในชุดถัดไป ภาพMaxปัจจุบันเป็นขั้นประกอบระหว่างผลิต'}
- ${hasFire?'ลูกไฟปกติ4รูปหาง; ร่างเต็มเป็นแกนขาวทองและปีกเปลวไฟ2ข้าง ระเบิดร่างเต็ม10เฟรมแยกflash→dome→pillar→ground ring→smoke/embers ชัด ไฟใช้6tonesรวมขอบและควันใช้3tonesของตัวเอง; สร้างfireground4เฟรมกับscorchแยก':'ลูกไฟทั้ง6ไฟล์จะผลิตหลังส่งfrost/castครบ22ไฟล์ก่อนตามลำดับในprompt'}

${hasFrost?'เกมจำลองตั้งรัศมี80/100/135worldpx และworld×1.6875 แต่ละpanel640×1080 ใช้Mage/สไลม์4ตัวตำแหน่งเดียวกันเพื่อเทียบความชัด วงจูนจากรัศมีเส้นนอกในnativetextureให้ได้screenradiusเป้าหมาย (ไฟล์runeเองออกแบบให้ย่อขยายตามเลเวลได้) ผลึกHD×0.84375; ศูนย์วง/เท้าMageอยู่จุดเดียวกัน ไม่ใช่gameplaycapture\n':''}
## รายการไฟล์

| ไฟล์ | grid/cell | เฟรม | สี | light/solid | peak frame0-based |
|---|---|---:|---:|---|---:|
`;
 for(const a of manifest.assets)out+=`| ${a.file} | ${a.cell?'cell '+a.cell:a.grid.join('×')+' ×'+a.scale} | ${a.frameCount} | ${a.colors} | ${a.kind} | ${a.peakFrame} |\n`;
 out+='\nเฟรมเริ่มนับ0 และ phase/bounds/จำนวนพิกเซลของแต่ละเฟรม รวมทั้ง palette และSHA256 อยู่ใน [n52-mage-vfx.json](n52-mage-vfx.json) ไฟล์sheetเป็นnativeไม่ขยาย ส่วนsingleเป็นกริดขยายจำนวนเต็มตามตารางโจทย์\n\n## การตรวจ\n\n';
 for(const [name,b]of Object.entries(manifest.batches||{}))out+=`- ${name}: ${b.files}ไฟล์ / ${b.pipeline}; independentRGBA ${b.independentRgbaPixels}พิกเซล; ${b.visual}\n`;
 out+='\nทุกไฟล์ที่ส่งตรวจด้วย npm run art -- --out=art/.scratch/n52/<batch>-check เฉพาะไฟล์ชุดนั้น ตรวจRGBAต้นฉบับกับpipelineทุกพิกเซล alpha0/255 palette≤32/hash/uniqueframes เปิดดูatlasและภาพgameviewแล้ว การชาร์จเป็นภาพประกอบจังหวะ ไม่เปลี่ยนคูลดาวน์/ดาเมจ ไม่สร้างN53ก่อนคิวพร้อม\n';
 if(manifest.optionalFrostGif)out+='\n## ภาพเคลื่อนไหวร่างเต็ม\n\n[n52-mage-vfx-frost.gif](n52-mage-vfx-frost.gif) — 640×640,30เฟรม×100ms=3วินาที วงนอก/วงในหมุนสวน เม็ดน้ำแข็งโคจรและหมุนfacet หนาม1pulseพุ่ง/ค้าง/แตก เหลือrimeบนพื้น และก้อนแช่แข็งสองตัวเกิด/ร้าว/แตก ใช้สีGIF≤256เฉพาะpreviewเท่านั้น ค่าSHAอยู่ในJSON สคริปต์ --gif ตรวจ28canonicalและ6staticPNGว่าไม่เปลี่ยนทุกไบต์ ไม่ใช่gameplaycapture\n';
 fs.writeFileSync('docs/art-previews/n52-mage-vfx.md',out);
}
writeNotes();
if(process.argv.includes('--gif'))await makeFrostGif();
