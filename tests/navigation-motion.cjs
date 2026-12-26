'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),all=fs.readFileSync(path.join(root,'route-guard.js'),'utf8'),code=all.slice(all.indexOf('// Six site links'),all.indexOf('// Preference-only feedback'));
const names=['分榜','新闻','艺人','月历','历史刊期'],hrefs=names.map((_,i)=>['charts.html','news.html','artists/','calendar.html','history/'][i]+'?v=test&tlroute=epoch');
const make=(url,active,pending,motion=false)=>{
 const makeClass=()=>{const set=new Set();return {contains:x=>set.has(x),add:x=>set.add(x),remove:x=>set.delete(x)}};
 const links=names.map((name,i)=>({tagName:'A',textContent:name,classList:makeClass(),attrs:{href:hrefs[i],...(name===active?{'aria-current':'page'}:{})},getAttribute(key){return this.attrs[key]},setAttribute(k,v){this.attrs[k]=v},replaceChildren(...children){this.children=children},getBoundingClientRect(){return {left:i*61}},style:{setProperty(k,v){this[k]=v}},addEventListener(){}}));
 const nav={children:links,classList:makeClass(),prepend(a){this.children.unshift(a)},addEventListener(k,f){this[k]=f}};
 const document={querySelector:s=>s.includes('.brand')?{getAttribute:()=> 'https://zzl120111.github.io/trackline/?tlroute=20261223-0152'}:nav,documentElement:{classList:makeClass()},createElementNS:()=>({setAttribute(k,v){this[k]=v}}),createElement:tag=>tag==='a'?({tagName:'A',attrs:{},classList:makeClass(),getAttribute(k){return this.attrs[k]},setAttribute(k,v){this.attrs[k]=v},replaceChildren(...children){this.children=children},getBoundingClientRect(){return {left:-61}},style:{setProperty(k,v){this[k]=v}},addEventListener(){}}):({})};
 const map=new Map(pending?[['tl-nav-ink-transition-v1',JSON.stringify(pending)]]:[]),sessionStorage={getItem:k=>map.get(k)??null,removeItem:k=>map.delete(k),setItem:(k,v)=>map.set(k,v)};
 const context={document,location:new URL(url),window:{matchMedia:()=>({matches:motion})},sessionStorage,Date,Number,URL};
 vm.runInNewContext(code,context);return {nav,links,document,map,context};
};
test('all five original same-domain navigation hrefs, accessible labels and title order remain unchanged',()=>{
 const f=make('https://zzl120111.github.io/trackline/charts.html','分榜');
 assert.equal(f.links[0].href,'https://zzl120111.github.io/trackline/?tlroute=20261223-0152');assert.deepEqual(f.links.slice(1).map(a=>a.attrs.href),hrefs);assert.deepEqual(f.links.map(a=>a.children[1].textContent),['首页',...names]);assert.ok(f.links.every(a=>a.children[0]['aria-hidden']==='true'));assert.ok(f.nav.classList.contains('tl-motion-nav'));assert.equal(f.links[1].attrs['aria-current'],'page');
 f.nav.click({target:{closest:()=>f.links[4]},button:0});assert.equal(JSON.parse([...f.map.values()][0]).to,'月历');
 vm.runInNewContext(code,f.context);assert.equal(f.links[0].children.length,2);
});
test('detail pages retain contextual navigation, active highlight and bounded ink travel',()=>{
 let f=make('https://zzl120111.github.io/trackline/release.html?id=1',null,{from:'分榜',to:'艺人',at:Date.now()});
 assert.equal(f.links[3].attrs['aria-current'],'page');assert.equal(f.links[3].style['--tl-nav-travel'],'-122px');assert.ok(f.links[3].classList.contains('tl-nav-travel'));
 f=make('https://zzl120111.github.io/trackline/event.html?id=1',null,{from:'分榜',to:'月历',at:Date.now()},true);
 assert.equal(f.links[4].attrs['aria-current'],'page');assert.equal(f.links[4].classList.contains('tl-nav-travel'),false);
 const home=make('https://zzl120111.github.io/trackline/',null);assert.equal(home.links[0].attrs['aria-current'],'page');home.nav.click({target:{closest:()=>home.links[1]},button:0});assert.equal(JSON.parse([...home.map.values()][0]).from,'首页');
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

test('preference feedback uses bounded short-lived decoration and does not alter state',()=>{
 const css=fs.readFileSync(path.join(root,'room.css'),'utf8');
 const part=all.slice(all.indexOf('// Preference-only feedback'));
 assert.match(part,/event\.isTrusted/);assert.match(part,/setTimeout\(remove,720\)/);
 assert.doesNotMatch(part,/preventDefault|localStorage|sessionStorage|requestAnimationFrame/);
 assert.match(part,/effect\?\.remove\(\)/);
 assert.match(css,/\.tl-pref-feedback\{[\s\S]*?pointer-events:none/);
 assert.match(css,/tl-pref-contract/);assert.match(css,/tl-pref-off/);
});
test('preference clicks paint only one visual burst, respect existing state and reduced motion',()=>{
 const nodes=[],listeners={},timers=[];
 const node=()=>({className:'',children:[],style:{},setAttribute(k,v){this[k]=v},append(...xs){this.children.push(...xs)},addEventListener(){},remove(){this.removed=true}});
 const doc={body:{append:x=>nodes.push(x)},createElement:node,addEventListener(k,fn){listeners[k]=fn}};
 let reduced=false;
 vm.runInNewContext(all.slice(all.indexOf('// Preference-only feedback')),{document:doc,window:{matchMedia:()=>({matches:reduced})},setTimeout:f=>timers.push(f)});
 const trigger=(label,pressed,pref,trust=true)=>{const b={textContent:label,dataset:pref?{pref}:{},getAttribute:()=>String(pressed),getBoundingClientRect:()=>({left:10,top:20,width:80,height:44})};listeners.click({isTrusted:trust,target:{closest:()=>b}});return b};
 trigger('关注',false,null);assert.match(nodes[0].className,/tl-pref-follow$/);assert.equal(nodes[0].children.length,4);assert.equal(nodes[0].style.left,'50px');
 trigger('不感兴趣',false,'hide');assert.equal(nodes[0].removed,true);assert.match(nodes[1].className,/tl-pref-hide$/);assert.equal(nodes[1].children.length,1);
 trigger('取消关注',true,null);assert.match(nodes[2].className,/tl-pref-off$/);assert.equal(nodes[2].children.length,1);
 reduced=true;trigger('关注',false,null);assert.equal(nodes.length,3);timers.forEach(fn=>fn());assert.ok(nodes.every(n=>n.removed));
});
