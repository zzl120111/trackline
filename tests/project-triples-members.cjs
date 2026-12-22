'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const read=s=>JSON.parse(fs.readFileSync(s));
const d=read('artists/project-units.json'),m=read('artists/project-members.json').records,n=read('artists/member-chinese-names.json').records;
const window={};const ctx=vm.createContext({window,document:{querySelector:()=>null},URL});
for(const f of ['artists/project-units.js','artists/catalog.js','artists/member-search.js','artists/search.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
const {render}=window.TracklineProjectUnits, api=window.TracklineArtistSearch, ix=api.prepare(window.ArtistIndex,window.TracklineMemberSearch,{});
assert.equal(d.projects.triples.member_ids.length,24);
const parent=render(d,'triples','project',{},m,n).relation;
assert.match(parent,/完整团体成员 · 24 人/);
for(const id of d.projects.triples.member_ids){
 assert.ok(m[id]?.birth&&m[id].nation&&m[id].source);
 assert.ok(fs.existsSync('artists/member-'+id+'.html'),id);
 assert.ok(parent.includes('member-'+id+'.html'),id);
 assert.ok(window.TracklineMemberSearch.some(row=>row[0]===id));
}
for(const key of d.projects.triples.unit_ids){
 const u=d.units[key], r=render(d,key,'unit',{},m,n).relation;
 assert.equal(u.member_ids.length,u.members.length);
 for(const id of u.member_ids){assert.ok(r.includes('member-'+id+'.html'));assert.ok(m[id].roles[key]);}
}
assert.ok(d.units['triples-aaa'].member_ids.includes('triples-s2')&&d.units['triples-lovelution'].member_ids.includes('triples-s2'));
assert.ok(api.search(ix,'孔裕彬').matches.some(x=>x.id==='member-triples-s8'));
console.log('Passed: tripleS full 24 roster, shared member links, four sourced subunit rosters and Chinese search.');
