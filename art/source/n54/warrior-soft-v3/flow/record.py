"""Preserve a built-in image_gen original and literal prompt; no generation API."""
from pathlib import Path
from PIL import Image
import json,hashlib,shutil,sys
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[4]
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
key,generated=sys.argv[1:];gp=Path(generated);raw=OWN/'raw'/f'{key}.raw.png';assert not raw.exists();shutil.copyfile(gp,raw);assert sha(raw)==sha(gp)
pp=OWN/'prompts'/f'{key}.txt';p=OWN/'generation.json';rows=json.loads(p.read_text(encoding='utf-8'));im=Image.open(raw).convert('RGBA');refs=['art/source/n54/warrior-soft-v3/references/owner-warrior-line-light.png','art/incoming/hero_warrior_legendary_attack_6f.png']
rows.append({'key':key,'tool':'builtin image_gen','transparentBackgroundRequested':True,'generatedAbsolutePath':gp.as_posix(),'originalSHA256':sha(gp),'rawPath':raw.relative_to(ROOT).as_posix(),'rawSHA256':sha(raw),'literalPrompt':pp.read_text(encoding='utf-8').strip(),'promptFile':pp.relative_to(ROOT).as_posix(),'references':[{'path':f,'sha256':sha(ROOT/f),'role':'colour/light/roundedshape language only, no pixels copied' if j==0 else 'actual unchanged checked Warrior body, scale/material compatibility only, no actor included'} for j,f in enumerate(refs)],'size':list(im.size),'rawAlphaExtrema':im.getchannel('A').getextrema(),'status':'candidate, native normalization/Head review pending'})
p.write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n');print(key,im.size,im.getchannel('A').getextrema(),sha(raw))
