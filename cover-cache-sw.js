'use strict';
const PREFIX='trackline-spotify-cover-temporary-';
function day(now=Date.now()){return new Date(now+8*3600000).toISOString().slice(0,10)}
function cover(url){try{const u=new URL(url);return u.protocol==='https:'&&/^(?:i\.scdn\.co|image-cdn-[a-z]+\.spotifycdn\.com)$/.test(u.hostname)&&/^\/image\/[0-9a-f]+$/.test(u.pathname)&&!u.search}catch{return false}}
async function purge(){const key=PREFIX+day();for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==key)await caches.delete(k);return key}
self.addEventListener('activate',event=>event.waitUntil(purge().then(()=>self.clients.claim())));
self.addEventListener('message',event=>{const d=event.data;if(d?.type==='purge-cover-cache'){event.waitUntil(purge());return}if(d?.type==='bad-cover'&&cover(d.url))event.waitUntil(caches.open(PREFIX+day()).then(c=>c.delete(d.url)))});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||req.destination!=='image'||!cover(req.url))return; // Never cache navigation, data, or other sites.
 event.respondWith((async()=>{
  const key=await purge(),cache=await caches.open(key);
  const hit=await cache.match(req);if(hit)return hit;
  const response=await fetch(req);const cc=response.headers.get('cache-control')??'';
  if((response.ok||response.type==='opaque')&&!/\b(?:no-store|private)\b/i.test(cc)){
   try{await cache.put(req,response.clone())}catch{}
  }
  return response;
 })());
});
