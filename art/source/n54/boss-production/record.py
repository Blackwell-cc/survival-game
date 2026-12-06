"""Preserve built-in image_gen original bytes and literal prompt, never call an API."""
from pathlib import Path
from PIL import Image
import hashlib,json,shutil,sys
OWN=Path(__file__).resolve().parent;ROOT=OWN.parents[3]
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
key,generated,*refs=sys.argv[1:];gp=Path(generated);raw=OWN/'raw'/f'{key}.raw.png';pp=OWN/'prompts'/f'{key}.txt'
assert not raw.exists(),'Preserve history: refuse overwriting existing generated raw'
shutil.copyfile(gp,raw);assert sha(gp)==sha(raw);p=OWN/'generation.json';rows=json.loads(p.read_text(encoding='utf-8'))
rows.append({'key':key,'tool':'builtin image_gen','transparentBackgroundRequested':True,'generatedAbsolutePath':gp.as_posix(),'originalSHA256':sha(gp),'rawPath':raw.relative_to(ROOT).as_posix(),'rawSHA256':sha(raw),'size':list(Image.open(raw).size),'literalPrompt':pp.read_text(encoding='utf-8').strip(),'promptFile':pp.relative_to(ROOT).as_posix(),'references':[{'path':Path(r).as_posix(),'sha256':sha(ROOT/r),'role':'selected identity, material and fixed anatomy sampling reference; not an external IP source'} for r in refs],'status':'source candidate pending Head review; not runtime integration'})
p.write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n');print(key,sha(raw))
