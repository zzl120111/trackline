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
const rewrite=a=>{if(!a?.getAttribute)return;const raw=a.getAttribute('href'),next=canonical(raw,location.href);if(next&&next!==raw)a.setAttribute('href',next)};
const visit=root=>{if(root?.matches?.('a[href]'))rewrite(root);for(const a of root?.querySelectorAll?.('a[href]')??[])rewrite(a)};
visit(document);
if(typeof MutationObserver==='function'&&document.body)new MutationObserver(records=>{for(const r of records){if(r.type==='attributes'){rewrite(r.target);continue}for(const n of r.addedNodes)if(n.nodeType===1)visit(n)}}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['href']});
document.addEventListener('click',event=>{const a=event.target?.closest?.('a[href]');if(a)rewrite(a)},true);
})();

// Shared same-origin optional interaction personalization; no outside network dependency.
(()=>{if(typeof document==='undefined'||!document.head||!document.createElement||!document.body||typeof location==='undefined'||location.hostname!=='zzl120111.github.io'||!location.pathname.startsWith('/trackline/'))return;if(document.querySelector?.('#tl-personal-js'))return;const base='https://zzl120111.github.io/trackline/',style=document.createElement('link'),script=document.createElement('script');style.rel='stylesheet';style.href=base+'personalization.css?v=20261225-5';script.id='tl-personal-js';script.src=base+'personalization.js?v=20261225-6';script.defer=true;document.head.append(style,script)})();

// Global Trackline Christmas + New Year logo; UTC cutoff, standard logo is untouched.
(()=>{if(typeof document==='undefined'||!document.head||!document.createElement||typeof location==='undefined'||location.hostname!=='zzl120111.github.io'||!location.pathname.startsWith('/trackline/'))return;if(document.querySelector?.('#tl-holiday-logo-js'))return;const script=document.createElement('script');script.id='tl-holiday-logo-js';script.src='https://zzl120111.github.io/trackline/holiday-mark.js?v=20261225-5';script.defer=true;document.head.append(script)})();
