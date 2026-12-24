'use strict';
(()=>{
const E=encodeURIComponent;
const norm=x=>String(x??'').normalize('NFKC').toLowerCase().trim();
const safeDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d??'')&&Number.isFinite(Date.parse(d+'T00:00:00Z'));
const source=x=>typeof x?.source==='string'?x.source:(x?.source?.url??'');
const key=x=>String(x?.id??[x?.date??'',x?.title??'',source(x)].join('|'));
const address=(kind,date,id,edition)=>'activity.html?kind='+E(kind)+'&date='+E(date)+'&id='+E(id)+(edition?'&edition='+E(edition):'');
const routeId=x=>/^(artist|member)-[a-z0-9-]+$/.test(String(x??''))?x:null;
function profile(x,kind){
 const people=window.TracklinePreferences?.people??window.TracklinePreferenceGraph?.people??{};
 const raw=String(x.id??'');
 const knownMemberRoutes={'blackpink-jennie':'artist-jennie'};
 const candidates=kind==='birthday'?[raw,'member-'+raw,'artist-'+raw,knownMemberRoutes[raw]]:[raw,'artist-'+raw,'member-'+raw];
 for(const explicit of candidates)if(routeId(explicit)&&people[explicit])return 'artists/'+explicit+'.html';
 const id=window.TracklinePreferences?.resolve(x.stage??x.name??x.artist)??window.TracklineArtistRoute?.resolve(x.stage??x.name??x.artist)?.id;
 return routeId(id)?'artists/'+id+'.html':null;
}
function news(x,edition){return safeDate(edition)?address('news',edition,key(x)):null}
function agenda(x,edition){if(x.kind==='schedule'&&window.TracklineSchedule?.url(x))return window.TracklineSchedule.url(x);
 // Verified direct stable release link; unknown or prospective works use the actual announcement inside the site.
 if(x.kind==='release'&&x.artist==='ITZY'&&x.date==='2026-12-22'&&source(x)==='https://www.itzyjapan.com/news/detail/676')return 'release.html?artist=itzy&id=ee30a958dd9ee83d57749';
 if(x.kind==='release'&&window.TracklineSchedule?.url(x))return window.TracklineSchedule.url(x);
 return safeDate(x.date)?address(x.kind==='release'?'release':'schedule',x.date,key(x),edition):null;
}
function recurring(x,kind,date){return profile(x,kind)??(safeDate(date)?address(kind,date,String(x.id)):null)}
function calendar(x,edition){if(['birthday','debut'].includes(x.kind)){const id=x.recurringId??String(x.id??'').replace(/^(?:birth|debut):/,'').replace(/:\d{4}-\d{2}-\d{2}$/,'');return recurring({...x,id},x.kind,x.date)}return ['schedule','release'].includes(x.kind)?agenda(x,edition):null}
const internal=u=>typeof u==='string'&&/^(?:event\.html\?id=|activity\.html\?kind=|release\.html\?artist=|artists\/(?:artist|member)-[a-z0-9-]+\.html)/.test(u);
window.TracklineContentRoute={key,news,agenda,recurring,calendar,internal,source,profile,safeDate};
})();
