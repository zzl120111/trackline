const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const load=p=>fs.readFileSync(p,'utf8');
const scripts=['data.js','artists/catalog.js','artists/member-search.js','artist-directory-route.js','chart-identity.js','schedule-data.js','schedule-details.js','preference-graph.js','calendar-data.js','history/issues.js','event-status.js','content-route.js'];
async function run(source,pref,preferences,events=false){
 const listeners={};const nodes={'#follow-list':{},'#follow-feed':{}};let calls=0;
 const window={addEventListener(k,fn){listeners[k]=fn}},document={querySelector:k=>nodes[k],addEventListener(k,fn){listeners[k]=fn},hidden:false};
 class Today extends Date{constructor(...a){super(...(a.length?a:['2026-12-24T13:42:00+08:00']))}}
 const ctx=vm.createContext({window,document,Date:Today,URL,localStorage:{getItem:()=>JSON.stringify(preferences)},fetch:async url=>({ok:fs.existsSync(url),json:async()=>JSON.parse(load(url))})});
 for(const p of scripts)vm.runInContext(load(p),ctx);vm.runInContext(pref,ctx);
 const orig=window.TracklinePreferences.effective;window.TracklinePreferences.effective=(...a)=>{calls++;return orig(...a)};
 const start=performance.now();vm.runInContext(source,ctx);await new Promise(setImmediate);const initial=performance.now()-start;
 const html=[nodes['#follow-list'].innerHTML,nodes['#follow-feed'].innerHTML];
 if(events){const before=performance.now();for(const k of ['pageshow','focus','visibilitychange'])listeners[k]?.();await new Promise(setImmediate);console.log('repeat events ms',Math.round(performance.now()-before));assert.deepEqual([nodes['#follow-list'].innerHTML,nodes['#follow-feed'].innerHTML],html)}
 return {html,initial,calls,ctx};
}
(async()=>{
 const p={follow:['NMIXX','ITZY','TWICE','EVNNE','AESPA','IVE'],hide:['SULLYOON'],neutral:[]};
 const b=await run(load('following.js'),load('preferences.js'),p,true);
 const x=b.ctx.window.TracklinePreferences,snapshot=x.prepare(p);for(const id of Object.keys(x.people))assert.deepEqual(JSON.stringify(x.effective(p,id)),JSON.stringify(snapshot.effective(id)));
 console.log('actual roster/real calendar:',Math.round(b.initial),'ms; legacy preference scans:',b.calls);
 assert.equal(b.calls,0);assert.ok(b.html[1]?.includes('event-card'));console.log('PASS no legacy repeated preference scans, stable refresh, full inheritance parity');
})().catch(e=>{console.error(e);process.exitCode=1});
