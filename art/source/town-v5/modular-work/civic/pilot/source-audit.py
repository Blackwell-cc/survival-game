"""Read-only original-source audit for PROMPT63 PartA civic pilot. No normalization."""
from pathlib import Path
from PIL import Image
from collections import Counter
import hashlib, json

ROOT = Path(__file__).resolve().parent
GENERATOR_ROOT = Path('C:/Users/Phanu/.codex/generated_images/01a24a84-9219-7113-8fe1-602c6916b5e0')
SPECS = {
 'guild-pilot': {
  'generatorFile':'exec-9a7602a1-b156-4a3d-8517-6a29b0bffacd.png',
  'part':'A2-study-superseded', 'nativeTarget':[1560,880], 'worldTarget':[780,440],
  'groundFoot':[769,784], 'doorBase':[769,779], 'doorTop':[769,572], 'doorApproach':[769,800],
  'blockingFootprint':[[72,725],[1438,720],[1609,627],[1609,672],[1447,783],[73,779]],
  'lightPoints':[],
  'issues':['Canvas1672x941 has requested1.777landscape ratio, actual opaque silhouette1556x623 is2.498wide. Root must review aspect/scale without nonuniform stretching.', 'Large door visible height207raw; root must verify ~200native and hero150native at uniform normalization.', 'Fresh widened wings and low attached towers, not stretched first guild. No wide staircase.', 'Rawalpha core252/253 with fringe; binary alpha/palette root-owned.']},
 'guild-pilot-tall': {
  'generatorFile':'exec-7e88a384-21f9-4585-bfbd-e922363b35ce.png',
  'part':'A2-current-candidate-awaiting-root-final-fit', 'nativeTarget':[1560,880], 'worldTarget':[780,440],
  'editTargetRaw':'guild-pilot.raw.png', 'editTargetSHA256':'f5a59bb01f477c57dc15654290d711724eb36054a15366bfd98f5d7f3ee3fd98',
  'groundFoot':[733,929], 'doorBase':[733,913], 'doorTop':[733,704], 'doorApproach':[733,940],
  'blockingFootprint':[[124,871],[1379,871],[1495,794],[1495,833],[1379,929],[124,926]],
  'lightPoints':[],
  'uniformFitMath':{'sourceCore250Size':[1401,917], 'scaleTo1560x880':880/917, 'visibleNativeSize':[1401*880/917,880], 'visibleWorldSize':[1401*440/917,440], 'widthDifferenceFrom780Percent':((1401*440/917)/780-1)*100, 'doorHeightNativeApprox':209*880/917},
  'issues':['Tool produced actual contentaspect1.528 rather than requested1.75–1.90. With uniformheightfit visiblewidth672.24world is13.82percent below780 and height440world exact, withinCode15percent width/height tolerances. Root must verify final padding-fit does not shrink outside tolerance.', 'New two-full-storey walls, higher attached towers, deeper centralroof freshly rendered; no scriptstretch.', 'Door remains209raw tall approximately200.6native afterfit. No wide staircase.', 'Topfinialcore startsy13, shape complete but root may need canvasmargin.', 'Rawalpha core252/253 and edgefringe are normalizer-owned.']},
 'guild_stairs': {
  'generatorFile':'exec-549d6015-fd73-4eec-8b7b-a335086b1526.png',
  'part':'A2', 'nativeTarget':[640,300], 'worldTarget':[320,150],
  'groundFoot':[807,741], 'doorBase':None, 'doorApproach':None,
  'blockingFootprint':[],
  'walkPolygon':[[312,181],[1510,181],[1423,741],[189,741]],
  'connectionEndpoints':{'northLanding':[905,181], 'southExit':[807,741]},
  'cheekWallPolygons':{'west':[[220,139],[315,139],[282,264],[188,740],[74,741],[82,535]], 'east':[[1521,139],[1626,139],[1626,513],[1548,741],[1424,741],[1430,535]]},
  'lightPoints':[],
  'issues':['Six shallow straight risers, integral landing/side cheekwalls only. No guild/floor island.', 'Raw alpha is not finalbinary; root normalizes and measures physical walk entry/exit.']},
 'banner_pole': {
  'generatorFile':'exec-123d8019-c0ab-4a14-9f15-34df22f17977.png',
  'part':'A3', 'nativeTarget':[192,400], 'worldTarget':[96,200],
  'groundFoot':[286,1697], 'doorBase':None, 'doorApproach':None,
  'blockingFootprint':[[193,1648],[250,1587],[321,1586],[385,1648],[350,1672],[285,1697],[230,1675]],
  'bannerAttachment':[461,350], 'sunEmblemCenter':[471,687],
  'lightPoints':[],
  'issues':['Sun emblem visually has circle plus8short detached rays; no real religious symbol/letters.', 'No emissive light source; gold highlights are material reflection.', 'Root owns alpha/palette and final poleground measurement.']},
 'flower_bed_curved': {
  'generatorFile':'exec-930464aa-eb47-4c2f-82ce-1609849b83f5.png',
  'part':'A3', 'nativeTarget':[384,192], 'worldTarget':[192,96],
  'groundFoot':[887,707], 'doorBase':None, 'doorApproach':None,
  'blockingFootprint':[[103,492],[236,570],[424,645],[669,695],[917,707],[1197,677],[1454,607],[1678,493],[1640,436],[1428,530],[1187,598],[918,628],[666,615],[426,560],[235,482],[118,440]],
  'curveEndpoints':{'west':[137,499], 'east':[1643,499], 'frontMidpoint':[887,707]},
  'lightPoints':[],
  'issues':['One curved crescent with concave open back, pink/white/yellow flowers and foliage within low ivory wall.', 'Root owns final alpha/palette and collisioncurve.']},
}

def sha(path):
 return hashlib.sha256(path.read_bytes()).hexdigest()

assets=[]
for name,spec in SPECS.items():
 path=ROOT/f'{name}.raw.png'
 original=GENERATOR_ROOT/spec['generatorFile']
 prompt=ROOT/f'{name}.prompt.txt'
 im=Image.open(path).convert('RGBA')
 alpha=im.getchannel('A')
 counts=Counter(alpha.get_flattened_data())
 item=dict(spec)
 item.update(id=name,rawFile=path.name,promptFile=prompt.name,sourceSHA256=sha(path),promptSHA256=sha(prompt),generatorOriginalPath=str(original),generatorOriginalSHA256=sha(original),originalByteExact=path.read_bytes()==original.read_bytes(),dimensions=list(im.size),alpha={'zeroPixels':counts[0],'full255Pixels':counts[255],'partialPixels':sum(v for k,v in counts.items() if 0<k<255),'min':min(counts),'max':max(counts),'histogram':dict(sorted(counts.items())),'bbox250':list(alpha.point(lambda x:255 if x>=250 else 0).getbbox())})
 assets.append(item)

report={
 'task':'PROMPT63 TOWN-V5 PartA civic pilot4 with superseded guildstudy', 'date':'2026-12-06',
 'currentPilotAssets':['guild-pilot-tall','guild_stairs','banner_pole','flower_bed_curved'],
 'supersededStudyAssets':['guild-pilot'],
 'status':'raw-pilot-sources-awaiting-root-normalization-and-full-PartA-owner-review',
 'partBAndC':'HOLD until owner passes PartA; previous civic8 are held studies, not active canonical PartB.',
 'generator':'built-in image_gen.imagegen, one fresh toolcall per asset, transparent_background=true',
 'referenceRole':'Previously viewed reference village/materials and first guild style only. No reference pixels cropped, no firstguild stretching.',
 'targetAllowedDestination':'root to place accepted sources under art/source/town-v5 per PROMPT63; worker ownprefix is staging only.',
 'coordinatePolicy':'All anchors are provisional original raw pixels, not native or world. Root must locate final anchors/foot/physical shapes after uniform normalization.',
 'normalizerOwner':'root','rawPixelsUnmodified':True,
 'assets':assets,
}
(ROOT/'generation-manifest.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
print(json.dumps({'assets':len(assets),'originalByteExact':all(x['originalByteExact'] for x in assets),'rawSHA256':{x['id']:x['sourceSHA256'] for x in assets}},indent=2))
