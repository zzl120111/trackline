'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const read=s=>JSON.parse(fs.readFileSync(s));
const d=read('artists/project-units.json'),m=read('artists/project-members.json').records,n=read('artists/member-chinese-names.json').records;
const window={};const ctx=vm.createContext({window,document:{querySelector:()=>null},URL});
for(const f of ['artists/project-units.js','artists/catalog.js','artists/member-search.js','artists/search.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
const {render}=window.TracklineProjectUnits, api=window.TracklineArtistSearch, ix=api.prepare(window.ArtistIndex,window.TracklineMemberSearch,{});
const known=new Set();
for(const [key,u] of Object.entries(d.units)){
 if(u.project!=='nct')continue;
 assert.equal(u.members.length,u.member_ids.length,key);
 for(const id of [...u.member_ids,...u.historical_member_ids??[]]){
  known.add(id);const r=m[id];assert.ok(r&&r.birth&&r.nation&&r.roles[key],id);
  assert.ok(fs.existsSync('artists/member-'+id+'.html'),id);
  assert.ok(window.TracklineMemberSearch.some(row=>row[0]===id));
  const body=render(d,key,'unit',{},m,n).relation;assert.ok(body.includes('member-'+id+'.html'),id);
  if(n['member-'+id])assert.ok(body.includes(n['member-'+id].name),id);
 }
}
assert.equal(known.size,25);
assert.deepEqual(d.units['nct-dream'].historical_member_ids,['nct-mark']);
assert.ok(!d.units['nct-dream'].member_ids.includes('nct-mark'));
assert.ok(d.units['nct-127'].member_ids.includes('nct-haechan')&&d.units['nct-dream'].member_ids.includes('nct-haechan'));
assert.ok(api.search(ix,'朴志晟').matches.some(x=>x.id==='member-nct-jisung'));
assert.ok(api.search(ix,'徐英浩').matches.some(x=>x.id==='member-nct-johnny'));
assert.ok(api.search(ix,'吴是温').matches.some(x=>x.id==='member-nct-sion'));
assert.ok(render(d,'nct','project',{},m,n).relation.includes('member-nct-ten.html'));
console.log('Passed: 25 unique shared NCT member routes, official names, source-dated membership, historical separation and live-compatible search.');
