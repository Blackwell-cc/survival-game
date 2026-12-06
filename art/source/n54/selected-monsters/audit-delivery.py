"""Independent native asset/converted bytes and manifest audit. Human review remains explicit."""
from pathlib import Path
from PIL import Image,ImageSequence
import argparse,json,hashlib,numpy as np
R=Path(__file__).resolve().parents[4];O=R/'docs/art-previews'
p=argparse.ArgumentParser();p.add_argument('--batch',required=True);p.add_argument('--converted',required=True);a=p.parse_args()
def read(p):return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def textsha(p):return hashlib.sha256(Path(p).read_text(encoding='utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode('utf8')).hexdigest()
prefix=f'n54-minions-batch{a.batch}';m=read(O/f'{prefix}.json');rows=[];palette={};total=0
for x in m['assets']:
 src=R/x['source'];inp=R/x['path'];out=Path(a.converted)/x['file'];assert sha(inp)==sha(src)==sha(out)==x['sha256'],x['file']
 im=Image.open(inp).convert('RGBA');b=np.asarray(im);assert list(im.size)==x['size']==[x['cell']*x['frameCount'],x['cell']]
 allowed={0,255} if x['kind']=='body' else {0,64,128,192,255};assert set(np.unique(b[:,:,3])).issubset(allowed)
 colors={tuple(v) for v in b[b[:,:,3]>0][:,:3]};assert len(colors)<=64
 assert im.tobytes()==Image.open(out).convert('RGBA').tobytes();total+=im.width*im.height;hs=[]
 for i,f in enumerate(x['frames']):
  frame=im.crop((i*x['cell'],0,(i+1)*x['cell'],x['cell']));h=hashlib.sha256(frame.tobytes()).hexdigest();hs.append(h);assert h==f['rgbaSHA256']
  bb=frame.getbbox();assert bb and min(bb[0],bb[1],x['cell']-bb[2],x['cell']-bb[3])>=2
  if x['kind']=='body':
   sf=x['sourceFrames'][i];source=Image.open(R/sf['file']).convert('RGBA');assert sha(R/sf['file'])==sf['sha256'];c=sf.get('cell',256);si=sf.get('frame',0);dx,dy=sf.get('paddingTranslationNative',[0,0]);native=np.asarray(source.crop((si*c,0,(si+1)*c,c)));mask=np.zeros((256,256),dtype=bool);mask[dy:dy+c,dx:dx+c]=native[:,:,3]>=128
   assert np.array_equal(np.asarray(frame)[:,:,3]>0,mask),'Body geometry changed: '+x['file']
 if x.get('heldDuplicateIdle'):assert len(set(hs))==1
 else:assert len(set(hs))==x['frameCount']
 if x['kind']=='body':palette.setdefault(x['monster'],set()).update(colors)
 rows.append({'file':x['path'],'sha256':sha(inp),'nativePixels':im.width*im.height,'colors':len(colors),'alpha':list(map(int,np.unique(b[:,:,3]))),'pipelineCOPY':True,'frameRGBAHashes':hs})
for role,c in palette.items():assert len(c)<=64,(role,len(c))
for s in m['sourceBindings']:
 assert (textsha(R/s['file']) if s.get('hashPolicy')=='sha256-utf8-lf' else sha(R/s['file']))==s['sha256'],s['file']
proof=read(O/f'{prefix}-gameproof.json');assert proof['visualPass'] is True,'Head must first open actual decoded proof'
for s in proof['sources']:
 assert (textsha(R/s['file']) if s.get('hashPolicy')=='sha256-utf8-lf' else sha(R/s['file']))==s['sha256'],s['file']
gif=R/proof['gif']['file'];assert sha(gif)==proof['gif']['sha256'];g=Image.open(gif);actual=[]
for i,f in enumerate(ImageSequence.Iterator(g)):
 h=hashlib.sha256(f.convert('RGBA').tobytes()).hexdigest();expected=proof['gif']['actualFrames'][i];assert h==expected['rgbaSHA256'] and f.info['duration']==expected['durationMs'];actual.append(h)
assert len(actual)==len(proof['gif']['actualFrames'])
report={'task':prefix+' Head final QA','artPass':True,'files':rows,'canonicalCount':len(rows),'nativePixelsCompared':total,'nativeRGBABytesCompared':total*4,'sourcePNGAndConvertedPNGByteExact':True,'wholeCreaturePaletteRGB':{k:len(v) for k,v in palette.items()},'actualGIFDecodedFrames':len(actual),'visualReview':{'reviewer':'Head','proof':proof['gif']['file'],'sha256':sha(gif),'checks':'Actual decoded full sequence; identity, weight/alternating contact, attack release, readable colours dark/grass, grounded mirrored attachments, no clipped weapons/banner.'},'manifest':{'file':f'docs/art-previews/{prefix}.json','sha256':textsha(O/f'{prefix}.json'),'hashPolicy':'sha256-utf8-lf'},'runtimeIntegrated':False,'CodeAdapterAcknowledged':False}
(O/f'{prefix}-head-qa.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n');print(json.dumps({k:report[k] for k in ['artPass','canonicalCount','nativePixelsCompared','wholeCreaturePaletteRGB','actualGIFDecodedFrames']}))
