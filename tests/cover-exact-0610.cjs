'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const ctx=vm.createContext({URL,fetch:()=>Promise.resolve({ok:false}),location:{pathname:'/trackline/release.html'},window:{},document:{querySelector:()=>null,createElement:()=>({}),head:{append(){}}}});
for(const f of ['metadata-data.js','metadata.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
const text=fs.readFileSync('metadata.js','utf8'),m=text.match(/exact0610=(\[\[.*?\]\]), isExact0610=/);assert.ok(m);const pairs=JSON.parse(m[1]);let n=0;const attr=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
for(const [provider,source,url,w,h] of pairs){
 const cover={provider,source,url,w,h,title:'精确发行测试'};
 const rel={title:'精确发行测试',cover,tracks:[]},meta=ctx.window.TracklineMeta;
 assert.ok(meta.release('test-precise',rel.title,null,{release:rel,ambiguous:true}).includes('src="'+attr(url)+'"'),url)
 const bad={...cover,url:url+'?incorrect=1'};
 assert.ok(!meta.release('test-precise',rel.title,null,{release:{...rel,cover:bad},ambiguous:true}).includes('src="'+attr(bad.url)+'"'),url)
 const wrongDim={...cover,w:w+1};
 assert.ok(!meta.release('test-precise',rel.title,null,{release:{...rel,cover:wrongDim},ambiguous:true}).includes('src="'+attr(url)+'"'),url)
 n++;
}
console.log('Exact source/URL/native dimension checks',n);
