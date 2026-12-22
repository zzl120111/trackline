const assert=require('node:assert/strict'),fs=require('node:fs');
const ids=['ab6ix-woong','ab6ix-donghyun','ab6ix-woojin','ab6ix-daehwi','ab6ix-youngmin','babyvox-mi-youn','babyvox-eun-jin','babyvox-kim-ez','babyvox-eun-hye','babyvox-hee-jin'].map(k=>'member-'+k);
const sources=new Set();let releases=0,tracks=0,full=0;
for(const id of ids){
 const html=fs.readFileSync('artists/'+id+'.html','utf8');
 assert(html.includes('id="artist-releases" data-catalog="'+id+'"'));assert(html.includes('../artist-releases.js'));
 const d=JSON.parse(fs.readFileSync('releases/'+id+'.json'));
 assert.equal(d.artistId,id);assert(d.releases.length>0);
 for(const r of d.releases){releases++;tracks+=r.tracks.length;full+=Number(r.full);assert(r.tracks.length>0);assert(/^https:\/\//.test(r.source));assert(!sources.has(r.source));sources.add(r.source);assert(/^\d{4}-\d{2}-\d{2}$/.test(r.date));assert(r.tracks.every(t=>t.title&&t.credit&&t.number>0));}
}
assert.equal(releases,22);assert.equal(tracks,82);assert.equal(full,20);
assert(fs.readFileSync('artists/member-ab6ix-daehwi.html','utf8').includes('ab6ix,member-ab6ix-woong,member-ab6ix-woojin'));
console.log('10 member routes, 22 releases / 82 tracks, 20 complete versions, unique sources');
