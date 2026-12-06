"""Independent Head audit of the four generated lair tiles; no image mutation."""
import hashlib
import itertools
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[4]
SOURCE = ROOT / 'art/source/n54/lair-ground/tiles-manifest.json'
OUT = ROOT / 'scratch/n54-lair-head/tiles'

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def rgba(path):
    return np.asarray(Image.open(path).convert('RGBA'))

manifest = json.loads(SOURCE.read_text(encoding='utf-8-sig'))
rows, arrays = [], []
for rec in manifest['records']:
    name = rec['file']
    native = ROOT / rec['native']['path']
    candidate = ROOT / rec['candidate']['path']
    selected = ROOT / 'art/incoming' / name
    converted = OUT / name
    assert sha(native) == rec['native']['sha256']
    assert sha(candidate) == rec['candidate']['sha256'] == sha(selected)
    assert sha(ROOT / rec['raw']['path']) == rec['originalSHA256'] == rec['raw']['sha256']
    for ref in rec['references']:
        assert sha(ROOT / ref['path']) == ref['sha256']
    prompt = (ROOT / rec['promptFile']['path']).read_text(encoding='utf-8-sig').replace('\r\n', '\n')
    assert prompt == rec['literalPrompt']
    n, c, o = rgba(native), rgba(candidate), rgba(converted)
    assert n.shape == (128, 128, 4) and c.shape == (512, 512, 4)
    assert np.array_equal(np.repeat(np.repeat(n, 4, axis=0), 4, axis=1), c)
    assert np.array_equal(n, o)
    assert np.all(n[:, :, 3] == 255)
    colors = np.unique(n[:, :, :3].reshape(-1, 3), axis=0)
    assert len(colors) <= 32 and not np.any(np.all(colors == 0, axis=1))
    luminance = n[:, :, :3] @ np.array([.2126, .7152, .0722])
    rows.append({'file': name, 'canonicalSHA256': sha(selected), 'nativeSHA256': sha(native),
                 'convertedSHA256': sha(converted), 'nativeSize': [128, 128],
                 'candidateSize': [512, 512], 'colors': len(colors), 'alpha': [255],
                 'fullRGBAExact': True, 'integer4xExact': True,
                 'luminanceMean': float(luminance.mean()),
                 'interior12Mean': float(luminance[12:-12, 12:-12].mean())})
    arrays.append(n)

assert len(rows) == 4
for a, b in itertools.product(arrays, repeat=2):
    assert np.array_equal(a[:, -1], b[:, 0])
    assert np.array_equal(a[-1], b[0])
for a, b, c, d in itertools.product(arrays, repeat=4):
    assert np.array_equal(a[-1, -1], b[-1, 0])
    assert np.array_equal(a[-1, -1], c[0, -1])
    assert np.array_equal(a[-1, -1], d[0, 0])

views = ['n54-lair-ground-tiles-atlas.png', 'n54-lair-ground-tiles-random-mixes.png',
         'n54-lair-ground-tiles-pairs.png', 'n54-lair-ground-tiles-corners.png',
         'n54-lair-ground-tiles-gameview-1920.png']
report = {'task': 'N54-LAIR-GROUND-TILES', 'date': '2026-12-06',
          'reviewer': 'Head', 'sourceManifestSHA256': sha(SOURCE), 'passed': True,
          'files': rows, 'nativePixelsCompared': 65536, 'rgbaBytesCompared': 262144,
          'candidatePixelsChecked': 1048576, 'horizontalPairings': 16,
          'verticalPairings': 16, 'cornerCombinations': 256,
          'fullLuminanceSpread': max(r['luminanceMean'] for r in rows)-min(r['luminanceMean'] for r in rows),
          'interiorLuminanceSpread': max(r['interior12Mean'] for r in rows)-min(r['interior12Mean'] for r in rows),
          'headVisualReview': [{'file': 'docs/art-previews/'+v, 'sha256': sha(ROOT/'docs/art-previews'/v)} for v in views],
          'visualFinding': 'Quiet purple scorched paving; no hard tile border or alternating brightness band seen in native mixes and FHD actor composition. Visible paving repetition remains inherent to four reusable tiles.',
          'CodeACK': False, 'runtimeIntegrated': False, 'deployed': False,
          'scope': 'Four new ground tiles only; does not alter prior scene1 integration report or approve final lair layout.'}
target = ROOT / 'docs/art-previews/n54-lair-tiles-head-qa.json'
target.write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
print('HEAD PASS: 4 tiles, 65,536 native pixels, all16H/16V/256corner combinations; '+str(target))
