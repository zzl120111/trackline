"""Build a small public statistics file from the actual catalog tree, not estimates.
Usage: python scripts/build-catalog-stats.py ROOT state.json OUTPUT
state.json: asOf, publishedAt, sourceCommit, baseline (optional), round, next, plan
If output exists its history is preserved, and the new actual snapshot is added.
"""
import sys,json,re,unicodedata,hashlib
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
  'Universal Music Japan':(r'https://content-jp\.umgi\.net/',r'https://www\.universal-music\.co\.jp/'),
  'Warner Music Japan':(r'https://prod-v2-assets\.wmg\.jp/',r'https://wmg\.jp/'),
  'Apink Japan official':(r'https://apink-japan\.com/',r'https://apink-japan\.com/'),
  'Block B Japan official':(r'https://blockb\.jp/',r'https://blockb\.jp/'),
  'EVNNE Japan official':(r'https://d1rjcmiyngzjnh\.cloudfront\.net/',r'https://evnne\.jp/'),
  'Tokuma Japan Communications':(r'https://www\.tkma\.co\.jp/',r'https://www\.tkma\.co\.jp/'),
  'CNBLUE Japan official':(r'https://(?:www\.cnblue-official\.jp|static\.wixstatic\.com)/',r'https://www\.cnblue-official\.jp/'),
  'YG Entertainment':(r'https://(?:www\.)?ygfamily\.com/',r'https://(?:www\.)?ygfamily\.com/'),
  'FNC Entertainment':(r'https://(?:www\.)?fncent\.com/files/',r'https://(?:www\.)?fncent\.com/\?bid=album'),
  'Victor Entertainment Japan':(r'https://www\.jvcmusic\.co\.jp/img/jackets/',r'https://www\.jvcmusic\.co\.jp/-/Discography/'),
  'BTS Japan Official':(r'https://officialsite\.cds-jp\.online/migs/bts/files_jacket/single/(?:PCCA-04229|PCCA-04121|PCCA-04360)\.jpg$',r'https://bts-official\.jp/discography/(?:57318fb6fb0f|01e3a2cff1e6|119dd4ede3f1)(?:\?|$)'),
  'JYP Entertainment':(r'https://d1meds70430yck\.cloudfront\.net/',r'https://(?:straykids|kickflip|jyp|itzy|nmixx)\.jype\.com/discography/'),
  'ITZY Japan Official':(r'https://s3-aop\.plusmember\.jp/prod/public/itzy/contents/discography/',r'https://www\.itzyjapan\.com/discography/detail/'),
  'Universal Music Japan Special':(r'https://sp\.universal-music\.co\.jp/izone/',r'https://sp\.universal-music\.co\.jp/izone/'),
  'Universal Music Japan Store':(r'https://store\.universal-music\.co\.jp/cdn/shop/files/',r'https://store\.universal-music\.co\.jp/products/'),
  'Wikimedia Commons':(r'https://upload\.wikimedia\.org/wikipedia/commons/',r'https://commons\.wikimedia\.org/wiki/File:')
 }
 if v in ("JYP Entertainment","ITZY Japan Official","Universal Music Japan Special","Universal Music Japan Store") and [v,source,u] not in [['Universal Music Japan Special', 'https://sp.universal-music.co.jp/izone/190206/', 'https://sp.universal-music.co.jp/izone/190206/images/Type_A.jpg'], ['Universal Music Japan Special', 'https://sp.universal-music.co.jp/izone/190206/', 'https://sp.universal-music.co.jp/izone/190206/images/Type_B.jpg'], ['Universal Music Japan Store', 'https://store.universal-music.co.jp/products/upch80519', 'https://store.universal-music.co.jp/cdn/shop/files/UPCH-80519_efe2d805-962e-48ab-83e9-0a7bb52494a1_1440x1440.jpg?v=1747513801'], ['Universal Music Japan Store', 'https://store.universal-music.co.jp/products/upch80520', 'https://store.universal-music.co.jp/cdn/shop/files/UPCH-80520_1440x1440.jpg?v=1747514604'], ['Universal Music Japan Store', 'https://store.universal-music.co.jp/products/upch80522', 'https://store.universal-music.co.jp/cdn/shop/files/UPCH-80522_1440x1440.jpg?v=1747514701'], ['Universal Music Japan Store', 'https://store.universal-music.co.jp/products/upch80523', 'https://store.universal-music.co.jp/cdn/shop/files/UPCH-80523_1440x1440.jpg?v=1747514285'], ['Universal Music Japan Store', 'https://store.universal-music.co.jp/products/upch20561', 'https://store.universal-music.co.jp/cdn/shop/files/UPCH-20561_32edb0c3-14c3-49f0-8474-a46211285195_1440x1440.jpg?v=1747519023'], ['Universal Music Japan Store', 'https://store.universal-music.co.jp/products/upch20562', 'https://store.universal-music.co.jp/cdn/shop/files/UPCH-20562_7a11a6d7-aa1c-4de2-aa97-f9853d1b8c49_1440x1440.jpg?v=1747518219'], ['ITZY Japan Official', 'https://www.itzyjapan.com/discography/detail/1/', 'https://s3-aop.plusmember.jp/prod/public/itzy/contents/discography/8e353057ba26747c74a1f87a994d52d0.jpeg'], ['Universal Music Japan Special', 'https://sp.universal-music.co.jp/izone/190206/', 'https://sp.universal-music.co.jp/izone/190206/images/WIZ_01.jpg'], ['JYP Entertainment', 'https://kickflip.jype.com/discography/816e3l0w', 'https://d1meds70430yck.cloudfront.net/artists/kickflip/albums/1763584484256-b1f5d402.webp'], ['JYP Entertainment', 'https://kickflip.jype.com/discography/arlpdybv', 'https://d1meds70430yck.cloudfront.net/artists/kickflip/albums/1763584444149-7c0c4c4c.webp'], ['JYP Entertainment', 'https://kickflip.jype.com/discography/t0rde26b', 'https://d1meds70430yck.cloudfront.net/artists/kickflip/albums/1763584348760-95e4e279.webp'], ['JYP Entertainment', 'https://straykids.jype.com/discography/vuykzg89', 'https://d1meds70430yck.cloudfront.net/artist/straykids/I_am_NOT.jpg'], ['JYP Entertainment', 'https://straykids.jype.com/discography/72f8fi4f', 'https://d1meds70430yck.cloudfront.net/artist/straykids/I_am_WHO.jpg'], ['JYP Entertainment', 'https://straykids.jype.com/discography/ph98aap6', 'https://d1meds70430yck.cloudfront.net/artist/straykids/I_am_YOU.jpg'], ['JYP Entertainment', 'https://straykids.jype.com/discography/7nwhy7vu', 'https://d1meds70430yck.cloudfront.net/artist/straykids/MIROH.jpg'], ['JYP Entertainment', 'https://straykids.jype.com/discography/nj0n3459', 'https://d1meds70430yck.cloudfront.net/artist/straykids/LEVANTER.jpg']]:return False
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
 rp=rt=full=pc=tc=explicit=verified_genre=platform_genre=identity_pending=0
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
   rp+=1; tracks=r.get('tracks',[]);rt+=len(tracks)
   if r.get('identityPending'):identity_pending+=1;continue
   full+=int(r.get('full') is True);explicit+=int(r.get('full') is True and isinstance(r.get('catalogCount'),int) and r['catalogCount']>0 and r['catalogCount']==len(tracks) and str(r.get('catalogCountSource','')).startswith('https://'));n=norm(r.get('title'));amb=freq[n]>1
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
 # Strict gallery counts: unique decoded local bytes, valid provenance, matching dimensions+SHA.
 # No remote-only record or broken/unverified file contributes to the new threshold.
 from PIL import Image
 photo=0;local_photo_files=set();photo_buckets=[0,0,0,0,0];verified_files=set();photo_cache={}
 for k in ids|members:
  rec=md.get('artists',{}).get(k,{})
  paths=set();valid=set()
  for v in [rec.get('photo',{}),*(rec.get('photos') or [])]:
   if not isinstance(v,dict):continue
   path=v.get('localPath')
   if not (isinstance(path,str) and re.fullmatch(r'assets/artist-photos/(?:artist|member)-[a-z0-9-]+\.(?:jpg|png|webp)',path) and (root/path).is_file() and v.get('license')):continue
   paths.add(path)
   page=str(v.get('page',''));lic=str(v.get('licenseUrl',''));credit=v.get('credit');sha=v.get('localSha256')
   commons=page.startswith('https://commons.wikimedia.org/wiki/File:')
   cc=commons and lic.startswith('https://creativecommons.org/')
   pd=commons and v.get('license')=='Public domain' and lic==page
   press=v.get('permissionSource')==page and page in ['https://prtimes.com/main/html/rd/p/000003204.000064643.html','https://prtimes.com/main/html/rd/p/000003205.000064643.html'] and credit=='©Chapter-I' and v.get('license')=='新闻稿图片使用许可（署名）'
   tainan=commons and credit=='臺南市政府新聞及國際關係處' and v.get('license')=='臺南市政府網站資料開放宣告（署名）' and lic=='https://www.tainan.gov.tw/cp.aspx?n=13612' and v.get('permissionSource')==lic and page in ['https://commons.wikimedia.org/wiki/File:EPEX_2022_(3).jpg','https://commons.wikimedia.org/wiki/File:Evnne_Tainan_2024.jpg']
   tainan_press=page=='https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8853246&sms=9748' and re.fullmatch(r'https://w3fs.tainan.gov.tw/002/FS01/1/relpic/9748/8853246/[a-f0-9-]+@710x470\.jpg',v.get('url','')) and credit=='臺南市政府新聞及國際關係處新聞傳播科' and v.get('license')=='臺南市政府網站資料開放宣告（署名）' and lic==v.get('permissionSource')=='https://www.tainan.gov.tw/cp.aspx?n=13612'
   kogl=page=='https://www.sports.or.kr/sports/bbs/BMSR00001/view.do?bbsId=BMSR00001&boardId=71259&menuNo=200024' and v.get('permissionSource')==page and v.get('url') in ['https://www.sports.or.kr/sports/cmmn/file/fileDown.do?menuNo=200024&atchFileId=a7a3783de7334aab88a65fdc633d533d&fileSn='+str(i) for i in (2,3)] and credit=='대한체육회 홍보실（韩国体育会宣传室）' and v.get('license')=='KOGL Type 1 / 공공누리 1유형（署名）' and lic=='https://www.kogl.or.kr/info/licenseType1.do'
   tainan_eunji=page=='https://info.tainan.gov.tw/News_Content.aspx?n=25742&s=8787061' and re.fullmatch(r'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8787061/[a-f0-9-]+@710x470\.jpg',v.get('url','')) and credit=='臺南市政府新聞及國際關係處新聞傳播科' and v.get('license')=='臺南市政府網站資料開放宣告（署名）' and lic==v.get('permissionSource')=='https://www.tainan.gov.tw/cp.aspx?n=13612'
   tainan_hyo=page=='https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=7737638' and re.fullmatch(r'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/7737638/[a-f0-9-]+@710x470\.jpg',v.get('url','')) and credit=='臺南市政府新聞及國際關係處新聞傳播科' and v.get('license')=='臺南市政府網站資料開放宣告（署名）' and lic==v.get('permissionSource')=='https://www.tainan.gov.tw/cp.aspx?n=13612'
   tainan_junho=page=='https://info.tainan.gov.tw/News_Content.aspx?n=25742&s=8714285' and re.fullmatch(r'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8714285/[a-f0-9-]+@710x470\.jpg',v.get('url','')) and credit=='臺南市政府新聞及國際關係處新聞傳播科' and v.get('license')=='臺南市政府網站資料開放宣告（署名）' and lic==v.get('permissionSource')=='https://www.tainan.gov.tw/cp.aspx?n=13612'
   hualien=page=='https://www.hl.gov.tw/News_Content.aspx?n=32725&s=234542' and re.fullmatch(r'https://ws.hl.gov.tw/001/Upload/399/relpic/25832/234542/[a-f0-9-]+\.jpg',v.get('url','')) and credit=='花蓮縣政府' and v.get('license')=='花蓮縣政府網站資料開放宣告（署名）' and lic==v.get('permissionSource')=='https://www.hl.gov.tw/cp.aspx?n=32789'
   daejeon=page=='https://daejeon.go.kr/drh/drhStoryDaejeonView.do?boardId=blog_0001&categorySeq=296&menuSeq=1629&ntatcSeq=138867&pageIndex=1' and v.get('permissionSource')==page and v.get('url')=='https://daejeon.go.kr/FileUpload/BEF/ION/administration/storyDaejeon/s013d6/__icsFiles/artimage/2013/10/02/c013d6/1LJH_8838.JPG' and credit=='大田广域市' and v.get('license')=='KOGL Type 1' and lic=='https://www.kogl.or.kr/info/licenseType1.do'
   tainan_epex=any(page=='https://www.tainan.gov.tw/News_Content.aspx?n=13370&s='+art and re.fullmatch(r'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/'+art+r'/[a-f0-9-]+@710x470\.jpg',v.get('url','')) for art in ('7942083','7942116','8712305','8712399')) and credit=='臺南市政府新聞及國際關係處新聞傳播科' and v.get('license')=='臺南市政府網站資料開放宣告（署名）' and lic==v.get('permissionSource')=='https://www.tainan.gov.tw/cp.aspx?n=13612'
   taoyuan_apink=page=='https://news.tycg.gov.tw/News_Content.aspx?n=5016&s=1601314&sms=7885' and v.get('url')=='https://ws.tycg.gov.tw/001/Upload/1/relpic/7885/1601314/1e85d8e9-df80-49e2-88ad-a42ca2228f07@710x470.jpg' and credit=='桃園市政府新聞處' and v.get('license')=='桃園市政府網站資料開放規範（署名）' and lic==v.get('permissionSource')=='https://webopenapi.tycg.gov.tw/cp.aspx?n=3423'
   gov_third=any((page,v.get("url"),credit,v.get("license"),lic)==tuple(x) and (v.get("permissionSource")==lic or (page.startswith("https://www.flickr.com/photos/") and v.get("permissionSource")==page)) for x in [['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=7563526', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/7563526/61117a54-f776-44aa-9cf1-1900a77dabe1@710x470.jpg', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=7563526', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/7563526/753c65b9-94a2-4351-9882-290b7414fa31@710x470.jpg', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=7574092', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/7574092/97cac7a1-609f-41a8-8057-fe0cee82c903@710x470.jpg', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=7574092', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/7574092/0e353e67-db12-4da3-adba-bea7be771566@710x470.jpg', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://www.tainan.gov.tw/news_content.aspx?n=13370&s=7579109', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/7579109/8b6f5335-0202-4c6b-a034-e011d5e43c3d@710x470.jpg', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://www.tainan.gov.tw/news_content.aspx?n=13370&s=7579109', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/7579109/b95651df-bace-40c9-91ab-7f1a29d4d136@710x470.jpg', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://www.tainan.gov.tw/news_content.aspx?n=13370&s=7579109', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/7579109/301fb3cb-dada-4cd9-8554-240b9ce7e0a2@710x470.jpg', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://www.tainan.gov.tw/news_content.aspx?n=13370&s=8608786', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8608786/6068242c-465e-4c70-a802-9f735aead4a3@710x470.jpg', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://www.tainan.gov.tw/news_content.aspx?n=13370&s=8608786', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8608786/2d05bbdf-a8b4-4857-8c3e-b2598feae678@710x470.jpg', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://www.tainan.gov.tw/news_content.aspx?n=13370&s=8608786', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8608786/e2964247-1b79-442f-942e-a3d65c913f2c@710x470.jpg', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://www.tainan.gov.tw/news_content.aspx?n=13370&s=8608786', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8608786/78b0fda8-a524-4579-a2a7-ace128e4b3f0@710x470.jpg', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://www.tainan.gov.tw/news_content.aspx?n=13370&s=8608837', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8608837/0007fcf5-23d5-4843-82a5-0478c8116d7f@710x470.jpg', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8610108', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8610108/8923cb9e-55f7-45a0-be37-18aefeeadd67@710x470.jpg', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8610108', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8610108/343ef23f-49aa-4b16-b087-a960945940aa@710x470.jpg', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8610108', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8610108/8e033d5b-446e-4abc-b924-fec9f77bc7cc@710x470.jpg', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8610175', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8610175/f19c1615-e5d8-4ffc-9d63-e72ffc40219b@710x470.jpg', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8608810', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8608810/c91b6e2b-2c52-4217-bbb0-3786111ac201@710x470.jpg', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8608810', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8608810/e2bb7c56-552f-4021-adde-aefa49f62f74@710x470.jpg', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8608810', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8608810/763932bc-57c3-4f4c-ba24-1fadcc07e285@710x470.jpg', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8608842', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8608842/3fc10e49-8bf8-44cb-a1d3-f17cd3cdcc86@710x470.png', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8608842', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8608842/13e59710-973e-466e-86a4-68a8f4548070@710x470.png', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://www.hl.gov.tw/News_Content.aspx?n=32725&s=232874&sms=25832', 'https://ws.hl.gov.tw/001/Upload/399/relpic/25832/232874/9c9e8df5-c888-44ca-acb8-4755929d2da9.jpg', '花蓮縣政府', '花蓮縣政府網站資料開放宣告（署名）', 'https://www.hl.gov.tw/cp.aspx?n=32789'], ['https://www.hl.gov.tw/News_Content.aspx?n=32725&s=232920&sms=25832', 'https://ws.hl.gov.tw/001/Upload/399/relpic/25832/232920/63dff4aa-d4ee-4dc8-bbac-a8575a492d0d.jpg', '花蓮縣政府', '花蓮縣政府網站資料開放宣告（署名）', 'https://www.hl.gov.tw/cp.aspx?n=32789'], ['https://www.hl.gov.tw/News_Content.aspx?n=32725&s=232920&sms=25832', 'https://ws.hl.gov.tw/001/Upload/399/relpic/25832/232920/0ea58b6a-9c6d-4fba-b32f-235ba2fc4312.jpg', '花蓮縣政府', '花蓮縣政府網站資料開放宣告（署名）', 'https://www.hl.gov.tw/cp.aspx?n=32789'], ['https://www.dvidshub.net/image/7267990/2022-katusa-us-soldier-friendship-week-k-pop-concert', 'https://d1ldvf68ux039x.cloudfront.net/thumbs/photos/2206/7267990/2000w_q95.jpg', 'Cpl. Estevan Hidalgo / U.S. Army via DVIDS', 'Public domain（DVIDS 原条目标示）', 'https://www.dvidshub.net/about/copyright'], ['https://www.dvidshub.net/image/7267986/2022-katusa-us-soldier-friendship-week-k-pop-concert', 'https://d1ldvf68ux039x.cloudfront.net/thumbs/photos/2206/7267986/2000w_q95.jpg', 'Cpl. Estevan Hidalgo / U.S. Army via DVIDS', 'Public domain（DVIDS 原条目标示）', 'https://www.dvidshub.net/about/copyright'], ['https://www.dvidshub.net/image/7267989/2022-katusa-us-soldier-friendship-week-k-pop-concert', 'https://d1ldvf68ux039x.cloudfront.net/thumbs/photos/2206/7267989/2000w_q95.jpg', 'Cpl. Estevan Hidalgo / U.S. Army via DVIDS', 'Public domain（DVIDS 原条目标示）', 'https://www.dvidshub.net/about/copyright'], ['https://www.ntpc.gov.tw/ch/home.jsp?dataserno=201803160015&id=28&mcustomize=news_view.jsp&parentpath=0%2C6%2C27', 'https://www.ntpc.gov.tw/uploaddowndoc?file=news/201803161444331.jpg&filedisplay=%E6%B7%A1%E5%8F%A4%E5%85%AC%E9%97%9C%E7%85%A7%EF%BC%9A%E5%8D%97%E9%9F%93%E5%A5%B3%E5%9C%98EXID%E4%BA%BA%E6%B0%A3%E6%88%90%E5%93%A1%E5%93%88%E5%A6%AE%E6%89%8B%E8%A3%A1%E6%8B%BF%E8%91%97%E6%96%87%E5%8C%96%E5%B1%80%E6%89%80%E5%87%BA%E7%89%88%E7%9A%84%E9%9F%93%E6%96%87%E7%89%88%E6%96%87%E5%8C%96%E5%9C%B0%E5%9C%96%E3%80%82.jpg&flag=pic', '新北市立淡水古蹟博物館（淡古公關照）／新北市政府', '新北市政府網站資料開放宣告（署名）', 'https://www.ntpc.gov.tw/ch/home.jsp?id=a1e9c949d23835d7'], ['https://www.ntpc.gov.tw/ch/home.jsp?dataserno=201803160015&id=28&mcustomize=news_view.jsp&parentpath=0%2C6%2C27', 'https://www.ntpc.gov.tw/uploaddowndoc?file=news/201803161445362.jpg&filedisplay=%E6%B7%A1%E5%8F%A4%E5%85%AC%E9%97%9C%E7%85%A7%EF%BC%9A%E5%8D%97%E9%9F%93%E7%AF%80%E7%9B%AE%E3%80%8A%E7%AA%AE%E9%81%8A%E8%B1%AA%E8%8F%AF%E5%9C%98%E3%80%8B%E9%80%A0%E8%A8%AA%E6%B7%A1%E6%B0%B4%E3%80%82.jpg&flag=pic', '新北市立淡水古蹟博物館（淡古公關照）／新北市政府', '新北市政府網站資料開放宣告（署名）', 'https://www.ntpc.gov.tw/ch/home.jsp?id=a1e9c949d23835d7'], ['https://info.tainan.gov.tw/News_Content.aspx?n=25742&s=8788960', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8788960/33fd6090-3726-4880-a23f-cf40659b78c9@710x470.jpg', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://info.tainan.gov.tw/News_Content.aspx?n=25742&s=8788960', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8788960/1445228e-2cb5-4661-b31c-2d39ccb6e7d5@710x470.jpg', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://info.tainan.gov.tw/News_Content.aspx?n=25742&s=8788960', 'https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8788960/6f14ddcd-2744-468e-9a37-f7aa73f8e812@710x470.jpg', '臺南市政府新聞及國際關係處新聞傳播科', '臺南市政府網站資料開放宣告（署名）', 'https://www.tainan.gov.tw/cp.aspx?n=13612'], ['https://www.flickr.com/photos/jus10h/54231203684', 'https://live.staticflickr.com/65535/54231203684_fa7d59224a_b.jpg', 'Justin Higuchi', 'CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0/'], ['https://www.flickr.com/photos/jus10h/54230960276', 'https://live.staticflickr.com/65535/54230960276_76cfd5a02c_b.jpg', 'Justin Higuchi', 'CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0/'], ['https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a', 'https://image.static.bstage.in/cdn-cgi/image/metadata=none/ateez/e4d9e62d-3e5c-4c0d-ba26-09794c7e7350/17b02dbd-801b-4fb5-9186-2359d18d051b/ori.jpg', 'ATEEZ Official Platform (https://ateez.kqent.com/)', 'FOR. ATINY — official board external-sharing permission with attribution', 'https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a'], ['https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a', 'https://image.static.bstage.in/cdn-cgi/image/metadata=none/ateez/9f7ebc18-b6d8-4595-b38d-cfb15ba6858b/9f521301-0aab-42c9-8e43-9372d792124a/ori.jpg', 'ATEEZ Official Platform (https://ateez.kqent.com/)', 'FOR. ATINY — official board external-sharing permission with attribution', 'https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a'], ['https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a', 'https://image.static.bstage.in/cdn-cgi/image/metadata=none/ateez/1967ef15-2210-41df-9d6b-8d02131c9166/c64a9afd-7f2b-41b4-b7a6-3bec01128f1a/ori.jpg', 'ATEEZ Official Platform (https://ateez.kqent.com/)', 'FOR. ATINY — official board external-sharing permission with attribution', 'https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a'], ['https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a', 'https://image.static.bstage.in/cdn-cgi/image/metadata=none/ateez/8bdbcbf0-a296-468f-a43f-dffd815aaa7d/d15d94a2-da54-4f0b-9caf-035b6770a036/ori.jpg', 'ATEEZ Official Platform (https://ateez.kqent.com/)', 'FOR. ATINY — official board external-sharing permission with attribution', 'https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a'], ['https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a', 'https://image.static.bstage.in/cdn-cgi/image/metadata=none/ateez/a7886a0f-6199-4707-983a-e0a4bc8b4cc5/2363f7c1-9c00-4b65-9781-94c349aa4d60/ori.jpg', 'ATEEZ Official Platform (https://ateez.kqent.com/)', 'FOR. ATINY — official board external-sharing permission with attribution', 'https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a'], ['https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a', 'https://image.static.bstage.in/cdn-cgi/image/metadata=none/ateez/5be6a0a0-0e8a-4970-8dcd-a9640badf19c/912ce0db-4ce7-4920-acc5-ada5481389d3/ori.jpg', 'ATEEZ Official Platform (https://ateez.kqent.com/)', 'FOR. ATINY — official board external-sharing permission with attribution', 'https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a'], ['https://news.tycg.gov.tw/News_Content.aspx?n=5016&s=1413277', 'https://ws.tycg.gov.tw/001/Upload/1/relpic/7885/1413277/5f0f9c89-f2d5-4c3a-9f6f-bbb1363afd2c.jpg', '桃園市政府新聞處', '桃園市政府暨所屬機關網站資料開放宣告（署名）', 'https://webopenapi.tycg.gov.tw/cp.aspx?n=3423']])
   if not (credit and (cc or pd or press or tainan or tainan_press or tainan_eunji or tainan_hyo or tainan_junho or kogl or hualien or daejeon or tainan_epex or taoyuan_apink or gov_third) and isinstance(sha,str) and re.fullmatch('[0-9a-f]{64}',sha)):continue
   if path not in photo_cache:
    try:
     with Image.open(root/path) as im:
      im.load(); dims=im.size
     photo_cache[path]=(hashlib.sha256((root/path).read_bytes()).hexdigest(),dims)
    except Exception:photo_cache[path]=None
   if photo_cache[path]==(sha,(v.get('localW'),v.get('localH'))):
    verified_files.add(sha)
    if v.get("contextOnly") is not True and "非个人肖像" not in str(v.get("alt","")):valid.add(sha)
  if paths:photo+=1;local_photo_files.update(paths)
  size=len(valid);photo_buckets[0 if size==0 else 1 if size==1 else 2 if size<5 else 3 if size<=15 else 4]+=1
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
 return dict(artistCatalogMissing=len(census["missing"]),artistCatalogEmpty=len(census["empty"]),artistCatalogPartial=len(census["partial"]),artistCatalogNonempty=len(census["nonempty"])+len(census["partial"]),verifiedGenreTracks=verified_genre,platformCategoryTracks=platform_genre,specificGenreTracks=verified_genre-platform_genre,verifiedGenreSongs=verified_song_genre,songEntities=len(song_entities),explicitExpectedCountMatch=explicit,identityPendingReleases=identity_pending,memberCatalogUnresolved=unresolved,memberBirthdates=births,memberNationalities=nat,memberPositions=pos,artists=len(ids),members=len(members),releases=rp,tracks=rt,fullReleases=full,partialReleases=rp-full,localPhotos=photo,localPhotoFiles=len(local_photo_files),verifiedUniquePhotoFiles=len(verified_files),photoProfilesZero=photo_buckets[0],photoProfilesOne=photo_buckets[1],photoProfilesTwoToFour=photo_buckets[2],photoProfilesFiveToFifteen=photo_buckets[3],photoProfilesOverFifteen=photo_buckets[4],photoProfilesAtLeastTwo=sum(photo_buckets[2:]),photoProfilesAtLeastFive=sum(photo_buckets[3:]),photoProfilesTotal=sum(photo_buckets),releaseCovers=pc,trackCovers=tc)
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
