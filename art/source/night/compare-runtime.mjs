import fs from 'node:fs';
const code=fs.readFileSync('tools/pixelate.mjs','utf8').replace(/main\(\); \/\/ last[^\n]*/,'export {readPng};');
const {readPng}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const assets=JSON.parse(fs.readFileSync('art/selected-assets.json','utf8')).assets.filter(a=>['native-sheet','exact-grid'].includes(a.mode));
const records=[];
for(const a of assets){
 if(!fs.existsSync(a.runtimeTarget)){records.push({task:a.task,file:a.file,result:'runtime-missing'});continue;}
 const p=readPng(a.file),r=readPng(a.runtimeTarget),[w,h]=a.nativeGrid,k=a.upscaleFactor??1;
 if(r.width!==w||r.height!==h){records.push({task:a.task,file:a.file,result:'runtime-size-differs',runtime:[r.width,r.height],native:[w,h]});continue;}
 let different=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*k*p.width+x*k)*4,j=(y*w+x)*4;
  if(p.rgba[i+3]!==r.rgba[j+3]||((p.rgba[i+3]||r.rgba[j+3])&&[0,1,2].some(c=>p.rgba[i+c]!==r.rgba[j+c])))different++;
 }
 records.push({task:a.task,file:a.file,result:different?'pipeline-pixel-difference':'native-pixels-match',differentPixels:different});
}
fs.mkdirSync('art/.scratch',{recursive:true});
fs.writeFileSync('art/.scratch/runtime-comparison.json',JSON.stringify(records,null,2)+'\n');
console.log(JSON.stringify({total:records.length,counts:records.reduce((a,r)=>(a[r.result]=(a[r.result]??0)+1,a),{}),differences:records.filter(r=>r.result!=='native-pixels-match')}));
