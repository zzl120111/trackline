const assert=require('node:assert/strict'),fs=require('node:fs');
const j=p=>JSON.parse(fs.readFileSync(p,'utf8')),js=p=>JSON.parse(fs.readFileSync(p,'utf8').split('=').slice(1).join('=').trim().replace(/;$/,''));
const age=j('artists/ages.json'),prefs=js('preference-graph.js'),cal=js('calendar-data.js'),cat=js('artists/catalog.js'),members=js('artists/member-search.js'),metadata=js('metadata-data.js');
for(const [group,size,active,albums,tracks] of [['nouera',7,true,6,23],['nomad',5,false,3,10]]){
 const gid='artist-'+group,r=age.groups[gid];assert.equal(r.allIds.length,size);assert.equal(r.ids.length,active?size:0);const h=fs.readFileSync('artists/'+gid+'.html','utf8');assert(h.indexOf('团体成员档案')<h.indexOf('发行与曲目'));assert(cat.some(x=>x.id===gid));
 for(const mid of r.allIds){assert(fs.existsSync('artists/'+mid+'.html'));assert(prefs.parents[mid].includes(gid));assert(cal.birthdays.some(x=>x.id===mid.slice(7)));assert(members.some(x=>x[0]===mid.slice(7)));assert(age.people[mid].birth);}
 const rr=j('releases/'+group+'.json').releases;assert.equal(rr.length,albums);assert.equal(rr.reduce((s,r)=>s+r.tracks.length,0),tracks);assert(rr.every(r=>r.catalogCount===r.tracks.length&&r.full===true&&r.catalogCountSource));
}
assert(prefs.people['artist-nomad'].aliases.includes('BASE'));assert(metadata.artists['artist-nouera'].fields.some(x=>x[1].includes('New Orbit')));
for(const [id,count] of [['member-madein-mashiro',6],['member-mont-bitsaeon',2],['member-rescene-minami',1]]){
 const rr=j('releases/'+id+'.json').releases;assert.ok(rr.reduce((s,r)=>s+r.tracks.length,0)>=count,'historical verified floor');for(const r of rr){assert.ok(/^https:\/\//.test(r.source));assert.equal(new Set(r.tracks.map(t=>String(t.disc??1)+':'+String(t.number))).size,r.tracks.length)}assert.equal(j('artists/member-catalogs.json').members[id],id);assert(fs.readFileSync('artists/'+id+'.html','utf8').includes('data-catalog="'+id+'"'));
}
console.log('new current/history rosters, 12 member pages, ages, birth routes, exact release counts, fandom aliases, three independent catalogs');
