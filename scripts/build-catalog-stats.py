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
def cover_valid(c):
 return isinstance(c,dict) and c.get('provider')=='Spotify' and re.fullmatch(r'https://(?:i\.scdn\.co|image-cdn-[a-z]+\.spotifycdn\.com)/image/[0-9a-f]+',str(c.get('url',''))) and str(c.get('source','')).startswith('https://open.spotify.com/') and isinstance(c.get('w'),int) and isinstance(c.get('h'),int) and 0<c['w']<=2048 and 0<c['h']<=2048 and 0.5<=c['w']/c['h']<=2
def counts(root):
 a=parse_javascript(root/'artists/catalog.js')
 ids={x['id'] for x in a}; members={p.stem for p in (root/'artists').glob('member-*.html')}
 md=parse_javascript(root/'metadata-data.js') if (root/'metadata-data.js').exists() else {'artists':{},'releases':[]}
 # Same matching conditions as the release-page display, including ambiguous edition names.
 maps={}
 for x,y,z,v in md.get('releases',[]):
  maps.setdefault((x,norm(y),None if z is None else norm(z)),[]).append(v)
 rp=rt=full=pc=tc=0
 for file in (root/'releases').glob('*.json'):
  album=json.loads(file.read_text());rs=album.get('releases',[])
  freq={}
  for r in rs:freq[norm(r.get('title'))]=freq.get(norm(r.get('title')),0)+1
  for r in rs:
   rp+=1; tracks=r.get('tracks',[]);rt+=len(tracks);full+=int(r.get('full') is True);n=norm(r.get('title'));amb=freq[n]>1
   def meta(track):
    return next((m for m in maps.get((file.stem,n,track),[]) if not amb or m.get('cover',{}).get('source')==r.get('source') or m.get('editionSource')==r.get('source')), {})
   c=r.get('cover') or meta(None).get('cover')
   if cover_valid(c):pc+=1
   for t in tracks:
    ct=t.get('cover') or meta(norm(t.get('title'))).get('cover') or c
    if cover_valid(ct):tc+=1
 photo=0
 for k in ids|members:
  v=md.get('artists',{}).get(k,{}).get('photo',{});path=v.get('localPath')
  if isinstance(path,str) and path.startswith('assets/artist-photos/') and (root/path).is_file() and v.get('license'):photo+=1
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
  nat+=field(r'国籍(?:\s*/\s*地区)?');pos+=field('团内定位|团内担当')
 return dict(memberBirthdates=births,memberNationalities=nat,memberPositions=pos,artists=len(ids),members=len(members),releases=rp,tracks=rt,fullReleases=full,partialReleases=rp-full,localPhotos=photo,releaseCovers=pc,trackCovers=tc)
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
