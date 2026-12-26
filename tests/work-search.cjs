const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const c=vm.createContext({window:{}});vm.runInContext(fs.readFileSync('artists/search-pinyin.js','utf8'),c);vm.runInContext(fs.readFileSync('artists/work-search.js','utf8'),c);
const {prepare,search}=c.window.TracklineWorkSearch,a=prepare(JSON.parse(fs.readFileSync('artists/work-index.json')));
assert.ok(a.length>=1700);
for(const [q,scope,expected] of [['我想听Love Options','song','Love Options'],['NMIXX O.O 这首','song','O.O'],['想找花樣年華 Part.1','album','The Most Beautiful Moment in Life'],['Pink Tape','album','Pink Tape'],['初智齒','song','Rum Pum Pum Pum']]){
 const rows=search(a,q,scope),match=rows.find(r=>r.name.includes(expected));assert.ok(match,q);assert.ok(match.matchReason.term,q);assert.ok(match.href.startsWith('../'),q);assert.ok(rows.every(r=>r.scope===scope),q);
}
assert.ok(search(a,'NMIXX','').every(r=>r.matchReason.term.replace(/[^A-Za-z0-9]/g,'').toUpperCase()==='NMIXX')); // A real N=MIXX edition title also exactly normalizes to the query.
assert.equal(prepare([['song','bad','a','javascript:bad',[]]]).length,0);
assert.ok(search(a,'','album').length>250);
console.log('Passed: work filters, Chinese title aliases, sentence keywords and same-site links.');
assert.ok(search(a,"비가 내리면","song").some(r=>r.name==="When It Rains" && r.matchReason.term==="비가 내리면"));

const demo=prepare([['song','愛情雨','Demo','song.html?id=demo',[]],['album','花樣年華','Demo','album.html?id=demo',[]]]);
for(const [q,s,expected] of [['爱','song','愛情雨'],['雨','song','愛情雨'],['花','album','花樣年華'],['huayangnianhua','album','花樣年華']]){
 const item=search(demo,q,s)[0];assert.equal(item?.name,expected,q);assert.ok(item.matchReason.term,q);
}
console.log('Passed: simplified/traditional partial work titles and pinyin.');
