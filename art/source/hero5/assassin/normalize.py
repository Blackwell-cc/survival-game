"""HERO5 source packing only. All rendered poses originate in built-in image_gen.
Run from repository root: py -3.11 art/source/hero5/assassin/normalize.py
Source crops remain full resolution for future packing; never paint/transform poses.
"""
from PIL import Image
from pathlib import Path
import json, hashlib, math

ROOT=Path(__file__).resolve().parents[4]
SOURCE=Path(__file__).resolve().parent
OUT=ROOT/'art/incoming'
PRE=ROOT/'docs/art-previews'
CELL=192; BASELINE=168; CENTER=96
STATES={'idle':(4,2,2,167,'loop')}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()

def main():
    poses={}; provenance={}
    for state,(count,cols,rows,ms,mode) in STATES.items():
        path=SOURCE/f'{state}.raw.png'
        if not path.exists():continue
        raw=Image.open(path).convert('RGBA'); w,h=raw.size;frames=[];pr=[]
        for i in range(count):
            x=i%cols;y=i//cols
            rect=(x*w//cols,y*h//rows,(x+1)*w//cols,(y+1)*h//rows)
            tile=raw.crop(rect);alpha=tile.getchannel('A').point(lambda a:255 if a>=128 else 0)
            box=alpha.getbbox()
            if not box:raise ValueError(f'Empty {state} {i}')
            tile.putalpha(alpha);crop=tile.crop(box)
            rawframe=SOURCE/f'{state}.pose-{i:02}.png';crop.save(rawframe)
            # Preserve all source pixels. Resize/crop/pack only, no procedural pose drawing.
            scale=150/crop.height
            ww=round(crop.width*scale);hh=round(crop.height*scale)
            if ww>188:scale=188/crop.width;ww=188;hh=round(crop.height*scale)
            small=crop.resize((ww,hh),Image.Resampling.LANCZOS)
            small.putalpha(small.getchannel('A').point(lambda a:255 if a>=128 else 0))
            canvas=Image.new('RGBA',(CELL,CELL));canvas.paste(small,(CENTER-ww//2,BASELINE-hh+1))
            frames.append(canvas)
            pr.append({'cellIndex':i,'sourceQuadrant':rect,'sourceAlphaBounds':box,'rawPose':str(rawframe.relative_to(ROOT)).replace('\\','/'),'rawPoseSha256':sha(rawframe),'scale':scale})
        poses[state]=frames;provenance[state]={'raw':str(path.relative_to(ROOT)).replace('\\','/'),'sha256':sha(path),'frames':pr}
    # One shared 64-colour opaque palette, no dither or semitransparent edge.
    pixels=[]
    for fs in poses.values():
        for im in fs:pixels.extend([p[:3] for p in im.getdata() if p[3]])
    training=Image.new('RGB',(len(pixels),1));training.putdata(pixels)
    palette=training.quantize(colors=64,method=Image.Quantize.MEDIANCUT)
    doc={'schemaVersion':1,'class':'assassin','status':'identity-test-awaiting-deputy-review','cell':[CELL,CELL],'groundPivot':[CENTER,BASELINE],'neutralHeightTarget':150,'worldScale':0.5,'cameraScale':1.6875,'expectedScreenHeight':126.5625,'alpha':[0,255],'maxOpaqueColors':64,'generator':'built-in image_gen','provenance':provenance,'states':{}}
    for state,fs in poses.items():
        count,cols,rows,ms,mode=STATES[state];sheet=Image.new('RGBA',(CELL*count,CELL));metas=[];rendered=[]
        for i,im in enumerate(fs):
            q=im.convert('RGB').quantize(palette=palette,dither=Image.Dither.NONE).convert('RGBA');q.putalpha(im.getchannel('A'));fs[i]=q
            sheet.paste(q,(CELL*i,0));bounds=q.getbbox()
            landmarks=[([42,19,128,78],[141,110],[94,111],[142,53]),([42,19,125,77],[142,109],[96,110],[143,52]),([43,19,123,75],[139,108],[97,108],[143,54]),([39,19,127,78],[142,110],[97,112],[146,51])]; head,grip,fist,tip=landmarks[i]
            metas.append({'cellIndex':i,'durationMs':ms,'groundPivot':[CENTER,BASELINE],'bodyBounds':list(bounds),'headBoxIncludingBrim':head,'grip':grip,'fist':fist,'offhand':fist,'weaponTip':tip,'emitter':None,'weaponAngleDegrees':-90,'pointsReview':'visually located on delivered 192px pixels; weaponTip is upper bow limb, not an emitter'})
            bg=Image.new('RGB',(CELL,CELL),'#27383a');bg.paste(q,mask=q.getchannel('A'));rendered.append(bg)
        path=OUT/f'hero_assassin_default_{state}_{count}f.png';sheet.save(path)
        native=Image.new('RGB',sheet.size,'#27383a');native.paste(sheet,mask=sheet.getchannel('A'));native.save(PRE/f'hero5-assassin-{state}-native.png')
        native.resize((native.width*2,native.height*2),Image.Resampling.NEAREST).save(PRE/f'hero5-assassin-{state}-2x.png')
        rendered[0].save(PRE/f'hero5-assassin-{state}.gif',save_all=True,append_images=rendered[1:],duration=ms,loop=0,disposal=2)
        screen=[im.resize((162,162),Image.Resampling.LANCZOS) for im in rendered]
        screen[0].save(PRE/f'hero5-assassin-{state}-game-scale.gif',save_all=True,append_images=screen[1:],duration=ms,loop=0,disposal=2)
        doc['states'][state]={'file':str(path.relative_to(ROOT)).replace('\\','/'),'sha256':sha(path),'dimensions':list(sheet.size),'loop':mode=='loop','completion':'loop','frames':metas,'uniqueFrames':len({f.tobytes() for f in fs})}
    (PRE/'hero5-assassin.json').write_text(json.dumps(doc,indent=2)+'\n',encoding='utf-8')
    (PRE/'hero5-assassin.md').write_text('# HERO5 Assassin identity check\n\nBuilt-in image_gen, exact owner-selected Assassin. Four newly rendered breathing poses.\n\n192 px cells; neutral height 150 px; feet 168; centre 96. Draw scale 0.5 × camera 1.6875 = 126.56 px body at FHD. Raw source and individual full-resolution poses are retained for repacking. Shared 64-colour palette, binary alpha.\n\nIdentity review pending deputy. This is an art preview, not runtime/playtest evidence. Landmarks visually located on the delivered 192px strip. Exact bounds derive from alpha.\n',encoding='utf-8')
    print(json.dumps({'states':list(poses),'output':str(path),'uniqueFrames':doc['states']['idle']['uniqueFrames']}))
if __name__=='__main__':main()
