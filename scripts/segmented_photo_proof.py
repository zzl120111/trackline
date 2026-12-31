"""Strict proof shared by stats code; original is whole exact Pages image, raw only exists as parts."""
import re
H=re.compile(r'^[a-f0-9]{64}$');C=re.compile(r'^[a-f0-9]{40}$')
BASE='https://zzl120111.github.io/trackline-media-photos/'
RAW='https://raw.githubusercontent.com/zzl120111/trackline-media-photos/'
CC=re.compile(r'^https://creativecommons\.org/licenses/(?:by|by-sa)/(?:2\.0|2\.5|3\.0|4\.0)/?$')
def segmented_native_proven(p,archive_proof=None):
 try:
  q=p['segmentedArchive'];src=p['sourceSha256'];a=p['archiveOriginal'];d=p['repoDisplay']
  if not (q['schema']=='trackline-segmented-original-proof.v1' and H.fullmatch(src) and C.fullmatch(q['mediaCommit']) and H.fullmatch(q['manifestSha256']) and CC.fullmatch(p['licenseUrl'])):return False
  if p.get('strictHd') is not True or p.get('sourceOriginalFullFrame') is not True or p.get('strictArchivePending') is True or p.get('sourceRenditionOnly') is True or p.get('qualityExcluded') is True or p.get('identityExcluded') is True or p.get('rightsExcluded') is True:return False
  if not (q['sourceSha256']==src==a['originalSHA256']==a['sha256']==d['sha256'] and d['kind']==a['kind']=='segmented-native-original' and q['bytes']==d['bytes']==a['originalBytes'] and q['width']==d['width']==a['originalWidth']==p['w'] and q['height']==d['height']==a['originalHeight']==p['h']):return False
  if not isinstance(q['bytes'],int) or q['bytes']<=0 or min(q['width'],q['height'])<500:return False
  path=q['path'];m=re.fullmatch(r'(gen-[1-9][0-9]*|solo|unclassified)/originals/'+src+r'\.(?:jpg|jpeg|png|webp)',path)
  if not m or a['entry']!=path or q['assembledProof']['url']!=BASE+path or d['url']!=BASE+path or a['url']!=BASE+path:return False
  assembled=q['assembledProof']
  if not (assembled['httpStatus']==d['httpStatus']==200 and assembled['publicVerified'] is True and assembled['verifiedSha256']==src and assembled['verifiedBytes']==q['bytes'] and assembled['verifiedWidth']==q['width'] and assembled['verifiedHeight']==q['height'] and assembled['verifiedContentType']==d['contentType'] and d['contentType'] in ('image/jpeg','image/png','image/webp') and assembled['verifiedAt']):return False
  if q['partsManifestSource']!=RAW+q['mediaCommit']+'/gallery-segmented-original-index.json':return False
  parts=q['parts'];total=0;ordered=[]
  if not isinstance(parts,list) or len(parts)<2:return False
  for i,t in enumerate(parts):
   expected=m[1]+'/original-parts/'+src+'/'+f'{i:03d}.bin';proof=t['rawProof']
   if not(t['sequence']==i and t['path']==expected and H.fullmatch(t['sha256']) and isinstance(t['bytes'],int) and 0<t['bytes']<6_000_000 and C.fullmatch(t['gitBlobSha1']) and proof['httpStatus']==200 and proof['publicVerified'] is True and proof['url']==RAW+q['mediaCommit']+'/'+expected and proof['verifiedSha256']==t['sha256'] and proof['verifiedBytes']==t['bytes'] and proof['verifiedGitBlobSha1']==t['gitBlobSha1'] and proof['verifiedAt']):return False
   total+=t['bytes'];ordered.append([t['sequence'],expected,t['sha256'],t['bytes'],t['gitBlobSha1'],proof['url']])
  if total!=q['bytes'] or q['reassemblyVerifiedSha256']!=src or q['partsManifestSha256']!=q['manifestSha256']:return False
  if archive_proof is None:return False
  if archive_proof is not None:
   if archive_proof[:11]!=[p['page'],p['url'],p['credit'],p['license'],p['licenseUrl'],src,src,a['sha256'],a['url'],a['entry'],d['url']]:return False
   if len(archive_proof)<13 or archive_proof[12]!=[q['schema'],q['mediaCommit'],q['manifestSha256'],src,q['bytes'],q['width'],q['height'],assembled['url'],ordered]:return False
  return True
 except (TypeError,KeyError,ValueError,AttributeError,IndexError):return False
