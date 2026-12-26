'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),all=fs.readFileSync(path.join(root,'route-guard.js'),'utf8'),code=all.slice(all.indexOf('// Five existing site links'));
const names=['分榜','新闻','艺人','月历','历史刊期'],hrefs=names.map((_,i)=>['charts.html','news.html','artists/','calendar.html','history/'][i]+'?v=test&tlroute=epoch');
const make=(url,active,pending,motion=false)=>{
 const makeClass=()=>{const set=new Set();return {contains:x=>set.has(x),add:x=>set.add(x),remove:x=>set.delete(x)}};
 const links=names.map((name,i)=>({tagName:'A',textContent:name,classList:makeClass(),attrs:{href:hrefs[i],...(name===active?{'aria-current':'page'}:{})},getAttribute(key){return this.attrs[key]},setAttribute(k,v){this.attrs[k]=v},replaceChildren(...children){this.children=children},getBoundingClientRect(){return {left:i*61}},style:{setProperty(k,v){this[k]=v}},addEventListener(){}}));
 const nav={children:links,classList:makeClass(),addEventListener(k,f){this[k]=f}},document={querySelector:()=>nav,documentElement:{classList:makeClass()},createElementNS:()=>({setAttribute(k,v){this[k]=v}}),createElement:()=>({})};
 const map=new Map(pending?[['tl-nav-ink-transition-v1',JSON.stringify(pending)]]:[]),sessionStorage={getItem:k=>map.get(k)??null,removeItem:k=>map.delete(k),setItem:(k,v)=>map.set(k,v)};
 const context={document,location:new URL(url),window:{matchMedia:()=>({matches:motion})},sessionStorage,Date,Number};
 vm.runInNewContext(code,context);return {nav,links,document,map,context};
};
test('all five original same-domain navigation hrefs, accessible labels and title order remain unchanged',()=>{
 const f=make('https://zzl120111.github.io/trackline/charts.html','分榜');
 assert.deepEqual(f.links.map(a=>a.attrs.href),hrefs);assert.deepEqual(f.links.map(a=>a.children[1].textContent),names);assert.ok(f.links.every(a=>a.children[0]['aria-hidden']==='true'));assert.ok(f.nav.classList.contains('tl-motion-nav'));assert.equal(f.links[0].attrs['aria-current'],'page');
 f.nav.click({target:{closest:()=>f.links[3]},button:0});assert.equal(JSON.parse([...f.map.values()][0]).to,'月历');
 vm.runInNewContext(code,f.context);assert.equal(f.links[0].children.length,2);
});
test('detail pages retain contextual navigation, active highlight and bounded ink travel',()=>{
 let f=make('https://zzl120111.github.io/trackline/release.html?id=1',null,{from:'分榜',to:'艺人',at:Date.now()});
 assert.equal(f.links[2].attrs['aria-current'],'page');assert.equal(f.links[2].style['--tl-nav-travel'],'-122px');assert.ok(f.links[2].classList.contains('tl-nav-travel'));
 f=make('https://zzl120111.github.io/trackline/event.html?id=1',null,{from:'分榜',to:'月历',at:Date.now()},true);
 assert.equal(f.links[3].attrs['aria-current'],'page');assert.equal(f.links[3].classList.contains('tl-nav-travel'),false);
 const home=make('https://zzl120111.github.io/trackline/',null);home.nav.click({target:{closest:()=>home.links[0]},button:0});assert.equal(JSON.parse([...home.map.values()][0]).from,'分榜');
});
test('mobile fixed bottom only and personalization button avoids overlap; native-nav fallback is preserved',()=>{
 const css=fs.readFileSync(path.join(root,'room.css'),'utf8');assert.match(css,/@media\(max-width:720px\)\{\s*html\.tl-motion-nav-ready body\{padding-bottom/);assert.match(css,/position:fixed;z-index:90;bottom:calc\(8px/);assert.match(css,/\.tl-personal\{bottom:calc\(82px/);assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);assert.match(css,/tl-ink-bridge \.42s/);
});
test('control interactions vary by meaning without touching routes, form semantics or calendar states',()=>{
 const css=fs.readFileSync(path.join(root,'room.css'),'utf8');
 assert.match(css,/#platforms button\[aria-pressed=true\][\s\S]*?animation:tl-choice-glide/);
 assert.match(css,/#profile-actions button\[aria-pressed=true\],main button\[data-pref\]\[aria-pressed=true\]\{\s*animation:tl-follow-press/);
 assert.match(css,/main :where\(button:not\(:disabled\),\.primary,\.pagination a,\.textlink/);
 assert.match(css,/input\[type="checkbox"\],input\[type="radio"\],input\[type="range"\]/);
 assert.match(css,/text-underline-offset:\.24em/);
 assert.match(css,/main :where\(button:not\(\[data-day\]\)\)/);
});
