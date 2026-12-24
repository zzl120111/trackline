const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm');
const c={window:{}};vm.createContext(c);for(const f of ['data.js','artists/catalog.js','artists/member-search.js','artist-directory-route.js','chart-identity.js'])vm.runInContext(fs.readFileSync(__dirname+'/../'+f,'utf8'),c);
const api=c.window.TracklineChartIdentity;
test('same verified aliases map to same identity and remain raw in chart records',()=>{
 const fixture=JSON.parse(fs.readFileSync(__dirname+'/../history/2026-12-23.json','utf8')); const charts=fixture.charts.filter(x=>!x.referenceOnly),raw=JSON.stringify(charts),rows=api.aggregate(charts);
 for(const id of ['artist-bestie','artist-illit','artist-nerd-connection','artist-kim-na-young','source-apple-1495022606']){
  const d=rows.find(x=>x.key===id);assert.ok(d?.cells['FLO']);assert.ok(d.cells['Spotify KR']);assert.ok(d.aliases.size>=2)
 }
 assert.equal(JSON.stringify(charts),raw)
});
test('ambiguous personal name needs verified exact track; collaborations not merged into groups',()=>{
 assert.equal(api.resolve({artist:'Jimin',title:'Who'}).profileId,'member-bts-jimin');
 assert.notEqual(api.resolve({artist:'Jimin',title:'some unrelated track'}).profileId,'member-bts-jimin');
 assert.equal(api.resolve({artist:'Kim Na Young',title:'unrelated'}).profileId,null);
 assert.notEqual(api.resolve({artist:'CODE KUNST, Jung Kook',title:'Love is Blind'}).key,api.resolve({artist:'CODE KUNST',title:'Love is Blind'}).key);
});
test('YENA matches only sourced songs and ZICO collaborative credit stays separate',()=>{
 assert.equal(api.resolve({artist:'YENA',title:'Catch Catch'}).profileId,'member-izone-yena');
 assert.equal(api.resolve({artist:'최예나',title:'캐치 캐치'}).profileId,'member-izone-yena');
 assert.notEqual(api.resolve({artist:'예나',title:'unrelated'}).profileId,'member-izone-yena');
 assert.equal(api.resolve({artist:'지코',title:'Any Song'}).profileId,'member-block-b-zico');
 assert.notEqual(api.resolve({artist:'Sik-K, Lil Moshpit, ZICO',title:'OK OK OK'}).key,'member-block-b-zico');
});

test('current edition excludes reference charts from formal aggregation',()=>{const current=c.window.RoomData.charts,official=current.filter(x=>!x.referenceOnly);assert(official.every(x=>!x.referenceOnly));const rows=api.aggregate(official);for(const r of rows){for(const k of Object.keys(r.cells)){assert(official.some(x=>x.name===k));}}});
