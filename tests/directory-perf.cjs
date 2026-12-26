'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const context=vm.createContext({window:{}}), run=f=>vm.runInContext(fs.readFileSync(f,'utf8'),context);
for(const f of ['artists/catalog.js','artists/member-search.js','metadata-data.js','artists/directory-meta.js','artists/search-pinyin.js','artists/search.js','artists/directory-sort.js','artists/work-search.js'])run(f);
const w=context.window, A=w.TracklineArtistSearch, S=w.TracklineDirectorySort, W=w.TracklineWorkSearch;
const full=A.prepare(w.ArtistIndex,w.TracklineMemberSearch,w.TracklineMetaData.artists), thin=A.prepare(w.ArtistIndex,w.TracklineMemberSearch,w.TracklineDirectoryMeta);
const map=S.attach(full,w.TracklineMetaData.artists), map2=S.attach(thin,w.TracklineDirectoryMeta);
assert.deepEqual([...map],[...map2]);assert.deepEqual(full,thin);
console.log('Exact directory preparation equivalence: '+thin.length+' entries, '+Object.keys(w.TracklineDirectoryMeta).length+' metadata IDs.');
const source=JSON.parse(fs.readFileSync('artists/work-index.json'));
const works=W.prepare(source);
assert.equal(works.length,source.length);
const wire=r=>({id:r.id,href:r.href,name:r.name,scope:r.scope,meta:r.meta,status:r.status,matchScore:r.matchScore,matchReason:r.matchReason});
for(const [term,scope,mode,pages] of [['a','song','alpha',[1,2,300,99999]],['','song','alpha',[1,2,100,99999]],['a','','alpha',[1,2,100,500,99999]],['Love','','generation',[1,2,300]],['NSWER','','alpha',[1,2]],['花樣年華','album','alpha',[1,2]],['爻妹','','alpha',[1]],['初智齒','song','generation',[1]],['O.O','song','alpha',[1,2]],['爱','song','alpha',[1,2]]]){
 const people=scope?[]:A.search(thin,term).matches, ordered=S.ordered(people,mode,Boolean(term.trim()));
 const t=performance.now(), original=W.search(works,term,scope), wireOriginal=original.map(({variants,...r})=>r);
 const expected=S.ordered([...people,...wireOriginal.map(r=>({...r,directoryCategory:map.get(r.artistKey)||[1,0]}))],mode,Boolean(term.trim()));
 const before=performance.now()-t;
 let first;
 for(const requested of pages){
  const t2=performance.now(),actual=W.page(works,{term,scope,mode,page:requested,people:ordered,categories:[...map]},S),after=performance.now()-t2;
  const actualPage=Math.min(requested,Math.max(1,Math.ceil(expected.length/12)));
  assert.equal(actual.total,expected.length);assert.equal(actual.page,actualPage);
  assert.deepEqual(actual.rows.map(wire),expected.slice((actualPage-1)*12,actualPage*12).map(wire));
  if(first===undefined)first=after;
  if(requested===2&&['a',''].includes(term))console.log(JSON.stringify({term,scope,total:actual.total,oldBuildAndSortMs:+before.toFixed(1),newFirstPageWorkerMs:+first.toFixed(1),newCachedPageWorkerMs:+after.toFixed(2),oldWireBytes:Buffer.byteLength(JSON.stringify(wireOriginal)),newWireBytes:Buffer.byteLength(JSON.stringify(actual))}));
 }
}
console.log('All exact work results, page order, relevance reasons and route equivalence passed.');
// Exercise Worker protocol, including stale queued query suppression on cold start.
(async()=>{
 const messages=[];let release; const loading=new Promise(r=>release=r);
 const worker=vm.createContext({URL,fetch:()=>loading,location:{href:'https://zzl120111.github.io/trackline/artists/work-search-worker.js?v=test'},postMessage:r=>messages.push(r)});
 worker.self=worker;worker.importScripts=(...files)=>files.forEach(f=>vm.runInContext(fs.readFileSync('artists/'+f.split('?')[0],'utf8'),worker));
 vm.runInContext(fs.readFileSync('artists/work-search-worker.js','utf8'),worker);
 const old=worker.onmessage({data:{request:1,term:'a',scope:'song',page:1,mode:'alpha',categories:[],people:[]}});
 const fresh=worker.onmessage({data:{request:2,term:'O.O',scope:'song',page:1,mode:'alpha',categories:[],people:[]}});
 release({ok:true,json:async()=>source});await Promise.all([old,fresh]);
 assert.equal(messages.length,1);assert.equal(messages[0].request,2);assert.ok(messages[0].result.rows.length<=12);assert.ok(messages[0].result.rows.some(r=>r.name==='O.O'));assert.ok(messages[0].result.total>=messages[0].result.rows.length);
 console.log('Worker cold-start stale query suppression and bounded page response passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
