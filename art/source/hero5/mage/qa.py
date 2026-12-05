"""HERO5 owned-art QA and native review; never writes runtime/registry/tools."""
from pathlib import Path
from PIL import Image,ImageDraw
import json,hashlib,math,sys
ROOT=Path(__file__).resolve().parents[4]
STATES=['idle','run','attack','cast','hurt','death','showcase']
def check(cls):
    mp=ROOT/f'docs/art-previews/hero5-{cls}.json';m=json.loads(mp.read_text());allcolors=set();results=[];pixels=0
    review=Image.new('RGB',(1536,len(STATES)*216),(76,93,62));mark=review.copy();draw=ImageDraw.Draw(review);mdraw=ImageDraw.Draw(mark)
    for row,state in enumerate(STATES):
        s=next(s for s in m['sheets'] if s['state']==state);s['anchorUnits']='nativeCellPixels'
        p=ROOT/s['file'];exp=Image.open(p).convert('RGBA');native=Image.open(ROOT/f'docs/art-previews/hero5-{cls}-{state}-native.png').convert('RGBA')
        got=Image.open(ROOT/'art/.scratch/hero5-core-check'/p.name).convert('RGBA');assert got.size==native.size and got.tobytes()==native.tobytes()
        assert hashlib.sha256(p.read_bytes()).hexdigest()==s['sha256'];pixels+=exp.width*exp.height
        if state=='showcase':assert exp.resize((192,192),Image.Resampling.NEAREST).tobytes()==native.tobytes()
        colors={c[:3] for c in native.get_flattened_data() if c[3]};allcolors|=colors;assert len(colors)<=64
        assert {c[3] for c in native.get_flattened_data()}<={0,255};assert s['semanticAnchorsReviewed']
        for out,d in [(review,draw),(mark,mdraw)]:
            out.paste(native,(0,row*216+20),native);d.text((2,row*216+2),state,fill='white')
        gems=[]
        gif=Image.open(ROOT/f'docs/art-previews/hero5-{cls}-{state}.gif');assert gif.n_frames==len(s['frames'])
        for f in s['frames']:
            i=f['cell'];im=native.crop((i*192,0,(i+1)*192,192));b=im.getbbox();assert b[0]>=2 and b[1]>=2 and b[2]<=190 and b[3]<=190
            g=f['grip'];box=f['fist'];assert len(box)==4 and box[0]<=g[0]<box[2] and box[1]<=g[1]<box[3]
            assert im.getpixel(tuple(g))[3]==255;assert isinstance(f['brimY'],int);assert im.getpixel(tuple(f['brimPoint']))[3]==255
            tip=f['weaponTip'];a=math.degrees(math.atan2(tip[0]-g[0],g[1]-tip[1]))%360;assert abs(a-f['angleDegrees'])<.011
            assert im.getpixel(tuple(tip))[3]==255
            for key in ['offhand','emitter']:
                if f.get(key) is not None:assert im.getpixel(tuple(f[key]))[3]==255,(cls,state,i,key,f[key])
            if f.get('offhand') is None:assert f.get('offhandReason')
            if f.get('offhandFist') is not None:
                bb=f['offhandFist'];q=f['offhand'];assert bb[0]<=q[0]<bb[2] and bb[1]<=q[1]<bb[3],(state,i,'offhand box')
            if cls=='mage' and f.get('gemCentre'):
                gx,gy=f['gemCentre'];n=0
                for yy in range(max(0,gy-9),min(192,gy+10)):
                    for xx in range(max(0,gx-9),min(192,gx+10)):
                        r,gg,bb,aa=im.getpixel((xx,yy));n+=bool(aa and bb>r*.94 and bb>gg*1.25 and r>60)
                assert n>=3,(state,i,'purple gem',n);gems.append(n)
            ox=i*192;oy=row*216+20;h=f['headBoxIncludingHat'];assert 0<=h[0]<h[2]<=192 and 0<=h[1]<h[3]<=192,(state,i,h)
            mdraw.rectangle((ox+box[0],oy+box[1],ox+box[2]-1,oy+box[3]-1),outline='magenta');mdraw.ellipse((ox+g[0]-1,oy+g[1]-1,ox+g[0]+1,oy+g[1]+1),fill='red');mdraw.ellipse((ox+tip[0]-1,oy+tip[1]-1,ox+tip[0]+1,oy+tip[1]+1),fill='cyan');mdraw.rectangle((ox+h[0],oy+h[1],ox+h[2]-1,oy+h[3]-1),outline='#66aaff');mdraw.line((ox+h[0],oy+f['brimY'],ox+h[2]-1,oy+f['brimY']),fill='yellow')
            for d in [draw,mdraw]:d.text((ox+2,oy+2),str(i),fill='white')
            gif.seek(i);assert abs(gif.info.get('duration',0)-f['durationMs'])<10
        s['pipeline']={'command':'npm run art -- --out=art/.scratch/hero5-core-check <owned class PNG>','result':'PASS native RGBA identical','nativePixelsCompared':native.width*native.height}
        s['sourceAssets']=[{'path':v,'sha256':hashlib.sha256((ROOT/v).read_bytes()).hexdigest()} for v in sorted({f.get('sourceAsset',s['raw']) for f in s['frames']})]
        (ROOT/f'art/source/hero5/{cls}/{state}-finishing.json').write_text(json.dumps(s,indent=2)+'\n')
        results.append({'state':state,'native':native.size,'export':exp.size,'colors':len(colors),'frames':len(s['frames']),'sha256':s['sha256'],'nativeRGBA':'identical','anchors':'opaque primary grip inside exclusive fist box; actual numeric brim and clockwise0up90right','purpleGemPixels':gems if gems else None})
    assert len(allcolors)<=64;mp.write_text(json.dumps(m,indent=2)+'\n');review.save(ROOT/f'docs/art-previews/hero5-{cls}-all-native.png');mark.save(ROOT/f'docs/art-previews/hero5-{cls}-anchors.png')
    run=Image.open(ROOT/f'docs/art-previews/hero5-{cls}-run-native.png').convert('RGBA')
    for kind,ids in [('near-far',[0,4]),('wrap',[6,7,0,1]),('down-pair',[1,5])]:
        out=Image.new('RGBA',(192*len(ids),216),(76,93,62,255));d=ImageDraw.Draw(out)
        for j,i in enumerate(ids):out.alpha_composite(run.crop((i*192,0,(i+1)*192,192)),(j*192,24));d.text((j*192+4,4),f'frame {i}',fill='white')
        out.save(ROOT/f'docs/art-previews/hero5-{cls}-run-{kind}.png')
    changed=5 if cls=='warrior' else 1;old=Image.open(ROOT/f'art/source/hero5/{cls}/run-before-pose{changed}-fix.png').convert('RGBA');diff=[]
    for i in range(8):diff.append(sum(a!=b for a,b in zip(old.crop((i*192,0,(i+1)*192,192)).get_flattened_data(),run.crop((i*192,0,(i+1)*192,192)).get_flattened_data())))
    assert all(v==0 for i,v in enumerate(diff) if i!=changed)
    qa={'class':cls,'PNG':7,'animationPoses':32,'showcase':1,'sharedColors':len(allcolors),'fullExportPixels':pixels,'alpha':'0/255','pipeline':'7/7 native RGBA identical','singlePoseRunFixChangedPixels':diff,'visualStatus':'Await deputy final run review; other six checked separately','status':'art created and checked locally; not integrated','assets':results}
    (ROOT/f'docs/art-previews/hero5-{cls}-qa.json').write_text(json.dumps(qa,indent=2)+'\n');print(json.dumps({k:v for k,v in qa.items() if k!='assets'}))
if __name__=='__main__':
    for cls in sys.argv[1:]:check(cls)
