'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {encode}=require('../scripts/work-index-compact.cjs');
const read=f=>fs.readFileSync('artists/'+f,'utf8');
const canonical=JSON.parse(fs.readFileSync('artists/work-index.json','utf8')),compact=encode(canonical);
const setup=()=>{const c=vm.createContext({window:{}});for(const f of ['search-pinyin.js','work-search.js','directory-sort.js'])vm.runInContext(read(f),c);return c.window};
test('compact projection preserves all raw work rows and prepared route fields',()=>{
 const w=setup(),s=w.TracklineWorkSearch;
 assert.equal(JSON.stringify(s.expand(compact)),JSON.stringify(canonical));
 assert.ok(Buffer.byteLength(JSON.stringify(compact))<Buffer.byteLength(JSON.stringify(canonical)));
 const data=s.prepare(canonical),small=s.prepare(compact);
 assert.equal(small.length,data.length);assert.equal(small.length,canonical.length);
 for(let i=0;i<data.length;i++)assert.equal(JSON.stringify(data[i]),JSON.stringify(small[i]),'row '+i);
 for(const [term,scope,mode] of [['a','song','alpha'],['','album','alpha'],['花樣年華','album','alpha'],['O.O','song','generation'],['爱','song','alpha'],['我想听Love Options','song','alpha'],['爻妹','','alpha'],['비가 내리면','song','alpha']]){
  for(const page of [1,2,30,99999]){
   const req={term,scope,mode,page,people:[],categories:[]};
   assert.equal(JSON.stringify(s.page(data,req,w.TracklineDirectorySort)),JSON.stringify(s.page(small,req,w.TracklineDirectorySort)),term+' page '+page);
  }
 }
});
test('workerless chunk preparation does not cross-match variant IDs',()=>{
 const w=setup(),s=w.TracklineWorkSearch,items=[
 ['song','愛情雨','A','song.html?id=a',[],'',''],
 ['song','Snow','B','song.html?id=b',[],'',''],
 ['song','愛情雨','C','song.html?id=c',[],'','']];
 const all=s.prepare(items),chunked=items.flatMap(r=>s.prepare([r]));
 for(const term of ['爱','Snow','aiqingyu','愛情雨']){
  const expected=s.search(all,term,'song').map(x=>x.href),actual=s.search(chunked,term,'song').map(x=>x.href);
  assert.deepEqual(actual,expected);
 }
});
test('worker loads one compact artifact, drops obsolete cold requests and falls back from missing or corrupt projection',async()=>{
 const calls=[],messages=[];let finish;const gate=new Promise(resolve=>finish=resolve),ctx=vm.createContext({URL,location:{href:'https://example.com/trackline/artists/work-search-worker.js?v=test'},fetch:async url=>{calls.push(url);return gate},postMessage:v=>messages.push(v)});
 ctx.self=ctx;ctx.importScripts=(...files)=>files.forEach(f=>vm.runInContext(read(f.split('?')[0]),ctx));vm.runInContext(read('work-search-worker.js'),ctx);
 const req={scope:'song',page:1,mode:'alpha',categories:[],people:[]};
 const a=ctx.onmessage({data:{...req,term:'a',request:1}}),b=ctx.onmessage({data:{...req,term:'O.O',request:2}});
 finish({ok:true,json:async()=>compact});await Promise.all([a,b]);
 assert.deepEqual(calls,['work-index-compact.json']);assert.equal(messages.length,1);assert.equal(messages[0].request,2);assert.ok(messages[0].result.rows.some(r=>r.name==='O.O'));assert.equal(messages[0].result.rows.length,12);
 const w=setup(),s=w.TracklineWorkSearch;
 for(const corrupt of [null,{...compact,rows:compact.rows.map((r,i)=>i?r:[...r.slice(0,1),-1,...r.slice(2)])}]){
  const paths=[],loaded=await s.load(async url=>{paths.push(url);return url==='work-index-compact.json'?{ok:corrupt!==null,json:async()=>corrupt}:{ok:true,json:async()=>canonical}},s.prepare);
  assert.deepEqual(paths,['work-index-compact.json','work-index.json']);assert.equal(loaded.length,canonical.length);
 }
});
test('failed compact and canonical initialization can recover on next deliberate request',async()=>{
 const calls=[],messages=[];let fail=true;const ctx=vm.createContext({URL,location:{href:'https://example.com/trackline/artists/work-search-worker.js?v=test'},fetch:async url=>{calls.push(url);return fail?{ok:false}:{ok:true,json:async()=>compact}},postMessage:v=>messages.push(v)});
 ctx.self=ctx;ctx.importScripts=(...files)=>files.forEach(f=>vm.runInContext(read(f.split('?')[0]),ctx));vm.runInContext(read('work-search-worker.js'),ctx);
 const req={scope:'song',term:'O.O',page:1,mode:'alpha',categories:[],people:[]};
 await ctx.onmessage({data:{...req,request:1}});assert.ok(messages[0].error);assert.equal(calls.length,2);
 fail=false;await ctx.onmessage({data:{...req,request:2}});assert.ok(messages[1].result);assert.deepEqual(calls,['work-index-compact.json','work-index.json','work-index-compact.json']);
 // Both workerless and Worker setup release rejected Promise; deliberate submit clears UI error guard.
 const ui=read('index.js');assert.match(ui,/workRows=workSearch\.load\([^;]+\.catch\(error=>\{workRows=null;throw error\}\)/);assert.match(ui,/if\(workError\)\{workKey='';workError=false;\}applyQuery\(\)/);
});
