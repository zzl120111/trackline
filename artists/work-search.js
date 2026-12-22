'use strict';
window.TracklineWorkSearch=(()=>{
 const normal=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().normalize('NFC').trim();
 const key=s=>normal(s).replace(/[^\p{L}\p{N}]/gu,'');
 const phrase=s=>normal(s).replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const containsShortHan=s=>/^[\p{Script=Han}\p{Script=Hangul}]{1,2}$/u.test(s);
 const safe=/^(?:song\.html\?id=[a-z0-9-]+|album\.html\?id=[a-z0-9-]+|release\.html\?artist=[a-z0-9-]+&id=(?:e[0-9a-f]{20}(?:&track=t[0-9a-f]{20})?|\d{1,5}(?:&track=\d{1,5})?))$/;
 function prepare(items){
  if(!Array.isArray(items))return [];
  return items.filter(x=>Array.isArray(x)&&['song','album'].includes(x[0])&&safe.test(x[3])&&typeof x[1]==='string')
   .map(([scope,name,artist,url,aliases,detail,date])=>{
    const label=scope==='song'?'歌曲':detail||'专辑及发行';
    const opts=[name,...(Array.isArray(aliases)?aliases:[]),
      ...name.matchAll(/[（(]([^）)]+)[）)]/g)].map(v=>typeof v==='string'?v:v[1]);
    const variants=[...new Map(opts.map(v=>[key(v),{term:v, k:key(v), p:phrase(v),fold:(window.TracklineHanFold??(x=>x))(key(v)),pinyin:window.TracklinePinyin?.(key(v))??[]}])).values()].filter(v=>v.k);
    return {scope,name,href:'../'+url,meta:[label,artist,date].filter(Boolean).join(' · '),status:scope==='song'?detail:'',artistKey:key(artist),variants};
   });
 }
 function search(rows,raw,scope){
  const q=key(raw), folded=(window.TracklineHanFold??(x=>x))(q), line=' '+phrase(raw)+' ', hits=[];
  for(const r of rows){
   if(scope&&r.scope!==scope)continue;
   if(!q){if(scope)hits.push([r,0]);continue;}
   let best=0, term='';
   for(const v of r.variants){
    let score=0, match=v.term;
    if(q===v.k)score=110;
    else if(v.k.length>=3&&q.includes(v.k))score=91+Math.min(v.k.length,13);
    else if(v.k.length<=2&&(containsShortHan(v.k)&&v.k.length===2?q.includes(v.k):line.includes(' '+v.p+' ')))score=90;
    else if(v.k.startsWith(q)){score=q.length===1?51:83;match=String(raw).trim();}
    else if(v.k.includes(q)){score=q.length===1?43:74;match=String(raw).trim();}
    else if(v.fold&&v.fold!==v.k&&v.fold.includes(folded)){score=q.length===1?40:72;match=String(raw).trim();}
    else if(v.fold&&folded!==q&&v.fold.includes(folded)){score=q.length===1?40:72;match=String(raw).trim();}
    else if(q.length>=2&&v.pinyin?.includes(q)){score=92;match=v.term;}
    else if(q.length>=3&&v.pinyin?.some(p=>p.startsWith(q))){score=60;match=v.term;}
    if(score>best){best=score;term=match;}
   }
   if(best){if(r.artistKey.length>=2&&q.includes(r.artistKey))best+=7;hits.push([{...r,matchScore:best,matchReason:{term,label:r.scope==='song'?'歌名':'发行名称'}},best]);}
  }
  return hits.sort((a,b)=>b[1]-a[1]).map(([r])=>r);
 }
 return {prepare,search};
})();
