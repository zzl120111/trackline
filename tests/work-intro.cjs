const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');const run=(file,ctx)=>vm.runInContext(fs.readFileSync(file,'utf8'),ctx);async function check(page,query,kind,data,terms){
 const host={}, doc={body:{dataset:{kind}},querySelector:()=>host,getElementById:()=>host};const c=vm.createContext({document:doc,window:{},URL,URLSearchParams,location:{search:query},fetch:()=>Promise.resolve({ok:true,json:()=>data})});
 run('work-intro.js',c);run(page+'.js',c);await new Promise(setImmediate);
 for(const x of terms)assert.ok(host.innerHTML.includes(x),x);return host.innerHTML;
}
(async()=>{
const a=JSON.parse(fs.readFileSync('releases/nmixx.json')), n=a.releases.findIndex(x=>x.title==='AD MARE'), j=a.releases[n].tracks.findIndex(x=>x.title==='O.O');
await check('release','?artist=nmixx&id='+a.releases[n].routeId,'',a,['<h2>简介','出道单曲专辑','原始发行资料','O.O (Inst.)']);
await check('release','?artist=nmixx&id='+a.releases[n].routeId+'&track='+a.releases[n].tracks[j].routeId,'',a,['巴西 baile funk','原曲目页面','AD MARE']);
const unknown={kind:'song',title:'<b>T</b>',artist:'Test',ranks:[{platform:'Bugs',period:'2026-12-21',rank:12}],albums:{}};
const x=await check('entity','?id=abcdabcdabcdabcdabcd','song',unknown,['简介','第 12 名','&lt;b&gt;T&lt;/b&gt;','榜单记录']);
assert.ok(!x.includes('<b>T</b>'));
await check('entity','?id=apink-seven-springs','album',{kind:'album',title:'Seven Springs of Apink',artist:'Apink',count:5,links:{}},['出道 EP','简介来源']);
console.log('Passed: album, song, release, track and escaping');
})().catch(e=>{console.error(e);process.exitCode=1;});
