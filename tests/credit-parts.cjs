'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const root=require('path').resolve(__dirname,'..'),read=f=>fs.readFileSync(root+'/'+f,'utf8');
const ctx={URL,URLSearchParams};ctx.window=ctx;vm.createContext(ctx);
for(const f of ['artists/catalog.js','artists/member-search.js','artist-directory-route.js','credit-parts.js'])vm.runInContext(read(f),ctx);
const helper=ctx.TracklineCreditParts,d=JSON.parse(read('releases/member-bigbang-g-dragon.json')),r=d.releases.find(x=>x.routeId==='ebf6f7eddc1114f04bc5a');
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
assert.equal(helper.parts(r.credit).filter(x=>x.name).length,20);
assert.equal(helper.parts(r.credit).map(x=>x.text).join(''),r.credit);
assert.equal(helper.parts('&TEAM').length,1);
assert.equal(helper.chosen(r.credit,'not a credit'),null);
assert.equal(helper.chosen(r.credit,'ANH SUNG JAE'),'ANH SUNG JAE');
const output=helper.render(r.credit,'release.html?artist=member-bigbang-g-dragon&id='+r.routeId+'&credit=1',esc,{releaseId:r.routeId});
assert.equal((output.match(/<a href=/g)||[]).length,20);
for(const id of ['member-bigbang-g-dragon','member-zea-kwanghee','member-zea-siwan','artist-aespa'])assert(output.includes('artists/'+id+'.html')&&fs.existsSync(root+'/artists/'+id+'.html'));
assert(output.includes('contributor=ANH%20SUNG%20JAE'));
async function actual(){
 const h={innerHTML:''};ctx.document={querySelector:()=>h};ctx.location={search:'?artist=member-bigbang-g-dragon&id='+r.routeId+'&credit=1&contributor=ANH%20SUNG%20JAE'};ctx.fetch=async()=>({ok:true,json:async()=>d});
 vm.runInContext(read('release.js'),ctx);await new Promise(r=>setImmediate(r));
 assert(h.innerHTML.includes('<h1>ANH SUNG JAE</h1>'));assert(h.innerHTML.includes('返回Good Day'));
 const ash=JSON.parse(read('releases/member-ashatree-bang-taeyeon.json')),ar=ash.releases.find(x=>x.source.includes('7kWnhS57aJ9Pt4b9V0n6w5'));
 for(const q of ['?artist=member-ashatree-bang-taeyeon&id='+ar.routeId,'?artist=member-ashatree-bang-taeyeon&id='+ar.routeId+'&track='+ar.tracks[0].routeId]){
  ctx.location={search:q};ctx.fetch=async()=>({ok:true,json:async()=>ash});vm.runInContext(read('release.js'),ctx);await new Promise(r=>setImmediate(r));
  assert(h.innerHTML.includes('artists/member-ashatree-bang-taeyeon.html'));assert(!h.innerHTML.includes('member-snsd-taeyeon')&&!h.innerHTML.includes('artist-taeyeon.html'),'source-specific Taeyeon must not route to SNSD');
 }
 console.log('PASS 20 original contributor links, direct verified profiles, attributed source detail, exact punctuation');
}
actual().catch(e=>{console.error(e);process.exitCode=1});
