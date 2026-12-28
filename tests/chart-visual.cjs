'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.TRACKLINE_FIXTURE_DIR||root,entry=process.env.TRACKLINE_ENTRY_DIR||root;
const read=(p,dir=root)=>fs.readFileSync(path.join(dir,p),'utf8');
function context(ids){
 const elements=new Map(ids.map(k=>[k,{value:'',innerHTML:'',textContent:'',events:{},addEventListener(type,fn){this.events[type]=fn},querySelectorAll(){return[]},add(o){if(!this.value)this.value=o.value}}]));
 const ctx={document:{querySelector:s=>elements.get(s)||null},URL,URLSearchParams,Intl,console,history:{replaceState(){}},location:{search:''},Option:class{constructor(text,value){Object.assign(this,{text,value})}}};
 ctx.window=ctx;vm.createContext(ctx);
 const run=(p,where=root)=>vm.runInContext(read(p,where),ctx,{filename:p});
 run('chart-visual.js');return {ctx,run,e:s=>elements.get(s)};
}
const fake={name:'<x>',period:'<img>',rows:[{rank:1,artist:'A & B',delta:0},{rank:3,artist:'A & B',delta:4},{rank:9,artist:'C',delta:-3},{rank:11,artist:'D',movement:'new_entry'},{rank:14,artist:'E',movement:'reentry'},{rank:21,artist:null,delta:null}],movement:true};
test('distribution, ties, edition gate, explicit unknown, empty data, exact ranks and safe text',()=>{
 const {ctx}=context([]),api=ctx.TracklineChartViz,a=api.model(fake,fake.rows);assert.deepEqual([...a.changes],[1,1,1,1,1,1]);assert.equal(a.artists.length,4);assert.deepEqual([...a.artists[0].ranks],[1,3]);assert.equal(a.anonymous,1);
 const v=api.render(fake,fake.rows,'DATE');assert.ok(v.includes('A &amp; B'));assert.ok(v.includes('<span>#1</span><span>#3</span>'));assert.ok(!v.includes('<img>'));assert.ok(!v.includes('播放量'));assert.ok(!v.includes('<x>'));assert.ok(v.includes('DATE'));
 assert.ok(api.render({...fake,referenceOnly:true},fake.rows,'x').includes('不绘制涨跌'));const sourced={...fake,referenceOnly:true,rows:fake.rows.map(r=>({...r,raw_movement:'source'}))};assert.ok(api.render(sourced,sourced.rows,'x').includes('参考来源口径（非正式）'));assert.ok(api.render({...fake,movement:false},fake.rows,'x').includes('不绘制涨跌'));
 assert.ok(api.render(fake,[],'x').includes('当前筛选没有'));assert.ok(api.render({...fake,rows:[]},[],'x').includes('尚无已收录'));
});
test('current chart entry: table, dates, platform switching and search/filter use the identical data rows',()=>{
 let html=read('charts.html',entry);assert.ok(html.indexOf('chart-visual.js')<html.indexOf('src="room.js'));assert.match(html,/<div id="chart-table"><\/div><div id="chart-visual">/);assert.doesNotMatch(html,/MV 历史播放走势|id="mv-content"/);
 const all=['charts','platforms','chart-search','chart-sort','chart-name','chart-info','chart-source','chart-count','chart-table','chart-visual','matrix','weeks'];const {ctx,run,e}=context(all.map(s=>'#'+s));e('#chart-sort').value='all';run('data.js',base);run('chart-identity.js',entry);run('room.js',entry);const matrix=e('#matrix').innerHTML;for(const t of ctx.RoomData.charts.filter(t=>t.rows.length)){assert.ok(matrix.includes('<th>'+t.name+'<br>'));}if(ctx.RoomData.charts.some(t=>t.referenceOnly&&!t.provisionalActual&&t.rows.length))assert.ok(matrix.includes('class="reference-rank"')&&matrix.includes('>参考</small>'));if(ctx.RoomData.charts.some(t=>t.provisionalActual&&t.rows.length))assert.ok(matrix.includes('class="reference-rank"')&&matrix.includes('>暂定实际 · 参考快照</small>')&&matrix.includes('>暂定实际</small>'));
 function validate(){const u=e('#chart-visual').innerHTML, n=(e('#chart-table').innerHTML.match(/class="rank"/g)||[]).length; assert.ok(u.includes(e('#chart-name').textContent));assert.ok(u.includes(ctx.RoomData.date));if(n)assert.ok(u.includes('>'+n+' / '));else assert.ok(/尚无已收录|当前筛选没有/.test(u));}
 validate();for(let i=0;i<ctx.RoomData.charts.length;i++){e('#platforms').events.click({target:{closest:()=>({dataset:{chart:i}})}});validate();const p=ctx.RoomData.charts[i];if(p.rows.length){e('#chart-search').value=p.rows[0].title;e('#chart-search').events.input();validate();e('#chart-search').value='';e('#chart-sort').value='up';e('#chart-sort').events.change();validate();}}
});
test('history entry: selected date and platform table counts, then selecting a different local issue removes old plots',async()=>{
 const h=read('history/index.html',entry);assert.ok(h.indexOf('chart-visual.js')<h.indexOf('src="history.js'));const {ctx,run,e}=context(['#issue','#original','#archive-chart','#archive-news','#archive-status']);
 run('history/issues.js',base);ctx.fetch=async key=>({ok:true,json:async()=>JSON.parse(read('history/'+key,base))});run('history/history.js',entry);await new Promise(r=>setImmediate(r));
 for(const d of ctx.Issues.filter(x=>x.local).slice(0,3)){e('#issue').value=d.date;await e('#issue').events.change();const actual=JSON.parse(read('history/'+d.date+'.json',base));const h=e('#archive-chart').innerHTML;assert.equal((h.match(/class="tviz"/g)||[]).length,actual.charts.length);assert.ok(h.includes('刊期 '+d.date));assert.equal((h.match(/不绘制涨跌/g)||[]).length,actual.charts.filter(t=>t.rows.length && !(t.movement===true&&(t.referenceOnly!==true||t.rows.some(r=>r.raw_movement&&(Number.isSafeInteger(r.delta)||r.movement||r.officialDirection))))).length);}
 const old=ctx.Issues.find(x=>!x.local);if(old){e('#issue').value=old.date;await e('#issue').events.change();assert.equal(e('#archive-chart').innerHTML,'');}
});
test('mobile heatmap: honest interval endpoints, exact bucket totals, no dots, details collapsed by default',()=>{
 const api=context([]).ctx.TracklineChartViz;for(const [max,ends] of [[1,[1]],[15,[10,15]],[20,[10,20]],[50,[10,20,50]],[100,[10,20,50,100]],[150,[10,20,50,100,150]],[300,[10,20,50,100,200,300]]])assert.deepEqual(Array.from(api.bands(max),b=>b.hi),ends);
 const raw=[1,10,11,20,21,50,51,100,101,200,201,300].map(rank=>({rank,artist:'甲'}));const out=api.render({name:'VIBE',rows:raw},raw,'2026-12-22');assert.equal((out.match(/class="tv-hcell tv-l2"/g)||[]).length,6);assert.doesNotMatch(out,/tv-ruler|class="tv-axis"|#10、/);assert.match(out,/<details class="tv-exact"><summary>/);assert.doesNotMatch(out,/<details[^>]*open/);
 assert.equal((out.split('<details class="tv-exact">')[1].match(/<span>#\d+<\/span>/g)||[]).length,12);
 const css=read('chart-visual.css');assert.ok(css.includes('prefers-color-scheme:dark')&&css.includes('forced-colors:active')&&css.includes('minmax(0,1fr)'));
});
