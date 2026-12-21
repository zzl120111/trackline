const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(process.argv[2]||'following.js','utf8');
const calendar=fs.readFileSync(process.argv[3]||'calendar-data.js','utf8');
async function page(preferences, fakeNow){
 const articles=[{title:'ITZY · Past news',source:'https://example.test/a'}];
 const RoomData={date:'2026-12-21',artists:[{id:'artist-nmixx',name:'NMIXX',fields:[['其他写法','엔믹스']]}],news:articles,calendar:[
 ['2026-12-22','Moon Byul','Birthday meeting','schedule'],['2026-12-22','ITZY','Today event','schedule'],['2027-01-05','ITZY','D+14 event','release'],['2027-01-06','ITZY','Outside window','schedule'],['2027-01-02','ITZY','Private note','private'],['2026-12-28','BAE','Member appearance','schedule']
 ].map(([date,artist,title,kind])=>({date,artist,title,kind,source:'https://example.test/event'}))};
 const nodes={'#follow-list':{},'#follow-feed':{}};
 class FakeDate extends Date{constructor(...args){super(...(args.length?args:[fakeNow]));}}
 const window={RoomData,addEventListener(){}};
 const document={querySelector:k=>nodes[k],addEventListener(){}};
 const ctx=vm.createContext({window,document,localStorage:{getItem:()=>JSON.stringify(preferences)},Date:FakeDate,URL});
 vm.runInContext(fs.readFileSync(process.argv[4]||'event-status.js','utf8'),ctx);
 vm.runInContext(calendar,ctx);vm.runInContext(source,ctx);await new Promise(setImmediate);
 const html=nodes['#follow-feed'].innerHTML;
 if(fakeNow==='2026-12-22T00:05:00'&&preferences.follow.includes('itzy')&&preferences.follow.includes('mamamoo')&&!preferences.hide.length) for(const t of ['event-today','event-next','event-past','今天','即将到来','已过去','kind-birthday','kind-schedule']) assert.ok(html.includes(t),t);
 return html.replace(/<[^>]*>/g,'');
}
(async()=>{
 const f=await page({follow:['mamamoo','엔믹스','itzy'],hide:[]},'2026-12-22T00:05:00');
 for(const t of ['Moon Byul · MAMAMOO','Birthday meeting','Today event','BAE · NMIXX','Member appearance','D+14 event','Past news']) assert.ok(f.includes(t),t);
 for(const t of ['Outside window','Private note']) assert.ok(!f.includes(t),t);
 for(const t of ['2026-12-22 · 今天 · 公开日程','2026-12-28 · 6 天后 · 生日','2027-01-05 · 14 天后 · 发行','2026-12-21 · 昨天 · 新闻']) assert.ok(f.includes(t),t);
 const next=await page({follow:['itzy','nmixx'],hide:[]},'2026-12-23T00:05:00');
 assert.ok(next.includes('2027-01-05 · 13 天后 · 发行'));
 assert.ok(next.includes('2026-12-22 · 昨天 · 公开日程'));
 assert.ok(!next.includes('2026-12-22 · 今天'));
 assert.ok(f.indexOf('Today event')<f.indexOf('D+14 event'));
 const before=await page({follow:['itzy'],hide:[]},'2027-01-06T00:05:00');
 assert.ok(before.includes('2027-01-05 · 昨天 · 发行'));
 const hidden=await page({follow:['mamamoo','itzy'],hide:['文星伊']},'2026-12-22T00:05:00');
 assert.ok(!hidden.includes('Birthday meeting')&&!hidden.includes('Moon Byul · MAMAMOO'));
 const solo=await page({follow:['moonbyul'],hide:[]},'2026-12-22T00:05:00');
 assert.ok(solo.includes('Birthday meeting')&&solo.includes('Moon Byul · MAMAMOO'));
 console.log('Passed: group, member, aliases, today, 14-day cross-year window, privacy and news.');
})().catch(e=>{console.error(e);process.exitCode=1;});
