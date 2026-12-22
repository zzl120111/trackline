'use strict';
(()=>{
const q=new URLSearchParams(location.search),key=q.get('artist')??'',i=q.get('id')??'',t=q.get('track');
const root=document.querySelector('#release-detail');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const out=(u,s)=>{try{return new URL(u).protocol==='https:'?'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(s)+'</a>':''}catch{return ''}};
const href='release.html?artist='+encodeURIComponent(key)+'&id='+encodeURIComponent(i);
function trackList(tracks){
 const discs=new Map();
 tracks.forEach((r,n)=>{const disc=Number.isInteger(r.disc)&&r.disc>0?r.disc:1;if(!discs.has(disc))discs.set(disc,[]);discs.get(disc).push({r,n});});
 return [...discs].sort((a,b)=>a[0]-b[0]).map(([disc,items])=>(discs.size>1?'<h3>Disc '+disc+'</h3>':'')+'<ol>'+items.sort((a,b)=>(Number(a.r.number)||a.n+1)-(Number(b.r.number)||b.n+1)||a.n-b.n).map(({r,n})=>'<li value="'+(Number.isInteger(r.number)&&r.number>0?r.number:n+1)+'"><a href="'+esc(href)+'&amp;track='+n+'">'+esc(r.title)+'</a>'+(r.credit?' · '+esc(r.credit):'')+'</li>').join('')+'</ol>').join('');
}
function fail(){root.innerHTML='<p>没有找到这份发行资料。</p><a href="artists/">返回艺人目录</a>'}
if(!/^[a-z0-9-]+$/.test(key)||!/^\d{1,3}$/.test(i)){fail();return}
fetch('releases/'+key+'.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('release');return r.json()}).then(d=>{
 const x=d.releases[+i], track=t===null?null:/^\d{1,3}$/.test(t)?x?.tracks[+t]:null;
 const profileId=d.artistId===key&&!/^(artist|member)-/.test(key)?'artist-'+key:d.artistId;
 if(!x||(t!==null&&!track)||!/^(artist|member)-[a-z0-9-]+$/.test(profileId)){fail();return}
 const title=track?.title??x.title;document.title=title+' · 音序｜由 ChatGPT 制作';
 const norm=s=>String(s??'').normalize('NFKC').toLowerCase().trim(), ambiguous=d.releases.filter(r=>norm(r.title)===norm(x.title)).length>1;
 root.innerHTML='<p class="eyebrow">'+(track?'TRACK':'RELEASE')+'</p><h1>'+esc(title)+'</h1><p><a href="artists/'+profileId+'.html">'+esc(d.artist)+'</a> · '+esc(window.TracklineReleaseTypes?.[x.type]??'类型待核')+' · '+esc(x.date??'日期待核')+' · 发行署名：'+esc(x.credit)+'</p>'+
 (window.TracklineMeta?.release(key,x.title,track?.title,{release:x,track,ambiguous})??'')+
 (window.TracklineWorkIntro?.release(key,x,track,+t,window.TracklineReleaseTypes,esc,out)??'')+
 (track?'<p>Disc '+esc(track.disc??1)+' · 曲目 '+esc(track.number??(+t+1))+' · 曲目署名：'+esc(track.credit??x.credit)+'</p><p><a href="'+esc(href)+'">'+esc(x.title)+'</a>'+(track.url?' · '+out(track.url,'原曲目页面'):'')+'</p>':'<p>'+(x.full?'该发行版本的曲目表':'仅列该艺人署名的曲目，不是整张唱片')+'</p>'+trackList(x.tracks))+
 (x.typeSource?'<p>'+out(x.typeSource,'发行类型出处')+'</p>':'')+
 (x.rights?.name?'<p>本版本录音版权署名：'+esc(x.rights.name)+(x.rights.licensee?' · 被授权方：'+esc(x.rights.licensee):'')+'</p>':'')+'<p>'+out(x.source,'原始发行资料')+'</p>';
}).catch(fail);
})();
