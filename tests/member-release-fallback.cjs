'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const js=fs.readFileSync('artist-releases.js','utf8'),types=fs.readFileSync('release-types.js','utf8');
class El{constructor(){this.innerHTML='';this.value='';this.style={};this.events={};this.hidden=false}addEventListener(e,f){this.events[e]=f}focus(){}scrollIntoView(){}}
const stub=body=>({hidden:false,querySelector:s=>({textContent:s==='h2'?'发行与曲目':body})});
const exact='团体作品目录。个人发行待完整核实，不将团体发行算作个人。';
const edition={routeId:'e'+'1'.repeat(20),title:'Test',date:'2020-01-01',credit:'Test',type:'single',full:true,tracks:[{title:'Song',number:1,routeId:'t'+'1'.repeat(20)}]};
async function run(releases,ok=true){
 const area=new El(),els=new Map(),fallback=stub(exact),different=stub('真正的其他资料与原链接');
 area.dataset={catalog:'member-test-id'};area.before=()=>{};area.querySelector=s=>{if(!els.has(s))els.set(s,new El());return els.get(s)};
 const ctx={window:{},URL,document:{querySelector:()=>area,querySelectorAll:()=>[fallback,different],createElement:()=>({style:{},insertAdjacentHTML(){}})},fetch:async u=>u.includes('releases/')?({ok,json:async()=>({releases})}):({ok:true,json:async()=>({})}),requestAnimationFrame:f=>{f();return 1},cancelAnimationFrame:()=>{}};
 vm.runInNewContext(types,ctx);vm.runInNewContext(js,ctx);await new Promise(r=>setImmediate(r));
 assert.equal(different.hidden,false);return {hidden:fallback.hidden,html:area.innerHTML};
}
(async()=>{assert.equal((await run([edition])).hidden,true);assert.equal((await run([])).hidden,false);assert.equal((await run([{...edition,type:'video-only'}])).hidden,false);assert.equal((await run([{...edition,identityExcluded:true}])).hidden,false);assert.equal((await run([edition],false)).hidden,false);console.log('Member catalog duplicate fallback hides only after valid audio loaded; original preserved on missing/error/video-only.')})().catch(e=>{console.error(e);process.exitCode=1});
