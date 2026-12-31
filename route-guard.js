'use strict';
(()=>{const host='zzl120111.github.io',prefix='/trackline/',old=new Set(['trackline.us.mw','www.trackline.us.mw']),epoch='20261223-0152';
function canonical(href,base){
 if(typeof href!=='string'||!href||href.startsWith('#'))return null;
 let u;try{u=new URL(href,base)}catch{return null}
 if(u.protocol!=='https:'&&!(u.protocol==='http:'&&old.has(u.hostname)))return null;
 if(old.has(u.hostname)){u=new URL((u.pathname==='/trackline'||u.pathname.startsWith(prefix)?u.pathname:prefix+u.pathname.replace(/^\/+/,'')), 'https://'+host);const previous=new URL(href,base);u.search=previous.search;u.hash=previous.hash}
 else if(u.hostname!==host||!(u.pathname==='/trackline'||u.pathname.startsWith(prefix)))return null;
 // Existing internal identity/edition/query parameters and anchors are preserved.
 if(u.searchParams.get('tlroute')!==epoch)u.searchParams.set('tlroute',epoch);
 return u.href;
}
window.TracklineCanonicalRoute={canonical};
if(typeof location!=='undefined'&&old.has(location.hostname)){const next=canonical(location.href,location.href);if(next){location.replace(next);return}}
if(typeof document==='undefined'||typeof document.querySelectorAll!=='function')return;
// The observer sees our own canonical href writes, too. Keep a per-node result
// for the current document URL so those records and subsequent clicks do not
// resolve the same absolute URL again. A different href or base always rechecks.
const processed=new WeakMap();
const rewrite=a=>{if(!a?.getAttribute)return;const raw=a.getAttribute('href'),base=location.href,prior=processed.get(a);if(prior&&prior.raw===raw&&prior.base===base)return;const next=canonical(raw,base);processed.set(a,{raw:next??raw,base});if(next&&next!==raw)a.setAttribute('href',next)};
const visit=root=>{if(root?.matches?.('a[href]'))rewrite(root);for(const a of root?.querySelectorAll?.('a[href]')??[])rewrite(a)};
visit(document);
if(typeof MutationObserver==='function'&&document.body)new MutationObserver(records=>{for(const r of records){if(r.type==='attributes'){rewrite(r.target);continue}for(const n of r.addedNodes)if(n.nodeType===1)visit(n)}}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['href']});
document.addEventListener('click',event=>{const a=event.target?.closest?.('a[href]');if(a)rewrite(a)},true);
})();

// Shared same-origin optional interaction personalization; no outside network dependency.
(()=>{if(typeof document==='undefined'||!document.head||!document.createElement||!document.body||typeof location==='undefined'||location.hostname!=='zzl120111.github.io'||!location.pathname.startsWith('/trackline/'))return;if(document.querySelector?.('#tl-personal-js'))return;const base='https://zzl120111.github.io/trackline/',style=document.createElement('link'),script=document.createElement('script');style.rel='stylesheet';style.href=base+'personalization.css?v=20261228-season1';script.id='tl-personal-js';script.src=base+'personalization.js?v=20261228-nativeguard1';script.defer=true;document.head.append(style,script)})();

// Global Trackline Christmas + New Year logo; UTC cutoff, standard logo is untouched.
(()=>{if(typeof document==='undefined'||!document.head||!document.createElement||typeof location==='undefined'||location.hostname!=='zzl120111.github.io'||!location.pathname.startsWith('/trackline/'))return;if(document.querySelector?.('#tl-holiday-logo-js'))return;const script=document.createElement('script');script.id='tl-holiday-logo-js';script.src='https://zzl120111.github.io/trackline/holiday-mark.js?v=20261228-season1';script.defer=true;document.head.append(script)})();

// Six site links (the original five plus Home), native navigation and short CSS ink motion.
// No routing interception, page fetch, scrolling listener or animation loop.
(()=>{if(typeof document==='undefined'||typeof location==='undefined'||!document.createElementNS||!document.documentElement)return;
const icons={
 '首页':'<path d="M3.5 11 12 3.8 20.5 11v8.2a1.2 1.2 0 0 1-1.2 1.2h-4.4v-6.1H9.1v6.1H4.7a1.2 1.2 0 0 1-1.2-1.2z"/>',
 '分榜':'<path d="M3 21h18M5 18v-6h3v6m3 0V5h3v13m3 0V9h3v9"/>',
 '新闻':'<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M8 8h8M8 12h8M8 16h5"/>',
 '艺人':'<circle cx="9" cy="8" r="3"/><path d="M3 19v-1a6 6 0 0 1 12 0v1m1-14a3 3 0 0 1 0 6m1 3a5 5 0 0 1 4 5"/>',
 '月历':'<rect x="3.5" y="5.5" width="17" height="15" rx="2.4"/><path d="M7.5 3v5m9-5v5m-13 2h17M8 14h1m6 0h1m-8 3.5h1"/>',
 '历史刊期':'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2M3 6v5h5"/>'
};
const nav=document.querySelector('.top nav[aria-label="页面导航"]');if(!nav||nav.classList.contains('tl-motion-nav'))return;
const links=Array.from(nav.children).filter(a=>a.tagName==='A');const labels=links.map(a=>a.textContent.trim());
if(links.length!==5||new Set(labels).size!==5||labels.some(x=>x==='首页'||!Object.hasOwn(icons,x)))return;
// Preserve the same canonical homepage already used by the brand, not a new route.
const brand=document.querySelector('.top .brand[href]'),home=document.createElement('a');
const original=brand?.getAttribute('href')??'https://zzl120111.github.io/trackline/?tlroute=20261223-0152';
const homeUrl=new URL(original,location.href);
if(homeUrl.hostname!=='zzl120111.github.io'||!/^\/trackline\/(?:index\.html)?$/.test(homeUrl.pathname))return;
home.href=homeUrl.href;home.textContent='首页';nav.prepend(home);links.unshift(home);labels.unshift('首页');
let current=links.find(a=>a.getAttribute('aria-current')==='page');
if(!current){
 const p=location.pathname.replace(/^\/trackline\//,'');
 const label=(!p||p==='index.html')?'首页':/^(song|album|release|credit)\.html$/.test(p)?'艺人':/^(activity|event)\.html$/.test(p)?'月历':p.startsWith('history/')?'历史刊期':null;
 if(label){current=links[labels.indexOf(label)];current.setAttribute('aria-current','page')}
}
for(let i=0;i<links.length;i++){
 const a=links[i],svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),label=document.createElement('span');
 for(const [key,value] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false',class:'tl-nav-icon'}))svg.setAttribute(key,value);
 svg.innerHTML=icons[labels[i]];label.className='tl-nav-label';label.textContent=labels[i];a.replaceChildren(svg,label);
}
nav.classList.add('tl-motion-nav');document.documentElement.classList.add('tl-motion-nav-ready');
const storageKey='tl-nav-ink-transition-v1';
let pending=null;try{pending=JSON.parse(sessionStorage.getItem(storageKey));sessionStorage.removeItem(storageKey)}catch{}
if(current&&pending&&pending.to===current.textContent.trim()&&Date.now()-pending.at>=0&&Date.now()-pending.at<8000&&labels.includes(pending.from)&&!(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)){
 const prev=links[labels.indexOf(pending.from)],offset=prev.getBoundingClientRect().left-current.getBoundingClientRect().left;
 if(Number.isFinite(offset)){current.style.setProperty('--tl-nav-travel',Math.max(-220,Math.min(220,offset))+'px');current.classList.add('tl-nav-travel');current.addEventListener('animationend',()=>current.classList.remove('tl-nav-travel'),{once:true})}
}
nav.addEventListener('click',e=>{const a=e.target.closest?.('a');if(!links.includes(a)||a===current||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
 try{sessionStorage.setItem(storageKey,JSON.stringify({from:current?.textContent.trim()??a.textContent.trim(),to:a.textContent.trim(),at:Date.now()}))}catch{}
});
})();

// Preference-only feedback. A single short overlay, independent from persistence
// and the actual inherited preference; never prevents click or rewrites a button.
(()=>{if(typeof document==='undefined'||!document.body||!document.createElement||typeof window.matchMedia!=='function')return;
const selector='#profile-actions button[aria-pressed],button[data-pref="follow"],button[data-pref="hide"]';
let effect=null;
document.addEventListener('click',event=>{
 if(!event.isTrusted||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const b=event.target.closest?.(selector);if(!b||b.disabled)return;
 const label=b.textContent.trim(),kind=b.dataset.pref??(/^(取消)?关注$/.test(label)?'follow':/^(取消)?不感兴趣$/.test(label)?'hide':'');
 if(kind!=='follow'&&kind!=='hide')return;
 const closing=b.getAttribute('aria-pressed')==='true',rect=b.getBoundingClientRect();
 if(!rect.width||!rect.height)return;
 effect?.remove();const el=document.createElement('span');effect=el;
 el.className='tl-pref-feedback tl-pref-'+kind+(closing?' tl-pref-off':'');el.setAttribute('aria-hidden','true');
 el.style.left=rect.left+rect.width/2+'px';el.style.top=rect.top+rect.height/2+'px';
 const icon=document.createElement('span');icon.className='tl-pref-feedback-icon';icon.textContent=kind==='follow'?'♥':'−';el.append(icon);
 if(!closing&&kind==='follow'){for(let i=0;i<3;i++){const dot=document.createElement('i');dot.className='tl-pref-spark tl-pref-spark-'+i;el.append(dot)}}
 document.body.append(el);const remove=()=>{el.remove();if(effect===el)effect=null};el.addEventListener('animationend',ev=>{if(ev.target===el)remove()},{once:true});setTimeout(remove,720);
},true);
})();

// Compact chart ranks are fetched only by the specific artist or song page.
(()=>{if(typeof document==='undefined'||!document.head||typeof location==='undefined'||location.hostname!=='zzl120111.github.io')return;
const p=location.pathname,query=new URLSearchParams(location.search);if(!(/^\/trackline\/artists\/(artist|member)-[a-z0-9-]+\.html$/.test(p)||p==='/trackline/song.html'||p==='/trackline/release.html'&&query.has('track')&&query.get('credit')!=='1'))return;
if(document.getElementById('tl-chart-profile-js'))return;const script=document.createElement('script');script.id='tl-chart-profile-js';script.src='https://zzl120111.github.io/trackline/chart-profile.js?v=20261231-chartprofile1';document.head.append(script);
})();
