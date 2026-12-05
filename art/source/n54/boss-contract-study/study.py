"""ONE existing neutral pose, two technical storage contracts. No new authored art/animation."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageChops
import hashlib, json, math, subprocess, shutil

OWN=Path(__file__).resolve().parent
ROOT=OWN.parents[3]
OUT=ROOT/'docs/art-previews'
SCRATCH=OWN/'scratch';SCRATCH.mkdir(exist_ok=True)
TILES=OWN/'tiles';TILES.mkdir(exist_ok=True)
RAW=ROOT/'art/source/n54/dragons/a-base.raw.png'
OPTIONS=ROOT/'art/source/n54/dragons/options.json'
RUNTIME=ROOT/'docs/art-previews/hero5-runtime-v2.json'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba_sha(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def write(p,data):
    with p.open('w',encoding='utf-8',newline='\n') as f:json.dump(data,f,indent=2,ensure_ascii=False);f.write('\n')

original_sha=sha(RAW)
original=Image.open(RAW).convert('RGBA')
option=next(x for x in json.loads(OPTIONS.read_text(encoding='utf-8')) if x['label']=='A')
runtime=json.loads(RUNTIME.read_text(encoding='utf-8'))
hero_meta=runtime['classes']['warrior']['states']['idle']
hero_path=ROOT/hero_meta['file'];assert sha(hero_path)==hero_meta['sha256']
hero=Image.open(hero_path).convert('RGBA').crop((0,0,192,192))
clean=original.copy();clean.putalpha(original.getchannel('A').point(lambda a:255 if a>=128 else 0))
source_bounds=clean.getbbox()
world_scale=option['worldPerRawPixel'];assert world_scale==.3
anchor=option['groundAnchorRaw'];assert anchor==[625,1191]

pre=[]
for density in [1,2]:
    cell=384*density;ground=[192*density,352*density];s=world_scale*density
    # Exact floating affine from source to common world frame, with transparent exterior.
    inverse=(1/s,0,anchor[0]-ground[0]/s,0,1/s,anchor[1]-ground[1]/s)
    im=clean.transform((cell,cell),Image.Transform.AFFINE,inverse,resample=Image.Resampling.BICUBIC,fillcolor=(0,0,0,0))
    im.putalpha(im.getchannel('A').point(lambda a:255 if a>=128 else 0))
    projected=[source_bounds[0]*s+ground[0]-anchor[0]*s,source_bounds[1]*s+ground[1]-anchor[1]*s,
               source_bounds[2]*s+ground[0]-anchor[0]*s,source_bounds[3]*s+ground[1]-anchor[1]*s]
    assert min(projected[:2])>=2 and max(projected[2:])<=cell-2,('Source cannot fit without changing scale',density,projected)
    pre.append((density,ground,im,inverse,projected))

# One palette trained on only opaque samples from BOTH density renders, not64/frame or64/tile.
samples=bytearray()
for _,_,im,_,_ in pre:
    for r,g,b,a in im.get_flattened_data():
        if a:samples.extend((r,g,b))
sample_count=len(samples)//3;training_width=1024;training_height=math.ceil(sample_count/training_width)
samples.extend(samples[-3:]*(training_width*training_height-sample_count))
training=Image.frombytes('RGB',(training_width,training_height),bytes(samples))
palette=training.quantize(colors=64,method=Image.Quantize.MEDIANCUT)
actors={};records={};colours=set()
for density,ground,im,inverse,projected in pre:
    alpha=im.getchannel('A');im=im.convert('RGB').quantize(palette=palette,dither=Image.Dither.NONE).convert('RGBA');im.putalpha(alpha)
    # Transparent RGB is explicitly zero, so reassembly proves allRGBA bytes, not just visible pixels.
    px=im.load()
    for y in range(im.height):
        for x in range(im.width):
            if px[x,y][3]==0:px[x,y]=(0,0,0,0)
    colours.update(p[:3] for p in im.get_flattened_data() if p[3])
    box=im.getbbox();assert box and box[0]>=2 and box[1]>=2 and box[2]<=im.width-2 and box[3]<=im.height-2
    assert set(im.getchannel('A').get_flattened_data())=={0,255}
    p=OWN/f'dragon-a-{im.width}-neutral.png';im.save(p,compress_level=9)
    actors[density]=im
    body=option['bodyBoundsAnnotated'];body_h=(body[3]-body[1])*world_scale
    records[str(density)]={'file':p.relative_to(ROOT).as_posix(),'sha256':sha(p),'rgbaSha256':rgba_sha(im),
        'canvas':[im.width,im.height],'nativePixelsPerWorldPixel':density,'drawScale':1/density,
        'groundOrigin':ground,'normalizedOrigin':[ground[0]/im.width,ground[1]/im.height],
        'rawPixelToNative':world_scale*density,'inverseAffine':inverse,'projectedSourceBounds':projected,
        'actualAlphaBounds':box,'actualVisibleWorldSize':[(box[2]-box[0])/density,(box[3]-box[1])/density],
        'outerMargins':[box[0],box[1],im.width-box[2],im.height-box[3]],
        'annotatedBodyWorldHeight':body_h,'bodyScreenHeightFHD':body_h*1.6875,
        'pngBytes':p.stat().st_size,'baseLevelRGBA8Bytes':im.width*im.height*4,
        'normalization':'Source alpha128 threshold; exact affine BICUBIC; alpha128 threshold; same shared64RGB palette, no dithering. No crop-to-fit or body-size reduction.'}
assert len(colours)<=64

high=actors[2];tiles=[];assembled=Image.new('RGBA',(768,768));flipped_tiles=Image.new('RGBA',(768,768))
for row in range(3):
    for col in range(3):
        rect=[col*256,row*256,(col+1)*256,(row+1)*256];tile=high.crop(rect)
        p=TILES/f'n54_study_dragon_a_r{row}_c{col}_1f.png';tile.save(p,compress_level=9)
        assembled.paste(tile,(col*256,row*256))
        flipped_tiles.paste(ImageOps.mirror(tile),(768-(col+1)*256,row*256))
        tiles.append({'row':row,'column':col,'file':p.relative_to(ROOT).as_posix(),'sha256':sha(p),
            'rgbaSha256':rgba_sha(tile),'sourceRect':rect,'cell':[256,256],'textureOrigin':[0,0],
            'localNativeTopLeft':[col*256-384,row*256-704],
            'localWorldTopLeft':[col*128-192,row*128-352],
            'flippedWorldTopLeft':[192-(col+1)*128,row*128-352],
            'opaquePixels':sum(p[3]!=0 for p in tile.get_flattened_data()),'pngBytes':p.stat().st_size})
assert assembled.tobytes()==high.tobytes()
assert flipped_tiles.tobytes()==ImageOps.mirror(high).tobytes()
reassembled_path=OWN/'dragon-a-768-reassembled.png';assembled.save(reassembled_path,compress_level=9)
assert sha(reassembled_path)==records['2']['sha256']

# Exercise the ACTUAL npm converter with explicit scratch output; never tools/src/public edits.
pipeline_out=SCRATCH/'pipeline';pipeline_out.mkdir(exist_ok=True)
cmd=['npm.cmd','run','art','--','--out='+str(pipeline_out)]+[str(ROOT/t['file']) for t in tiles]
result=subprocess.run(cmd,cwd=ROOT,capture_output=True,text=True,encoding='utf-8',errors='replace')
(SCRATCH/'pipeline-nine.log').write_text(result.stdout+result.stderr,encoding='utf-8',newline='\n')
assert result.returncode==0,(result.stdout,result.stderr)
pipeline_assembled=Image.new('RGBA',(768,768))
for tile in tiles:
    p=pipeline_out/Path(tile['file']).name
    assert sha(p)==tile['sha256']
    actual=Image.open(p).convert('RGBA');assert rgba_sha(actual)==tile['rgbaSha256']
    pipeline_assembled.paste(actual,(tile['column']*256,tile['row']*256))
assert pipeline_assembled.tobytes()==high.tobytes()
probe=SCRATCH/'n54_study_dragon_a_single_1f.png';shutil.copyfile(OWN/'dragon-a-384-neutral.png',probe)
failed=subprocess.run(['npm.cmd','run','art','--','--out='+str(SCRATCH/'single-probe-out'),str(probe)],cwd=ROOT,capture_output=True,text=True,encoding='utf-8',errors='replace')
assert failed.returncode!=0 and ('384' in failed.stdout+failed.stderr),failed.stdout+failed.stderr
(SCRATCH/'pipeline-384-expected-rejection.log').write_text(failed.stdout+failed.stderr,encoding='utf-8',newline='\n')

# Numeric software-sampler diagnostic only, NOT an engine screenshot or GPU seam benchmark.
whole_screen=high.resize((648,648),Image.Resampling.BILINEAR)
separate_screen=Image.new('RGBA',(648,648))
for tile in tiles:
    im=Image.open(ROOT/tile['file']).convert('RGBA').resize((216,216),Image.Resampling.BILINEAR)
    separate_screen.paste(im,(tile['column']*216,tile['row']*216))
sampling_mismatch=sum(a!=b for a,b in zip(whole_screen.get_flattened_data(),separate_screen.get_flattened_data()))
seam_distance=[]
for i,(a,b) in enumerate(zip(whole_screen.get_flattened_data(),separate_screen.get_flattened_data())):
    if a!=b:
        x=i%648;y=i//648;seam_distance.append(min(abs(x-v) for v in [215,216,431,432]) if min(abs(x-v) for v in [215,216,431,432])<min(abs(y-v) for v in [215,216,431,432]) else min(abs(y-v) for v in [215,216,431,432]))

font=ImageFont.load_default(size=24);small=ImageFont.load_default(size=18)
def place(dst,im,point,origin,scale):
    img=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.BILINEAR)
    dst.alpha_composite(img,(round(point[0]-origin[0]*scale),round(point[1]-origin[1]*scale)))
fhd=Image.new('RGBA',(1920,1080),(23,24,34,255));d=ImageDraw.Draw(fhd)
for x in range(0,1920,108):d.line((x,190,x,1000),fill='#242636')
for y in range(244,1000,108):d.line((0,y,1920,y),fill='#242636')
d.text((30,22),'N54 BOSS CONTRACT STUDY | SAME ONE SELECTED A NEUTRAL POSE',font=font,fill='#f1d49a')
d.text((30,63),'Technical normalization only. Not new art, production motion, engine confirmation, or runtime capture.',font=small,fill='#c6b9d7')
for i,density in enumerate([1,2]):
    x=i*960;r=records[str(density)];ground=[480+x,900]
    d.text((x+30,124),'384 SINGLE DENSITY / DRAW1' if density==1 else '768 DOUBLE DENSITY / DRAW0.5 / 9 TILES256',font=font,fill='#efdbac')
    place(fhd,actors[density],ground,r['groundOrigin'],1.6875/density)
    place(fhd,hero,(100+x,900),[96,169],.84375)
    d.line((x+25,900,x+930,900),fill='#77674d',width=1)
    d.text((x+27,946),'HERO5: body75world =126.56screen',font=small,fill='#ddcba6')
    d.text((x+27,976),f'Boss body330.9world =558.39screen | canvas384world | shared palette{len(colours)}',font=small,fill='#ddcba6')
d.line((960,106,960,1030),fill='#8c7050',width=2)
fhd.convert('RGB').save(OUT/'n54-boss-contract-study.png')

# Matched256-world crop: low256native -> nearest2; high512native -> exact1. Both512px detail.
world_crop=[90,8,346,264]
detail=Image.new('RGB',(1080,600),(23,24,34));dd=ImageDraw.Draw(detail)
for i,density in enumerate([1,2]):
    box=[v*density for v in world_crop];im=actors[density].crop(box).resize((512,512),Image.Resampling.NEAREST)
    bg=Image.new('RGBA',(512,512),(23,24,34,255));bg.alpha_composite(im)
    p=OUT/f'n54-boss-contract-study-detail-{384*density}.png';bg.convert('RGB').save(p)
    detail.paste(bg.convert('RGB'),(14+i*540,55));dd.text((14+i*540,12),'384: native x2' if density==1 else '768: native x1',font=font,fill='#efd6a3')
dd.text((14,575),'Same256-world detail crop. Full silhouette is intact in main proof; detail is a deliberate zoom.',font=small,fill='#c8b9d6')
detail.save(OUT/'n54-boss-contract-study-detail.png')

grid=Image.new('RGBA',(800,850),(23,24,34,255));grid.alpha_composite(high,(16,48));gd=ImageDraw.Draw(grid)
gd.text((16,12),'768 image / 3x3 logical256 cuts / ONE pose',font=font,fill='#efd6a3')
for k in range(4):
    gd.line((16+k*256,48,16+k*256,816),fill='#dbb371',width=1)
    gd.line((16,48+k*256,784,48+k*256),fill='#dbb371',width=1)
for t in tiles:gd.text((23+t['column']*256,55+t['row']*256),f"r{t['row']} c{t['column']}",font=small,fill='#fff1cd')
grid.convert('RGB').save(OUT/'n54-boss-contract-study-grid.png')

assert sha(RAW)==original_sha
report={'task':'N54-BOSS-CONTRACT-STUDY','status':'TECHNICAL_STUDY_ONLY','authoredNeutralPoses':1,'animatedFramesProduced':0,
 'generator':{'file':Path(__file__).relative_to(ROOT).as_posix(),'sha256':sha(Path(__file__))},
 'converterSnapshot':{'file':'tools/pixelate.mjs','sha256':sha(ROOT/'tools/pixelate.mjs'),'acceptedSheetCells':[48,64,96,128,160,192,256]},
 'PartBProductionReady':False,'CodeConfirmed':False,'canonicalIncomingFilesProduced':0,
 'source':{'file':RAW.relative_to(ROOT).as_posix(),'sha256':original_sha,'size':original.size,'sourceBytesUnchanged':True,
     'optionsFile':OPTIONS.relative_to(ROOT).as_posix(),'optionsSha256':sha(OPTIONS),'alpha128Bounds':source_bounds,
     'annotatedBodyBounds':option['bodyBoundsAnnotated'],'annotatedBodyWorldHeight':330.9,'rawGround':anchor,'rawToWorldScale':world_scale},
 'hero':{'file':hero_meta['file'],'sha256':sha(hero_path),'runtimeManifest':RUNTIME.relative_to(ROOT).as_posix(),'runtimeSha256':sha(RUNTIME),
     'cell':192,'frame':0,'bodyNative':150,'drawScale':.5,'cameraScale':1.6875,'bodyScreenNominal':126.5625,'groundOrigin':[96,169]},
 'sharedPaletteRGB':sorted(colours),'sharedPaletteCount':len(colours),'alphaLevels':[0,255],'normalizations':records,
 'tiles':tiles,'tests':{'wholeOuterMarginAtLeast2':True,'allTiles256':True,'sharedRGBCountAtMost64':True,
     'reassembledRGBAByteExact':True,'reassembledPNGByteExact':True,'reassembledRGBABytes':768*768*4,
     'wholeContainerMirrorRGBAExact':True,'npmNineReturnCode':result.returncode,'npmNineLog':result.stdout+result.stderr,
     'npmNinePNGBytesExact':True,'npmNineRGBAExact':True,'npmPipelineReassemblyExact':True,
     'single384ExpectedRejection':{'returnCode':failed.returncode,'stdout':failed.stdout,'stderr':failed.stderr}},
 'cost':{'perPoseRGBA8Bytes':{'single384':384*384*4,'tiled768':9*256*256*4},'baseLevelMemoryRatio':4,
     'perPoseTextureKeys':{'single384':1,'separateTilePNGs':9},'logicalQuads':{'single384':1,'tiled768':9},
     'tilePNGTotalBytes':sum(t['pngBytes'] for t in tiles),'actualGPUDrawCalls':'NOT MEASURED; depends on texture atlas and batching',
     'mipmapsAndRenderTextureCachesNotIncluded':True},
 'samplerDiagnostic':{'kind':'Pillow BILINEAR software proxy only, NOT Phaser/GPU test','screenScale':.84375,
     'wholeVsIndependentlyFilteredTileMismatchPixels':sampling_mismatch,
     'maximumDistanceFromInternalSeamPixels':max(seam_distance) if seam_distance else 0,
     'mainProofUses':'native reassembly before scale; does not claim seam-free independent engine textures'},
 'detail':{'worldCrop':world_crop,'outputPerFormat':[512,512],'lowNativeScale':2,'highNativeScale':1},
 'clockAndTransform':{'clockOwner':'ONE boss entity clock; choose state/frame once and update all9 tile UV/frame indices together',
     'nativeContainerChildren':'top-left tile offsets relative to [384,704], each child origin[0,0]',
     'containerScaleNormal':[.5,.5],'containerScaleFacingLeft':[-.5,.5],
     'flipRule':'Flip whole container around common world ground; do not flip each tileUV at unchanged positions or run nine actors.',
     'depthOwner':'ONE container depth from boss groundY; no per-tile depth/collision/HPbar',
     'collisionGeometry':'Code chooses world-space torso/feet footprint; wing/tail alpha box is not a collider.'},
 'implementationPending':['384 requires converter SHEET_CELLS384 and renderer manifest cell/drawScale/origin support.',
     '768 tiled accepts current256 COPY pipeline, but needs composite entity loader, one clock, whole-container flip and seam handling.',
     'For LINEAR sampling use neighbor-aware atlas gutters or stitch to one texture; native exactness alone is not proof of engine seam behavior.',
     'Code must select contract before motion production. No renderer/game changes made.']}
write(OUT/'n54-boss-contract-study.json',report)
print(json.dumps({'sourceUnchanged':True,'bodyWorld':330.9,'palette':len(colours),'singleBounds':records['1']['actualAlphaBounds'],
 'doubleBounds':records['2']['actualAlphaBounds'],'tiles':len(tiles),'reassemblyRGBAExact':True,'pipelineCOPY9':True,
 'single384RejectedAsExpected':True,'softwareSamplerMismatchPixels':sampling_mismatch,'PartBProduction':False}))
