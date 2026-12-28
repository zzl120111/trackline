'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path');
const fake=(opts={})=>({nodeType:1,tagName:opts.tagName??'DIV',matches:s=>Boolean(opts.badge&&s.includes('data-age-')||opts.structure&&s==='section,h1,h2'),closest:s=>s==='section'?opts.section??null:s==='h1,h2'&&opts.heading?{}:s==='#artist-releases,[data-catalog]'&&opts.release?{}:null,querySelector:s=>opts.roster&&s==='h2'?{textContent:'成员档案'}:null});
async function run(which){
 let callbacks=[],scans=0,callbacksRun=0;
 const root={querySelector:()=>null,querySelectorAll:()=>{scans++;return []},children:[]},window={TracklineMetaData:{profileData:{id:'artist-demo',ages:{people:{},groups:{}}}},addEventListener(){}};
 const ctx={window,URL,location:{pathname:'/trackline/artists/artist-demo.html'},document:{querySelector:()=>root,addEventListener(){}},setInterval(){},queueMicrotask,MutationObserver:class {constructor(fn){callbacks.push(fn)} observe(){} }};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../artists/age.js'),'utf8'),ctx);
 await Promise.resolve();await Promise.resolve();
 assert.equal(callbacks.length,1);
 const before=scans;
 const deliver=async record=>{callbacks[0]([record]);callbacksRun++;await Promise.resolve()};
 const release= fake({release:true}),normal=fake(),roster=fake({roster:true});
 for(let i=0;i<1000;i++)await deliver({target:release,addedNodes:[normal],removedNodes:[]});
 const afterRelease=scans-before;
 const beforeBadge=scans;
 await deliver({target:fake({section:roster}),addedNodes:[fake({badge:true})],removedNodes:[]});
 const afterBadge=scans-beforeBadge;
 const beforeRoster=scans;
 for(const rec of [
  {target:fake({section:roster}),addedNodes:[normal],removedNodes:[]},
  {target:normal,addedNodes:[fake({structure:true})],removedNodes:[]},
  {target:fake({heading:true}),addedNodes:[normal],removedNodes:[]},
  {target:normal,addedNodes:[],removedNodes:[fake({badge:true})]}
 ])await deliver(rec);
 const afterRoster=scans-beforeRoster;
 return {scans,callbacksRun,afterRelease,afterBadge,afterRoster}
}
(async()=>{const patch=await run('patch');assert.equal(patch.afterRelease,0);assert.equal(patch.afterBadge,0);assert.equal(patch.afterRoster,4);console.log('PASS: 1,000 unrelated mutations trigger no age rescans; real roster changes remain responsive',JSON.stringify(patch));})().catch(e=>{console.error(e);process.exitCode=1});
