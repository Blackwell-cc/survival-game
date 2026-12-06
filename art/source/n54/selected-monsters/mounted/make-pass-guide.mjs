import {read,write,label} from '../../../map-poi/lib.mjs';
const p=read('art/source/n54/selected-monsters/mounted/raw/move-b-pass-original.png');
function line(a,b,c){const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));for(let j=0;j<=n;j++)p.rect(Math.round(a[0]+(b[0]-a[0])*j/n)-4,Math.round(a[1]+(b[1]-a[1])*j/n)-4,9,9,c);}
const far=[[853,785],[930,880],[900,975],[920,995]],near=[[879,786],[820,900],[810,1030],[808,1097]];
for(let i=0;i<3;i++)line(far[i],far[i+1],'#ff8b39');for(let i=0;i<3;i++)line(near[i],near[i+1],'#39f5ee');
label(p,'GUIDE ONLY: NEAR CYAN SUPPORTS - FAR ORANGE LIFTS',80,30,2);
write('art/source/n54/selected-monsters/mounted/move-A-pass-joint-guide.png',p);
