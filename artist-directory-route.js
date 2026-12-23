'use strict';
// Exact primary names / attested aliases only; never split collaborative credits.
(()=>{
 const norm=s=>String(s??'').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
 const index=new Map();
 function add(s,a){const name=norm(s);if(!name||!/^(artist|member)-[a-z0-9-]+$/.test(a.id))return;if(!index.has(name))index.set(name,new Map());index.get(name).set(a.id,a);}
 for(const p of window.ArtistIndex??[]) {add(p.name,p); for(const a of p.chartAliases??[])add(a,p);}
 const sourceMemberAliases={"izone-yena":["YENA (최예나)"],"got7-jinyoung":["진영 (GOT7)"],"blackpink-rose":["로제 (ROSÉ)","로제(ROSÉ)","로제"],"exo-do":["도경수(D.O.)","도경수 (D.O.)"],"mamamoo-hwasa":["화사 (HWASA)"]};
 for(const [id,name,original,,aliases] of window.TracklineMemberSearch??[]){const a={id:'member-'+id,name};for(const s of [name,original,...(Array.isArray(aliases)?aliases:[]),...(sourceMemberAliases[id]??[])])add(s,a);}
 for(const p of window.RoomData?.artists??[]){add(p.name,p);for(const [k,v] of p.fields??[])if(k==='其他写法'&&typeof v==='string')for(const n of v.split(/\s*[/／、]\s*/))add(n,p);}
 window.TracklineArtistRoute={resolve(s){const m=index.get(norm(s));return m?.size===1?[...m.values()][0]:null;}};
})();
