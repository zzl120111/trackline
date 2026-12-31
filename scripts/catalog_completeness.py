"""Comparable catalog coverage, not estimates of the unknown entire discography."""
import json,re,collections,unicodedata,hashlib,xml.etree.ElementTree as ET
from urllib.parse import urlsplit,parse_qs
def norm(x):return unicodedata.normalize('NFKC',str(x or '')).casefold().strip()
def https(x):return isinstance(x,str) and x.startswith('https://')
def provider_id(u,kind):
 if not https(u):return None
 p=urlsplit(u);q=parse_qs(p.query);h=p.hostname or '';path=p.path
 if h=='open.spotify.com':
  m=re.search(r'/'+kind+r'/([A-Za-z0-9]{22})(?:/|$)',path);return 'spotify:'+m[1] if m else None
 if h=='music.apple.com':
  if kind=='track':
   if 'i' in q and q['i'][0].isdigit():return 'apple:'+q['i'][0]
   m=re.search(r'/song/(?:[^/]+/)?(\d+)$',path)
  else:m=re.search(r'/album/(?:[^/]+/)?(\d+)$',path)
  return 'apple:'+m[1] if m else None
 if h=='music.bugs.co.kr':
  m=re.fullmatch('/'+kind+r'/(\d+)/?',path);return 'bugs:'+m[1] if m else None
 if h.endswith('.melon.com'):
  a=q.get('songId' if kind=='track' else 'albumId',[]);return 'melon:'+a[0] if a and a[0].isdigit() else None
 if h.endswith('.genie.co.kr'):
  a=q.get('xgnm' if kind=='track' else 'axnm',[]);return 'genie:'+a[0] if a and a[0].isdigit() else None
 if kind=='album':return re.sub(r'#.*$','',u)
 return None

def image_id(c):
 """Deduplicate known resolution variants and exact decoded SHA when available.
 Different provider asset IDs are not a guarantee of different visual designs."""
 u=c.get('url','');p=urlsplit(u);h=p.hostname or '';path=p.path
 if h in ('i.scdn.co',) or h.endswith('.spotifycdn.com'):
  m=re.search(r'/image/([0-9a-f]{40})$',path)
  if m:return 'spotify-art:'+m[1][-24:] # Spotify size prefix is separate from stable image identifier.
 if h.endswith('.mzstatic.com'):
  path=re.sub(r'/\d+x\d+[^/]*\.(?:jpg|jpeg|png|webp)$','',path,flags=re.I)
  return 'apple-art:'+path
 if h in ('image.bugsm.co.kr','image.bugs.co.kr','image.genie.co.kr'):
  path=re.sub(r'(?<=_)\d+x\d+(?=\.)','SIZE',path,flags=re.I)
  path=re.sub(r'/\d{2,4}(?=/[^/]+$)','/SIZE',path)
 if h.endswith('.melon.co.kr') or h.endswith('.melon.com'):
  path=re.sub(r'_(?:\d{2,4})(?=\.[A-Za-z]+$)','_SIZE',path)
 if h.startswith('shop.') and '/cdn/shop/files/' in path:
  path=re.sub(r'_(?:\d{2,4}x\d{2,4})(?=\.[A-Za-z]+$)','',path)
 if u:return h+path # URL query transformations are not recording/edition identifiers.
 return 'sha:'+str(c.get('sha256') or c.get('localSha256') or c.get('localPath'))

def concrete_role_text(value):
 # Actual role may be a sourced performing function or age/team leadership, not merely roster membership.
 # Do not require a fixed official position title where the performer has documented actual responsibilities.
 plain=re.sub(r'<[^>]*>','',str(value or ''))
 plain=plain.split('既有资料：',1)[0]
 # Remove clauses that only state fixed official title uncertainty, keeping earlier documented activity.
 plain=re.sub(r'（(?:固定|官方固定|具体官方|未公布|未公开|目前未|具体固定|固定主副)[^）]*(?:未公布|未公开|未核|不设|未见|未确认)[^）]*）','',plain)
 plain=re.sub(r'(?:[；;，、]|^)(?:具体)?(?:官方)?(?:固定)?(?:主唱|主舞|主副|领唱|定位|职称|担当|团内担当)[^。；;]*?(?:未公布|未公开|未核实|待核|未确认)(?:[。；;]|$)','；',plain)
 return bool(re.search(r'队长|leader|忙内|最年幼|最年少|最年轻|年龄最小|年长|年龄最大|长女|声乐|演唱|歌唱|歌手|唱|说唱|rap|舞|表演|舞台|视觉|门面|中心|作词|作曲|创作|制作|编曲|键盘|吉他|贝斯|鼓|乐器|d[.]?j|和声|低音|钢琴|小提琴|萨克斯|全能担当|嘻哈队|vocal|概念表现|负责沟通|沟通协调',plain,re.I))
def exact(r):
 return r.get('full') is True and isinstance(r.get('catalogCount'),int) and r['catalogCount']>0 and len(r.get('tracks',[]))==r['catalogCount'] and https(r.get('catalogCountSource'))

from segmented_photo_proof import segmented_native_proven

def native_photo_proven(ph,archive_proof=None):
 # A local file with a sharp rendition is not proof of its camera-source pixel dimensions.
 # Accept exact recovered source bytes OR an explicitly verified full-frame format conversion at identical dimensions.
 if ph.get('personalContext') is True or ph.get('sourceOriginalFullFrame') is False or ph.get('strictHd') is False:return False
 sha=ph.get('localSha256');src=ph.get('sourceSha256')
 if not re.fullmatch('[a-f0-9]{64}',str(src or '')):return False
 repo=ph.get('repoDisplay') or {}
 if repo.get('kind')=='segmented-native-original':return segmented_native_proven(ph,archive_proof)
 if not sha and repo.get('kind')=='native-original':
  return repo.get('sha256')==src and repo.get('httpStatus')==200 and (repo.get('width'),repo.get('height'))==(ph.get('w'),ph.get('h')) and ph.get('sourceOriginalFullFrame') is True
 native_dims=(ph.get('w'),ph.get('h'))==(ph.get('localW'),ph.get('localH'))
 if not native_dims:return False
 return src==sha or ph.get('sourceOriginalFullFrame') is True

def build(root,cover_valid,photo_counts,scope):
 catalogs={p.stem:json.loads(p.read_text()) for p in (root/'releases').glob('*.json')}
 md=json.loads((root/'metadata-data.js').read_text().split('=',1)[1].strip().rstrip(';')); maps=collections.defaultdict(list)
 for a,b,c,v in md.get('releases',[]):maps[(a,norm(b),None if c is None else norm(c))].append(v)
 genres=json.loads((root/'song-genres-data.js').read_text().split('=',1)[1].strip().rstrip(';'))
 ove=root/'song-genre-overrides.json'
 if ove.is_file():
  o=json.loads(ove.read_text());genres['records'].update(o.get('records',{}))
  for k,v in o.get('tracks',{}).items():genres['tracks'][k]=v.get('to')
 idx=json.loads((root/'artists/catalog.js').read_text().split('=',1)[1].strip().rstrip(';'))
 root_rows={r['id']:r for r in idx}
 member_index=json.loads((root/'artists/member-catalogs.json').read_text()).get('members',{})
 profiles={r['id'] for r in idx}|{x.stem for x in (root/'artists').glob('member-*.html')}
 contexts={k:v for p in (root/'artists').glob('profile-context-*.json') for k,v in json.loads(p.read_text()).items()}
 # Older hand-authored introductions are a separate data path. Count only source-linked display copy,
 # not automatic title/date placeholders; distinguish specific stable-ID intros from shared title rows.
 def intro_norm(x):return re.sub(r'\s+',' ',norm(x).replace('‘',"'").replace('’',"'")).strip()
 raw_intro=(root/'work-intro.js').read_text();at=raw_intro.index('const rows=')+len('const rows=')
 authored,_=json.JSONDecoder().raw_decode(raw_intro[at:]);intro_rows={}
 for row in authored:
  if isinstance(row,list) and len(row)>=5 and https(row[2]):intro_rows.setdefault((row[0],intro_norm(row[1])),row)

 age_db=json.loads((root/'artists/ages.json').read_text());ages=age_db.get('people',{});group_rosters=age_db.get('groups',{})
 name_path=root/'artists/member-chinese-names.json'
 official_names=json.loads(name_path.read_text()).get('records',{}) if name_path.is_file() else {}
 catalog_by_id={}
 for i in profiles:
  if i.startswith('member-'):key=member_index.get(i,i)
  else:
   f=root/'artists'/f'{i}.html';s=f.read_text() if f.exists() else ''
   m=re.search(r'data-catalog=[\"\']([a-z0-9-]+)',s);key=m[1] if m else None
  if key in catalogs:catalog_by_id[i]=key
 def is_audio(r):return not r.get('identityExcluded') and not r.get('identityPending') and r.get('videoOnly') is not True and r.get('type')!='video-only'
 def cov(keys,people):
  c=collections.Counter();hd_deficits=[];display_deficits=[];rec={};assets=set();explicit=set();sha_alias={};clear_assets=set();unclear_assets=set();cover_cache={};renditions=set();clear_renditions=set();unclear_renditions=set();all_photo_sha=set();clear_photo_sha=set();original_clear_sha=set();rendition_clear_sha=set();unclear_photo_sha=set();ordinary_photo_sha=set();archive_original_sha=set()
  # Map true identical decoded asset bytes to canonical ID, in addition to provider size normalization.
  def asset(cover):
   k=image_id(cover);sha=cover.get('sha256') or cover.get('localSha256')
   px=cover.get('pixelSha256');q=cover.get('clarityReview',{})
   if re.fullmatch('[a-f0-9]{64}',str(px or '')) and isinstance(q,dict) and q.get('method')=='visual-original' and q.get('sha256')==sha and q.get('reason'):k='pixel:'+px
   if sha and re.fullmatch('[a-f0-9]{64}',str(sha)):k=sha_alias.setdefault(sha,k)
   return k
  def usable(raw):
   if not isinstance(raw,dict):return False
   k=(raw.get('provider'),raw.get('url'),raw.get('source'),raw.get('w'),raw.get('h'),raw.get('localPath'))
   if k not in cover_cache:cover_cache[k]=cover_valid(raw,root)
   return cover_cache[k]
  def verified_quality(v):
   if not isinstance(v,dict):return 'missing'
   if v.get('qualityExcluded') is True or v.get('nonOriginalDerivative') is True:return 'unclear'
   q=v.get('clarityReview',{})
   if isinstance(q,dict) and q.get('method')=='visual-original' and q.get('reason') and q.get('sha256') and q.get('sha256') in (v.get('sha256'),v.get('localSha256')):
    return q.get('verdict','unknown')
   return 'unknown'
  def hd(v):return usable(v) and verified_quality(v)=='clear' and v.get('strictHd') is not False and min(v.get('w',0),v.get('h',0))>=500
  def visible(v):return usable(v) and verified_quality(v)!='unclear'
  def vector(v):
   if not isinstance(v,dict) or not v.get('license') or not https(v.get('licenseUrl')) or not https(v.get('source')) or not v.get('credit'):return False
   p=v.get('localPath','')
   if not re.fullmatch(r'assets/(?:artist|group)-logos/[a-z0-9-]+\.svg',p):return False
   try:
    b=(root/p).read_bytes()
    if hashlib.sha256(b).hexdigest()!=v.get('sha256'):return False
    xml=ET.fromstring(b)
    tags={e.tag.split('}')[-1] for e in xml.iter()}
    return xml.tag.split('}')[-1]=='svg' and bool(tags&{'path','rect','circle','ellipse','polygon','polyline','line','text','use'}) and not tags&{'image','foreignObject','script'} and not any(k.endswith('href') and not v.startswith('#') for e in xml.iter() for k,v in e.attrib.items())
   except (OSError,ValueError,ET.ParseError):return False
  def official_hd_raster(v):
   if not isinstance(v,dict) or v.get('officialNativeRaster') is not True or v.get('officialNativeRasterHD') is not True or not https(v.get('officialNativeSource')) or not v.get('license') or not v.get('credit') or not https(v.get('licenseUrl')) or not https(v.get('permissionSource')) or verified_quality(v)!='clear':return False
   if v.get('sourceSha256')!=v.get('sha256') or v.get('localSha256')!=v.get('sha256'):return False
   p=v.get('localPath','')
   if not re.fullmatch(r'assets/(?:artist|group)-logos/[a-z0-9-]+\.(?:png|jpg|jpeg|webp)',p):return False
   try:
    from PIL import Image
    b=(root/p).read_bytes()
    if hashlib.sha256(b).hexdigest()!=v.get('sha256'):return False
    with Image.open(root/p) as im:
     im.load()
     return im.size==(v.get('w'),v.get('h')) and max(im.size)>=700 and min(im.size)>=150 and im.format==v.get('nativeFormat')
   except (OSError,ValueError):return False
  def add_asset(c):
   if not usable(c):return None
   k=asset(c);assets.add(k)
   rendition=c.get('localSha256') or c.get('url');renditions.add(rendition)
   quality=c.get('clarityReview',{})
   if isinstance(quality,dict) and quality.get('method')=='visual-original' and quality.get('reason') and quality.get('sha256') in (c.get('sha256'),c.get('localSha256')) and quality.get('sha256'):
    if quality.get('verdict')=='clear' and not c.get('qualityExcluded'):clear_assets.add(k);clear_renditions.add(rendition)
    elif quality.get('verdict')=='unclear' or c.get('qualityExclusionReason','').startswith('同一原像素SHA'):unclear_assets.add(k);unclear_renditions.add(rendition)
   return k
  for key in keys:
   d=catalogs[key];rows=d.get('releases',[]);freq=collections.Counter(norm(r.get('title')) for r in rows)
   for r in rows:
    if r.get('identityPending'):c['pendingIdentityEditions']+=1
    if not is_audio(r):continue
    c['editions']+=1;trs=r.get('tracks',[]);c['positions']+=len(trs)
    if exact(r):c['editionExact']+=1
    else:
     l=r.get('fullEditionLink') or {};m=next((a for a in catalogs.get(l.get('artist'),{}).get('releases',[]) if a.get('routeId')==l.get('routeId')),None)
     if m and exact(m) and m.get('catalogCount')==r.get('catalogCount')==l.get('catalogCount') and provider_id(m.get('source'),'album')==provider_id(r.get('source'),'album') and provider_id(r.get('source'),'album'):
      c['editionMother']+=1
    if https(r.get('source')):c['editionSource']+=1
    if re.fullmatch(r'\d{4}-\d\d-\d\d',str(r.get('date',''))) and https(r.get('source')):c['editionDay']+=1
    if https(r.get('typeSource')) and r.get('type') not in (None,'unknown','pending'):c['editionType']+=1
    ir=intro_rows.get((key,intro_norm(r.get('title'))))
    if isinstance(r.get('intro'),str) and r['intro'].strip() and https(r.get('source')):c['editionIntroStored']+=1
    if isinstance(r.get('intro'),str) and r['intro'].strip() and https(r.get('introSource')):c['editionIntro']+=1;c['editionIntroExact']+=1
    elif ir and isinstance(ir[3],str) and ir[3].strip():c['editionIntro']+=1;c['editionIntroShared']+=1
    n=norm(r.get('title'));amb=freq[n]>1
    def meta(t):
     return next((v for v in maps.get((key,n,t),[]) if not amb or v.get('cover',{}).get('source')==r.get('source') or v.get('editionSource')==r.get('source')), {})
    cover=r.get('cover') or meta(None).get('cover')
    ka=add_asset(cover);va={x for v in r.get('coverVariants',[]) if v.get('variantLabel') and (x:=add_asset(v)) is not None}
    eassets=({ka} if ka else set())|va
    if eassets:c['editionCover']+=1
    cover_list=[cover]+[v for v in r.get('coverVariants',[]) if v.get('variantLabel')]
    if any(hd(v) for v in cover_list):c['editionHDCover']+=1
    if any(visible(v) for v in cover_list):c['editionVisibleCover']+=1
    if any(usable(v) and min(v.get('w',0),v.get('h',0))>=500 for v in [cover]+r.get('coverVariants',[])):c['editionLargeCover']+=1
    if va:
     c['editionWithExplicitVariants']+=1;c['editionVariantPositions']+=len(va);explicit.update(va)
     if len(eassets)>1:c['editionWithMultipleCoverAssets']+=1
    for t in trs:
     tc=t.get('cover') if isinstance(t.get('cover'),dict) else meta(norm(t.get('title'))).get('cover')
     kt=add_asset(tc);ta=eassets|({kt} if kt else set())
     if ta:c['trackCover']+=1
     if any(hd(v) for v in [tc]+cover_list):c['trackHDCover']+=1
     if any(visible(v) for v in [tc]+cover_list):c['trackVisibleCover']+=1
     if any(usable(v) and min(v.get('w',0),v.get('h',0))>=500 for v in [tc,cover]+r.get('coverVariants',[])):c['trackLargeCover']+=1
     k=provider_id(t.get('url'),'track')
     if k:
      c['directTrackPositions']+=1
      row=rec.setdefault(k,[0,0,set()]);row[0]+=1;row[1]+=bool(ta);row[2].update(ta)
     else:c['withoutDirectRecordingId']+=1
     role=t.get('trackRole',{});lang=t.get('trackLanguage',{});lyr=t.get('lyricsReference',{})
     if isinstance(role,dict) and https(role.get('source')) and role.get('code',role.get('kind',role.get('role'))) not in (None,'unknown','pending'):c['trackRole']+=1
     if isinstance(lang,dict) and https(lang.get('source')) and (lang.get('codes') or lang.get('kind')=='instrumental'):c['trackLanguage']+=1
     if isinstance(lyr,dict) and lyr.get('status')=='source-only' and https(lyr.get('source')):c['trackLyricsSource']+=1
     if isinstance(t.get('intro'),str) and t['intro'].strip() and https(t.get('introSource')):c['trackIntro']+=1;c['trackIntroExact']+=1
     elif ir:
      txt=next((v for k,v in ir[4].items() if intro_norm(k)==intro_norm(t.get('title'))),None)
      if (isinstance(txt,str) and txt.strip()) or (isinstance(txt,list) and len(txt)>=2 and isinstance(txt[0],str) and txt[0].strip() and https(txt[1])):c['trackIntro']+=1;c['trackIntroShared']+=1
     g=genres.get('records',{}).get(genres.get('tracks',{}).get(t.get('routeId')),{})
     if g.get('primary') and https(g.get('source')):
      c['trackGenreAny']+=1
      if g.get('kind','specific')=='specific':c['trackGenreSpecific']+=1
  c['uniqueCoverAssetKeys']=len(assets);c['coverRenditions']=len(renditions);c['coverRenderClear']=len(clear_renditions-unclear_renditions);c['coverRenderUnclear']=len(unclear_renditions);c['coverRenderUnknown']=len(renditions-(clear_renditions|unclear_renditions));c['coverClearVerifiedAssets']=len(clear_assets-unclear_assets);c['coverUnclearVerifiedAssets']=len(unclear_assets);c['coverClarityUnknownAssets']=len(assets-(clear_assets|unclear_assets));c['uniqueExplicitVariantAssetKeys']=len(explicit);c['recordingsByProviderId']=len(rec);c['recordingsWithCover']=sum(bool(v[2]) for v in rec.values());c['recordingsAllPositionsCover']=sum(v[0]==v[1] for v in rec.values());c['recordingsMultipleCoverAssetKeys']=sum(len(v[2])>1 for v in rec.values())
  c['profiles']=len(people)
  for i in people:
   eligible=set(photo_counts.get(i,[]));count=len(eligible);all_photo_sha.update(eligible);c['photoZero']+=count==0;c['photoOne']+=count==1;c['photoTwoToFour']+=2<=count<5;c['photoFiveToFifteen']+=5<=count<=15;c['photoOverFifteen']+=count>15;c['photoAtLeastTwo']+=count>=2;c['photoAtLeastFive']+=count>=5;c['photoAtLeastFifteen']+=count>=15;c['photoAssociations']+=count
   pi=md.get('artists',{}).get(i,{}); clear_photos=set();original_clear=set();rendition_clear=set();unclear_photos=set();rejected_photos=set();hd_photos=set();clear_crops=set();unproven_native=set();archive_originals=set();personal_event=set();ordinary_photos=set()
   for ph in [pi.get('photo',{}),*(pi.get('photos') or [])]:
    if isinstance(ph,dict) and ph.get('rightsExcluded') is True:c['excludedRightsPhotos']+=1;continue
    if isinstance(ph,dict) and ph.get('identityExcluded') is True:c['excludedIdentityPhotos']+=1;continue
    if isinstance(ph,dict) and ph.get('nonOriginalDerivative') is True:c['excludedNonOriginalPhotos']+=1;continue
    if not isinstance(ph,dict) or not (ph.get('localSha256') or (ph.get('repoDisplay') or {}).get('sha256')) or (i.startswith('member-') and (ph.get('contextOnly') or ph.get('fullGroupPortrait') or ph.get('personalPortrait') is not True)):continue
    q=ph.get('clarityReview',{}); h=ph.get('localSha256') or (ph.get('repoDisplay') or {}).get('sha256')
    if h not in eligible:continue
    if ph.get('qualityExcluded') is True:rejected_photos.add(h)
    if isinstance(q,dict) and q.get('sha256')==h and q.get('reason') and q.get('verdict')=='acceptable' and ph.get('displayQuality')=='acceptable-standard' and ph.get('strictHd') is False and not ph.get('qualityExcluded'):
     ordinary_photos.add(h)
     if ph.get('personalContext') is True:personal_event.add(h)
    if isinstance(q,dict) and q.get('method') in ('visual-original','visual-source-rendition') and q.get('reason') and q.get('sha256')==h:
     if q.get('verdict')=='clear' and not ph.get('qualityExcluded'):
      clear_photos.add(h)
      if ph.get('personalContext') is True:personal_event.add(h)
      a=ph.get('archiveOriginal');oq=ph.get('originalClarityReview');src=ph.get('sourceSha256')
      if isinstance(a,dict) and isinstance(oq,dict) and re.fullmatch('[a-f0-9]{64}',str(src or '')) and a.get('originalSHA256')==src and re.fullmatch('[a-f0-9]{64}',str(a.get('sha256') or '')) and (str(a.get('url','')).startswith('https://github.com/zzl120111/trackline-media-photos/releases/download/') or segmented_native_proven(ph,md.get('photoArchiveProofs',{}).get(h)) or a.get('kind')=='native-original' and re.fullmatch(r'https://raw\.githubusercontent\.com/zzl120111/trackline-media-photos/[a-f0-9]{40}/(?:gen-[1-9][0-9]*|unclassified|solo)/originals/[a-f0-9]{64}\.(?:jpg|jpeg|png|webp)',str(a.get('url','')))) and isinstance(a.get('entry'),str) and re.fullmatch(r'(?:gen-[1-9][0-9]*|unclassified|solo)/originals/[a-f0-9]{64}\.(?:jpg|jpeg|png|webp)',a['entry']) and oq.get('method')=='visual-original' and oq.get('verdict')=='clear' and oq.get('sha256')==src and min(a.get('originalWidth',0),a.get('originalHeight',0))>=500:
       archive_originals.add(src)
      if q.get('method')=='visual-source-rendition':rendition_clear.add(h)
      else:
       original_clear.add(h)
       if ph.get('nativePixelPortraitCrop') is True or ph.get('sourceOriginalFullFrame') is False:clear_crops.add(h)
       if ph.get('contextOnly') is not True and min(ph.get('localW') or (ph.get('repoDisplay') or {}).get('width',0),ph.get('localH') or (ph.get('repoDisplay') or {}).get('height',0))>=500:
        if native_photo_proven(ph,md.get('photoArchiveProofs',{}).get(h)):hd_photos.add(h)
        else:unproven_native.add(h)
     elif q.get('verdict')=='unclear' or ph.get('qualityExclusionReason','').startswith('同一原像素SHA'):unclear_photos.add(h)
   clear_photo_sha.update(clear_photos);original_clear_sha.update(original_clear);rendition_clear_sha.update(rendition_clear);unclear_photo_sha.update(unclear_photos);c['photoClearRenditionOnlyAssociations']+=len(rendition_clear-original_clear-unclear_photos);c['photoClearVerifiedAssociations']+=len(clear_photos-unclear_photos);c['photoUnclearVerifiedAssociations']+=len(unclear_photos);
   c['photoClearPortraitCropAssociations']+=len(clear_crops-unclear_photos);c['photoNativeProofMissingAssociations']+=len(unproven_native-hd_photos-unclear_photos-rejected_photos);hc=len(hd_photos-unclear_photos-rejected_photos);c['photoHDAtLeastOne']+=hc>=1;c['photoHDAtLeastTwo']+=hc>=2;c['photoHDAtLeastFive']+=hc>=5;c['photoHDAtLeastEleven']+=hc>=11;c['photoHDAtLeastFifteen']+=hc>=15;c['photoHDQuotaDeficit']+=max(0,11-hc);hd_deficits.append(max(0,11-hc));visible=eligible-unclear_photos-rejected_photos
   archive_original_sha.update(archive_originals);c['photoArchivedOriginalAssociations']+=len(archive_originals);c['photoProfilesWithArchivedOriginal']+=bool(archive_originals);c['photoPersonalEventContextAssociations']+=len(personal_event&visible)
   ordinary_visible=ordinary_photos&visible;ordinary_photo_sha.update(ordinary_visible);c['photoOrdinaryVerifiedAssociations']+=len(ordinary_visible);vc=len(visible);verified_display=len(visible&clear_photos)
   if i.startswith('member-'):page_kind='Member'
   else:
    mr=root_rows.get(i,{});mt=str(mr.get('meta',''));gt=str(mr.get('groupType',''))
    solo=bool(re.search(r'个人|独唱|solo',mt,re.I)) or i=='artist-boa'
    unit=not solo and bool(re.search(r'分队|subunit|sub-unit',mt+' '+gt,re.I))
    group=not solo and (i in group_rosters or bool(re.search(r'(?:^|[ ·（(])(?:第?[一二三四五六七八九十\d]+代|男团|女团|混合团|团体|分队|限定团|企划团|未分代)',mt)) or bool(gt))
    page_kind='Solo' if solo else 'Unit' if unit else 'Group' if group else 'Unclassified'
   prefix='photoClass'+page_kind;c[prefix+'Profiles']+=1;c[prefix+'DisplayAtLeastTen']+=vc>=10;c[prefix+'StrictAtLeastEleven']+=hc>=11;c[prefix+'DisplayZero']+=vc==0
   c['photoVisibleAssociations']+=vc;c['photoDisplayAtLeastTen']+=vc>=10;c['photoDisplayBelowTen']+=vc<10;c['photoDisplayZero']+=vc==0;c['photoDisplayOneToNine']+=1<=vc<10
   c['photoVerifiedClearAtLeastTen']+=verified_display>=10;c['photoDisplayQuotaDeficit']+=max(0,10-vc);display_deficits.append(max(0,10-vc))
   if any(is_audio(r) for r in catalogs.get(catalog_by_id.get(i),{}).get('releases',[])):c['profilesWithAudio']+=1
   p=root/'artists'/f'{i}.html';s=p.read_text() if p.exists() else ''
   if i.startswith('member-'):
    c['members']+=1
    for key,pat in [('birthday',r'生日|出生日期'),('nationality',r'国籍(?:\s*[/／]\s*地区)?'),('memberPosition',r'团内定位|团内担当')]:
     f=re.search(r'<dt>\s*(?:'+pat+r')\s*</dt>\s*<dd>(.*?)</dd>',s,re.S)
     if key=='birthday' and ages.get(i,{}).get('birth') and https(ages[i].get('source')) or f and '<a ' in f[1] and not re.search('待核|未知|未公开|未确认|无明确|不明确',re.sub('<[^>]*>','',f[1])):c[key]+=1
     if key=='memberPosition':
      evidence=([f[1]] if f else [])+re.findall(r'<dt>\s*(?:发行时期担当佐证|表演方向（非固定担当）|团内职责（补充）)\s*</dt>\s*<dd>(.*?)</dd>',s,re.S)
      if any(re.search(r'<a\b[^>]*href=[\"\']https://',z) and concrete_role_text(z) for z in evidence):c['memberPositionConcrete']+=1
   f=re.search(r'<h2>\s*(?:个人简介|艺人简介|团体简介|简介)\s*</h2>(.*?)</section>',s,re.S)
   fields=contexts.get(i,{}).get('fields',[])+md.get('artists',{}).get(i,{}).get('fields',[]);field_ok=lambda v:isinstance(v,list) and len(v)>=3 and https(v[2]) and isinstance(v[1],str) and not re.fullmatch(r'待核|未公开|无明确|未知',v[1])
   # Existing member biography records are actually rendered in the profile definition list.
   # Count a substantive sourced paragraph there as well, not sidecar-only evidence or placeholders.
   static_bios=re.findall(r'<dt>\s*(?:个人经历(?:（补充）)?|个人简介|独立经历|团外经历|职业生涯|个人活动经历)\s*</dt>\s*<dd>(.*?)</dd>',s,re.S)
   sourced_bio=any(re.search(r'<a\b[^>]*href=["\']https://',v) and len(re.sub('<[^>]*>','',v).strip())>=25 and not re.match(r'\s*(?:暂无|待核|尚无|未公开)',re.sub('<[^>]*>','',v)) for v in static_bios)
   if i.startswith('member-') and sourced_bio:c['memberIndependentBioSource']+=1
   if sourced_bio or f and '<a ' in f[1] and len(re.sub('<[^>]*>','',f[1]).strip())>=25 or any(field_ok(v) and re.search(r'简介|个人经历|独立经历|团外|职业生涯|个人活动经历',v[0]) for v in fields):c['profileIntroSource']+=1
   # Sourced archive entries; distinguish management from release label instead of assuming one from the other.
   static_field=lambda name: any('<a ' in v and not re.search('待核|未知|未公开|未确认|无明确|不明确',re.sub('<[^>]*>','',v)) for v in re.findall(r'<dt>\s*(?:'+name+r')\s*</dt>\s*<dd>(.*?)</dd>',s,re.S))
   categories=[('profileAgency',r'经纪公司|个人经纪公司|团体经纪公司|经纪业务|运营公司'),('profileLabel',r'发行厂牌|录音厂牌|运营厂牌|厂牌'),('profileOfficialName',r'官方中文名|官方艺名|官方姓名|原文写法|其他写法／本名'),('profileAlias',r'花名|其他写法|别名|别称')]
   for name,rx in categories:
    if static_field(rx) or any(field_ok(v) and re.search(rx,v[0]) for v in fields) or name=='profileOfficialName' and official_names.get(i,{}).get('name') and https(official_names[i].get('source')):c[name]+=1
   # Fan/light-stick and emblems are mainly group/artist entries, not required of every group member.
   if not i.startswith('member-'):
    c['rootProfiles']+=1
    meta=root_rows.get(i,{}).get('meta','');is_solo=bool(re.search(r'个人|独唱|solo',meta,re.I)) or i=='artist-boa'
    known_group=not is_solo and (i in group_rosters or bool(re.search(r'(?:^|[ ·（(])(?:第?[一二三四五六七八九十\d]+代|男团|女团|混合团|团体|分队|限定团|企划团)',meta)) or bool(root_rows.get(i,{}).get('groupType')))
    if known_group:
     c['rootGroupProfiles']+=1
     marks=[v for v in pi.get('logos',[]) if v.get('verified') is True and https(v.get('source'))]
     c['rootGroupEmblemKnown']+=bool(marks)
     c['rootGroupEmblemVector']+=any(vector(im) for v in marks for im in v.get('images',[]))
     c['rootGroupEmblemOfficialNativeVector']+=any(vector(im) and im.get('officialNativeVector') is True and https(im.get('officialNativeSource')) for v in marks for im in v.get('images',[]))
     c['rootGroupEmblemOfficialNativeSvg']+=any(vector(im) and im.get('officialNativeVector') is True and https(im.get('officialNativeSource')) and im.get('officialNativeVectorFormat')!='PDF-path-conversion' for v in marks for im in v.get('images',[]))
     c['rootGroupEmblemOfficialNativePdf']+=any(vector(im) and im.get('officialNativeVector') is True and https(im.get('officialNativeSource')) and im.get('officialNativeVectorFormat')=='PDF-path-conversion' for v in marks for im in v.get('images',[]))
     native=any(vector(im) and im.get('officialNativeVector') is True and https(im.get('officialNativeSource')) for v in marks for im in v.get('images',[]))
     raster=any(official_hd_raster(im) for v in marks for im in v.get('images',[]))
     c['rootGroupEmblemOfficialNativeRaster']+=raster
     c['rootGroupEmblemHighQuality']+=native or raster
     c['rootGroupEmblemHighQualityMissing']+=not (native or raster)
    elif not is_solo:c['rootGroupClassificationUnknown']+=1

    for name,rx in [('rootFandom',r'粉丝名|粉丝昵称'),('rootLightstick',r'应援棒名称|应援棒名字|应援棒寓意'),('rootEmblem',r'团标|团徽|官方标志')]:
     valid_fields=[v for v in fields if field_ok(v) and re.search(rx,v[0])]
     if name=='rootFandom':
      inherited=[v for v in valid_fields if re.search(r'所属团体|母团|继承|沿用|非另设|非独立',v[0]+' '+v[1])]
      c['rootFandomInherited']+=bool(inherited)
      valid_fields=[v for v in valid_fields if v not in inherited]
     if name=='rootLightstick':valid_fields=[v for v in valid_fields if not re.fullmatch(r'.*(?:OFFICIAL LIGHT STICK|官方应援棒)(?:\s*VER[.\s]*\d+)?',v[1],re.I)]
     if static_field(rx) or valid_fields or name=='rootEmblem' and any(v.get('verified') is True and https(v.get('source')) for v in pi.get('logos',[])):c[name]+=1
    if any(v.get('verifiedProduct') is True and https(v.get('source')) for v in pi.get('lightsticks',[])):c['rootLightstickProduct']+=1
    if any(isinstance(ph,dict) and ph.get('localPath') and ph.get('license') and (root/ph['localPath']).is_file() for v in pi.get('lightsticks',[]) for ph in v.get('photos',[])):c['rootLightstickImage']+=1
    if any(isinstance(ph,dict) and ph.get('localPath') and ph.get('license') and (root/ph['localPath']).is_file() for v in pi.get('logos',[]) for ph in v.get('images',[])):c['rootEmblemImage']+=1

  c['photoHDQuota98Target']=(98*len(hd_deficits)+99)//100;c['photoHDQuota98PagesMissing']=max(0,c['photoHDQuota98Target']-c['photoHDAtLeastEleven']);c['photoHDQuota98MinMissing']=sum(sorted(hd_deficits)[:c['photoHDQuota98Target']]);c['photoClarityUnknownAssociations']=max(0,c['photoAssociations']-c['photoClearVerifiedAssociations']-c['photoUnclearVerifiedAssociations']-c['photoOrdinaryVerifiedAssociations']);c['photoUniqueEligibleSHA']=len(all_photo_sha);c['photoUniqueClearVerified']=len(clear_photo_sha-unclear_photo_sha);c['photoArchivedNativeOriginals']=len(archive_original_sha);c['photoUniqueClearOriginal']=len(original_clear_sha-unclear_photo_sha);c['photoUniqueClearRenditionOnly']=len(rendition_clear_sha-original_clear_sha-unclear_photo_sha);c['photoUniqueUnclear']=len(unclear_photo_sha);c['photoUniqueOrdinaryVerified']=len(ordinary_photo_sha-clear_photo_sha-unclear_photo_sha);c['photoUniqueUnknown']=len(all_photo_sha-(clear_photo_sha|unclear_photo_sha|ordinary_photo_sha))
  return dict(c)
 allkeys=set(catalogs)
 result={'schema':'trackline-completeness.v1','global':cov(sorted(allkeys),profiles)}
 if scope:
  requested=set(scope.get('roots',[]))|set(scope.get('members',[]));people=requested&profiles
  result['batch']=cov(sorted({catalog_by_id[i] for i in people if i in catalog_by_id}),people)
  if requested-profiles:raise ValueError('Scope pages disappeared: '+', '.join(sorted(requested-profiles)))
 result['notes']=['音频发行视图和曲位分母排除身份待核／排除及纯视频，完整版次与成员实际参与视图分开，源母版单独保留。','覆盖率以当前已收录范围为分母；生涯发行总量和未发现的封面版本未知，不能宣称全生涯或准确率已达标。简介含此前已有源稿的共享题名说明，另列逐版逐曲位来源；自动标题／日期占位不计入。','仅按可核同平台录音ID合并，不凭曲名合并不同录音/平台；同一ID不同封面不增加歌曲数，同图分辨率归一。来源图标识不能证明视觉设计完全不同；历史替换图不算新版本。','清晰度仅承认原图目视锐度及SHA绑定的证据；大图尺寸、正常解码或已确认身份都不等于清晰。未测独立列示；最终目标100%，99.98%仅阶段线，不以未知冒充达标。已确认不清晰的原图停止展示但保留原始证据，历史原图覆盖与实际可展示覆盖分列。官方标识的合法归档矢量仅计已核团体/分队且有本地SVG、SHA一致、不含嵌入位图；另列有确证官方母图来源的原生矢量；尚未能判定团体类型独立列示。']
 return result
