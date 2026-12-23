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
// Fixed historical floor: verified additions may increase these counts. Route/source uniqueness is still checked for every actual version.
assert.ok(releases>=41);assert.ok(tracks>=118);assert.ok(full>=32);
assert(fs.readFileSync('artists/member-ab6ix-daehwi.html','utf8').includes('ab6ix,member-ab6ix-woong,member-ab6ix-woojin'));
console.log('10 member routes, '+releases+' releases / '+tracks+' tracks, '+full+' complete versions, unique sources');
