'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm');
const data=JSON.parse(fs.readFileSync('artists/project-units.json'));
const window={TracklineReleaseTypes:{ep:'EP',album:'专辑',single:'单曲','single-album':'单曲专辑'}};
const ctx=vm.createContext({window,document:{querySelector:()=>null},URL});
vm.runInContext(fs.readFileSync('artists/project-units.js','utf8'),ctx);
vm.runInContext(fs.readFileSync('artists/catalog.js','utf8'),ctx);
vm.runInContext(fs.readFileSync('artists/search.js','utf8'),ctx);
const {render,groupMatches}=window.TracklineProjectUnits;
const {prepare,search}=window.TracklineArtistSearch, index=prepare(window.ArtistIndex,[],{});
const cats={},uris=new Set();
for(const [parent,p] of Object.entries(data.projects)){
 assert.ok(fs.existsSync('artists/artist-'+parent+'.html'));assert.ok(p.unit_ids.length);
 for(const key of p.unit_ids){
  const u=data.units[key];
  assert.equal(u.project,parent);assert.ok(u.members.length);assert.match(u.generation,/^[三四五]代$/);
  assert.ok(new URL(u.source));assert.ok(fs.existsSync('artists/artist-'+key+'.html'));
  assert.ok(search(index,u.name).matches.some(x=>x.id==='artist-'+key));
  cats[key]=JSON.parse(fs.readFileSync('releases/'+key+'.json'));
  for(const w of cats[key].releases){assert.ok(w.full&&w.tracks.length);assert.ok(!uris.has(w.source));uris.add(w.source);}
 }
 cats[parent]=JSON.parse(fs.readFileSync('releases/'+parent+'.json'));
 const r=render(data,parent,'project',cats);
 assert.match(r.relation,/分队及成员档案/);
 for(const key of p.unit_ids){assert.ok(r.relation.includes('artist-'+key+'.html'));assert.ok(r.works.includes('artist='+key+'&amp;id=0'));assert.ok(r.works.includes('&amp;track=0'));}
}
const u=render(data,'nct-u','unit',cats);
assert.ok(u.relation.includes('artist-nct.html'));assert.ok(u.relation.includes('动态分队'));assert.match(u.works,/Make A Wish/);assert.doesNotMatch(u.works,/Déjà Vu|Music, Dance|Nectar/);
assert.equal(groupMatches(cats.nct,'nct','NCT DREAM').length,1);assert.match(render(data,'nct-dream','unit',cats).works,/Déjà Vu/);
assert.equal(groupMatches(cats.nct,'nct','WayV').length,1);
console.log('Passed: project/subunit route identity, generation, directory search, sourced membership, canonical release/track links and cross-unit shared album credits.');
