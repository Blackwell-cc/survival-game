"""Technical source masks/palette/grid and diagnostic composition, never new prop painting."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib,math,shutil
O=Path(__file__).resolve().parent;ROOT=O.parents[4];OUT=ROOT/'docs/art-previews';CFG=json.loads((O/'config.json').read_text('utf8'));BATCH=CFG['batch'];PREFIX=f'n54-lair-props-batch{BATCH}';GEN=json.loads((O/'generated-paths.json').read_text('utf8'));N=O/'native';C=O/'candidates';M=O/'masks'
for p in [N,C,M,O/'references'] :p.mkdir(exist_ok=True)
FONT=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',17);SM=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',13);TITLE=ImageFont.truetype('C:/Windows/Fonts/tahoma.ttf',23)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba(im):return hashlib.sha256(im.convert('RGBA').tobytes()).hexdigest()
def rel(p):return Path(p).relative_to(ROOT).as_posix()
def bind(p):return {'path':rel(p),'sha256':sha(p)}
def savej(p,d):Path(p).write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
def bbox(m):return Image.fromarray(np.where(m,255,0).astype('uint8')).getbbox()
def hull(points):
 p=sorted(set(tuple(map(int,x)) for x in points));cross=lambda o,a,b:(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
 if len(p)<3:return [list(x) for x in p]
 lo=[];hi=[]
 for x in p:
  while len(lo)>1 and cross(lo[-2],lo[-1],x)<=0:lo.pop()
  lo.append(x)
 for x in reversed(p):
  while len(hi)>1 and cross(hi[-2],hi[-1],x)<=0:hi.pop()
  hi.append(x)
 return [list(x) for x in lo[:-1]+hi[:-1]]
refs=[ROOT/'art/source/n54/arena/lair-a-city-v2.raw.png',ROOT/'art/source/hero5/references/owner-five-heroes.png',ROOT/'art/incoming/hero_mage_legendary_idle_2f.png'];records=[];IMAGES={}
for spec in CFG['assets']:
 name=spec['file'];key=Path(name).stem;rawp=O/'raw'/name;assert sha(rawp)==sha(GEN[key]);raw=Image.open(rawp).convert('RGBA');a=np.array(raw);opaque=a[:,:,3]>=128
 # These polygons select only the existing generated floor-projection pixels.
 # They do not draw a new shadow. Raw body artwork remains original in raw/.
 selection=Image.new('L',raw.size);d=ImageDraw.Draw(selection)
 for poly in spec['shadowPolygons']:d.polygon([tuple(p) for p in poly],fill=255)
 shadow=opaque&(np.asarray(selection)>0);body=opaque&~shadow;body[spec['rawBodyBaseY']+1:]=False;bb=bbox(body);assert bb;w,h=spec['nativeSize'];scale=min((w-16)/(bb[2]-bb[0]),(h-12)/(bb[3]-bb[1]));dx=w/2-(bb[0]+bb[2]-1)/2*scale;dy=h-2-(bb[3]-1)*scale
 rawbody=np.array(raw);rawbody[:,:,3]=np.where(body,255,0);rawbody[~body]=0;source=Image.fromarray(rawbody);f=source.transform((w,h),Image.Transform.AFFINE,(1/scale,0,-dx/scale,0,1/scale,-dy/scale),resample=Image.Resampling.BICUBIC);aa=np.array(f);bm=aa[:,:,3]>=128;bbn=bbox(bm);delta=h-2-(bbn[3]-1)
 if delta:
  temp=Image.new('RGBA',(w,h));temp.alpha_composite(f,(0,delta));f=temp;aa=np.array(f);bm=aa[:,:,3]>=128;dy+=delta
 visible=aa[bm,:3];valid=visible[(visible.max(1)-visible.min(1)>5)&(visible.max(1)>8)];assert len(valid)
 train=Image.fromarray(valid.reshape(1,len(valid),3));pal=train.quantize(colors=47,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE);quant=f.convert('RGB').quantize(palette=pal,dither=Image.Dither.NONE).convert('RGBA');ba=np.array(quant);ba[:,:,3]=np.where(bm,255,0);ba[~bm]=0
 blackBody=(ba[:,:,:3]==0).all(2)&bm
 if blackBody.any():
  cols=np.unique(ba[bm,:3],axis=0);cols=cols[cols.sum(1)>0];dark=cols[np.argmin(cols@np.array([.2126,.7152,.0722]))];ba[blackBody,:3]=dark
 bodyNative=Image.fromarray(ba);bodyBB=bbox(bm);assert bodyBB[3]-1==h-2
 shNative=Image.new('L',(w,h));sourceShadowBB=bbox(shadow);shadowRecipe=None
 if sourceShadowBB:
  sx0,sy0,sx1,sy1=sourceShadowBB;crop=Image.fromarray(np.where(shadow,255,0).astype('uint8')).crop(sourceShadowBB);sw=max(1,round((sx1-sx0)*scale));sh=max(1,min(8,math.ceil(sw/16)));shadowCut=crop.resize((sw,sh),Image.Resampling.NEAREST);px=round(sx0*scale+dx);py=h-3-sh+1;shNative.paste(shadowCut,(px,py));shadowRecipe={'sourceBounds':list(sourceShadowBB),'sourceSelectedOpaquePixels':int(shadow.sum()),'bodyUniformScaleForX':scale,'flattenedNativeSize':[sw,sh],'nativeTopLeft':[px,py],'reason':'Contained down-right flattened floor-projection convention; resampled actual generated shadow mask, no new painted shadow.'}
 sh=np.array(shNative)>0;sh[:,:2]=False;sh[:,-2:]=False;sh[:max(0,h-12)]=False;sh[h-2:]=False;final=np.zeros((h,w,4),dtype=np.uint8);final[sh]=[0,0,0,255];final[bm]=ba[bm];image=Image.fromarray(final);black=(final[:,:,:3]==0).all(2)&(final[:,:,3]>0);bodyVisible=(final[:,:,3]>0)&~black;actualShadowBB=bbox(black);assert not((ba[:,:,:3]==0).all(2)&bm).any();assert all(y>=h-12 for y in np.where(black)[0]);assert set(np.unique(final[:,:,3])).issubset({0,255});colors={tuple(map(int,c)) for c in final[final[:,:,3]>0,:3]};assert len(colors)<=48
 image.save(N/name);image.resize((w*3,h*3),Image.Resampling.NEAREST).save(C/name);Image.fromarray(np.where(bodyVisible,255,0).astype('uint8')).save(M/f'{key}-body.png');Image.fromarray(np.where(black,255,0).astype('uint8')).save(M/f'{key}-shadow.png');IMAGES[name]=image
 baseDepth=max(8,min(32,round((bodyBB[3]-bodyBB[1])*.12)));ys,xs=np.where(bodyVisible&(np.indices(bodyVisible.shape)[0]>=h-2-baseDepth));foot=hull(np.stack([xs,ys],axis=1));origin=[round((int(xs.min())+int(xs.max()))/2),h-1]
 r={'key':key,'file':name,'candidateIncomingPath':rel(C/name),'candidateIncomingSHA256':sha(C/name),'nativePath':rel(N/name),'nativeSHA256':sha(N/name),'nativeSize':[w,h],'grid':[w,h],'scale':3,'integerEnlargement':3,'candidateSize':[w*3,h*3],'drawScale':.5,'worldSize':[w*.5,h*.5],'groundOrigin':origin,'normalizedOrigin':[origin[0]/w,origin[1]/h],'bodyBasePixelRow':h-2,'bodyBounds':list(bodyBB),'shadowBounds':list(actualShadowBB) if actualShadowBB else None,'shadowNullReason':None if actualShadowBB else 'No separate generated floor-projection pixels survive outside body after contained normalization.','blackBodyPixels':0,'blackShadowPixels':int(black.sum()),'shadowFlattenRecipe':shadowRecipe,'bodyMask':bind(M/f'{key}-body.png'),'shadowMask':bind(M/f'{key}-shadow.png'),'blockingFootprint':foot,'footprintMethod':'Measured convex hull of opaque lower contact base; excludes all selected black floor shadow. Art geometry proposal, Code validates map placement.','footprintExcludesShadow':True,'footprintVerticalDepthNative':baseDepth,'interaction':None,'interactionNullReason':'Decorative edge prop only; no invented interaction or loot rule.','door':None,'fireAttachment':None,'fireAttachmentNullReason':'This component has no fire socket.','paletteRGBCount':len(colors),'alphaValues':[0,255],'rgbaSha256':rgba(image),'raw':bind(rawp),'rawSize':list(raw.size),'generatedAbsolutePath':GEN[key],'originalSHA256':sha(GEN[key]),'literalPrompt':(O/'prompts'/f'{key}.txt').read_text('utf8').strip(),'promptFile':bind(O/'prompts'/f'{key}.txt'),'references':[dict(bind(p),role=role) for p,role in zip(refs,['selected city material/camera only; never cropped into asset','owner-selected cluster finish only; no actor copied','actual actor detail density only; no actor generated'])],'normalization':{'sourceAlphaThreshold':128,'sourceAlphaBelow128Cleared':int(((a[:,:,3]>0)&(a[:,:,3]<128)).sum()),'sourceBodyBounds':list(bb),'sourceBodyBaseCropY':spec['rawBodyBaseY'],'rawShadowSelectionPolygons':spec['shadowPolygons'],'oneUniformBodyScale':scale,'sourceToNativeTranslation':[dx,dy],'bodyBlackRemappedPixels':int(blackBody.sum()),'paletteMaxBodyRGB':47,'noProcedurallyPaintedBodyOrShadow':True},'sourceOnly':True,'HeadAccepted':False,'CodeAcknowledged':False,'runtimeIntegrated':False,'newCanonical':0};records.append(r)
# Additional measured semantic metadata, no body pixel changes.
for spec,r in zip(CFG['assets'],records):
 if spec.get('extraReference'):
  r['references'].append(dict(bind(O/'raw'/spec['extraReference']),role='actual image4 input: newly generated leftpier masonry family only; corresponding rightpier newly authored'))
 if spec.get('archPierSide'):
  r['archPierSide']=spec['archPierSide'];r['passageSide']='right' if spec['archPierSide']=='left' else 'left';r['collisionMode']='separate-pier-only';r['noMiddleCollider']=True
 if spec.get('rawFireAttachment'):
  sc=r['normalization']['oneUniformBodyScale'];tx,ty=r['normalization']['sourceToNativeTranslation'];rawpoint=spec['rawFireAttachment'];point=[round(rawpoint[0]*sc+tx),round(rawpoint[1]*sc+ty)];bb=spec['rawBowlOpeningBounds'];bowl=[round(bb[0]*sc+tx),round(bb[1]*sc+ty),round(bb[2]*sc+tx),round(bb[3]*sc+ty)];assert IMAGES[r['file']].getpixel(tuple(point))[3]==255
  r['fireAttachment']={'native':point,'rawMeasuredPoint':rawpoint,'actualBodyAlpha':255,'feature':'visible inner bowl behind front prong','bowlOpeningBoundsNative':bowl,'foregroundRimOcclusionFromNativeY':point[1]+3,'worldOffsetFromGroundOrigin':[(point[j]-r['groundOrigin'][j])*.5 for j in range(2)],'expectedFireFile':'lair_fx_brazier_fire_4f.png','basePNGMustStayUnchanged':True};r['fireAttachmentNullReason']=None
savej(O/'manifest.json',{'task':'N54-LAIR-PROPS','batch':BATCH,'createdCandidates':len(records),'expectedProps':13,'sourceOnly':True,'newCanonical':0,'HeadAccepted':False,'CodeAcknowledged':False,'runtimeIntegrated':False,'builder':bind(Path(__file__)),'config':bind(O/'config.json'),'records':records})
print(json.dumps({'batch':BATCH,'candidates':len(records),'colors':[r['paletteRGBCount'] for r in records],'blackShadowPixels':[r['blackShadowPixels'] for r in records]}))
