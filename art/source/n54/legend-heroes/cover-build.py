"""Pack selected authored legendary poses; never procedural character/pose generation."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib
from cover_common import class_outline_shade,clean_black_outer_edge
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[3];OUT=ROOT/'docs/art-previews'
plan=json.loads((OWN/'cover-plan.json').read_text(encoding='utf-8'))
target=OWN/'covers';target.mkdir(exist_ok=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def write(p,data):
    with p.open('w',encoding='utf-8',newline='\n') as f:json.dump(data,f,indent=2);f.write('\n')
def exact_palette(im):
    colours=sorted({p[:3] for p in im.get_flattened_data() if p[3]})
    assert len(colours)<=64
    pal=Image.new('P',(1,1));flat=[v for c in colours for v in c]
    flat+=list(colours[0])*(256-len(colours));pal.putpalette(flat)
    return pal,colours
result={'task':'N54 A5 first source pose batch','cell':256,'bodyHeight':150,'groundOrigin':[128,192],'origin':[.5,.75],
 'footPixelRow':191,'drawScale':.5,'cameraScale':1.6875,'screenBodyHeight':126.5625,'CodeAdapterAcknowledged':False,
 'sourceBaseBinding':{'file':'art/source/n54/legend-heroes/base-motion-binding.json','sha256':sha(OWN/'base-motion-binding.json')},
 'visualMotionStatus':'Head and independent W2 passed first idle/run source batch69797d2; current followup only maps outerblack colour, pose and alpha unchanged',
 'motionReviewEvidence':{'sourceCommit':'69797d221b5b51d6cde5cf65bc6a4388d0be02cf','reviewers':['Head Codex','W2 independent review45fcc41'],'scope':'idle2/run4 first4 only','otherStatesAssessed':False},'classes':{}}
contact=Image.new('RGBA',(2048,1100),(21,18,35,255));d=ImageDraw.Draw(contact);font=ImageFont.load_default(size=18)
for row,(cls,spec) in enumerate(plan['classes'].items()):
    master=Image.open(OWN/f'{cls}-static-cover.png').convert('RGBA');palette,colours=exact_palette(master)
    outline_shade=class_outline_shade(colours)
    idle=Image.new('RGBA',(256,256));idle.alpha_composite(master,(0,23))
    idle,idle_edge_changes=clean_black_outer_edge(idle,outline_shade)
    assert idle.getbbox()[3]==192
    frames=[];calibrations=[]
    for n,key in enumerate(spec['keys']):
        p=OWN/key['source'];im=Image.open(p).convert('RGBA');cw=im.width//key['sourceColumns'];frame=key['sourceFrame']
        box=(cw*frame,0,cw*(frame+1),im.height);raw=im.crop(box)
        raw.putalpha(raw.getchannel('A').point(lambda a:255 if a>=230 else 0))
        scale=150/(key['footRow']-key['bodyTop']+1)
        small=raw.resize((round(raw.width*scale),round(raw.height*scale)),Image.Resampling.LANCZOS)
        alpha=small.getchannel('A').point(lambda a:255 if a>=160 else 0)
        small=small.convert('RGB').quantize(palette=palette,dither=Image.Dither.NONE).convert('RGB');small.putalpha(alpha)
        pos=(128-round(key['groundX']*scale),192-round((key['footRow']+1)*scale))
        cell=Image.new('RGBA',(256,256));cell.alpha_composite(small,pos)
        # Align the supporting boot, not a low sword tip; only rounding translation, never shape change.
        foot_roi=cell.getchannel('A').crop((94,168,188,220)).getbbox();assert foot_roi,(cls,n,'missing boot')
        correction=192-(168+foot_roi[3])
        if correction:
            aligned=Image.new('RGBA',cell.size);aligned.alpha_composite(cell,(0,correction));cell=aligned
        cell,edge_changes=clean_black_outer_edge(cell,outline_shade)
        bounds=cell.getbbox();assert bounds and bounds[0]>=2 and bounds[1]>=2 and bounds[2]<=254 and bounds[3]<=254,(cls,n,bounds)
        frames.append(cell)
        calibrations.append({**key,'sourceSha256':sha(p),'sourceCrop':box,'uniformReduction':scale,'placement':pos,
            'footRoundingCorrection':correction,'outlineCleanupPixels':edge_changes,'outlineReplacementRGB':outline_shade,'bounds':bounds,'frameSha256':hashlib.sha256(cell.tobytes()).hexdigest()})
    states={}
    for state,pics,ms in [('idle',[idle,idle],1000),('run',[frames[i] for i in plan['runOrder']],160)]:
        sheet=Image.new('RGBA',(256*len(pics),256))
        for n,pic in enumerate(pics):sheet.alpha_composite(pic,(256*n,0))
        name=f'hero_{cls}_legendary_{state}_{len(pics)}f.png';path=target/name;sheet.save(path)
        assert set(sheet.getchannel('A').get_flattened_data())=={0,255}
        assert {p[:3] for p in sheet.get_flattened_data() if p[3]}<=set(colours)
        states[state]={'file':path.relative_to(ROOT).as_posix(),'sha256':sha(path),'cell':256,'frames':len(pics),
            'frameMs':ms,'loop':True,'timelineOrder':plan['runOrder'] if state=='run' else [0,0],
            'authoredKeys':3 if state=='run' else 1,'frameSha256':[hashlib.sha256(p.tobytes()).hexdigest() for p in pics]}
    result['classes'][cls]={'paletteRGB':colours,'paletteSharedCount':len(colours),'states':states,'runSourceRegistration':calibrations,
        'neutralSourceSha256':sha(OWN/f'{cls}-static-cover.png'),'neutralSourceDelta':[0,23],
        'normalization':{'outlineReplacementRGB':outline_shade,'neutralOuterBlackPixelsChanged':idle_edge_changes,
            'rule':'Only opaqueRGB000 touching alpha0 mapped to existing darkpurple; interior/pupils/alpha/shape unchanged. Raw/static169 source retained.'}}
    for col,pic in enumerate([idle]+frames):
        contact.alpha_composite(pic.resize((512,512),Image.Resampling.NEAREST),(col*512,row*550))
        d.text((col*512+18,row*550+515),cls.upper()+' '+['HELD IDLE','A CONTACT','PASSING','B CONTACT'][col],font=font,fill='#efd99f')
contact.convert('RGB').save(OUT/'n54-legend-hero-cover-keys.png')
write(OUT/'n54-legend-hero-cover.json',result)
print(json.dumps({'files':4,'timelineFrames':12,'authoredBodyKeys':8,'visualMotion':'pending Head review','runtimeActivated':False}))
