'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const fresh=fs.readFileSync(require('node:path').join(__dirname,'..','route-guard.js'),'utf8');
function simulate(src,count=2000){
 let resolutions=0,changes=0,observe,click;
 class CountURL extends URL{constructor(...args){super(...args);resolutions++;}}
 const location={href:'https://zzl120111.github.io/trackline/artists/artist-nmixx.html',hostname:'zzl120111.github.io',pathname:'/trackline/artists/artist-nmixx.html'};
 const links=Array.from({length:count},(_,i)=>{let href=i%3===0?'../release.html?artist=nmixx&id='+i+'&track=0':i%3===1?'https://trackline.us.mw/calendar.html?q=x#anchor':'https://music.bugs.co.kr/album/'+i;
  return {getAttribute:()=>href,setAttribute:(k,v)=>{href=v;changes++},matches:()=>true,querySelectorAll:()=>[]};});
 const document={body:{},querySelectorAll:()=>links,addEventListener:(type,fn)=>{click=fn}};
 class MutationObserver{constructor(fn){observe=fn}observe(){}}
 const ctx={URL:CountURL,window:{},location,document,MutationObserver};
 const start=performance.now();vm.runInNewContext(src,ctx);
 const initial=resolutions,attrs=links.map(target=>({type:'attributes',target}));
 // Each canonicalized link produces another href notification, and click capture
 // also visits it. Repeat a harmless subtree notification as when a panel moves.
 observe(attrs);const afterAttrs=resolutions;
 observe([{type:'childList',addedNodes:[{nodeType:1,matches:()=>false,querySelectorAll:()=>links}]}]);
 for(const a of links)click({target:{closest:()=>a}});
 const afterRepeat=resolutions;
 // Check malicious/deprecated host changes on the same node and relative-base changes.
 links[0].setAttribute('href','https://trackline.us.mw/calendar.html?test=42#proof');observe([{type:'attributes',target:links[0]}]);
 assert.equal(links[0].getAttribute(),'https://zzl120111.github.io/trackline/calendar.html?test=42&tlroute=20261223-0152#proof');
 links[1].setAttribute('href','artist-lily.html');observe([{type:'attributes',target:links[1]}]);
 assert.match(links[1].getAttribute(),/\/artists\/artist-lily\.html\?tlroute=/);
 links[2].setAttribute('href','https://example.com/');observe([{type:'attributes',target:links[2]}]);
 assert.equal(links[2].getAttribute(),'https://example.com/');
 return {initial,afterAttrs,afterRepeat,changes,resolutions,links:links.map(a=>a.getAttribute()),elapsed:performance.now()-start};
}
const b=simulate(fresh);assert.equal(b.initial,3334);assert.equal(b.initial,b.afterAttrs);assert.equal(b.initial,b.afterRepeat);assert.equal(b.resolutions,3339);assert.equal(b.links.length,2000);for(let i=3;i<b.links.length;i++){const expected=i%3===0?'https://zzl120111.github.io/trackline/release.html?artist=nmixx&id='+i+'&track=0&tlroute=20261223-0152':i%3===1?'https://zzl120111.github.io/trackline/calendar.html?q=x&tlroute=20261223-0152#anchor':'https://music.bugs.co.kr/album/'+i;assert.equal(b.links[i],expected)};
console.log(JSON.stringify({links:b.links.length,initial:b.initial,afterAttrs:b.afterAttrs,afterRepeat:b.afterRepeat,total:b.resolutions,allRoutesExact:true}));
