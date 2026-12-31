'use strict';
(()=>{
const q=new URLSearchParams(location.search),key=q.get('artist')??'',i=q.get('id')??'',t=q.get('track');
const root=document.querySelector('#release-detail');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const out=(u,s)=>{try{return new URL(u).protocol==='https:'?'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(s)+'</a>':''}catch{return ''}};
let href,currentRelease;
function creditLink(value,idx=null){
 if(!value)return '';
 const target=href+(idx===null?'':'&track='+encodeURIComponent(currentRelease.tracks[idx].routeId))+'&credit=1';
 return window.TracklineCreditParts?.render(value,target,esc,{releaseId:currentRelease.routeId,contributors:idx===null?currentRelease.verifiedContributors:currentRelease.tracks[idx].verifiedContributors})??'<a href="'+esc(target)+'">'+esc(value)+'</a>';
}
// Explicit sourced contributor identities, not guesses from a song title. Original platform credit remains unchanged.
function contributors(tr){
 const rows=Array.isArray(tr?.verifiedContributors)?tr.verifiedContributors:[];
 return rows.filter(p=>/^(artist|member)-[a-z0-9-]+$/.test(p?.id??'')&&p.name&&out(p.source,'出处')&&out(p.identitySource,'身份出处')).map(p=>'<span class="verified-collaboration">'+esc(p.role||'合作艺人')+'：<a href="artists/'+esc(p.id)+'.html">'+esc(p.name)+'</a> · '+out(p.source,'出处')+' · '+out(p.identitySource,'身份出处')+'</span>').join(' · ');
}
// Lyrics references are optional metadata. Never render unverified full text or translations.
function lyricsReference(track){
 const d=track?.lyricsReference;
 if(!d||d.status!=='source-only'||!d.provider||!out(d.source,'歌词来源'))return '';
 return '<div class="panel details"><h2>歌词与中文译文</h2><p><strong>歌词来源：</strong>'+out(d.source,d.provider)+'</p>'+(d.language?'<p>歌词语言：'+esc(d.language)+'</p>':'')+(d.themeZh&&out(d.themeSource,'主题来源')?'<p><strong>中文主题摘要（非逐句译文）：</strong>'+esc(d.themeZh)+'</p><p>'+out(d.themeSource,'主题来源')+'</p>':'')+'<p class="muted">原文及简体中文全文译文尚未确认公开展示许可，暂不收录全文。</p></div>';
}
function versionInfo(track,compact=false){
 if(!track)return '';
 const original=track.originalTitle||track.originalWork,artist=track.originalArtist;
 const isCover=track.cover===true||track.coverSong===true||track.isCover===true||track.version==='cover'||/翻唱|改编|重新演绎|remake/i.test(track.version||'');
 if(!original&&!artist&&!isCover&&!track.versionNote)return '';
 const label=track.version==='cover'||track.cover===true?'翻唱版':track.version||(isCover?'翻唱／改编版':'原作资料');
 if(compact)return ' <span class="badge">'+esc(label)+'</span>';
 const source=track.versionSource||track.originalSource||track.coverSongSource;
 const cited=out(source,'版本／原作出处');
 return '<p class="muted">版本：'+esc(label)+(artist||original?' · 原作：'+esc([artist,original].filter(Boolean).join('《'))+(artist&&original?'》':''):'')+(track.versionNote?' · '+esc(track.versionNote):'')+(cited?' · '+cited:' · 出处待补核')+'</p>';
}
function trackList(tracks){
 const discs=new Map();
 tracks.forEach((r,n)=>{const disc=Number.isInteger(r.disc)&&r.disc>0?r.disc:1;if(!discs.has(disc))discs.set(disc,[]);discs.get(disc).push({r,n});});
 return [...discs].sort((a,b)=>a[0]-b[0]).map(([disc,items])=>(discs.size>1?'<h3>第'+disc+'碟</h3>':'')+'<ol>'+items.sort((a,b)=>(Number(a.r.number)||a.n+1)-(Number(b.r.number)||b.n+1)||a.n-b.n).map(({r,n})=>'<li value="'+(Number.isInteger(r.number)&&r.number>0?r.number:n+1)+'"><a href="'+esc(href)+'&amp;track='+r.routeId+'">'+esc(r.title)+'</a>'+(window.TracklineTrackRoles?.render(r)??'')+(window.TracklineTrackLanguages?.render(r)??'')+(r.credit?' · '+creditLink(r.credit,n):'')+(contributors(r)?' · '+contributors(r):'')+versionInfo(r,true)+'</li>').join('')+'</ol>').join('');
}
function fail(){root.innerHTML='<p>没有找到这份发行资料。</p><a href="artists/">返回艺人目录</a>'}
if(!/^[a-z0-9-]+$/.test(key)){fail();return}
const digit=v=>/^\d{1,5}$/.test(v), eid=v=>/^e[0-9a-f]{20}$/.test(v??''), tid=v=>/^t[0-9a-f]{20}$/.test(v??'');
const stable=eid(i),legacy=digit(i);
if(!(legacy||stable)||(t!==null&&!(legacy?digit(t):tid(t)))){fail();return}
fetch('releases/'+key+'.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('release');return r.json()}).then(d=>{
 const profileId=d.artistId===key&&!/^(artist|member)-/.test(key)?'artist-'+key:d.artistId;
 const sourceCreditOnly=d.sourceCreditOnly===true&&d.artistId===null;
 if(!sourceCreditOnly&&!/^(artist|member)-[a-z0-9-]+$/.test(profileId)){fail();return}
 const profiles=sourceCreditOnly?'<a href="artists/">艺人目录</a>':'<a href="artists/'+profileId+'.html">'+esc(d.artist)+'</a>', catalog=d.releases;
 const address=(e,t=null)=>'release.html?artist='+encodeURIComponent(key)+'&id='+e+(t?'&track='+t:'');
 let targetE=i,targetT=t,xi=-1,ti=-1;
 if(legacy){
  // Old bookmarks did not identify the edition. Never silently choose between two works.
  const known=d.routeHistory?.[Number(i)]??[],opts=new Map();
  for(const [e,tracks] of known){const song=t===null?null:tracks[Number(t)];if(t!==null&&!tid(song))continue;opts.set(e+':'+song,[e,song]);}
  if(opts.size===0){root.innerHTML='<p>这个旧编号没有可核实的映射。请从艺人页重新选择作品。</p>'+profiles;return}
  if(opts.size>1){const rows=[...opts.values()].map(([e,tr])=>{const r=catalog.find(r=>r.routeId===e),v=tr?r?.tracks.find(t=>t.routeId===tr):r;if(!v){const h=d.historicalWorkLabels?.[tr?e+':'+tr:e];return '<li>'+esc(h?.[0]||'历史版本')+(h?.[1]?' · '+esc(h[1]):'')+'（未匹配到当前收录版本）'+(h?.[2]?' · '+out(h[2],'历史出处'):'')+'</li>'}return '<li><a href="'+esc(address(e,tr)+(q.get('credit')==='1'?'&credit=1':''))+'">'+esc(v.title)+'</a> · '+esc(r.title)+' · '+esc(r.date??'')+'</li>'});root.innerHTML='<h1>请选择这条旧链接对应的作品</h1><p>这个旧编号曾对应不止一个作品，不会自动打开其中一首。</p><ul>'+rows.join('')+'</ul>'+profiles;return}
  [targetE,targetT]=[...opts.values()][0];
 }
 xi=catalog.findIndex(r=>r.routeId===targetE);const x=catalog[xi];if(!x){fail();return}
 if(targetT!==null)ti=x.tracks.findIndex(r=>r.routeId===targetT);
 const track=targetT===null?null:x.tracks[ti];if(targetT!==null&&!track){
  const retired=x.retiredTracks?.[targetT];
  const related=retired&&eid(retired.relatedEdition)&&tid(retired.relatedTrack)?catalog.find(z=>z.routeId===retired.relatedEdition):null;
  const found=related?.tracks?.some(z=>z.routeId===retired.relatedTrack);
  // Retired participation bookmarks may point to their exact, independently verified full mother.
  // Only the same edition relationship is accepted; no arbitrary keys or external redirects.
  const mother=x.fullEditionLink;
  const cross=retired&&typeof retired.relatedArtistKey==='string'&&/^source-edition-[a-z0-9-]+$/.test(retired.relatedArtistKey)&&mother?.artist===retired.relatedArtistKey&&mother?.routeId===retired.relatedEdition&&mother?.source===x.source&&eid(retired.relatedEdition)&&tid(retired.relatedTrack);
  const target=found?address(retired.relatedEdition,retired.relatedTrack):cross?'release.html?artist='+encodeURIComponent(mother.artist)+'&id='+retired.relatedEdition+'&track='+retired.relatedTrack:null;
  if(retired&&out(retired.source,'纠错出处')){
   root.innerHTML='<h1>'+esc(retired.title)+'</h1><p>'+esc(retired.note)+'</p><p>'+out(retired.source,'纠错出处')+(target?' · <a href="'+esc(target)+'">打开正确发行中的曲目</a>':'')+' · <a href="'+esc(address(x.routeId))+'">返回该版本</a></p>'+profiles;return;
  }
  fail();return;
 }
 href=address(x.routeId);currentRelease=x;
 if(x.identityPending){document.title=(track?.title??x.title)+' · 发行归属待核 · 音序';root.innerHTML='<h1>'+esc(track?.title??x.title)+'</h1><p>发行归属待核，暂不计作该艺人的已核实作品。</p><p>'+esc(x.identityNote)+'</p><p>'+out(x.identitySource,'平台原始记录')+' · '+out(x.identitySource2,'交叉核验来源')+'</p><a href="artists/">返回艺人目录</a>';return;}
 if(x.identityExcluded){const correctedTrack=x.correctTrackRouteMap?.[track?.routeId]??x.correctTrackRouteId;const correct=/^[a-z0-9-]+$/.test(x.correctArtistKey??'')&&/^e[0-9a-f]{20}$/.test(x.correctReleaseRouteId??'')&&/^t[0-9a-f]{20}$/.test(correctedTrack??'')?'<p><a href="release.html?artist='+encodeURIComponent(x.correctArtistKey)+'&amp;id='+encodeURIComponent(x.correctReleaseRouteId)+'&amp;track='+encodeURIComponent(correctedTrack)+'">查看正确署名的曲目</a></p>':'';root.innerHTML='<h1>'+esc(track?.title??x.title)+'</h1><p>'+esc(x.identityNote)+'</p><p>'+out(x.identitySource,'身份纠错出处')+' · '+out(x.identitySource2,'发行查证')+'</p>'+correct+'<a href="artists/">返回艺人目录</a>';return;}
 const title=track?.title??x.title;document.title=title+' · 音序｜由 ChatGPT Dot 制作';
 const selectedCredit=track?.credit||x.credit;
 const self=href+(t===null?'':'&track='+encodeURIComponent(track.routeId));
 if(q.get('credit')==='1'){
  const selected=window.TracklineCreditParts?.chosen(selectedCredit,q.get('contributor'))??(q.get('contributor')?null:selectedCredit);if(!selected){fail();return;}
  document.title=selected+' · 作品署名 · 音序｜由 ChatGPT Dot 制作';
  root.innerHTML='<p class="eyebrow">发行署名</p><h1>'+esc(selected)+'</h1><p>该署名尚未独立核实艺人身份。原始署名：'+creditLink(selectedCredit,track?ti:null)+'</p>'+(contributors(track)?'<p>'+contributors(track)+'</p>':'')+'<p><a href="'+esc(self)+'">返回'+esc(title)+'</a>'+(track?' · <a href="'+esc(href)+'">所属发行：'+esc(x.title)+'</a>':'')+'</p><p>'+out(track?.url||x.source,'核对原始资料')+'</p>';return;
 }
 const count=x.tracks.length,expected=x.catalogCount,proof=Number.isInteger(expected)&&expected>0&&out(x.catalogCountSource,'曲位总数出处');
 const status=proof?(count===expected?'对应发行来源曲位 '+count+'/'+expected+'（数量一致）':'本站列录 '+count+'/'+expected+' 个曲位（部分收录）'):'本站列录 '+count+' 个曲位 · 该发行总曲位数待核';
 const linked=x.fullEditionLink,fullLink=linked&&/^[a-z0-9-]+$/.test(linked.artist??'')&&eid(linked.routeId)&&Number.isInteger(linked.catalogCount)&&linked.catalogCount>count&&out(linked.source,'同版来源')?'<p><a href="release.html?artist='+encodeURIComponent(linked.artist)+'&amp;id='+encodeURIComponent(linked.routeId)+'">查看同版完整曲目（'+esc(linked.catalogCount)+' 个曲位）</a> · '+esc(linked.title)+'</p>':'';
 const alt=x.alternateFullEditionEvidence,alternateLink=alt&&alt.sameEditionVerified===false&&/^[a-z0-9-]+$/.test(alt.artist??'')&&eid(alt.routeId)&&Number.isInteger(alt.catalogCount)&&out(alt.source,'另一平台来源')?'<p><a href="release.html?artist='+encodeURIComponent(alt.artist)+'&amp;id='+encodeURIComponent(alt.routeId)+'">查看另一平台完整来源（'+esc(alt.catalogCount)+'个曲位）</a> · '+esc(alt.title)+' · '+esc(alt.note??'未核为同版，不计原版完整率')+'</p>':'';
 const evidence='<p class="muted" aria-label="发行版本核验状态">'+esc(status)+(proof?' · '+proof:'')+(x.editionNote?' · '+esc(x.editionNote):'')+'</p>'+fullLink+alternateLink;
 const norm=s=>String(s??'').normalize('NFKC').toLowerCase().trim(), ambiguous=d.releases.filter(r=>norm(r.title)===norm(x.title)).length>1;
 root.innerHTML='<p class="eyebrow">'+(track?'歌曲':'发行')+'</p><h1>'+esc(title)+'</h1><p>'+(sourceCreditOnly?creditLink(d.artist):'<a href="artists/'+profileId+'.html">'+esc(d.artist)+'</a>')+' · '+esc(window.TracklineReleaseTypes?.[x.type]??'类型待核')+' · '+esc(x.date??'日期待核')+' · 发行署名：'+creditLink(x.credit)+'</p>'+
 evidence+(window.TracklineMeta?.release(key,x.title,track?.title,{release:x,track,ambiguous})??'')+
 (window.TracklineWorkIntro?.release(key,x,track,ti,window.TracklineReleaseTypes,esc,out)??'')+(track?'<div class="panel details" data-trackline-genre><h2>曲风</h2><p class="muted">正在读取曲风资料…</p></div>'+lyricsReference(track)+versionInfo(track)+(window.TracklineTrackRoles?.render(track,true)??'')+(window.TracklineTrackLanguages?.render(track,true)??''):'')+
 (track?'<p>第'+esc(track.disc??1)+'碟 · 曲目 '+esc(track.number??(ti+1))+' · 曲目署名：'+creditLink(track.credit||x.credit,ti)+'</p>'+(contributors(track)?'<p>'+contributors(track)+'</p>':'')+'<p><a href="'+esc(href)+'">'+esc(x.title)+'</a>'+(track.url?' · '+out(track.url,track.sourceLinkNote?'对应曲目来源（另一平台）':'原曲目页面'):'')+(track.alternateTrackEvidence?.sameEditionVerified===false&&out(track.alternateTrackEvidence.url,'另一平台对应曲目')?' · '+out(track.alternateTrackEvidence.url,'另一平台对应曲目（版次待核）'):'')+'</p>':'<p>'+(x.full?'该发行版本的曲目表':'仅列该艺人署名的曲目，不是整张唱片')+'</p>'+trackList(x.tracks))+
 (x.typeSource?'<p>'+out(x.typeSource,'发行类型出处')+'</p>':'')+
 (x.officialDateSource?'<p>官方当地发行日期：'+esc(x.date??'日期待核')+' · '+esc(x.officialDateTimezone??'')+' · '+out(x.officialDateSource,'发行日期出处')+'</p>':'')+
 (x.releaseLabel?.name?'<p>发行厂牌／企划：'+esc(x.releaseLabel.name)+(x.releaseLabel.source?' · '+out(x.releaseLabel.source,'出处'):'')+'</p>':'')+
 (x.distributor?.name?'<p>发行商／分销方：'+esc(x.distributor.name)+(x.distributor.source?' · '+out(x.distributor.source,'出处'):'')+'</p>':'')+
 (x.rights?.name?'<p>本版本录音版权署名：'+esc(x.rights.name)+(x.rights.licensee?' · 被授权方：'+esc(x.rights.licensee):'')+'</p>':'')+'<p>'+out(x.source,'原始发行资料')+'</p>';
 // Render related covers only as readers approach the end of the detail.
 // The release and its variants above remain separate from other editions.
 if(!sourceCreditOnly&&window.TracklineMeta?.shelf&&window.TracklineMetaData?.checkedCovers&&document.createElement){
  const anchor=document.createElement('div');
  anchor.className='related-editions-slot';root.append(anchor);
  const render=()=>{
   if(!anchor.isConnected)return;
   const html=window.TracklineMeta.shelf(key,catalog,x);
   if(html)anchor.innerHTML=html;else anchor.remove();
  };
  if(typeof IntersectionObserver==='function'){
   const observer=new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting)){observer.disconnect();render()}
   },{rootMargin:'320px 0px'});observer.observe(anchor);
  }else setTimeout(render,0);
 }
 if(track)window.TracklineWorkIntro?.drawGenre?.(root,track.routeId,'track',esc,out);
}).catch(fail);
})();
