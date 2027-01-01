'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const code=fs.readFileSync(path.resolve(__dirname,'../artists/work-search.js'),'utf8');
function make(timeoutMs){
 const calls=[],timers=[];
 const context={window:{},AbortController,setTimeout:(f)=>{const t=setTimeout(f,timeoutMs);timers.push(t);return t},clearTimeout};
 vm.runInNewContext(code,context);return {calls,load:context.window.TracklineWorkSearch.load};
}
test('slow network aborts one compact transfer, never starts a redundant larger transfer',async()=>{
 const {calls,load}=make(12);
 await assert.rejects(load(async(url,opts)=>{calls.push(url);return await new Promise((_,reject)=>opts.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true}))}));
 assert.deepEqual(calls,['work-index-compact.json']);
});
test('a genuine missing projection still falls back to the complete canonical index',async()=>{
 const {calls,load}=make(1000),rows=[['song','Song','Artist','song.html?id=demo',[]]];
 const v=await load(async(url)=>{calls.push(url);return url.includes('compact')?{ok:false,status:404}:{ok:true,json:async()=>rows}});
 assert.deepEqual(calls,['work-index-compact.json','work-index.json']);assert.equal(v.length,1);
});
test('503 or 403 never doubles load, and a later explicit retry can succeed',async()=>{
 const {calls,load}=make(1000);
 for(const status of [503,403])await assert.rejects(load(async(url)=>{calls.push(url);return {ok:false,status}}));
 assert.deepEqual(calls,['work-index-compact.json','work-index-compact.json']);
 const v=await load(async()=>({ok:true,json:async()=>[]}));assert.equal(v.length,0);
});
