# Read-only image deduplication audit: python scripts/audit-gallery-duplicates.py ROOT OUTPUT
# Perceptual candidates always require human/source verification. Do not delete files.
import json,hashlib,collections,itertools,sys
from PIL import Image,ImageOps
import numpy as np
from scipy.fft import dctn
from pathlib import Path
root=Path(sys.argv[1]).resolve()
output=Path(sys.argv[2])
data=json.loads((root/'metadata-data.js').read_text().removeprefix('window.TracklineMetaData=').strip().rstrip(';'))
refs=collections.defaultdict(list)
cache={}
def get(p):
 path=p.get('localPath')
 if not path:return None
 if path in cache:return cache[path]
 f=(root/path).resolve()
 if not f.is_relative_to(root/'assets') or not f.is_file():return None
 try:
  raw=f.read_bytes();im=ImageOps.exif_transpose(Image.open(f)).convert('RGB')
  thumb=im.resize((64,64),Image.Resampling.LANCZOS)
  arr=np.asarray(thumb).astype(np.float32)
  dct=dctn(np.asarray(thumb.convert('L').resize((32,32),Image.Resampling.LANCZOS)).astype(float),norm='ortho')[:8,:8].reshape(-1)[1:]
  ph=int(''.join(str(int(x)) for x in dct>np.median(dct)),2)
  v={'sha':hashlib.sha256(raw).hexdigest(),'pixelSha':hashlib.sha256(str(im.size).encode()+im.tobytes()).hexdigest(),'ph':ph,'w':im.width,'h':im.height,'thumb':arr}
  cache[path]=v;return v
 except Exception as ex:cache[path]=None;return None
def desc(owner,kind,i,p):
 return {'owner':owner,'kind':kind,'index':i,'path':p.get('localPath'),'source':p.get('page') or p.get('source') or p.get('url'),'url':p.get('url'),'alt':p.get('alt'),'declaredSha':p.get('localSha256')}
for oid,rec in data['artists'].items():
 for kind in ['photo','photos','groupContextPhotos']:
  rows=([rec[kind]] if kind=='photo' and rec.get(kind) else rec.get(kind,[]))
  for i,p in enumerate(rows):
   if isinstance(p,dict): refs[oid].append((desc(oid,kind,i,p),get(p)))
within=[]; candidates=[]; mismatches=[]; cross=collections.defaultdict(list); total=0;nolocal=0
for owner,photos in refs.items():
 for r,v in photos:
  total+=1
  if not v:
   nolocal+=1;continue
  if r['declaredSha'] and r['declaredSha']!=v['sha']:mismatches.append(r)
  if r['kind']!='groupContextPhotos':cross[v['sha']].append(r)
 for (a,x),(b,y) in itertools.combinations(photos,2):
  if a['kind']=='groupContextPhotos' or b['kind']=='groupContextPhotos' or not x or not y:continue
  if x['sha']==y['sha'] or x['pixelSha']==y['pixelSha']:
   within.append({'a':a,'b':b,'reason':'byte_identical' if x['sha']==y['sha'] else 'decoded_pixel_identical'})
   continue
  if a['source'] and a['source']==b['source']:
   reason='same_source_page_candidate'
  else:
   if (x['ph']^y['ph']).bit_count()>6:continue
   if abs((x['w']/x['h'])/(y['w']/y['h'])-1)>.15:continue
   reason='perceptual_candidate'
  candidates.append({'a':a,'b':b,'reason':reason,'hamming':(x['ph']^y['ph']).bit_count(),'normalizedRgbMae':round(float(np.abs(x['thumb']-y['thumb']).mean()),2)})
cross_owner=[{'sha':k,'refs':v} for k,v in cross.items() if len(set(x['owner'] for x in v))>1]
# audit local cover variant duplicates separately; same canonical art across tracks/releases is legitimate
covers=[]; covduplicates=[]; covvariants=0
for f in (root/'releases').glob('*.json'):
 try:d=json.loads(f.read_text())
 except:continue
 for r in d.get('releases',[]):
  cc=r.get('coverVersions') or r.get('coverVariants') or []
  if not isinstance(cc,list):continue
  # include main image only if distinct object references (main often repeats legitimate alternate entry)
  vv=[p for p in cc if isinstance(p,dict)]
  covvariants+=len(vv)
  for a,b in itertools.combinations(vv,2):
   if a.get('url') and a.get('url')==b.get('url') or a.get('localPath') and a.get('localPath')==b.get('localPath'):
    covduplicates.append({'file':f.name,'route':r.get('routeId'),'title':r.get('title'),'a':a,'b':b})
report={'refs':total,'owners':len(refs),'decodeUniquePaths':len(cache),'unavailableLocalRefs':nolocal,'shaMismatches':mismatches,'strictWithinGalleryDuplicates':within,'perceptualOrSourceCandidates':candidates,'crossOwnerExactSharedPhotos':cross_owner,'releaseCoverVariantCount':covvariants,'sameCoverReferencesWithinVariantList':covduplicates}
output.write_text(json.dumps(report,ensure_ascii=False,indent=2))
print({k:len(v) if isinstance(v,list) else v for k,v in report.items()})
print('within',[(x['a']['owner'],x['a']['path'],x['b']['path']) for x in within][:20])
print('cross',[(len(set(q['owner'] for q in x['refs'])),[q['owner'] for q in x['refs']][:6]) for x in cross_owner][:30])
print('strong',[(x['a']['owner'],x['a']['path'],x['b']['path'],x['normalizedRgbMae'],x['hamming']) for x in candidates if x['normalizedRgbMae']<10][:30])
