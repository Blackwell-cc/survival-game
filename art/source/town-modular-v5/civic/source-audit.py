"""Read-only raw-source audit; no resizing, palette conversion or canonical writing."""
from pathlib import Path
from PIL import Image
from collections import Counter
import hashlib, json

ROOT = Path(__file__).resolve().parent
GENERATOR_ROOT = 'C:/Users/Phanu/.codex/generated_images/01a24a84-9219-7113-8fe1-602c6916b5e0/'
SPECS = {
 'guild': {
  'generatorFile': 'exec-96fab8aa-4cc9-486e-ae06-e557c32cb714.png',
  'normalizationTarget': [1152,1024], 'targetOrigin': [576,1008],
  'observedGroundFoot': [583,1159], 'doorBase': [591,1035], 'doorApproach': [592,1164],
  'approximateBlockingFootprint': [[106,1018],[1015,1031],[1275,885],[1275,1042],[1063,1125],[112,1125]],
  'issues': ['Tall finial near top; root visually confirmed complete, can add transparent margin during normalization.', 'Raw alpha has sub-255 core and faint colored fringe; binary alpha and palette are root-owned.']},
 'training': {
  'generatorFile': 'exec-0809d642-b4d7-4285-9784-04cec699e257.png',
  'normalizationTarget': [1024,896], 'targetOrigin': [512,880],
  'observedGroundFoot': [506,1095], 'doorBase': [513,998], 'doorApproach': [509,1103],
  'approximateBlockingFootprint': [[136,973],[846,958],[1189,905],[1189,1027],[850,1071],[137,1059]],
  'issues': ['Raw alpha has sub-255 core and faint fringe; binary alpha and palette are root-owned.']},
 'gate-south': {
  'generatorFile': 'exec-1e42c4b1-9e15-4c9c-9bdb-f0feda610813.png',
  'normalizationTarget': [1024,896], 'targetOrigin': [512,880],
  'observedGroundFoot': [670,1091], 'doorBase': None, 'doorApproach': [670,1100],
  'approximateBlockingFootprint': [[[47,995],[426,984],[430,1058],[350,1089],[125,1089],[47,1045]],[[892,984],[1267,995],[1286,1044],[1220,1089],[986,1089],[893,1055]]],
  'gateOpening': {'archCrown':[670,439], 'innerPassageRectangle':[438,700,905,1090], 'southApproach':[670,1100]},
  'issues': ['Opening is genuinely transparent, with rare alpha1 haze; no alpha above1 in measured interior rect. Binary normalization removes haze without inventing the hole.']},
 'watchtower': {
  'generatorFile': 'exec-a05a123f-2f48-4864-b336-398250e0f187.png',
  'normalizationTarget': [384,768], 'targetOrigin': [192,752],
  'observedGroundFoot': [500,1477], 'doorBase': [500,1390], 'doorApproach': [500,1490],
  'approximateBlockingFootprint': [[321,1312],[675,1312],[748,1380],[748,1433],[612,1471],[394,1468],[270,1409],[271,1357]],
  'issues': ['Generator RGB under alpha0 contains brown background. Actual-alpha composite is clean; do not flatten hidden RGB.', 'Tall original is1024x1536; root owns fit into384x768, no raw resizing done.', 'Raw alpha has sub-255 core; binary alpha and palette are root-owned.']},
 'wall_h': {
  'generatorFile': 'exec-ef9d3cc5-9a39-4902-acf4-d199f505a9fc.png',
  'normalizationTarget': [1024,512], 'targetOrigin': None,
  'observedGroundFoot': [760,768], 'doorBase': None, 'doorApproach': None,
  'connectionEndpoints': {'west':[142,740], 'east':[1385,740], 'overlapNativeHint':[20,30]},
  'approximateBlockingFootprint': [[57,712],[1436,711],[1480,663],[1480,719],[1435,767],[57,767]],
  'issues': ['Generator returned1536x1024 landscape rather than requested square; source retained without stretching.', 'Root revised target from384square to1024x512 for wall height consistent withPCbody150native. Origin must be measured after uniform fit.', 'Alpha0 hiddenRGB contains backdrop color; never flatten. Binary alpha/palette root-owned.']},
 'wall_v': {
  'generatorFile': 'exec-825230de-8805-4f38-bcb6-fc25df19361e.png',
  'normalizationTarget': [192,512], 'targetOrigin': None,
  'observedGroundFoot': [316,1948], 'doorBase': None, 'doorApproach': None,
  'connectionEndpoints': {'northGroundEstimatedOccluded':[393,675], 'southGround':[316,1948], 'northVisibleCap':[389,157], 'southVisibleCap':[317,1414], 'overlapNativeHint':[20,30]},
  'approximateBlockingFootprint': [[284,666],[487,641],[442,1924],[423,1948],[205,1948],[205,1871]],
  'issues': ['North ground extent is occluded by wall; listed north ground coordinate is a provisional projection, not a measured opaque pixel.', 'Long axis is almost vertical with small camera east-side offset, not diagonal45degrees.', 'Binary alpha/palette/physical connection measurement root-owned.']},
 'wall_corner': {
  'generatorFile': 'exec-03afb72c-19f2-4397-9304-4d44bffa6ad2.png',
  'normalizationTarget': [512,512], 'targetOrigin': None,
  'observedGroundFoot': [811,1137], 'doorBase': None, 'doorApproach': None,
  'connectionEndpoints': {'west':[74,1025], 'northGroundEstimatedOccluded':[1037,416], 'northVisibleCap':[1034,139], 'overlapNativeHint':[20,30]},
  'approximateBlockingFootprint': [[45,995],[467,991],[526,917],[1099,886],[1152,973],[1140,1065],[980,1136],[672,1136],[487,1065],[45,1054]],
  'issues': ['North stub ground partly occluded; root must derive final connection from uniform-fit output.', 'Round top floor is an integral battlement top, not ground or a terrain island.', 'Binary alpha/palette root-owned.']},
 'bridge_south': {
  'generatorFile': 'exec-83afbeb1-c2a7-43c2-aa07-a9ba45ea80f5.png',
  'normalizationTarget': [768,512], 'targetOrigin': None,
  'observedGroundFoot': [770,933], 'doorBase': None, 'doorApproach': None,
  'connectionEndpoints': {'northDeck':[768,198], 'southDeck':[770,925]},
  'approximateBlockingFootprint': [],
  'bridgeDeck': [[550,198],[986,198],[1040,908],[500,908]],
  'railPolygons': {
   'westMasonry':[[444,148],[550,148],[521,300],[495,928],[499,954],[373,966],[361,932],[369,742],[430,293]],
   'eastMasonry':[[986,148],[1090,148],[1093,291],[1166,742],[1175,932],[1160,966],[1038,966],[1035,923],[1008,301]]},
  'lampAnchors': {'northWest':[496,123], 'northEast':[1037,123], 'southWest':[427,720], 'southEast':[1108,720]},
  'issues': ['Master silhouette only. Root separates walkdeck and foreground rails using authored pixels/shared origin.', 'Rail polygons are provisional masonry boundaries and exclude lamp silhouettes; final masking requires pixel-level validation.', 'Flat deck has no arched hump or steps. Open north and south entries.', 'Alpha0 RGB contains halo color but actual-alpha review composite is clean.']},
}

def sha(path):
 return hashlib.sha256(Path(path).read_bytes()).hexdigest()

assets = []
for name, spec in SPECS.items():
 path = ROOT / f'{name}.raw.png'
 original = Path(GENERATOR_ROOT + spec['generatorFile'])
 im = Image.open(path).convert('RGBA')
 alpha = im.getchannel('A')
 counts = Counter(alpha.get_flattened_data())
 item = dict(spec)
 item.update(id=name, rawFile=path.name, promptFile=f'{name}.prompt.txt', sourceSHA256=sha(path), generatorOriginalPath=str(original), generatorOriginalSHA256=sha(original), originalByteExact=path.read_bytes()==original.read_bytes(), dimensions=list(im.size), mode=Image.open(path).mode, promptSHA256=sha(ROOT/f'{name}.prompt.txt'), alpha={'min':min(counts),'max':max(counts),'zeroPixels':counts[0],'full255Pixels':counts[255],'partialPixels':sum(v for k,v in counts.items() if 0<k<255),'histogram':dict(sorted(counts.items())),'bboxAlpha1':list(alpha.getbbox()),'bboxAlpha128':list(alpha.point(lambda x:255 if x>=128 else 0).getbbox()),'bboxAlpha250':list(alpha.point(lambda x:255 if x>=250 else 0).getbbox())})
 if name == 'gate-south':
  rect = (470,700,870,im.height)
  measured = Counter(alpha.crop(rect).get_flattened_data())
  cols = [x for x in range(500,840) if max(alpha.getpixel((x,y)) for y in range(600,im.height))==0]
  item['gateOpeningProof']={'sourceRectangle':list(rect),'alphaHistogram':dict(sorted(measured.items())),'maxAlpha':max(measured),'fullyZeroColumnsFromY600ToBottom':cols,'containsNoOpaqueRoadOrSill':max(measured)<=1}
 assets.append(item)

report = {
 'task':'TOWN-MODULAR-v5 Civic raw-source8', 'date':'2026-12-06',
 'status':'raw-source-only-not-normalized-not-runtime',
 'generator':'built-in image_gen.imagegen; transparent_background=true; one fresh call per object',
 'referenceRoles': {'structureAndMaterials':'art/source/town-reference-v4/reference.png', 'styleAndScale':'docs/art-previews/town-reference-v4-npc-hero-native.png'},
 'referencePixelsCroppedIntoAssets':False,
 'sourceCoordinatePolicy':'All listed geometry uses original raw pixels. Approximate visually observed hints only; root must locate physical anchors and colliders from final normalized pixels. Footprints exclude roof and steps but require final review.',
 'normalizerOwner':'root', 'rawPixelsUnmodified':True,
 'previewPolicy':'watchtower-alpha-review.preview.png and bridge_south-alpha-review.preview.png are actual-alpha composites on solid review background only, never canonical art.',
 'assets':assets,
}
(ROOT/'generation-manifest.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
print(json.dumps({'assets':len(assets),'originalByteExact':all(x['originalByteExact'] for x in assets),'gateOpeningMaxAlpha':assets[2]['gateOpeningProof']['maxAlpha'],'rawSHA256':{x['id']:x['sourceSHA256'] for x in assets}},indent=2))
