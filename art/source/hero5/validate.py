"""Independent checks of delivered HERO5 raster files, not an art generator.

py -3.11 art/source/hero5/validate.py --files=file.png,file.png --pipeline-out=art/.scratch/hero5-art --out=docs/art-previews/hero5-qa.json
Requires Pillow. Run npm run art to the scratch output separately. Visual identity,
motion quality and semantic hand/emitter positions remain explicit visual checks.
"""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageChops

p = argparse.ArgumentParser()
p.add_argument('--root', default='.')
p.add_argument('--files', required=True)
p.add_argument('--pipeline-out')
p.add_argument('--out', required=True)
a = p.parse_args()
root = Path(a.root).resolve()
plan = json.loads((root / 'art/source/hero5/plan.json').read_text('utf8'))
specs = {x['file']: x for x in plan['assets']}
baseline_file = root / 'art/source/hero5/original-baseline.json'
baseline = {Path(x['file']).name: x['sha256'] for x in json.loads(baseline_file.read_text('utf8'))['files']} if baseline_file.exists() else {}
sha = lambda b: hashlib.sha256(b).hexdigest()
reports, class_colors = [], {}
for name in a.files.split(','):
    spec = specs[name]
    source = root / 'art/incoming' / name
    r = {'file': name, 'classId': spec['classId'], 'state': spec['state'], 'errors': []}
    reports.append(r)
    if not source.exists():
        r['errors'].append('MISSING'); continue
    r['sha256'] = sha(source.read_bytes())
    if baseline.get(name) == r['sha256']:
        r['errors'].append('UNCHANGED_PRE_HERO5_ASSET')
    im = Image.open(source).convert('RGBA')
    r['dimensions'] = list(im.size)
    if list(im.size) != spec['output']:
        r['errors'].append('SIZE'); continue
    alpha = set(im.getchannel('A').getdata())
    r['alpha'] = sorted(alpha)
    if not alpha <= {0, 255}: r['errors'].append('ALPHA')
    colors = {px[:3] for px in im.getdata() if px[3]}
    r['opaqueColors'] = len(colors)
    class_colors.setdefault(spec['classId'], set()).update(colors)
    if len(colors) > 64: r['errors'].append('COLORS')
    if spec['integerScale'] > 1:
        native = im.resize(tuple(spec['grid']), Image.Resampling.NEAREST)
        expanded = native.resize(im.size, Image.Resampling.NEAREST)
        # Ignore meaningless RGB values underneath fully transparent pixels.
        if ImageChops.difference(im, expanded).getbbox(alpha_only=False):
            for src, dst in zip(im.getdata(), expanded.getdata()):
                if (src[3] or dst[3]) and src != dst:
                    r['errors'].append('NOT_EXACT_INTEGER_GRID'); break
        frames = [native]
    else:
        native = im
        frames = [im.crop((i*192, 0, (i+1)*192, 192)) for i in range(spec['poses'])]
    r['frames'] = []
    for i, frame in enumerate(frames):
        bbox = frame.getchannel('A').getbbox()
        entry = {'index': i, 'bodyBoundsExclusive': list(bbox) if bbox else None,
                 'rgbaSha256': sha(frame.tobytes())}
        r['frames'].append(entry)
        if bbox is None: r['errors'].append(f'EMPTY_FRAME_{i}'); continue
        if bbox[0] < 2 or bbox[1] < 2 or bbox[2] > 190 or bbox[3] > 190:
            r['errors'].append(f'CLIPPED_MARGIN_{i}')
        if spec['state'] == 'idle' and not 145 <= bbox[3]-bbox[1] <= 165:
            r['errors'].append(f'NEUTRAL_HEIGHT_{i}')
        if spec['state'] == 'idle' and not 166 <= bbox[3]-1 <= 170:
            r['errors'].append(f'FEET_BASELINE_{i}')
        entry['registeredPoseSha256'] = sha(frame.crop(bbox).tobytes())
    if len({f['rgbaSha256'] for f in r['frames']}) != len(frames):
        r['errors'].append('DUPLICATE_FRAMES')
    if spec['state'] in {'run', 'attack', 'cast', 'death'} and len({f.get('registeredPoseSha256') for f in r['frames']}) < 2:
        r['errors'].append('TRANSLATED_STILL_NOT_ANIMATION')
    if a.pipeline_out:
        converted = root / a.pipeline_out / name
        r['pipelineOutput'] = str(converted)
        if not converted.exists(): r['errors'].append('PIPELINE_MISSING')
        else:
            output = Image.open(converted).convert('RGBA')
            r['pipelineOutputSha256'] = sha(converted.read_bytes())
            r['pipelineExactRGBA'] = output.size == native.size and output.tobytes() == native.tobytes()
            if not r['pipelineExactRGBA']: r['errors'].append('PIPELINE_PIXEL_MISMATCH')
    r['technicalPass'] = not r['errors']
union = {c: len(values) for c, values in class_colors.items()}
for r in reports:
    if union.get(r['classId'], 0) > 64:
        r['errors'].append('CLASS_SHARED_PALETTE_EXCEEDS_64'); r['technicalPass'] = False
report = {'task': 'HERO5', 'validatorVersion': 1, 'reviewer': 'Codex deputy independent raster check',
          'scope': [r['file'] for r in reports], 'planned': 35, 'checked': len(reports),
          'passed': sum(bool(r.get('technicalPass')) for r in reports),
          'paletteUnionPerClass': union, 'pipelineCompared': bool(a.pipeline_out),
          'technicalPass': all(r.get('technicalPass') for r in reports), 'assets': reports,
          'notAssessed': ['Visual identity/motion continuity', 'Semantic hand/emitter anchors',
                          'Runtime integration', 'Owner approval of delivered animation']}
out = root / a.out
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(report, indent=2, ensure_ascii=False)+'\n', encoding='utf8', newline='\n')
print(json.dumps({'checked': report['checked'], 'passed': report['passed'], 'classPalette': union,
                  'failures': [{'file': r['file'], 'errors': r['errors']} for r in reports if r['errors']],
                  'report': str(out)}, ensure_ascii=False))
raise SystemExit(0 if report['technicalPass'] else 1)
