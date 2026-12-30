import sys,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from catalog_completeness import image_id,provider_id
assert provider_id('https://music.apple.com/us/song/abc/1234','track')=='apple:1234'
assert provider_id('https://music.apple.com/kr/album/x/999?i=1234','track')=='apple:1234'
assert not provider_id('https://music.apple.com/kr/album/x/999','track')
assert image_id({'url':'https://is1-ssl.mzstatic.com/image/thumb/Music1/v4/x/a.jpg/100x100bb.jpg'})==image_id({'url':'https://is3-ssl.mzstatic.com/image/thumb/Music1/v4/x/a.jpg/600x600bb.jpg'})
assert image_id({'url':'https://i.scdn.co/image/ab67616d0000b2730ba67450fc003b102670b9be'})==image_id({'url':'https://i.scdn.co/image/ab67616d000048510ba67450fc003b102670b9be'})
assert image_id({'url':'https://example.com/a.jpg'})!=image_id({'url':'https://example.com/b.jpg'})
print('PASS distinct direct recording ID, no album-as-track, known same asset sizes normalized, distinct sources retained')
import tempfile
from catalog_completeness import build
with tempfile.TemporaryDirectory() as tmp:
 root=Path(tmp);(root/'artists').mkdir();(root/'releases').mkdir()
 def js(path,obj):path.write_text('window.Mock='+json.dumps(obj)+';')
 def j(path,obj):path.write_text(json.dumps(obj))
 js(root/'metadata-data.js',{'artists':{},'releases':[]})
 (root/'work-intro.js').write_text('const rows=[];')
 js(root/'song-genres-data.js',{'records':{},'tracks':{}})
 js(root/'artists/catalog.js',[{'id':'artist-test'}])
 j(root/'artists/member-catalogs.json',{'members':{}})
 j(root/'artists/ages.json',{'people':{}})
 (root/'artists/artist-test.html').write_text('<section id="artist-releases" data-catalog="test"></section>')
 track='https://open.spotify.com/track/AAAAAAAAAAAAAAAAAAAAAA'
 def ed(id,image,trackurl=track):
  return {'title':id,'routeId':'e'+id,'source':'https://open.spotify.com/album/'+('B'*21+id),'catalogCount':1,'full':True,'catalogCountSource':'https://example.com/source','tracks':[{'title':'Song','routeId':'t'+id,'url':trackurl}],'cover':{'provider':'Apple Music','url':image,'source':'https://example.com/source','w':600,'h':600}}
 urls=['https://is1-ssl.mzstatic.com/image/thumb/Music1/v4/x/a.jpg/100x100bb.jpg','https://is2-ssl.mzstatic.com/image/thumb/Music1/v4/x/a.jpg/600x600bb.jpg','https://is1-ssl.mzstatic.com/image/thumb/Music1/v4/x/b.jpg/600x600bb.jpg']
 j(root/'releases/test.json',{'artistId':'artist-test','releases':[ed('1',urls[0]),ed('2',urls[1]),ed('3',urls[2]),ed('4',urls[2],'https://music.apple.com/us/album/name/99')]})
 r=build(root,lambda c,root:bool(c),{'artist-test':[]},{'roots':['artist-test'],'members':[]})['batch']
 assert r['editions']==4 and r['positions']==4 and r['recordingsByProviderId']==1
 assert r['recordingsWithCover']==1 and r['recordingsMultipleCoverAssetKeys']==1
 assert r['uniqueCoverAssetKeys']==2 and r['coverRenditions']==3 and r['withoutDirectRecordingId']==1
 print('PASS one same-ID recording, two source artwork identities, three actual rendition URLs; unresolved ID remains separate')
 # Valid visible portrait crops and contexts are not complete native HD photo coverage.
 hashes=['1'*64,'2'*64,'3'*64,'4'*64]
 def ph(h,**extra):
  out={'sourceSha256':h,'localSha256':h,'w':800,'h':900,'localW':800,'localH':900,'clarityReview':{'method':'visual-original','verdict':'clear','sha256':h,'reason':'fixture clear'}}
  out.update(extra);return out
 js(root/'metadata-data.js',{'artists':{'artist-test':{'photos':[ph(hashes[0],sourceOriginalFullFrame=False,nativePixelPortraitCrop=True,strictHd=False),ph(hashes[1],localW=400),ph(hashes[2],contextOnly=True),ph(hashes[3])]}},'releases':[]})
 r=build(root,lambda c,root:bool(c),{'artist-test':hashes},{'roots':['artist-test'],'members':[]})['batch']
 assert r['photoUniqueClearVerified']==4 and r['photoClearPortraitCropAssociations']==1
 assert r['photoHDAtLeastOne']==1 and r['photoHDAtLeastTwo']==0
 print('PASS clear crop, 400px original, context and full native HD remain distinct')
 # Independent ten-display and eleven-strict thresholds are derived per profile from exact SHA.
 hs=[f'{x:064x}' for x in range(100,116)]
 photos=[ph(h) for h in hs[:9]]+[ph(hs[9],strictHd=False,sourceOriginalFullFrame=False),ph(hs[10],qualityExcluded=True),ph(hs[11],clarityReview={'method':'visual-original','verdict':'unclear','sha256':hs[11],'reason':'fixture unclear'})]
 js(root/'metadata-data.js',{'artists':{'artist-test':{'photos':photos}},'releases':[]})
 r=build(root,lambda c,root:bool(c),{'artist-test':hs[:12]},{'roots':['artist-test'],'members':[]})['batch']
 assert r['photoDisplayAtLeastTen']==1 and r['photoDisplayBelowTen']==0 and r['photoVerifiedClearAtLeastTen']==1
 assert r['photoHDAtLeastEleven']==0 and r['photoHDQuota98Target']==1 and r['photoHDQuota98PagesMissing']==1 and r['photoHDQuota98MinMissing']==2
 assert r['photoDisplayQuotaDeficit']==0
 try:
  build(root,lambda c,root:bool(c),{}, {'roots':['artist-test','artist-absent'],'members':[]})
  raise AssertionError('Missing fixed page was silently dropped')
 except ValueError as ex:
  assert 'artist-absent' in str(ex)
 print('PASS exact independent ten-display/eleven-HD, excluded photos and fixed missing-page guard')

from catalog_completeness import native_photo_proven
native={'sourceSha256':'a'*64,'localSha256':'a'*64,'w':800,'h':900,'localW':800,'localH':900}
assert native_photo_proven(native)
assert not native_photo_proven(dict(native,personalContext=True))
assert not native_photo_proven(dict(native,sourceSha256=None))
assert not native_photo_proven(dict(native,w=1600,h=1800))
assert not native_photo_proven(dict(native,localSha256='b'*64))
assert native_photo_proven(dict(native,localSha256='b'*64,sourceOriginalFullFrame=True))
assert not native_photo_proven(dict(native,sourceOriginalFullFrame=False))
print('PASS native source SHA and dimensions or exact full-frame proof required')
