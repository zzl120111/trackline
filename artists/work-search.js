'use strict';
window.TracklineWorkSearch=(()=>{
 const normal=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().normalize('NFC').trim();
 const key=s=>normal(s).replace(/[^\p{L}\p{N}]/gu,'');
 const phrase=s=>normal(s).replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const containsShortHan=s=>/^[\p{Script=Han}\p{Script=Hangul}]{1,2}$/u.test(s);
 const safe=/^(?:song\.html\?id=[a-z0-9-]+|album\.html\?id=[a-z0-9-]+|release\.html\?artist=[a-z0-9-]+&id=(?:e[0-9a-f]{20}(?:&track=t[0-9a-f]{20})?|\d{1,5}(?:&track=\d{1,5})?))$/;
 function prepare(items){
  if(!Array.isArray(items))return [];
  // Reissued tracks frequently share titles. Cache each exact normalized
  // variant only during preparation; all release/version routes remain distinct.
  const memo=new Map();
  function variant(term){
   if(memo.has(term))return memo.get(term);
   const n=normal(term), k=n.replace(/[^\p{L}\p{N}]/gu,'');
   const v={term,k,p:n.replace(/[^\p{L}\p{N}]+/gu,' ').trim(),fold:(window.TracklineHanFold??(x=>x))(k),pinyin:window.TracklinePinyin?.(k)??[]};
   memo.set(term,v);return v;
  }
  return items.filter(x=>Array.isArray(x)&&['song','album'].includes(x[0])&&safe.test(x[3])&&typeof x[1]==='string')
   .map(([scope,name,artist,url,aliases,detail,date])=>{
    const label=scope==='song'?'歌曲':detail||'专辑及发行';
    const opts=[name,...(Array.isArray(aliases)?aliases:[]),
      ...name.matchAll(/[（(]([^）)]+)[）)]/g)].map(v=>typeof v==='string'?v:v[1]);
    const variants=[...new Map(opts.map(variant).map(v=>[v.k,v])).values()].filter(v=>v.k);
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
 // Keep only one sorted work result set in memory. Paging reads a twelve-row
 // window of the stable merge; it never scans or clones all earlier pages.
 let cached=null;
 function page(rows,{term,scope,mode,page:requestedPage,people=[],categories=[]},sort){
  const cacheKey=JSON.stringify([term,scope,mode,categories]);
  if(!cached||cached.key!==cacheKey||cached.source!==rows){
   const category=new Map(categories);
   const hits=search(rows,term,scope).map(r=>({...r,directoryCategory:category.get(r.artistKey)||[1,0]}));
   cached={key:cacheKey,source:rows,hits:sort.ordered(hits,mode,Boolean(String(term??'').trim()))};
  }
  const works=cached.hits, total=people.length+works.length;
  const page=Math.min(Math.max(1,Math.ceil(total/12)),Math.max(1,Number(requestedPage)||1));
  const start=(page-1)*12;
  // People and works are pre-sorted with the same comparator. Stable merge
  // prefers people on ties, matching the old sort([...people,...works]).
  const compare=(a,b)=>(String(term??'').trim()?((b.matchScore??0)-(a.matchScore??0)):0)||sort.compare(a,b,mode);
  // Binary-search the partition at the requested global offset. Explicit
  // works-only browsing jumps directly to that offset without rescanning.
  let lo=Math.max(0,start-works.length),hi=Math.min(start,people.length),i=lo,j=start-i;
  while(lo<=hi){
   i=Math.floor((lo+hi)/2);j=start-i;
   if(i>0&&j<works.length&&compare(people[i-1],works[j])>0)hi=i-1;
   else if(j>0&&i<people.length&&compare(works[j-1],people[i])>=0)lo=i+1;
   else break;
  }
  const result=[];
  while(result.length<12&&(i<people.length||j<works.length)){
   const r=i<people.length&&(j>=works.length||compare(people[i],works[j])<=0)?people[i++]:works[j++];
   const {variants,aliases,directoryCategory,directoryNameKey,...wire}=r;result.push(wire);
  }
  return {rows:result,total,page,workCount:works.length};
 }
 return {prepare,search,page};
})();
