// N48 concept assembly only. No runtime art or registry is changed.
// Rebuild from committed original generated scenes; keep their aspect ratios.
import fs from 'node:fs';
import crypto from 'node:crypto';
const codec=fs.readFileSync('tools/pixelate.mjs','utf8').replace(/main\(\); \/\/ last[^\n]*/,'export {readPng,writePng};');
const {readPng,writePng}=await import('data:text/javascript;base64,'+Buffer.from(codec).toString('base64'));
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const canvas=(w,h,c=[246,235,208,255])=>({width:w,height:h,rgba:Buffer.from(Array(w*h).fill(c).flat())});
const put=(d,x,y,c)=>{if(x>=0&&y>=0&&x<d.width&&y<d.height)d.rgba.set(c,(y*d.width+x)*4);};
function paste(d,s,dx,dy,k=1){const w=Math.round(s.width*k),h=Math.round(s.height*k);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(Math.min(s.height-1,Math.floor(y/k))*s.width+Math.min(s.width-1,Math.floor(x/k)))*4;if(s.rgba[i+3])put(d,dx+x,dy+y,s.rgba.subarray(i,i+4));}}
function crop(s,x,y,w,h){const d=canvas(w,h,[0,0,0,0]);for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const i=((y+yy)*s.width+x+xx)*4;put(d,xx,yy,s.rgba.subarray(i,i+4));}return d;}
function fill(d,x,y,w,h,c){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)put(d,xx,yy,c);}
function ellipse(d,cx,cy,rx,ry,c){for(let y=cy-ry;y<=cy+ry;y++)for(let x=cx-rx;x<=cx+rx;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1)put(d,x,y,c);}
const font={A:'01110100011000111111100011000110001',B:'11110100011000111110100011000111110',C:'01111100001000010000100001000001111',D:'11110100011000110001100011000111110',E:'11111100001000011110100001000011111',F:'11111100001000011110100001000010000',G:'01111100001000010111100011000101111',H:'10001100011000111111100011000110001',I:'11111001000010000100001000010011111',J:'00111000100001000010100101001001100',K:'10001100101010011000101001001010001',L:'10000100001000010000100001000011111',M:'10001110111010110101100011000110001',N:'10001110011010110011100011000110001',O:'01110100011000110001100011000101110',P:'11110100011000111110100001000010000',Q:'01110100011000110001101011001001101',R:'11110100011000111110101001001010001',S:'01111100001000001110000010000111110',T:'11111001000010000100001000010000100',U:'10001100011000110001100011000101110',V:'10001100011000110001100010101000100',W:'10001100011000110101101011010101010',X:'10001100010101000100010101000110001',Y:'10001100010101000100001000010000100',Z:'11111000010001000100010001000011111','0':'01110100011001110101110011000101110','1':'00100011000010000100001000010001110','2':'01110100010000100010001000100011111','3':'11110000010000101110000010000111110','4':'00010001100101010010111110001000010','5':'11111100001000011110000010000111110','6':'01110100001000011110100011000101110','7':'11111000010001000100010000100001000','8':'01110100011000101110100011000101110','9':'01110100011000101111000010000101110','-':'00000000000000011111000000000000000','.':'00000000000000000000000000011000110',':':'00000011000110000000011000110000000','/':'00001000100001000100010000100010000'};
function text(d,str,x,y,k=2,c=[68,47,38,255]){for(const ch of str.toUpperCase()){const a=font[ch];if(a)for(let yy=0;yy<7;yy++)for(let xx=0;xx<5;xx++)if(a[yy*5+xx]==='1')fill(d,x+xx*k,y+yy*k,k,k,c);x+=6*k;}}
const pins=[
 [1,'NORTH GATE',650,172,'เหนือ',[1200,300],[260,220]],
 [2,'SUN BELL TOWER',479,198,'เหนือ',[960,490],[120,300]],
 [3,'CLASS HALL',235,236,'ตะวันตกเฉียงเหนือ',[600,550],[280,230]],
 [4,'GUILD HOUSE',964,245,'ตะวันออกเฉียงเหนือ',[1630,520],[200,190]],
 [5,'SMITHY',233,449,'ตะวันตก',[570,900],[220,180]],
 [6,'POTION SHOP',205,619,'ตะวันตก',[550,1160],[170,180]],
 [7,'SUN FOUNTAIN',642,478,'ลานกลาง',[1200,950],[200,150]],
 [8,'QUEST BOARD',802,545,'ขอบลานกลางด้านตะวันออก',[1430,1030],[70,80]],
 [9,'RED STALL',907,416,'ตลาด',[1560,920],[100,90]],
 [10,'BLUE STALL',984,416,'ตลาด',[1690,920],[100,90]],
 [11,'GREEN STALL',1067,416,'ตลาด',[1820,920],[100,90]],
 [12,'MARKET BOARD',1046,495,'ตลาด',[1810,1080],[70,80]],
 [13,'RIVER BRIDGE',1170,530,'แม่น้ำตะวันออก',[1980,1050],[180,110]],
 [14,'DOCK AND BOAT',1141,661,'แม่น้ำตะวันออก',[1930,1280],[120,70]],
 [15,'WARDROBE TENT',201,771,'ตะวันตกเฉียงใต้',[560,1430],[130,110]],
 [16,'INN',584,760,'ใต้ติดลาน',[1160,1430],[220,190]],
 [17,'RED HOME',817,669,'ตะวันออกเฉียงใต้',[1530,1360],[150,160]],
 [18,'BLUE HOME',913,659,'ตะวันออกเฉียงใต้',[1690,1360],[150,160]],
 [19,'GREEN HOME',1024,674,'ตะวันออกเฉียงใต้',[1850,1380],[130,140]],
 [20,'WELL',904,755,'ย่านบ้าน',[1690,1490],[60,70]],
 [21,'COOP AND GARDEN',1043,775,'ย่านบ้าน',[1830,1500],[120,100]],
 [22,'SOUTH GATE',594,909,'ใต้',[1200,1620],[240,200]],
 [23,'STARTER CAMP',624,1104,'นอกเมืองใต้',[1200,2020],[240,140]],
 [24,'HILL WINDMILL',132,61,'นอกกำแพงตะวันตกเฉียงเหนือ',[350,120],[160,240]],
];
const guideDir='art/source/n48-guides';
if(process.argv.includes('--select-guides')){
 fs.mkdirSync(guideDir,{recursive:true});
 // The model edited unintended stall/home details too. Select only requested
 // guild/mosaic regions from its edits; preserve original open market stalls.
 for(const [name,rects] of [['overview',[[820,162,285,173],[530,390,225,195]]],['gameview',[[1210,0,461,241],[640,270,400,330]]],['market',[[300,0,640,284]]]]){
  const base=readPng('art/.scratch/n48/'+name+'-generated.png'),edit=readPng('art/.scratch/n48/'+name+'-edited.png');
  if(Math.abs(base.width-edit.width)>1||base.height!==edit.height)throw new Error('Editing canvas changed beyond one pixel');
  for(const r of rects)paste(base,crop(edit,...r),r[0],r[1]);
  if(name==='overview'){
   // Separate original quest board on plaza edge; generated east board is market.
   const board=readPng('public/assets/prop_hub_quest_board.png');paste(base,board,778,546,.6);
  }
  writePng(guideDir+'/'+name+'.png',base.width,base.height,base.rgba);
 }
}
const overview=readPng(guideDir+'/overview.png'),out=canvas(1920,1440),k=1440/overview.height;
paste(out,overview,0,0,k);
fill(out,1580,0,340,1440,[246,235,208,255]);fill(out,1580,0,5,1440,[122,82,51,255]);
text(out,'N48 VILLAGE',1605,26,3);text(out,'NORTH UP',1605,62,2);text(out,'CONCEPT / NOT GAME',1605,89,2);
text(out,'WORLD 2400 X 2200',1605,126,2);text(out,'TOWN 1800 X 1400',1605,151,2);
for(const [id,label,x,y] of pins){
 const px=Math.round(x*k),py=Math.round(y*k);ellipse(out,px,py,17,17,[67,44,37,255]);ellipse(out,px,py,14,14,[252,221,126,255]);const s=String(id).padStart(2,'0');text(out,s,px-11,py-7,2);
 const yy=198+(id-1)*46;ellipse(out,1621,yy+10,14,14,[252,221,126,255]);text(out,s,1610,yy+3,2);text(out,label,1644,yy+4,2);
}
text(out,'2X ART DIRECTION',1605,1325,2);text(out,'REVIEW PINS ONLY',1605,1353,2);text(out,'NO HUD / NO FINAL KIT',1605,1381,2);
writePng('docs/art-previews/n48-village-concept.png',out.width,out.height,out.rgba);
const heroFile='public/assets/hero_warrior_default_idle_2f.png',hero=crop(readPng(heroFile),0,0,64,64),heroScale=1.6875;
const comps=[];
for(const [name,foot] of [['gameview',[1090,700]],['market',[1070,736]]]){
 const s=readPng(guideDir+'/'+name+'.png'),d=canvas(1920,1080),sc=Math.max(1920/s.width,1080/s.height),dx=Math.round((1920-s.width*sc)/2),dy=Math.round((1080-s.height*sc)/2);
 paste(d,s,dx,dy,sc);
 // Small grounded shadow belongs only to this concept composite.
 for(let y=foot[1]-5;y<=foot[1]+5;y++)for(let x=foot[0]-27;x<=foot[0]+27;x++)if(((x-foot[0])/27)**2+((y-foot[1])/5)**2<1){const i=(y*d.width+x)*4;for(let c=0;c<3;c++)d.rgba[i+c]=Math.round(d.rgba[i+c]*.78);}
 paste(d,hero,Math.round(foot[0]-32*heroScale),Math.round(foot[1]-54*heroScale),heroScale);
 const f='docs/art-previews/n48-village-'+name+'.png';writePng(f,d.width,d.height,d.rgba);comps.push({file:f,source:guideDir+'/'+name+'.png',fit:{uniformScale:sc,offset:[dx,dy]},warrior:{source:heroFile,frame:0,frameSize:[64,64],sourceFeet:[32,54],scale:heroScale,expectedBodyScreenHeight:77.625,screenFeet:foot,sha256:sha(heroFile)}});
}
const files=['docs/art-previews/n48-village-concept.png',...comps.map(c=>c.file)];
const manifest={task:'N48',kind:'review-concept-only',approval:'owner-approved-as-is',approvalEvidence:'coord/codex-queue.md: owner approved N48 without changes on 2026-12-05 19:49 and authorized N50 production.',runtimeIntegration:'Concept direction approved; not a runtime capture or an integration claim.',notGameCapture:true,mapWorldSize:[2400,2200],walledTownWorldSize:[1800,1400],north:'up',overview:{file:files[0],source:guideDir+'/overview.png',sourceSize:[overview.width,overview.height],uniformScale:k,artBounds:[0,0,Math.round(overview.width*k),1440],legendBounds:[1580,0,340,1440]},pins:pins.map(([id,label,x,y,district,worldAnchor,worldSize])=>({id,label,district,sourcePin:[x,y],worldAnchor,worldSize,coordinatesArePlanningSuggestions:true})),cameraTarget:{screen:[1920,1080],worldHeight:640,worldScale:1.6875,hdArtScale:.84375,geometry:'Generated visual approximation; only composited Warrior scale is numerically exact.'},composites:comps,assets:files.map(f=>{const p=readPng(f);return {file:f,path:f,size:[p.width,p.height],alphaValues:[...new Set(p.rgba.filter((_,i)=>i%4===3))],sha256:sha(f)};}),sources:fs.readdirSync(guideDir).map(f=>({path:guideDir+'/'+f,sha256:sha(guideDir+'/'+f)}))};
const manifestFile='docs/art-previews/n48-village-concept.json';
const prior=fs.existsSync(manifestFile)?JSON.parse(fs.readFileSync(manifestFile,'utf8')):null;
if(prior?.qa&&manifest.assets.every(a=>prior.assets.some(p=>p.path===a.path&&p.sha256===a.sha256)))manifest.qa=prior.qa;
for(const a of manifest.assets)a.file=a.file.split('/').at(-1);
fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,2)+'\n');
console.log('N48 final review concepts:',files.map(f=>f+' '+sha(f)).join('\n'));
