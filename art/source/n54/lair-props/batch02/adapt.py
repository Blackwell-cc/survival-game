"""Make self-contained batch02 technical scripts; batch01 remains frozen."""
from pathlib import Path
O=Path(__file__).resolve().parent
s=(O.parent/'batch01/build.py').read_text('utf8').replace("origin=[round((bodyBB[0]+bodyBB[2]-1)/2),h-1]", "origin=[round((int(xs.min())+int(xs.max()))/2),h-1]")
idx=s.index("savej(O/'manifest.json'")
s=s[:idx]+'''# Additional measured semantic metadata, no body pixel changes.
for spec,r in zip(CFG['assets'],records):
 if spec.get('extraReference'):
  r['references'].append(dict(bind(O/'raw'/spec['extraReference']),role='actual image4 input: newly generated leftpier masonry family only; corresponding rightpier newly authored'))
 if spec.get('archPierSide'):
  r['archPierSide']=spec['archPierSide'];r['passageSide']='right' if spec['archPierSide']=='left' else 'left';r['collisionMode']='separate-pier-only';r['noMiddleCollider']=True
 if spec.get('rawFireAttachment'):
  sc=r['normalization']['oneUniformBodyScale'];tx,ty=r['normalization']['sourceToNativeTranslation'];rawpoint=spec['rawFireAttachment'];point=[round(rawpoint[0]*sc+tx),round(rawpoint[1]*sc+ty)];bb=spec['rawBowlOpeningBounds'];bowl=[round(bb[0]*sc+tx),round(bb[1]*sc+ty),round(bb[2]*sc+tx),round(bb[3]*sc+ty)];assert IMAGES[r['file']].getpixel(tuple(point))[3]==255
  r['fireAttachment']={'native':point,'rawMeasuredPoint':rawpoint,'actualBodyAlpha':255,'feature':'visible inner bowl behind front prong','bowlOpeningBoundsNative':bowl,'foregroundRimOcclusionFromNativeY':point[1]+3,'worldOffsetFromGroundOrigin':[(point[j]-r['groundOrigin'][j])*.5 for j in range(2)],'expectedFireFile':'lair_fx_brazier_fire_4f.png','basePNGMustStayUnchanged':True};r['fireAttachmentNullReason']=None
''' +s[idx:]
(O/'build.py').write_text(s,encoding='utf8',newline='\n')
for f in ['audit.py','preview.py']:
 s=(O.parent/'batch01'/f).read_text('utf8')
 (O/f).write_text(s,encoding='utf8',newline='\n')
