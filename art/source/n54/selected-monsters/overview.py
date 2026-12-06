"""Four-character overview assembled from independently inspected canonical GIFs."""
from pathlib import Path
from PIL import Image,ImageSequence
import json,hashlib,subprocess
R=Path(__file__).resolve().parents[4];O=R/'docs/art-previews';S=R/'scratch/n54-minions-overview';S.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
sources={};decoded={}
for b in ['M1','M2']:
 p=O/f'n54-minions-batch{b}-gameproof.gif';q=O/f'n54-minions-batch{b}-gameproof.json';j=json.loads(q.read_text('utf8'));assert j['visualPass'] is True and sha(p)==j['gif']['sha256'];decoded[b]=[f.convert('RGB') for f in ImageSequence.Iterator(Image.open(p))];sources[b]={'file':p.relative_to(R).as_posix(),'sha256':sha(p)}
layout=[('axe','M1',0),('caster','M2',0),('mounted','M2',2),('brute','M1',2)]
for i in range(8):
 out=Image.new('RGB',(1920,540))
 for x,(role,b,row) in enumerate(layout):
  src=decoded[b][i%len(decoded[b])]
  for st in range(2):out.paste(src.crop((960,(row+st)*270,1440,(row+st+1)*270)),(x*480,st*270))
 out.save(S/f'input-{i}.png')
 if i==2:out.save(O/'n54-minions-four-gameproof.png')
p=O/'n54-minions-four-gameproof.gif';subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate','50/7','-i',str(S/'input-%d.png'),'-frames:v','8','-filter_complex','[0:v]split[a][b];[a]palettegen=max_colors=256:stats_mode=full[p];[b][p]paletteuse=dither=none','-loop','0',str(p)],check=True)
g=Image.open(p);assert g.n_frames==8;contact=Image.new('RGB',(1920,2160));frames=[]
for i,f in enumerate(ImageSequence.Iterator(g)):
 im=f.convert('RGB');assert f.info['duration']==140
 # Two half-width views per row, eight actual encoded frames.
 contact.paste(im.resize((960,270),Image.Resampling.LANCZOS),(i%2*960,i//2*270));frames.append({'index':i,'durationMs':140,'rgbaSHA256':hashlib.sha256(f.convert('RGBA').tobytes()).hexdigest()})
contact.crop((0,0,1920,1080)).save(S/'actual-decoded.png')
j={'task':'N54 selected four canonical overview','layout':['axe','caster','mounted HORSE knight','brute'],'rows':['move','attack'],'sourceGIFs':sources,'actualCanonical':20,'gif':{'file':p.relative_to(R).as_posix(),'sha256':sha(p),'actualFrames':frames,'durationMs':1120},'script':{'file':Path(__file__).relative_to(R).as_posix(),'sha256':sha(__file__)},'visualPass':None,'runtimeIntegrated':False,'CodeAdapterAcknowledged':False,'scope':'Overview of actual checked art GIFs on existing grass. ActualMage126.56screen at FHD; not recorded game footage.'}
(O/'n54-minions-four-gameproof.json').write_text(json.dumps(j,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n');print(json.dumps({'canonical':20,'overviewFrames':8,'bytes':p.stat().st_size}))
