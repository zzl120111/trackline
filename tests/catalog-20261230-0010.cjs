'use strict';
const fs=require('node:fs'),a=require('node:assert/strict'),{test}=require('node:test');
const j=p=>JSON.parse(fs.readFileSync(p,'utf8'));
test('first-generation physical SKUs and source mothers preserve real disc/track counts',()=>{
 const sh=j('releases/shinhwa.json').releases;
 const box=sh.find(x=>x.catalogNumber==='PCCA-02881');
 a.ok(box);a.equal(box.full,true);a.equal(box.catalogCount,152);a.equal(box.tracks.length,152);a.equal(new Set(box.tracks.map(t=>t.disc+':'+t.number)).size,152);
 const sech=j('releases/sechskies.json').releases;
 for(const n of ['AVCY-58496/B','AVCY-58497']){let q=sech.find(x=>x.catalogNumber===n);a.ok(q,n);a.equal(q.catalogCount,q.tracks.length);}
 for(const [id,n] of [['8000384',14],['8000381',30]]){const q=j('releases/source-edition-bugs-'+id+'.json');a.equal(q.sourceCreditOnly,true);a.equal(q.releases[0].catalogCount,n);a.equal(q.releases[0].tracks.length,n)}
});
test('all active member gallery images with explicit context removed from personal arrays; strict display guard unchanged',()=>{
 const m=JSON.parse(fs.readFileSync('metadata-data.js','utf8').split('=').slice(1).join('=').trim().replace(/;$/,''));
 const src=fs.readFileSync('metadata.js','utf8');a.ok(src.includes('p.personalPortrait===true'));
 for(const [id,v] of Object.entries(m.artists))if(id.startsWith('member-'))for(const p of [v.photo,...(v.photos??[])])if(p){a.notEqual(p.contextOnly,true,id);a.notEqual(p.fullGroupPortrait,true,id)}
});
test('known solo release note corrected with confirmed official source',()=>{
 for(const id of ['member-oneus-seoho','member-oneus-leedo','member-oneus-keonhee','member-oneus-hwanwoong','member-oneus-xion','member-stray-kids-seungmin','member-stray-kids-in']){
 const h=fs.readFileSync('artists/'+id+'.html','utf8');a.ok(h.includes('已核个人发行《'),id);a.ok(h.includes('发行出处'),id);a.ok(!h.includes('独立发行与曲目待核实，不把团体作品当个人。'),id);
 }
});
