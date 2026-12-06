"""Independent R2 raster, immutable-asset and physical-join checks.

Run after the real art converter has written the changed files to an external
scratch directory. This checks authored pixels and pilot geometry, not gameplay.
"""
from pathlib import Path
import argparse
import hashlib
import json
import subprocess
import numpy as np
from PIL import Image

R = Path(__file__).resolve().parents[4]
D = R / 'docs/art-previews'


def sha(path):
    b = Path(path).read_bytes()
    if Path(path).suffix in ('.json', '.md', '.txt', '.py'):
        b = b.decode('utf-8-sig').replace('\r\n', '\n').replace('\r', '\n').encode()
    return hashlib.sha256(b).hexdigest()


def read(path):
    return json.loads(Path(path).read_text(encoding='utf-8-sig'))


def inside(point, poly):
    x, y = point
    result = False
    for i, (ax, ay) in enumerate(poly):
        bx, by = poly[i - 1]
        cross = (x - ax) * (by - ay) - (y - ay) * (bx - ax)
        if abs(cross) < 1e-5 and min(ax, bx)-1e-5 <= x <= max(ax, bx)+1e-5 and min(ay, by)-1e-5 <= y <= max(ay, by)+1e-5:
            return True
        if (ay > y) != (by > y) and x < (bx-ax)*(y-ay)/(by-ay)+ax:
            result = not result
    return result


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True, help='Actual npm converter output outside repo')
    args = ap.parse_args()
    out = Path(args.out).resolve()
    assert not out.is_relative_to(R.resolve()), 'Converter output must be outside repository'
    base = read(R / 'art/source/town-v5/round2/read-only-baseline.json')
    j = read(D / 'town-v5-pilot-assets.json')
    assets = {a['file']: a for a in j['assets']}
    ground = ['grass_fringe_a', 'grass_fringe_b', 'grass_fringe_c',
              'grass_fringe_corner_out', 'grass_fringe_corner_in', 'grass_fringe_curve',
              'grass_tuft_a', 'grass_tuft_b', 'grass_tuft_c', 'grass_tuft_d',
              'grass_a', 'grass_b', 'cobble_a', 'cobble_b']
    changed = ['art/incoming/prop_town5_guild_stairs.png'] + [
        'art/incoming/tile_town5_' + n + '.png' for n in ground]
    hall = 'art/incoming/prop_town5_guild_hall.png'
    if sha(R / hall) != base['guildHallOptionalRevision']['sha256']:
        changed.append(hall)
    for file, digest in base['unchangedAssets'].items():
        assert sha(R/file) == digest, ('Unrequested pilot asset changed', file)
    for file, digest in base['selectedRegistryBindings'].items():
        assert sha(R/file) == digest, ('Registry changed', file)
    assert j['actors'] == base['actors'], 'Actor source, position, scale or pose changed'
    assert sha(R/j['sourceStructure']) == base['structureSHA256']
    placements_before = read(R/'art/source/town-v5/round2/placement-baseline.json')['pilotPlacements']
    current_placements = [(e['id'], tuple(e['footWorld'])) for e in j['pilotPlacements']]
    for old in placements_before:
        if old['id'] != 'guild_hall':
            assert (old['id'], tuple(old['footWorld'])) in current_placements, ('Original prop moved', old)
    before = {v['file']: v for v in base['viewsBefore']}
    for v in j['views']:
        old = before[v['file']]
        for k in ['size', 'cameraZoom', 'cameraCenterWorld', 'visibleWorld',
                  'worldRect', 'heroNativeBody150ScreenPixels']:
            assert v[k] == old[k], ('Camera changed', v['file'], k)
        assert sha(R/v['file']) == v['sha256']
        assert list(Image.open(R/v['file']).size) == v['size']
    checks = []
    for file in changed:
        a = assets[file]
        n = Image.open(R/a['nativeFile']).convert('RGBA')
        raw = Image.open(R/file).convert('RGBA')
        converted = Image.open(out/Path(file).name).convert('RGBA')
        assert list(n.size) == a['grid']
        assert a['worldSize'] == [n.width/2, n.height/2]
        assert raw.size == (n.width*2, n.height*2)
        assert raw.tobytes() == n.resize(raw.size, Image.Resampling.NEAREST).tobytes()
        assert converted.size == n.size and converted.tobytes() == n.tobytes()
        arr = np.asarray(n)
        alpha = np.unique(arr[:, :, 3]).tolist()
        assert set(alpha) <= {0, 255}
        assert np.all(arr[arr[:, :, 3] == 0] == 0)
        colors = len(np.unique(arr[arr[:, :, 3] > 0, :3], axis=0))
        assert colors <= a['paletteMax']
        assert sha(R/file) == a['sha256']
        assert hashlib.sha256(n.tobytes()).hexdigest() == a['nativeRgbaSha256']
        checks.append(dict(file=file, size=list(n.size), colors=colors, alpha=alpha,
                           sha256=sha(R/file), fullConverterRGBAExact=True, exactInput2x=True))
    stairs = assets['art/incoming/prop_town5_guild_stairs.png']
    hall_a = assets[hall]
    p = {e['id']: e['footWorld'] for e in j['pilotPlacements']}
    sa, ha = stairs['anchors'], hall_a['anchors']
    assert sa['units'] == 'nativePixels'
    assert 32 <= sa['hallSeatY'] <= 48, '16–24 world units underlap'
    door = [(p['guild_hall'][i]-p['guild_stairs'][i])*2 +
            ha['door'][i]-ha['origin'][i]+sa['origin'][i] for i in range(2)]
    top = sa['topStepCentre']
    assert (top[1]-door[1])/2 >= 60, 'Door-to-top-step landing must be >=60world'
    assert 40 <= sa['retainingFaceHeightWorld'] <= 60
    start = np.asarray(door, dtype=float)
    end = np.asarray(sa.get('footBottom', sa['origin']), dtype=float)
    native = np.asarray(Image.open(R/stairs['nativeFile']).convert('RGBA'))
    for t in np.linspace(0, 1, 97):
        pt = (start*(1-t)+end*t).tolist()
        assert inside(pt, sa['walkableTopPolygon']), ('Walk corridor gap', pt)
        assert not inside(pt, sa['blockLeftPolygon'])
        assert not inside(pt, sa['blockRightPolygon'])
        x, y = (round(v) for v in pt)
        assert native[y, x, 3] == 255, ('Transparent door/stairs gap', pt)
        assert np.any(native[y, x, :3] != 0), ('Shadow used instead of walk surface', pt)
    report = dict(task='TOWN-V5 PartA R2 Head independent audit', technicalPass=True,
                  changedFiles=checks, nativePixelsCompared=sum(np.prod(c['size']).item() for c in checks),
                  immutablePilotAssets=len(base['unchangedAssets']), actorBindings=3,
                  unchangedCameras=3, registryUnchanged=True,
                  doorProjectedNative=door, landingDepthWorld=(top[1]-door[1])/2,
                  hallSeatYNative=sa['hallSeatY'], worldRouteSamples=97,
                  retainingFaceHeightWorld=sa['retainingFaceHeightWorld'],
                  originalPropPlacementsPreserved=True,
                  actualOpaqueWalkSurface=True, wallBlocksExcludeRoute=True,
                  visualReviewPending=True, runtimeTested=False, ownerApproved=False,
                  PartBAndCAllowed=False, sourceManifestSHA256=sha(D/'town-v5-pilot-assets.json'))
    (D/'town-v5-r2-head-qa.json').write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n',
                                         encoding='utf-8', newline='\n')
    print(json.dumps({k: v for k, v in report.items() if k not in ['changedFiles']}))


if __name__ == '__main__':
    main()
