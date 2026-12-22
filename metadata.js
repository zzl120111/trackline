'use strict';
(()=>{
 const db=window.TracklineMetaData??{},e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const n=s=>String(s??'').normalize('NFKC').toLowerCase().trim();
 const web=(x,host)=>{try{const u=new URL(x);return u.protocol==='https:'&&(!host||u.hostname===host)?u.href:null}catch{return null}};
 const href=(url,text)=>{const u=web(url);return u?'<a href="'+e(u)+'" target="_blank" rel="noopener noreferrer">'+e(text)+'</a>':''};
 const has=(db,k)=>Object.prototype.hasOwnProperty.call(db,k)?db[k]:null;
 function view(x,h){
  if(!x)return '';
  const fields=(x.fields??[]).filter(v=>Array.isArray(v)&&v[0]&&v[1]&&web(v[2])).map(([k,v,u])=>'<dt>'+e(k)+'</dt><dd>'+e(v)+' <small>· '+href(u,'出处')+'</small></dd>').join('');
  const p=x.photo, img=p&&web(p.url,'upload.wikimedia.org'), liz=p&&web(p.licenseUrl,'creativecommons.org');
  const photo=img&&liz&&web(p.page,'commons.wikimedia.org')&&Number.isInteger(p.w)&&Number.isInteger(p.h)?'<figure class="sourced-photo"><img src="'+e(img)+'" alt="'+e(p.alt)+'" width="'+p.w+'" height="'+p.h+'" loading="lazy" decoding="async" referrerpolicy="no-referrer"><figcaption>'+e(p.date)+' · '+e(p.credit)+' · '+href(p.page,'图源')+' · '+href(liz,p.license)+' · 未裁切</figcaption></figure>':'';
  const m=x.player, play=m&&/^\d{6,14}$/.test(m.albumId)&&(!m.trackId||/^\d{6,14}$/.test(m.trackId))?'https://embed.music.apple.com/us/album/'+m.albumId+(m.trackId?'?i='+m.trackId:''):'';
  const media=play?'<div class="sourced-player"><iframe title="'+e(m.label)+'" src="'+e(play)+'" width="100%" height="'+(m.trackId?'175':'252')+'" loading="lazy" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer"></iframe><small>'+e(m.label)+' · '+href(play.replace('embed.music.apple.com','music.apple.com'),'Apple Music')+'</small></div>':'';
  const c=x.cover, coverUrl=(c?.provider==='Spotify'&&/^https:\/\/(?:i\.scdn\.co|image-cdn-[a-z]+\.spotifycdn\.com)\/image\/[0-9a-f]+$/.test(c.url??''))?c.url:null;
  const coverSource=c&&web(c.source,'open.spotify.com');
  const artwork=coverUrl&&coverSource&&Number.isInteger(c.w)&&Number.isInteger(c.h)&&c.w===c.h?'<figure class="release-cover"><a href="'+e(coverSource)+'" target="_blank" rel="noopener noreferrer"><img class="release-cover-art" src="'+e(coverUrl)+'" alt="'+e(c.title)+' '+(c.inherited?'所属发行封面':'正式发行封面')+'" width="'+c.w+'" height="'+c.h+'" loading="lazy" decoding="async" referrerpolicy="no-referrer"></a><figcaption>'+e(c.title)+' · '+(c.inherited?'所属发行封面':'发行封面')+'<a class="release-cover-provider" href="'+e(coverSource)+'" target="_blank" rel="noopener noreferrer"><img src="spotify-brand-black.svg" alt="Spotify" width="92" loading="lazy">查看原发行</a></figcaption></figure>':'';
  const extra=(x.works??[]).filter(([u])=>/^(song|album)\.html\?id=[a-z0-9-]+$/.test(u)).map(([u,t])=>'<li><a href="../'+e(u)+'">'+e(t)+'</a></li>').join('');
  return fields||photo||artwork||media||extra?'<section class="panel details sourced-meta"><h2>'+e(h)+'</h2>'+(fields?'<dl>'+fields+'</dl>':'')+photo+artwork+media+(extra?'<ul>'+extra+'</ul>':'')+'</section>':'';
 }
 const key=location.pathname.split('/').pop()?.replace(/\.html$/,'');
 const root=document.querySelector('main');
 if(root&&key&&db.artists){const x=has(db.artists,key);if(x){const q=root.querySelector('section');if(q)q.insertAdjacentHTML('afterend',view(x,'名称、应援与图片'));}}
 window.TracklineMeta={
   entity:(kind,id)=>view(has(db.entities??{},kind+'-'+id),'名称、版本与封面'),
   release:(artist,title,track)=>{const row=(db.releases??[]).find(([x,y,z])=>x===artist&&n(y)===n(title)&&(track==null?z==null:z!=null&&n(z)===n(track)));
    const album=track==null?null:(db.releases??[]).find(([x,y,z])=>x===artist&&n(y)===n(title)&&z==null);
    const own=row?.[3], cover=own?.cover??(album?.[3]?.cover?{...album[3].cover,inherited:true}:null);
    return view(own||cover?{...own,...(cover?{cover}:{})}:null,'名称、版本与封面');
   }
 };
})();
