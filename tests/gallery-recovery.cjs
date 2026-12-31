'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../metadata.js'),'utf8');
function scene(cover=false){
 const doc={},win={},timers=new Map(),notes=[],primary='https://example.com/native.jpg',fig={classList:{contains:c=>!cover&&c==='sourced-photo'},append(n){notes.push(n)}};
 const im={tagName:'IMG',dataset:{},isConnected:true,src:primary,naturalWidth:0,closest:()=>fig,classList:{contains:c=>cover&&c==='release-cover-art'}};
 const navigator={onLine:true};
 const document={querySelector:()=>null,querySelectorAll:()=>[im],addEventListener:(k,f)=>doc[k]=f,createElement:()=>({append(){},remove(){notes.pop()},addEventListener(){}})};
 const window={addEventListener:(k,f)=>win[k]=f};
 vm.runInNewContext(code,{window,navigator,document,URL,location:{pathname:'/test.html'},setTimeout:f=>(timers.set(f,f),f),clearTimeout:f=>timers.delete(f)});
 return {im,notes,primary,navigator,err:()=>doc.error({target:im}),load:()=>doc.load({target:im}),online:win.online,timers};
}
test('a failed original only switches to an original, then retries once and permits manual recovery',()=>{
 const {im,notes,primary,err,timers}=scene();
 im.dataset.repoFallbacks=JSON.stringify([{src:'https://example.com/preview.webp',kind:'preview'},{src:'https://example.com/low.webp',kind:'backup'},{src:'https://example.com/other.jpg',kind:'archive'}]);
 err();assert.equal(im.src,'https://example.com/other.jpg');err();err();assert.equal(timers.size,1);
 [...timers.keys()][0]();assert.equal(im.src,primary);err();err();assert.equal(notes.length,1);
});
test('a cover can recover after going online, without leaving an error label',()=>{
 const {im,notes,err,load,timers,navigator,online}=scene(true);
 navigator.onLine=false;err();assert.equal(notes.length,1);assert.equal(timers.size,0);
 navigator.onLine=true;online();assert.equal(notes.length,0);err();assert.equal(timers.size,1);
 im.naturalWidth=1600;load();assert.equal(timers.size,0);assert.equal(notes.length,0);
});