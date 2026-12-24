"""Build a small public statistics file from the actual catalog tree, not estimates.
Usage: python scripts/build-catalog-stats.py ROOT state.json OUTPUT
state.json: asOf, publishedAt, sourceCommit, baseline (optional), round, next, plan
If output exists its history is preserved, and the new actual snapshot is added.
"""
import sys,json,re,unicodedata
from pathlib import Path
from datetime import datetime,timedelta,timezone
def parse_javascript(p):return json.loads(p.read_text().split('=',1)[1].strip().rstrip(';'))
def norm(s):return unicodedata.normalize('NFKC',str(s or '')).casefold().strip()
def cover_valid(c,root):
 if not isinstance(c,dict):return False
 v=c.get('provider');u=str(c.get('url',''));source=str(c.get('source',''));w=c.get('w');h=c.get('h')
 if not (isinstance(w,int) and isinstance(h,int) and 0<w<=2048 and 0<h<=2048 and .5<=w/h<=2):return False
 rx={
  'Spotify':(r'https://(?:i\.scdn\.co|image-cdn-[a-z]+\.spotifycdn\.com)/image/[0-9a-f]+$',r'https://open\.spotify\.com/(?:album|track)/'),
  'Apple Music':(r'https://is[0-9]+(?:-ssl)?\.mzstatic\.com/image/thumb/',r'https://music\.apple\.com/'),
  'Bugs':(r'https://(?:image\.bugsm\.co\.kr|image\.bugs\.co\.kr)/album/',r'https://music\.bugs\.co\.kr/(?:album|track)/'),
  'Melon':(r'https://(?:cdnimg\.melon\.co\.kr|cdnimg\.melon\.com)/.*album/',r'https://www\.melon\.com/(?:album|song)/'),
  'QQ Music':(r'https://(?:y\.gtimg\.cn|qpic\.y\.qq\.com)/music/photo_new/',r'https://(?:y\.qq\.com|u\.y\.qq\.com)/'),
  'Wikimedia Commons':(r'https://upload\.wikimedia\.org/wikipedia/commons/',r'https://commons\.wikimedia\.org/wiki/File:')
 }
 if v not in rx or not re.match(rx[v][1],source):return False
 local=c.get('localPath')
 if v=='Wikimedia Commons' and isinstance(local,str) and re.fullmatch(r'assets/release-covers/[a-z0-9-]+\.(?:png|jpg|webp)',local) and c.get('license') and (root/local).is_file():return True
 return bool(re.match(rx[v][0],u))
def profile_catalog_census(root):
 """Follow the site's actual data-catalog attribute, not the legacy JSON artistId."""
 index=parse_javascript(root/'artists/catalog.js')
 result={'missing':[],'empty':[],'partial':[],'nonempty':[]}
 for row in index:
  pid=row['id']; page=root/'artists'/f'{pid}.html'
  found=re.search(r'data-catalog=["\']([^"\']+)["\']',page.read_text()) if page.exists() else None
  key=found.group(1) if found else None
  path=root/'releases'/f'{key}.json' if key else None
  if not key or not re.fullmatch(r'[a-z0-9-]+',key) or not path.is_file():
   result['missing'].append({'id':pid,'dataCatalog':key});continue
  d=json.loads(path.read_text());rr=[r for r in d.get('releases',[]) if not r.get('identityExcluded')]
  item={'id':pid,'dataCatalog':key,'catalogArtistId':d.get('artistId'),'editions':len(rr)}
  flag='empty' if not rr else 'partial' if any(r.get('full') is not True for r in rr) else 'nonempty'
  result[flag].append(item)
 return result

def counts(root):
 a=parse_javascript(root/'artists/catalog.js')
 ids={x['id'] for x in a}; members={p.stem for p in (root/'artists').glob('member-*.html')}
 md=parse_javascript(root/'metadata-data.js') if (root/'metadata-data.js').exists() else {'artists':{},'releases':[]}
 # Same matching conditions as the release-page display, including ambiguous edition names.
 maps={}
 for x,y,z,v in md.get('releases',[]):
  maps.setdefault((x,norm(y),None if z is None else norm(z)),[]).append(v)
 rp=rt=full=pc=tc=explicit=verified_genre=platform_genre=0
 genres=parse_javascript(root/'song-genres-data.js') if (root/'song-genres-data.js').exists() else {}
 def verified_genre_id(table,k):
  row=genres.get('records',{}).get(genres.get(table,{}).get(k),{})
  return isinstance(row.get('primary'),str) and bool(row['primary'].strip()) and str(row.get('source','')).startswith('https://')
 for file in (root/'releases').glob('*.json'):
  album=json.loads(file.read_text());rs=album.get('releases',[])
  freq={}
  for r in rs:freq[norm(r.get('title'))]=freq.get(norm(r.get('title')),0)+1
  for r in rs:
   if r.get("identityExcluded"):continue
   rp+=1; tracks=r.get('tracks',[]);rt+=len(tracks);full+=int(r.get('full') is True);explicit+=int(r.get('full') is True and isinstance(r.get('catalogCount'),int) and r['catalogCount']>0 and r['catalogCount']==len(tracks) and str(r.get('catalogCountSource','')).startswith('https://'));n=norm(r.get('title'));amb=freq[n]>1
   def meta(track):
    return next((m for m in maps.get((file.stem,n,track),[]) if not amb or m.get('cover',{}).get('source')==r.get('source') or m.get('editionSource')==r.get('source')), {})
   c=r.get('cover') or meta(None).get('cover')
   if cover_valid(c,root):pc+=1
   for t in tracks:
    if verified_genre_id('tracks',t.get('routeId')):
     verified_genre+=1
     if genres.get('records',{}).get(genres.get('tracks',{}).get(t.get('routeId')),{}).get('kind')=='platform-category':platform_genre+=1
    ct=t.get('cover') or meta(norm(t.get('title'))).get('cover') or c
    if cover_valid(ct,root):tc+=1
 photo=0;local_photo_files=set()
 for k in ids|members:
  rec=md.get('artists',{}).get(k,{})
  paths=set()
  for v in [rec.get('photo',{}),*(rec.get('photos') or [])]:
   if not isinstance(v,dict):continue
   path=v.get('localPath')
   if isinstance(path,str) and path.startswith('assets/artist-photos/') and (root/path).is_file() and v.get('license'):paths.add(path)
  if paths:photo+=1;local_photo_files.update(paths)
 births=0;nat=0;pos=0
 agepath=root/'artists/ages.json'
 if agepath.exists():
  people=json.loads(agepath.read_text()).get('people',{});births=sum(bool(people.get(k,{}).get('birth')) for k in members)
 for mk in members:
  h=(root/'artists'/f'{mk}.html').read_text()
  def field(pattern):
   m=re.search(r'<dt>\s*(?:'+pattern+r')\s*</dt>\s*<dd>(.*?)</dd>',h,re.S)
   if not m:return False
   q=m[1];qtext=re.sub(r'<[^>]*>','',q)
   return bool(qtext.strip() and '<a ' in q and not re.search(r'待核|未核|未知|未公开|无明确|不明确|无官方|未确认',qtext))
  nat+=field(r'国籍(?:\s*[/／]\s*地区)?');pos+=field('团内定位|团内担当')
 member_index=json.loads((root/'artists/member-catalogs.json').read_text()).get('members',{})
 def has_member_catalog(k):
  p=root/'releases'/(member_index.get(k,k)+'.json')
  return p.is_file() and any(not r.get('identityExcluded') for r in json.loads(p.read_text()).get('releases',[]))
 unresolved=sum(not has_member_catalog(k) for k in members)
 census=profile_catalog_census(root)
 song_entities=list((root/'entities').glob('song-*.json'))
 verified_song_genre=sum(verified_genre_id('songs',q.stem[5:]) for q in song_entities)
 return dict(artistCatalogMissing=len(census["missing"]),artistCatalogEmpty=len(census["empty"]),artistCatalogPartial=len(census["partial"]),artistCatalogNonempty=len(census["nonempty"])+len(census["partial"]),verifiedGenreTracks=verified_genre,platformCategoryTracks=platform_genre,specificGenreTracks=verified_genre-platform_genre,verifiedGenreSongs=verified_song_genre,songEntities=len(song_entities),explicitExpectedCountMatch=explicit,memberCatalogUnresolved=unresolved,memberBirthdates=births,memberNationalities=nat,memberPositions=pos,artists=len(ids),members=len(members),releases=rp,tracks=rt,fullReleases=full,partialReleases=rp-full,localPhotos=photo,localPhotoFiles=len(local_photo_files),releaseCovers=pc,trackCovers=tc)
def parse_time(v):return datetime.fromisoformat(v.replace('Z','+00:00'))
def build(root,state,old):
 current={'at':state['publishedAt'],'source':state['sourceCommit'],'sourceKind':state.get('sourceKind','snapshot'),'counts':counts(root)}
 entries={p['at']:p for p in old.get('history',[])}
 if state.get('baseline'):entries[state['baseline']['at']]=state['baseline']
 entries[current['at']]=current
 h=sorted(entries.values(),key=lambda p:parse_time(p['at']))
 # Keep 60h plus the nearest earlier point; never assume missing historical amounts.
 asof=parse_time(state['asOf']);cutoff=asof-timedelta(hours=24)
 older=[p for p in h if parse_time(p['at'])<=cutoff]
 base=older[-1] if older else None
 delta={}
 if base:
  for k,v in current['counts'].items():
   prev=base['counts'].get(k)
   if isinstance(prev,int):delta[k]=v-prev
 valid=bool(base and (base.get('validUntil') and parse_time(base['validUntil'])>=cutoff or not base.get('validUntil') and cutoff>=parse_time(base['at']) and (cutoff-parse_time(base['at']))<=timedelta(hours=1)))
 recent={'baseline':base['at'] if base else None,'baselineSource':base.get('source') if base else None,'asOf':state['asOf'],'cutoff':cutoff.isoformat(),'exactWindow':valid,'net':delta}
 floor=asof-timedelta(hours=60);prior=[p for p in h if parse_time(p['at'])<floor];h=([prior[-1]] if prior else [])+[p for p in h if parse_time(p['at'])>=floor]
 return {'schema':'trackline-catalog-stats.v1','asOf':state['asOf'],'current':current,'recent':recent,'round':state['round'],'next':state['next'],'plan':state['plan'],'history':h}
if __name__=='__main__':
 root,state,out=map(Path,sys.argv[1:4]);data=build(root,json.loads(state.read_text()),json.loads(out.read_text()) if out.exists() else {})
 out.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n');print(json.dumps(data['current'],ensure_ascii=False));print(json.dumps(data['recent'],ensure_ascii=False))
