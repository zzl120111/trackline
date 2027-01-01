'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib');
const root=path.resolve(__dirname,'..'),{build}=require('../scripts/build-theme-runtime.cjs');
test('bundle delivery is deterministic, same-origin, two requests and identical source body',()=>{
 const fixture=fs.mkdtempSync(path.join(os.tmpdir(),'tl-theme-'));
 try{
 const names=['route-guard.js','personalization.js','holiday-mark.js','holiday-effects.js','personalization.css','holiday-theme.css','seasonal-theme.css','theme-depth.css'];
 for(const n of names)fs.copyFileSync(path.join(root,n),path.join(fixture,n));
 const a=build(fixture),b=build(fixture);
 assert.deepEqual(a,b);assert.equal(a.requests,2);
 const js=fs.readFileSync(path.join(fixture,'theme-runtime.js'),'utf8'),css=fs.readFileSync(path.join(fixture,'theme-runtime.css'),'utf8'),guard=fs.readFileSync(path.join(fixture,'route-guard.js'),'utf8');
 for(const n of names.slice(1,4))assert.ok(js.includes(fs.readFileSync(path.join(root,n),'utf8')));
 for(const n of names.slice(4))assert.ok(css.includes(fs.readFileSync(path.join(root,n),'utf8')));
 assert.ok(guard.includes('theme-runtime.js?v='+a.jsHash));assert.ok(guard.includes('theme-runtime.css?v='+a.cssHash));
 new vm.Script(js);
 const gzip=x=>zlib.gzipSync(x).length;
 console.log('dual-theme old six gzip bytes', names.filter(n=>n!=='route-guard.js'&&n!=='seasonal-theme.css').reduce((sum,n)=>sum+gzip(fs.readFileSync(path.join(root,n))),0), 'bundle two gzip bytes',gzip(js)+gzip(css));
 // At all dates the optional scripts are loaded once.
 assert.match(js,/TracklineThemeBundled=true/);assert.match(js,/if\(!bundled&&!effects\)/);assert.match(js,/if\(!bundled&&!theme\)/);assert.match(js,/if\(!bundled&&season&&!seasonStyle\)/);
 }finally{fs.rmSync(fixture,{recursive:true,force:true})}
});
test('canvas pixel count is bounded and low-bandwidth mode respects calendar and accessibility',()=>{
 const {renderScale,budget,active,START,END}=require('../holiday-effects.js');
 for(const [w,h,dpr,low] of [[412,915,3,true],[1920,1080,2,false],[1280,720,2,false],[2000,3000,3,true]]){
  const r=renderScale(w,h,dpr,low);assert.ok(r<=1.5&&r>=.5);
 }
 assert.ok(renderScale(412,915,3,true)<=1);assert.ok(budget(true,true).fps<budget(true).fps);
 assert.ok(!active(START,true,true,false));assert.ok(!active(START,true,false,true));assert.ok(!active(END,true,false,false));
});
