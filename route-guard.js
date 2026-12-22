'use strict';
(()=>{const host='zzl120111.github.io',prefix='/trackline/',old=new Set(['trackline.us.mw','www.trackline.us.mw']),epoch='20261223-0137';
function canonical(href,base){
 if(typeof href!=='string'||!href||href.startsWith('#'))return null;
 let u;try{u=new URL(href,base)}catch{return null}
 if(u.protocol!=='https:')return null;
 if(old.has(u.hostname)){u=new URL(prefix+u.pathname.replace(/^\/+/,''), 'https://'+host);const previous=new URL(href,base);u.search=previous.search;u.hash=previous.hash}
 else if(u.hostname!==host||!(u.pathname==='/trackline'||u.pathname.startsWith(prefix)))return null;
 // Existing internal identity/edition/query parameters and anchors are preserved.
 if(!u.searchParams.has('tlroute'))u.searchParams.set('tlroute',epoch);
 return u.href;
}
window.TracklineCanonicalRoute={canonical};
if(typeof document==='undefined'||typeof document.querySelectorAll!=='function')return;
const rewrite=a=>{if(!a?.getAttribute)return;const raw=a.getAttribute('href'),next=canonical(raw,location.href);if(next&&next!==raw)a.setAttribute('href',next)};
const visit=root=>{if(root?.matches?.('a[href]'))rewrite(root);for(const a of root?.querySelectorAll?.('a[href]')??[])rewrite(a)};
visit(document);
if(typeof MutationObserver==='function'&&document.body)new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)if(n.nodeType===1)visit(n)}).observe(document.body,{childList:true,subtree:true});
document.addEventListener('click',event=>{const a=event.target?.closest?.('a[href]');if(a)rewrite(a)},true);
})();
