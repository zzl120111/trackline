const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const here=path.resolve(__dirname,'..'),root=process.argv[2]||here;const context={window:{},URL,URLSearchParams};vm.createContext(context);
for(const name of ['schedule-data.js','schedule-details.js'])vm.runInContext(fs.readFileSync(path.join(here,name),'utf8'),context);
vm.runInContext(fs.readFileSync(path.join(root,'data.js'),'utf8'),context);
const api=context.window.TracklineSchedule,rows=context.window.RoomData.calendar.filter(a=>a.kind==='schedule');
test('all public events route to actual details and preserve sources',()=>{assert.ok(rows.length>=44); assert.equal(new Set(rows.map(x=>api.url(x))).size,rows.length);for(const x of rows){const d=api.get(x);assert.ok(d,JSON.stringify(x));assert.ok(d.sources.length); assert.ok(d.sources.includes(x.source)); assert.equal(d.date,x.date);assert.match(api.render(d.id),/公开艺人名单/);assert.ok(api.url(x).startsWith('event.html?id='));for(const p of d.participants){if(p.artistId)assert.ok(fs.existsSync(path.join(root,'artists',p.artistId+'.html')),p.artistId)}}});
test('SBS official vs poster distinction, corrected independent singer, no old links',()=>{const s=context.window.TracklineScheduleDetails.find(x=>x.id==='sbs-gayo-20261224');assert.equal(s.time,'16:30（现场直播开始）');assert.ok(s.participants.some(p=>p.role.includes('SBS官方正文确认')));assert.ok(s.participants.some(p=>p.role.includes('U-NEXT')));assert.ok(s.sources.some(u=>u.includes('prtimes.com')));const j=rows.find(a=>a.artist==='JUNGWOO');assert.ok(api.names(j).includes('정우 (JUNGWOO，朴正宇)'));assert.ok(!api.names(j).includes('JUNGWOO'));const e=context.window.TracklineScheduleDetails.find(x=>x.id==='sbs-gayo-20261225').participants.find(p=>p.name==='EVAN');assert.ok(!e.artistId);});
test('new public release announcements contain correct participant and local details',()=>{
 vm.runInContext(fs.readFileSync(path.join(here,'content-route.js'),'utf8'),context);
 for(const [id,artist] of [['atheart-dear-eve-20270118','artist-atheart'],['leeknow-know-20270119','member-stray-kids-lee-know']]){
  const row=context.window.RoomData.calendar.find(x=>x.id===id);assert.ok(row);const detail=api.get(row);
  assert.equal(detail.participants[0].artistId,artist);assert.equal(context.window.TracklineContentRoute.agenda(row,context.window.RoomData.date),'event.html?id='+id);
  assert.match(api.render(id),new RegExp('artists/'+artist+'\\.html'));assert.ok(detail.sources.includes(row.source));
 }
});
