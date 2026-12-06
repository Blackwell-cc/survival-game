"""Pack image_gen artwork only. No procedural pose drawing. Run from repo root.
Full-resolution raw crops retained. Packing and visual landmarks live in packing.json.
"""
from PIL import Image
from pathlib import Path
import json,hashlib
ROOT=Path(__file__).resolve().parents[4];SOURCE=Path(__file__).resolve().parent
CLASS=SOURCE.name;OUT=ROOT/'art/incoming';PRE=ROOT/'docs/art-previews'
STATES={'idle':(4,2,2,167),'run':(8,4,2,83),'attack':(6,3,2,67),'cast':(6,3,2,67),'hurt':(2,2,1,100),'death':(6,3,2,100),'showcase':(1,1,1,0)}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def main():
 cfg=json.loads((SOURCE/'packing.json').read_text());poses={};prov={};placements={}
 for st,(n,cols,rows,ms) in STATES.items():
  path=SOURCE/f'{st}.raw.png'
  if not path.exists():continue
  raw=Image.open(path).convert('RGBA');w,h=raw.size;fs=[];pr=[];pl=[];c=cfg[st]
  for i in range(n):
   frameRaw=raw;fw=w;fh=h;fc=cols;fr=rows;fi=i;fp=path
   override=c.get('tileOverrides',{}).get(str(i))
   if override:
    fp=SOURCE/override['file'];frameRaw=Image.open(fp).convert('RGBA');fw,fh=frameRaw.size;fc,fr=override['grid'];fi=override['index']
   x=fi%fc;y=fi//fc;rect=(x*fw//fc,y*fh//fr,(x+1)*fw//fc,(y+1)*fh//fr)
   rect=tuple(c.get('sourceRects',{}).get(str(i),rect))
   tile=frameRaw.crop(rect);tile.putalpha(tile.getchannel('A').point(lambda a:255 if a>=c.get('alphaCutoff',128) else 0));box=tile.getbbox()
   if not box:raise ValueError(f'Empty {st} {i}')
   crop=tile.crop(box);rp=SOURCE/f'{st}.pose-{i:02}.png';crop.save(rp)
   scale=c['scales'][i] if 'scales' in c else c['scale'];ww=round(crop.width*scale);hh=round(crop.height*scale)
   if ww>188 or hh>184:raise ValueError(f'{st} {i} wrong scale/fit: {ww}x{hh}')
   small=crop.resize((ww,hh),Image.Resampling.LANCZOS);small.putalpha(small.getchannel('A').point(lambda a:255 if a>=c.get('alphaCutoff',128) else 0))
   bx=96-ww//2 if 'pivotX' not in c else round(96-(c['pivotX'][i]-box[0])*scale)
   by=c.get('topAlign',(185 if st=='showcase' else 168)-hh+1)+c.get('bob',[0]*n)[i]
   if bx<2 or bx+ww>190 or by<2:raise ValueError(f'Clipped {st} {i}: {bx},{by},{ww},{hh}')
   im=Image.new('RGBA',(192,192));im.paste(small,(bx,by));fs.append(im);pl.append([bx,by,ww,hh])
   pr.append({'cellIndex':i,'sourceFile':fp.relative_to(ROOT).as_posix(),'sourceFileSha256':sha(fp),'sourcePrompt':(SOURCE/(override.get('prompt',st+'.prompt.txt') if override else st+'.prompt.txt')).relative_to(ROOT).as_posix(),'sourceTile':rect,'sourceAlphaBounds':box,'rawPose':rp.relative_to(ROOT).as_posix(),'rawPoseSha256':sha(rp),'scale':scale,'placement':[bx,by]})
  poses[st]=fs;placements[st]=pl
  prov[st]={'raw':path.relative_to(ROOT).as_posix(),'sha256':sha(path),'prompt':(SOURCE/f'{st}.prompt.txt').relative_to(ROOT).as_posix(),'promptSha256':sha(SOURCE/f'{st}.prompt.txt'),'frames':pr}
 pixels=[p[:3] for fs in poses.values() for im in fs for p in im.get_flattened_data() if p[3]]
 if CLASS=='cleric':pixels.extend([p for p in pixels if p[2]>p[0]*1.35 and p[1]>p[0]*1.2 and p[2]>100]*20)
 train=Image.new('RGB',(len(pixels),1));train.putdata(pixels);pal=train.quantize(colors=64,method=Image.Quantize.MEDIANCUT)
 doc={'schemaVersion':2,'class':CLASS,'status':cfg.get('status'),'identityReview':cfg.get('identityReview'),'cell':[192,192],'groundPivot':[96,168],'neutralHeightTarget':150,'worldScale':0.5,'cameraScale':1.6875,'expectedScreenHeight':126.5625,'alpha':[0,255],'maxOpaqueColors':64,'angleConvention':'0 up,90 right,clockwise','boundsConvention':'[left,top,right,bottom] exclusive right/bottom, cell-local','generator':'built-in image_gen','provenance':prov,'states':{},'runReview':cfg.get('runReview'),'runtimeClaim':False,'knownLimits':cfg.get('knownLimits',[])}
 pack=[]
 for st,fs in poses.items():
  n,cols,rows,ms=STATES[st];sheet=Image.new('RGBA',(192*n,192));metas=[];rendered=[]
  for i,im in enumerate(fs):
   q=im.convert('RGB').quantize(palette=pal,dither=Image.Dither.NONE).convert('RGBA');q.putalpha(im.getchannel('A'));fs[i]=q;sheet.paste(q,(192*i,0))
   meta={'cellIndex':i,'durationMs':ms,'groundPivot':[96,185 if st=='showcase' else 168],'bodyBounds':list(q.getbbox()),**cfg[st].get('landmarks',[{}]*n)[i]}
   if not meta.get('headBoxIncludingBrim'):meta['landmarksStatus']='pending visual measurement - not production metadata'
   metas.append(meta);bg=Image.new('RGB',(192,192),'#27383a');bg.paste(q,mask=q.getchannel('A'));rendered.append(bg)
  path=OUT/f'hero_{CLASS}_default_{st}{"" if st=="showcase" else "_"+str(n)+"f"}.png'
  (sheet.resize((960,960),Image.Resampling.NEAREST) if st=='showcase' else sheet).save(path)
  native=Image.new('RGB',sheet.size,'#27383a');native.paste(sheet,mask=sheet.getchannel('A'));native.save(PRE/f'hero5-{CLASS}-{st}-native.png');native.resize((native.width*2,384),Image.Resampling.NEAREST).save(PRE/f'hero5-{CLASS}-{st}-2x.png')
  if n>1:
   dur=[ms]*n
   if st=='death':dur[-1]=1000
   rendered[0].save(PRE/f'hero5-{CLASS}-{st}.gif',save_all=True,append_images=rendered[1:],duration=dur,loop=0,disposal=2)
   screen=[im.resize((162,162),Image.Resampling.LANCZOS) for im in rendered]
   screen[0].save(PRE/f'hero5-{CLASS}-{st}-game-scale.gif',save_all=True,append_images=screen[1:],duration=dur,loop=0,disposal=2)
  doc['states'][st]={'file':path.relative_to(ROOT).as_posix(),'sha256':sha(path),'dimensions':list(Image.open(path).size),'integerUpscale':5 if st=='showcase' else 1,'loop':st in ['idle','run'],'completion':'loop' if st in ['idle','run'] else 'hold-last' if st=='death' else 'once-return-idle','releaseFrames':cfg[st].get('releaseFrames',[3] if st in ['attack','cast'] else []),'contactFrames':[2,3] if st=='attack' else [],'frames':metas,'uniqueFrames':len({f.tobytes() for f in fs})}
  row=Image.new('RGB',(1536,192),'#27383a');row.paste(native,(0,0));pack.append(row)
 review=Image.new('RGB',(1536,192*len(pack)),'#27383a')
 for i,row in enumerate(pack):review.paste(row,(0,i*192))
 review.save(PRE/f'hero5-{CLASS}-all-states.png')
 (PRE/f'hero5-{CLASS}.json').write_text(json.dumps(doc,indent=2)+'\n',encoding='utf-8')
 notes=(SOURCE/'handoff-notes.md').read_text() if (SOURCE/'handoff-notes.md').exists() else ''
 (PRE/f'hero5-{CLASS}.md').write_text(f'# HERO5 {CLASS.title()}\n\nExact owner-selected identity. Built-in image_gen; full prompts and full-resolution raw poses retained.\n\n192px cells, about150px neutral body, ground[96,168]. Draw0.5 × camera1.6875 →126.56screenpx at FHD. Showcase192 native body176 feet185 integer×5. Shared64-colour palette and binary alpha.\n\nRows: idle / run / attack / cast / hurt / death / showcase. JSON records source/output hashes, actual alpha bounds and landmark review status. GIFs repeat one-shot states for inspection; JSON specifies actual loop/once/hold. Art preview only, not runtime or playtest evidence.\n'+notes,encoding='utf-8')
 print(json.dumps({'class':CLASS,'states':list(poses),'placements':placements}))
if __name__=='__main__':main()
