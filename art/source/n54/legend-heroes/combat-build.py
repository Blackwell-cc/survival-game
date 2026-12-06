"""Pack actual generated combat poses with one consistent scale per sheet."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib,subprocess
from cover_common import class_outline_shade,clean_black_outer_edge
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[3];OUT=ROOT/'docs/art-previews'
plan=json.loads((OWN/'combat-plan.json').read_text(encoding='utf-8'));binding=json.loads((OWN/'base-motion-binding.json').read_text(encoding='utf-8'))
base=json.loads(subprocess.check_output(['git','show',binding['sourceCommit']+':'+binding['sourceManifest']],cwd=ROOT))
movement=json.loads((OUT/'n54-legend-hero-cover.json').read_text(encoding='utf-8'))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
result={'task':'N54 A5 combat source batch','cell':256,'groundOrigin':[128,192],'origin':[.5,.75],'drawScale':.5,
 'bodyHeight':150,'CodeAdapterAcknowledged':False,'runtimeActivated':False,'classes':{},'visualReview':'pending Head'}
groups=[]
for cls,states in plan['classes'].items():
    colours=movement['classes'][cls]['paletteRGB'];palette=Image.new('P',(1,1));palette.putpalette([v for c in colours for v in c]+colours[0]*(256-len(colours)))
    shade=class_outline_shade([tuple(c) for c in colours]);result['classes'][cls]={'states':{}}
    for state,spec in states.items():
        src=OWN/spec['source'];im=Image.open(src).convert('RGBA');scale=spec['uniformScale'];frames=[];registration=[]
        source_base=base['classes'][cls]['states'][state];assert len(spec['frames'])==len(source_base['frames'])
        for n,f in enumerate(spec['frames']):
            boot=im.getchannel('A').point(lambda a:255 if a>=230 else 0).crop(f['bootRoi']).getbbox();assert boot,(cls,state,n)
            ground_y=f['bootRoi'][1]+boot[3]
            crop=im.crop(f['crop']);crop.putalpha(crop.getchannel('A').point(lambda a:255 if a>=230 else 0))
            small=crop.resize((round(crop.width*scale),round(crop.height*scale)),Image.Resampling.LANCZOS)
            a=small.getchannel('A').point(lambda a:255 if a>=160 else 0)
            small=small.convert('RGB').quantize(palette=palette,dither=Image.Dither.NONE).convert('RGB');small.putalpha(a)
            pos=(round(128-(f['groundX']-f['crop'][0])*scale),round(192-(ground_y-f['crop'][1])*scale))
            cell=Image.new('RGBA',(256,256));cell.alpha_composite(small,pos)
            roi=f['bootRoi'];target_roi=[round((roi[0]-f['crop'][0])*scale)+pos[0],round((roi[1]-f['crop'][1])*scale)+pos[1],round((roi[2]-f['crop'][0])*scale)+pos[0],round((roi[3]-f['crop'][1])*scale)+pos[1]]
            sole=cell.getchannel('A').crop(target_roi).getbbox();assert sole
            correction=192-(target_roi[1]+sole[3]);assert abs(correction)<=2,(cls,state,n,'Ground registration wrong',correction)
            if correction:
                shifted=Image.new('RGBA',cell.size);shifted.alpha_composite(cell,(0,correction));cell=shifted;pos=(pos[0],pos[1]+correction)
            cell,changes=clean_black_outer_edge(cell,shade)
            bounds=cell.getbbox();assert bounds and bounds[0]>=2 and bounds[1]>=2 and bounds[2]<=254 and bounds[3]<=254,(cls,state,n,'ACTUAL EXTENT OUTSIDE SAFE CANVAS',bounds)
            frames.append(cell);registration.append({**f,'sourceSha256':sha(src),'sourceGround':[f['groundX'],ground_y],
                'uniformScale':scale,'placement':pos,'footRoundingCorrection':correction,'actualFootPixelRow':191,'actualBounds':bounds,'outlineCleanupPixels':changes,
                'frameSha256':hashlib.sha256(cell.tobytes()).hexdigest(),'sourceFrame':n})
        sheet=Image.new('RGBA',(256*len(frames),256))
        for n,frame in enumerate(frames):sheet.alpha_composite(frame,(n*256,0))
        p=OWN/'covers'/f'hero_{cls}_legendary_{state}_{len(frames)}f.png';sheet.save(p)
        result['classes'][cls]['states'][state]={'file':p.relative_to(ROOT).as_posix(),'sha256':sha(p),'cell':256,'frames':len(frames),
            'source':spec['source'],'sourceSha256':sha(src),'uniformScale':scale,'scaleBasis':spec['scaleBasis'],
            'fps':source_base['fps'],'durations':[f['durationMs'] for f in source_base['frames']],
            'releaseFrames':source_base.get('releaseFrames',[]),'loop':source_base.get('loop',False),'holdLast':source_base.get('holdLast',False),'registration':registration,
            'groundConvention':spec.get('groundConvention','measured supporting boot'),
            'frameSha256':[hashlib.sha256(f.tobytes()).hexdigest() for f in frames],
            'paletteSource':'selected class neutral64 shared with idle/run','outlineReplacementRGB':shade,'rigStatus':'pending actual selected-frame measurements'}
        groups.append((cls,state,frames))
contact=Image.new('RGBA',(1536,len(groups)*1100),(21,18,35,255));font=ImageFont.load_default(size=20);d=ImageDraw.Draw(contact)
for group,(cls,state,frames) in enumerate(groups):
    for n,f in enumerate(frames):
        x=(n%3)*512;y=group*1100+(n//3)*550;contact.alpha_composite(f.resize((512,512),Image.Resampling.NEAREST),(x,y))
        d.text((x+15,y+519),f'{cls} {state} {n}',font=font,fill='#efd99e')
contact.convert('RGB').save(OUT/'n54-legend-hero-combat-frames.png')
for state in sorted(set(g[1] for g in groups)):
    selected=[i for i,g in enumerate(groups) if g[1]==state]
    page=Image.new('RGB',(1536,1100*len(selected)),(21,18,35))
    for j,i in enumerate(selected):page.paste(contact.crop((0,i*1100,1536,(i+1)*1100)).convert('RGB'),(0,j*1100))
    page.save(OUT/f'n54-legend-hero-combat-{state}-frames.png')
with (OUT/'n54-legend-hero-combat.json').open('w',encoding='utf-8',newline='\n') as f:json.dump(result,f,indent=2);f.write('\n')
print(json.dumps({'packed':[(c,s) for c,s,_ in groups],'actualSafeBoundsPassed':True,'rig':'pending actual measurement'}))
