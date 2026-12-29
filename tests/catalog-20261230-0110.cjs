'use strict';
const fs=require('node:fs'),a=require('node:assert/strict'),{test}=require('node:test'),{createHash}=require('node:crypto');
const j=p=>JSON.parse(fs.readFileSync(p,'utf8')),md=()=>JSON.parse(fs.readFileSync('metadata-data.js','utf8').split('=').slice(1).join('=').trim().replace(/;$/,''));
test('six source-backed H.O.T. Japanese editions keep nonAudioContents separate',()=>{
 const r=j('releases/hot.json').releases;
 const counts={'AVCD-18019':9,'AVCD-18020':9,'AVCD-18021':14,'AVCD-18006':14,'AVCD-18030':15,'AVCD-18022':13};
 for(const [sku,n] of Object.entries(counts)){let x=r.find(x=>x.catalogNumber===sku);a.ok(x,sku);a.equal(x.catalogCount,n);a.equal(x.tracks.length,n);a.equal(x.nonAudioContents.length,1);a.equal(x.nonAudioContents[0].kind,'enhanced-video');a.match(x.routeId,/^e[0-9a-f]{20}$/);for(const t of x.tracks)a.match(t.routeId,/^t[0-9a-f]{20}$/);}
});
test('original source rendition is not native but remains visible and exact historical review is preserved',()=>{
 const a1=md().artists['artist-ive'];const v=[a1.photo,...a1.photos].find(x=>x?.localSha256==='1bdfec223f651bd41b037be083ef24202affdc954debebd9275ede04c0a6e5df');a.ok(v);
 a.equal(v.clarityReview.method,'visual-source-rendition');a.equal(v.clarityReview.verdict,'clear');a.equal(v.strictHd,false);a.notEqual(v.qualityExcluded,true);a.equal(v.clarityReviewHistory[0].method,'visual-original');
 const stats=j('catalog-stats.json').completeness.global;a.equal(stats.photoUniqueClearOriginal+stats.photoUniqueClearRenditionOnly,stats.photoUniqueClearVerified);a.ok(stats.photoUniqueClearRenditionOnly>0);
});
test('MBLAQ legitimate historical five-person original remains real local file',()=>{
 const a1=md().artists['artist-mblaq'];const v=[a1.photo,...a1.photos].find(x=>x?.localSha256==='7c5ace6f5bf7eb77338f3929e35ae3a45706ef4aa057d2ef5ab043a65ee9c2d0');a.ok(v);a.equal(v.localW,1936);a.equal(v.localH,1288);a.equal(v.fullGroupPortrait,true);a.equal(v.clarityReview.method,'visual-original');a.equal(createHash('sha256').update(fs.readFileSync(v.localPath)).digest('hex'),v.localSha256);
});
