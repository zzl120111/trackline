'use strict';
window.TracklineWorkSearch=(()=>{
 const ascii=/^[\x00-\x7f]*$/, han=/\p{Script=Han}/u;
 const normal=s=>{s=String(s??'');return ascii.test(s)?s.toLowerCase().trim():s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().normalize('NFC').trim()};
 const letters=n=>ascii.test(n)?n.replace(/[^a-z0-9]/g,''):n.replace(/[^\p{L}\p{N}]/gu,'');
 const words=n=>ascii.test(n)?n.replace(/[^a-z0-9]+/g,' ').trim():n.replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const key=s=>letters(normal(s));
 const phrase=s=>words(normal(s));
 const containsShortHan=s=>/^[\p{Script=Han}\p{Script=Hangul}]{1,2}$/u.test(s);
 let nextVariantId=0;
 const safe=/^(?:song\.html\?id=[a-z0-9-]+|album\.html\?id=[a-z0-9-]+|release\.html\?artist=[a-z0-9-]+&id=(?:e[0-9a-f]{20}(?:&track=t[0-9a-f]{20})?|\d{1,5}(?:&track=\d{1,5})?))$/;
 // A compact Pages artifact retains every row, field and exact stable route.
 function isCompact(x){return x?.format==='trackline-work-index-1'&&Array.isArray(x.rows)&&Array.isArray(x.strings)&&Array.isArray(x.aliases)&&Array.isArray(x.bases)&&x.count===x.rows.length;}
 function checked(x){
  if(!isCompact(x))throw Error('invalid compact work index');
  const {strings,aliases,bases,rows}=x;
  const idx=(n,list)=>Number.isInteger(n)&&n>=0&&n<list.length;
  if(!strings.every(s=>typeof s==='string')||!bases.every(s=>typeof s==='string'&&safe.test(s))||
    !aliases.every(a=>Array.isArray(a)&&a.every(n=>idx(n,strings)))||
    !rows.every(r=>Array.isArray(r)&&r.length===8&&(r[0]===0||r[0]===1)&&idx(r[1],strings)&&idx(r[2],strings)&&idx(r[3],bases)&&typeof r[4]==='string'&&(!r[4]||/^(?:t[0-9a-f]{20}|\d{1,5})$/.test(r[4]))&&idx(r[5],aliases)&&idx(r[6],strings)&&idx(r[7],strings)))throw Error('Invalid compact work data');
  return x;
 }
 function expand(x){
  if(Array.isArray(x))return x;
  const {strings,aliases,bases,rows}=checked(x);
  const a=aliases.map(v=>v.map(i=>strings[i]));
  return rows.map(([scope,name,artist,base,track,alt,detail,date])=>[scope===1?'song':'album',strings[name],strings[artist],bases[base]+(track?'&track='+track:''),a[alt],strings[detail],strings[date]]);
 }
 async function load(fetcher=fetch,convert=x=>x){
  // A conditional fetch keeps the current Pages catalog fresh across visits,
  // while the worker keeps exactly one prepared index for its session.
  for(const url of ['work-index-compact.json','work-index.json']){
   const controller=typeof AbortController==='function'?new AbortController():null;
   let timer,aborted=false;
   // The full fallback is larger. Only try it for a missing/corrupt compact
   // projection, never because a slow or offline network failed to deliver it.
   try{
    if(controller)timer=setTimeout(()=>{aborted=true;controller.abort()},30000);
    let r;try{r=await fetcher(url,{cache:'no-cache',...(controller?{signal:controller.signal}:{})})}catch(error){throw Object.assign(Error('work network'),{network:true,cause:error})}
    if(!r.ok){if(r.status&&r.status!==404)throw Object.assign(Error('work network'),{network:true});continue;}
    const x=await r.json();if(Array.isArray(x)||isCompact(x))return await convert(x);
   }catch(error){if(aborted||error?.name==='AbortError'||error?.network)throw error}
   finally{if(timer)clearTimeout(timer)}
  }
  throw Error('work index');
 }
 function prepare(items){
  if(!Array.isArray(items)&&!isCompact(items))return [];
  // Reissued tracks frequently share titles, aliases and artist credits.
  // Share only normalized search variants, never the record or route itself.
  const memo=new Map(), variantLists=new Map(), artistKeys=new Map();
  const fold=window.TracklineHanFold??(x=>x);
  function variant(term){
   if(memo.has(term))return memo.get(term);
   const n=normal(term), k=letters(n), hasHan=han.test(k);
   const v={term,k,p:words(n),fold:hasHan?fold(k):k,pinyin:hasHan?(window.TracklinePinyin?.(k)??[]):[]};
   memo.set(term,v);return v;
  }
  function artistKey(artist){if(!artistKeys.has(artist))artistKeys.set(artist,key(artist));return artistKeys.get(artist);}
  function row(scope,name,artist,url,aliases,detail,date){
   if(!['song','album'].includes(scope)||!safe.test(url)||typeof name!=='string')return null;
   const label=scope==='song'?'歌曲':detail||'专辑及发行';
   const a=Array.isArray(aliases)?aliases:[];
   // JSON tuple keeps embedded punctuation, delimiters and alias order exact.
   const cacheKey=a.length?'1'+JSON.stringify([name,a]):'0'+name;
   let variants=variantLists.get(cacheKey);
   if(!variants){
    if(!a.length&&!/[（(]/.test(name)){
     const v=variant(name);variants=v.k?[v]:[];
    }else{
     const opts=[name,...a,...name.matchAll(/[（(]([^）)]+)[）)]/g)].map(v=>typeof v==='string'?v:v[1]);
     variants=[...new Map(opts.map(variant).map(v=>[v.k,v])).values()].filter(v=>v.k);
    }
    variants.searchIndex=nextVariantId++;
    variantLists.set(cacheKey,variants);
   }
   return {scope,name,href:'../'+url,meta:[label,artist,date].filter(Boolean).join(' · '),status:scope==='song'?detail:'',artistKey:artistKey(artist),variants};
  }
  const prepared=[];
  if(isCompact(items)){
   const {strings,aliases,bases,rows}=checked(items), a=aliases.map(v=>v.map(i=>strings[i]));
   for(const [scope,name,artist,base,track,alt,detail,date] of rows){
    const r=row(scope===1?'song':'album',strings[name],strings[artist],bases[base]+(track?'&track='+track:''),a[alt],strings[detail],strings[date]);
    if(r)prepared.push(r);
   }
  }else for(const x of items){if(Array.isArray(x)){const r=row(...x);if(r)prepared.push(r);}}
  if(isCompact(items)&&prepared.length!==items.count)throw Error('Incomplete compact work index');
  return prepared;
 }
 function search(rows,raw,scope,rank=true){
  const q=key(raw), folded=(window.TracklineHanFold??(x=>x))(q), line=' '+phrase(raw)+' ', hits=[], matchMemo=[];
  for(const r of rows){
   if(scope&&r.scope!==scope)continue;
   if(!q){if(scope)hits.push(r);continue;}
   const variantIndex=r.variants.searchIndex;
   let matched=variantIndex===undefined?undefined:matchMemo[variantIndex];
   if(!matched){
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
   matched=[best,term];if(variantIndex!==undefined)matchMemo[variantIndex]=matched;
   }
   let [best,term]=matched;
   if(best){if(r.artistKey.length>=2&&q.includes(r.artistKey))best+=7;hits.push({...r,matchScore:best,matchReason:{term,label:r.scope==='song'?'歌名':'发行名称'}});}
  }
  return rank&&q?hits.sort((a,b)=>b.matchScore-a.matchScore):hits;
 }
 // Keep only one sorted work result set in memory. Paging reads a twelve-row
 // window of the stable merge; it never scans or clones all earlier pages.
 let cached=null;
 function page(rows,{term,scope,mode,page:requestedPage,people=[],categories=[]},sort){
  const cacheKey=JSON.stringify([term,scope,mode,categories]);
  if(!cached||cached.key!==cacheKey||cached.source!==rows){
   const category=new Map(categories);
   // Final comparator already ranks score, then directory name. Skipping the
   // separate score-sort preserves stable ties and avoids sorting twice.
   const hits=search(rows,term,scope,false).map(r=>{
    const categoryValue=category.get(r.artistKey)||[1,0];
    const nameKey=r.variants.directoryNameKey??(r.variants.directoryNameKey=sort.nameKey(r));
    return {...r,directoryCategory:categoryValue,directoryNameKey:nameKey};
   });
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
 return {prepare,search,page,expand,load,isCompact};
})();
