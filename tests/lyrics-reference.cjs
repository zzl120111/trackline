'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('release.js','utf8');
async function render(key,id,credit=false){
 const d=JSON.parse(fs.readFileSync('releases/'+key+'.json','utf8')),r=d.releases.find(r=>r.tracks.some(t=>t.routeId===id)),doc={innerHTML:''};
 vm.runInNewContext(source,{window:{},URLSearchParams,URL,location:{search:'?artist='+key+'&id='+r.routeId+'&track='+id+(credit?'&credit=1':'')},document:{querySelector:()=>doc},fetch:async()=>({ok:true,json:async()=>d})});
 await new Promise(r=>setImmediate(r));return doc.innerHTML;
}
(async()=>{
 for(const [k,id,provider] of [['viviz','t8014bd750a71ce05d0c8','Melon'],['vixx','t49cf3dd44be9c9c7d2da','JOOX'],['wonder-girls','t219d920234999b6b38ec','Bugs']]){
  const h=await render(k,id);assert(h.includes('歌词与中文译文'));assert(h.includes(provider));assert(h.includes('非逐句译文'));assert(h.includes('暂不收录全文'));assert(h.includes('rel="noopener noreferrer"'));assert(!((await render(k,id,true)).includes('歌词与中文译文')));
 }
 const other=await render('vixx','t7080c3c7972b23c02da9');assert(!other.includes('歌词与中文译文'));
 console.log('PASS 3 verified lyric source-only metadata views; no unauthorized lyrics or translation text');
})().catch(e=>{console.error(e);process.exitCode=1});
