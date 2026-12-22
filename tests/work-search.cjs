const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const c=vm.createContext({window:{}});vm.runInContext(fs.readFileSync('artists/work-search.js','utf8'),c);
const {prepare,search}=c.window.TracklineWorkSearch,a=prepare(JSON.parse(fs.readFileSync('artists/work-index.json')));
assert.ok(a.length>=1700);
for(const [q,scope,expected] of [['我想听Love Options','song','Love Options'],['NMIXX O.O 这首','song','O.O'],['想找花樣年華 Part.1','album','The Most Beautiful Moment in Life'],['Pink Tape','album','Pink Tape'],['初智齒','song','Rum Pum Pum Pum']]){
 const rows=search(a,q,scope),match=rows.find(r=>r.name.includes(expected));assert.ok(match,q);assert.ok(match.matchReason.term,q);assert.ok(match.href.startsWith('../'),q);assert.ok(rows.every(r=>r.scope===scope),q);
}
assert.ok(search(a,'NMIXX','').every(r=>r.matchReason.term==='NMIXX'));
assert.equal(prepare([['song','bad','a','javascript:bad',[]]]).length,0);
assert.ok(search(a,'','album').length>250);
console.log('Passed: work filters, Chinese title aliases, sentence keywords and same-site links.');
assert.ok(search(a,"비가 내리면","song").some(r=>r.name==="When It Rains" && r.matchReason.term==="비가 내리면"));
