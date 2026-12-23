const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const c={window:{TracklinePreferenceGraph:{people:{'member-nmixx-lily':{name:'LILY'},'artist-nmixx':{name:'NMIXX'}}}},encodeURIComponent,Date};vm.runInNewContext(fs.readFileSync(__dirname+'/../content-route.js','utf8'),c);const a=c.window.TracklineContentRoute;
test('all following dynamic classes target internal details and reject external',()=>{const n={id:'x',source:'https://example.com/article'},d='2026-12-22';assert.ok(a.internal(a.news(n,d)));assert.ok(a.internal(a.agenda({kind:'release',date:d,artist:'ITZY',source:'https://www.itzyjapan.com/news/detail/676'},d)));assert.equal(a.recurring({id:'nmixx-lily',stage:'LILY'},'birthday',d),'artists/member-nmixx-lily.html');assert.ok(a.internal(a.recurring({id:'unknown',artist:'Unverified'},'debut',d)));assert.equal(a.internal('https://example.com/article'),false)});
test('all current recurring birthdays and debut anniversaries resolve to existing same-site profiles',()=>{
 const data=JSON.parse(fs.readFileSync(__dirname+'/../calendar-data.js','utf8').split('=').slice(1).join('=').trim().replace(/;$/,''));
 c.window.TracklinePreferenceGraph=JSON.parse(fs.readFileSync(__dirname+'/../preference-graph.js','utf8').split('=').slice(1).join('=').trim().replace(/;$/,''));
 for(const [key,kind] of [['birthdays','birthday'],['debuts','debut']])for(const row of data[key]){
  const date='2027-'+row.date.slice(5),url=a.recurring(row,kind,date);
  assert.match(url,/^artists\/(?:artist|member)-[a-z0-9-]+\.html$/,row.id);
  assert.ok(fs.existsSync(__dirname+'/../'+url),row.id);
  assert.equal(a.calendar({...row,kind,date,id:(kind==='birthday'?'birth':'debut')+':'+row.id+':'+date},date),url);
 }
});
