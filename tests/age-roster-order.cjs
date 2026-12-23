const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const context={window:{},location:{pathname:'/trackline/'},document:{querySelector:()=>null}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../artists/age.js'),'utf8'),context);
const db=JSON.parse(fs.readFileSync(path.join(__dirname,'../artists/ages.json'),'utf8')),age=context.window.TracklineAge;
test('deceased ages stay fixed',()=>{
 for(const [id,value] of [['member-kara-hara',28],['member-fx-sulli',25],['member-shinee-jonghyun',27],['member-deux-kim-sung-jae',23]]){
  const p=db.people[id];assert.equal(p.deceased,true);assert.equal(age.whole(p,'2026-12-24'),value);assert.equal(age.whole(p,'2040-12-24'),value);
 }
 const x=age.average({a:{birth:'2000-01-01'},b:db.people['member-kara-hara']},{ids:['a','b'],total:2},'2026-12-24');assert.equal(x.value,26);assert.equal(x.total,1);
});
test('every static group roster before release sections',()=>{
 let count=0;
 for(const f of fs.readdirSync(path.join(__dirname,'../artists')).filter(f=>/^artist-.*\.html$/.test(f))){
  const s=fs.readFileSync(path.join(__dirname,'../artists',f),'utf8'),heads=[...s.matchAll(/<section\b[^>]*>\s*<h2[^>]*>(.*?)<\/h2>/gs)].map(x=>x[1]);
  assert.ok(heads.filter(x=>x.includes('成员档案')).length<=1,f+' duplicate roster');
  const m=heads.findIndex(x=>x.includes('成员档案')),r=heads.findIndex(x=>/^(发行资料|发行与曲目|早期活动或发行)$/.test(x));if(m>=0&&r>=0){count++;assert.ok(m<r,f);}
 }assert.ok(count>200);
});
test('known deceased birthdays show commemoration and fixed ages',()=>{
 const raw=fs.readFileSync(path.join(__dirname,'../calendar-data.js'),'utf8'),dates=JSON.parse(raw.slice(raw.indexOf('=')+1).replace(/;\s*$/,''));
 for(const [id,value] of [['kara-hara',28],['fx-sulli',25]]){const q=dates.birthdays.find(x=>x.id===id);assert.equal(q.deceased,true);assert.equal(q.ageAtDeath,value);}
});
