'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const j=p=>JSON.parse(fs.readFileSync(p,'utf8')),js=p=>JSON.parse(fs.readFileSync(p,'utf8').split('=').slice(1).join('=').trim().replace(/;$/,''));
const cat=js('artists/catalog.js'),meta=js('metadata-data.js'),pref=js('preference-graph.js'),age=j('artists/ages.json'),calendar=js('calendar-data.js');
for(const [id,positions,members] of [['jj-project',13,['jay-b','jinyoung']],['jus2',15,['jay-b','yugyeom']]]){
 const key='got7-'+id,gid='artist-'+key,d=j('releases/'+key+'.json');
 assert.equal(d.artistId,gid);const originalIds=id==='jj-project'?['ea69612686c6991f6d6ed','e9f08519de5b40773ddcf','ea3c2347c296a494cad3f']:['e361adac3db9b0782e1b1','e546eea97ee9b98708d5a','ef07724ca8657b65c0882'];const original=d.releases.filter(r=>originalIds.includes(r.routeId));assert.equal(original.length,3);assert.equal(original.reduce((n,r)=>n+r.tracks.length,0),positions);
 assert.ok(cat.some(x=>x.id===gid));assert.ok(pref.parents[gid].includes('artist-got7'));assert.ok(calendar.debuts.some(x=>x.id===gid));
 for(const mm of members){const mid='member-got7-'+mm;assert.ok(age.groups[gid].ids.includes(mid));assert.ok(pref.parents[mid].includes(gid));assert.ok(fs.existsSync('artists/'+mid+'.html'))}
 assert.ok(fs.readFileSync('artists/'+gid+'.html','utf8').includes('data-catalog="'+key+'"'));
}
const d=j('releases/member-dreamnote-hanbyeol.json'),e=d.releases[0];assert.equal(e.tracks.length,2);assert.equal(e.catalogCount,3);assert.equal(e.full,false);assert.equal(j('artists/member-catalogs.json').members['member-dreamnote-hanbyeol'],'member-dreamnote-hanbyeol');
assert.ok(meta.artists['artist-iu'].fields.some(x=>x[0]==='官方粉丝名'&&x[1].includes('UAENA')));assert.ok(meta.artists['artist-itzy'].logos.some(x=>x.name.includes('2026-11-13')&&x.images.length===0));
for(const k of ['member-nmixx-haewon','member-babyvox-mi-youn','member-shinhwa-junjin'])assert.ok(meta.artists[k].groupContextPhotos?.length);
console.log('PASS two affiliate-only units, explicit parent/inherited membership, calendar, Hanbyeol exact participation, search metadata and lawful logo source, original context retained');
