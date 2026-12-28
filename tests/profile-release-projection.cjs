// Minimal DOM harness validates all real-catalog page navigation, filtering and direct jumps.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const base=process.argv[2]||require('path').resolve(__dirname,'..'),path=process.argv[3]||base+'/artist-releases.js';
const builder=require('../scripts/build-profile-meta-shards.cjs');
class Element {
 constructor(){this.value='';this.innerHTML='';this.textContent='';this.style={};this.events={};}
 addEventListener(event,fn){this.events[event]=fn}
 dispatch(event,arg={target:this}){this.events[event]?.(arg)}
 focus(){}
 scrollIntoView(){}
}
(async()=>{
 const data=JSON.parse(fs.readFileSync(base+'/releases/tvxq.json','utf8'));let workPanels=0, releaseFetches=0, genreFetches=0;
 const controls=new Map();for(const id of ['release-query','release-scope','release-kind','release-year','release-sort','release-jump','release-result-count','release-results','release-pages','release-prev','release-next','release-page-number','release-clear'])controls.set('#'+id,new Element);
 const get=id=>controls.get('#'+id),area=new Element,document={querySelector:()=>area,createElement:()=>({style:{},insertAdjacentHTML(){}})};
 const result=get('release-results'),scope=get('release-scope'),sort=get('release-sort');scope.value='all';sort.value='asc';
 area.dataset={catalog:'tvxq'};area.before=()=>{workPanels++};
 let details=new Map(),opened;
 area.querySelector=sel=>{
  if(controls.has(sel))return controls.get(sel);
  const id=sel.slice(1);if(!result.innerHTML.includes('id="'+id+'"'))return null;
  if(!details.has(id)){
   const t=new Element();t.id=id;t.querySelector=()=>new Element();
   Object.defineProperty(t,'open',{set(val){if(val)opened=id}});
   details.set(id,t);
  }
  return details.get(id);
 };
 const c=vm.createContext({window:{},document,fetch:async url=>{if(url.includes('/releases/'))releaseFetches++;else genreFetches++;return {ok:true,json:async()=>url.includes('/releases/')?data:{}}},requestAnimationFrame:fn=>{fn();return 1;},cancelAnimationFrame:()=>{},encodeURIComponent});
 vm.runInContext(fs.readFileSync(base+'/release-types.js','utf8'),c);
 const html=fs.readFileSync(base+'/artists/artist-tvxq.html','utf8');
 const pd=builder.profileProjection(builder.readMeta(base),'artist-tvxq',html,builder.readAux(base));
 vm.runInContext('window.TracklineMetaData='+JSON.stringify(pd),c);
 vm.runInContext(fs.readFileSync(path,'utf8'),c);
 vm.runInContext(fs.readFileSync(path,'utf8'),c);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(releaseFetches,1);assert.equal(genreFetches,0);assert.equal(workPanels,1);console.log('Duplicate script execution: exactly 1 work-history panel, 1 release fetch and 0 global genre fetch.');
 const {prepare,ordered,filter}=c.window.TracklineReleaseSearch;
 const rows=prepare(data.releases,c.window.TracklineMetaData.releases,'tvxq'),expected=ordered(filter(rows));
 const resultIds=()=>[...result.innerHTML.matchAll(/id="release-entry-(\d+)"/g)].map(m=>Number(m[1]));
 let traversed=[];
 let pagesCount=Math.ceil(expected.length/24);assert.equal(pagesCount,5);
 for(let p=0;p<pagesCount;p++){traversed.push(...resultIds());if(p+1<pagesCount)get('release-next').dispatch('click')}
 assert.deepEqual(traversed,Array.from(expected,r=>r.i));
 const jump=get('release-jump');assert.equal((jump.innerHTML.match(/<option /g)||[]).length,expected.length+1);
 jump.value=String(expected[0].i);jump.dispatch('change');assert.equal(opened,'release-entry-'+jump.value);assert.equal(resultIds()[0],expected[0].i);
 jump.value=String(expected.at(-1).i);jump.dispatch('change');assert.equal(opened,'release-entry-'+jump.value);assert.ok(resultIds().includes(expected.at(-1).i));
 sort.value='desc';sort.dispatch('change');const desc=ordered(filter(rows),'desc');assert.equal(resultIds()[0],desc[0].i);
 scope.value='song';scope.dispatch('change');let q=get('release-query');q.value='love';q.dispatch('input');
 const hits=filter(desc,{q:'love',scope:'song'});assert.ok(hits.length);assert.equal((jump.innerHTML.match(/<option /g)||[]).length,hits.length+1);assert.deepEqual(resultIds(),Array.from(hits.slice(0,24),r=>r.i));
 assert.ok(/&amp;track=t[0-9a-f]{20}/.test(result.innerHTML));
 assert.match(get('release-result-count').textContent,new RegExp('显示 '+hits.length+' / '+expected.length));
 console.log('Passed actual TVXQ catalog: all '+traversed.length+' editions browsable in '+pagesCount+' pages, both ends jump, reverse order, song filter and stable link.');
})().catch(x=>{console.error(x);process.exit(1)});
