// N43 native-scale compositing checks using selected game files; no asset shapes generated.
import fs from 'node:fs';
const codec=fs.readFileSync('tools/pixelate.mjs','utf8').replace(/main\(\); \/\/ last[^\n]*/,'export {readPng,writePng};');
const {readPng,writePng}=await import('data:text/javascript;base64,'+Buffer.from(codec).toString('base64'));
const m=JSON.parse(fs.readFileSync('docs/art-previews/n43-stage-kit.json','utf8'));
const C=(w,h)=>({width:w,height:h,rgba:new Uint8Array(w*h*4)});
function paste(d,s,dx,dy,k=1){for(let y=0;y<s.height*k;y++)for(let x=0;x<s.width*k;x++){const i=(Math.floor(y/k)*s.width+Math.floor(x/k))*4,xx=dx+x,yy=dy+y;if(xx>=0&&yy>=0&&xx<d.width&&yy<d.height&&s.rgba[i+3])d.rgba.set(s.rgba.subarray(i,i+4),(yy*d.width+xx)*4);}}
function native(file,w,h){const p=readPng(file),n=C(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(Math.floor((y+.5)*p.height/h)*p.width+Math.floor((x+.5)*p.width/w))*4;n.rgba.set(p.rgba.subarray(i,i+4),(y*w+x)*4);}return n;}
function crop(p,x,y,w,h){const n=C(w,h);for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)n.rgba.set(p.rgba.subarray(((y+yy)*p.width+x+xx)*4,((y+yy)*p.width+x+xx)*4+4),(yy*w+xx)*4);return n;}
const out=C(960,540),floor=[readPng('public/assets/tile_forest_a.png'),readPng('public/assets/tile_forest_b.png')];
for(let y=0;y<540;y+=64)for(let x=0;x<960;x+=64)paste(out,floor[(Math.floor(x/64)+Math.floor(y/64)*3)%2],x,y);
const locs=[[95,50],[380,62],[690,55],[100,316],[402,320],[676,320]];
for(let i=0;i<Math.min(m.assets.length,6);i++){const a=m.assets[i];paste(out,native('art/incoming/'+a.file,...a.grid),...locs[i]);}
const hero=crop(readPng('public/assets/hero_warrior_default_idle_2f.png'),0,0,64,64),mon=crop(readPng('public/assets/mon_mushroom_move_2f.png'),0,0,48,48);
paste(out,hero,460,225);for(const[x,y]of[[290,200],[640,200],[550,390]])paste(out,mon,x,y);
writePng('docs/art-previews/n43-ground-readability-check.png',out.width,out.height,out.rgba);
console.log('N43 composed ground readability check 960x540 with actual forest tiles, Warrior64 frame and mushroom48 frames; native x1.');
const props=m.assets.filter(a=>a.kind==='prop');
if(props.length){
 const panel=C(960,Math.ceil(props.length/3)*270);
 for(let y=0;y<panel.height;y+=64)for(let x=0;x<panel.width;x+=64)paste(panel,floor[(Math.floor(x/64)+Math.floor(y/64)*3)%2],x,y);
 for(let i=0;i<props.length;i++){const a=props[i],x=i%3*320+150,y=Math.floor(i/3)*270+200;paste(panel,native('art/incoming/'+a.file,...a.grid),x-a.feet[0],y-a.feet[1]);paste(panel,hero,i%3*320+236-32,y-54);}
 writePng('docs/art-previews/n43-prop-scale-check.png',panel.width,panel.height,panel.rgba);
 console.log('N43 composed '+props.length+' props at native x1 with repeated Warrior46px on the same foot row per cell.');
}
