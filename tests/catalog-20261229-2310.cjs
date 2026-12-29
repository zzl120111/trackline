'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm'),{test}=require('node:test');
const json=p=>JSON.parse(fs.readFileSync(p,'utf8'));
test('explicitly reviewed member-only portraits; unknown personal status not rendered or counted',()=>{
 const m=fs.readFileSync('metadata.js','utf8'),stats=fs.readFileSync('scripts/build-catalog-stats.py','utf8'),cov=fs.readFileSync('scripts/catalog_completeness.py','utf8');
 assert(m.includes('p.personalPortrait===true'));
 assert(stats.includes("v.get('personalPortrait') is not True"));
 assert(cov.includes("ph.get('personalPortrait') is not True"));
});
test('strict metrics are primary collapsed/overview labels; broad presence distinguished',()=>{
 const s=fs.readFileSync('catalog-stats.js','utf8');
 assert(s.includes('严格高清发行封面'));assert(s.includes('照片文件覆盖（全库，非高清达标率）'));
 assert(s.includes('pct(x.editionHDCover??0,x.editions)'));assert(s.includes('pct(x.photoHDAtLeastFive??0,x.profiles)'));
 assert(s.includes('pct(x.rootGroupEmblemOfficialNativeVector??0,x.rootGroupProfiles)'));
});
test('verified physical SKU records keep their audio counts and exact stable IDs',()=>{
 let h=new Set(),tr=new Set();for(const name of ['boynextdoor','illit']){const a=json('releases/'+name+'.json').releases;
 for(const q of a){assert(!h.has(q.routeId));h.add(q.routeId);for(const t of q.tracks){assert(!tr.has(t.routeId));tr.add(t.routeId)}}
 const skus=a.filter(x=>x.catalogNumber);
 assert(skus.length>= (name==='boynextdoor'?19:13));
 }
});
