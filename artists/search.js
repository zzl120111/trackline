'use strict';
window.TracklineArtistSearch=(()=>{
 const decode=v=>String(v??'').replace(/&(?:amp|apos|quot|#39|#x27|#34);/gi,s=>({'&amp;':'&','&apos;':"'",'&quot;':'"','&#39;':"'",'&#x27;':"'",'&#34;':'"'}[s.toLowerCase()]));
 const normal=v=>decode(v).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().normalize('NFC').trim();
 const compact=v=>normal(v).replace(/[^\p{L}\p{N}]/gu,'');
 const lead=[...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
 const initial=s=>[...compact(s)].map(c=>{const a=c.charCodeAt(0);return a>=0xAC00&&a<=0xD7A3?lead[Math.floor((a-0xAC00)/588)]:a>=0x1100&&a<=0x1112?lead[a-0x1100]:''}).join('');
 const token=s=>normal(s).match(/[\p{L}\p{N}]+/gu)??[];
 const typo=(a,b)=>{
  if(a===b)return 0;if(a.length===b.length){const bad=[];for(let i=0;i<a.length;i++)if(a[i]!==b[i])bad.push(i);return bad.length===1||(bad.length===2&&bad[1]===bad[0]+1&&a[bad[0]]===b[bad[1]]&&a[bad[1]]===b[bad[0]])?1:2;}
  if(Math.abs(a.length-b.length)!==1)return 2;
  if(a.length>b.length)[a,b]=[b,a];
  for(let i=0;i<b.length;i++)if(b.slice(0,i)+b.slice(i+1)===a)return 1;
  return 2;
 };
 const names={
 'artist-bts':['防彈少年團','Bangtan Sonyeondan','Bangtan Boys'],
 'artist-blackpink':['블랙핑크'],
 'artist-girls-generation':['少女時代','So Nyeo Shi Dae'],
 'artist-day6':['デイシックス'],
 'artist-nmixx':['엔믹스']
 };
 const multiHan=/^\p{Script=Han}$/u;
 const fandomField=/^(?:历史官方粉丝名|官方粉丝名|粉丝名|粉丝称呼|粉丝名中文释义|中文(?:区)?粉丝(?:名|称呼)|(?:日本|韩国|全球)官方粉丝会)$/u;
 const additionalNameField=/^(?:中文媒体采访用名|中文媒体资料用名|中文音乐平台用名|中文资料用名（百科／访谈转述）|中文音译别名（百科／访谈转述，非正式汉字姓名）|官方演出合作方中文资料用名|官方中文艺名|官方中文用名（官号原文转载）|YG官方中文资料用名|中文地区资料异写|中文资料称呼|历史中文媒体称呼|历史中文译称／别称|中文区简称|官方地区中文名变体|官方粉丝名称中文常用译法|日文／中文资料用名|中文资料用名|历史中文区粉丝昵称|中文区粉丝名昵称|中文姓名（韩联社中文报道）|官方自用昵称|历史粉丝名|韩文历史爱称|历史官方宣传代号|历史发行商宣传代号（原文拼法）)$/u;
 const nickField=/^(?:花名|艺人花名|团体花名|中文(?:区)?(?:单字)?花名|别称)$/u;
 function related(meta,id){
  const r=(meta?.[id]?.fields??[]).flatMap(([k,value,source])=>{
   const label=k==='历史粉丝名'?'历史粉丝名':k==='官方自用昵称'||k==='韩文历史爱称'?'昵称':k==='历史中文区粉丝昵称'?'花名':k==='中文区粉丝名昵称'?'粉丝名昵称':fandomField.test(k)?(k==='粉丝名中文释义'||k==='历史官方粉丝名'?k:'粉丝名'):nickField.test(k)?'花名':/^(?:官方中文名|中文名|其他写法|艺名|原名|本名)$/.test(k)?k:additionalNameField.test(k)?k:'';
   if(!label||typeof value!=='string'||!/^https:\/\//.test(source??''))return [];
   const alternatives=[];
   // The following two source fields contain explicit variants in prose.
   // Do not index editorial descriptions or fandom sentences as a name.
   if(k==='官方粉丝名称中文常用译法'){
    const names=value.match(/中文称([\p{Script=Han}、]{2,32})(?:；|;|。|$)/u)?.[1];
    return (names??'').split('、').filter(Boolean).map(term=>({label:'粉丝名中文常用译法',term,key:compact(term)}));
   }
   if(k==='官方地区中文名变体'){
    const alternative=value.match(/仍使用([\p{Script=Han}]{2,8})[，,]/u)?.[1];
    if(alternative)alternatives.push(alternative);
   }
   const outer=value.replace(/[（(]([^）)]+)[）)]/g,(_,inner)=>{
    // Korean/Latin spelling in parentheses can be a name, editorial notes aren't.
    const text=inner.trim();
    if(k==='历史粉丝名'){const first=text.split(/[；;]/u)[0].trim();if(/^[가-힣 ]{1,15}$|^[a-z][a-z0-9 .'-]{1,24}$/iu.test(first))alternatives.push(first);}
    if(/^[가-힣]{1,15}$|^[a-z][a-z0-9.'-]{1,24}$/iu.test(text))alternatives.push(text);
    else if(k==='官方中文名'||additionalNameField.test(k)){
     const explicit=text.match(/^(?:繁体[：:]|日文[：:]?|媒体另见)([\p{Script=Han}]{2,8})(?=$|[；;])/u)?.[1];
     if(explicit)alternatives.push(explicit);
     else if(additionalNameField.test(k)&&/^[\p{Script=Han}]{2,8}$/u.test(text)){const fold=window.TracklineHanFold??(x=>x);const first=value.split(/[（(]/)[0].trim();if(text!==first&&fold(compact(text))===fold(compact(first)))alternatives.push(text);}
    }
    return '';
   });
   const parts=[...outer.split(/[、／/；;,，]/),...alternatives].map(v=>additionalNameField.test(k)?v.trim().replace(/^(?:本名|艺名)[：:]?/u,'').replace(/[。！？.!?]+$/u,''):v.trim()).filter(Boolean);
   return parts.map(term=>({label,term,key:compact(term)}));
  });
  return r.filter(x=>x.key);
 }
 function baseRows(artists,members){
  const basic=artists.filter(x=>/^artist-[a-z0-9-]+$/.test(x.id)).map(x=>({...x,name:decode(x.name),scope:'artist',aliases:[...new Set([x.name,...(names[x.id]??[]),...(Array.isArray(x.aliases)?x.aliases:[]),...(x.find??'').split(/[\/／、]/).map(x=>x.trim())].filter(Boolean))]}));
  const personal=members.filter(([id])=>/^[a-z0-9-]+$/.test(id)).map(([id,name,native,group,aliases])=>({id:'member-'+id,name:decode(name),status:'成员档案',meta:group,group,scope:'member',aliases:[name,native,...aliases].filter(Boolean)}));
  return [...basic,...personal];
 }
 function browse(artists,members){return baseRows(artists,members).map(row=>({...row,group:compact(row.group??'')}));}
 function prepare(artists,members,meta={}){
  // Repeated stage names, aliases and member variants share normalization
  // work. The preparation cache is discarded before any user query.
  const normalized=new Map(),compacted=new Map(),pinyins=new Map(),folds=new Map();
  const memo=(map,fn,v)=>{if(!map.has(v))map.set(v,fn(v));return map.get(v);};
  const n=v=>memo(normalized,normal,v),c=v=>memo(compacted,x=>n(x).replace(/[^\p{L}\p{N}]/gu,''),v);
  const py=v=>memo(pinyins,x=>window.TracklinePinyin?.(x)??[],v),fold=v=>memo(folds,window.TracklineHanFold??(x=>x),v);
  return baseRows(artists,members).map(row=>{
   const explicit=[row.name,...(row.scope==='member'?row.aliases:row.aliases.filter(x=>!(x??'').includes(' '))),...(names[row.id]??[])];
   const alias=[...row.aliases,...row.aliases.flatMap(s=>n(s).match(/[가-힣]+|\p{Script=Han}+/gu)??[])];
   const focused=[...new Set([...explicit,...alias.flatMap(s=>n(s).match(/[가-힣]+|\p{Script=Han}+/gu)??[])])];
   const variants=[...new Set(alias.map(c).filter(Boolean))];
   const roman=[...new Set([c(row.name),...token(row.name),...alias.map(c)].filter(x=>/^[a-z][a-z0-9]{2,22}$/.test(x)))];
   const initials=[...new Set(alias.filter(s=>/^[가-힣]+$/u.test(n(s))).map(initial).filter(Boolean))];
   const terms=token([row.name,...alias].join(' ')),group=c(row.group??'');
   const keyWords=new Map();
   for(const term of [row.name,...alias,...alias.flatMap(s=>n(s).match(/\p{Script=Han}{2,}/gu)??[])]){
    const key=c(term);if(key&&!keyWords.has(key))keyWords.set(key,term);
   }
   const keys=[...keyWords.keys()].filter(k=>k.length>=2&&!/^\d+$/.test(k)).sort((a,b)=>b.length-a.length);
   const named=related(meta,row.id);
   const simple=[...new Map([...focused.map(term=>({term,key:c(term),label:'名称或别名'})),...named].filter(x=>x.key).map(x=>[x.key,x])).values()];
   const pinyin=simple.flatMap(x=>py(x.key).filter(v=>v.length>=2).map(v=>({term:x.term,key:v,label:'拼音'})));
   for(const x of simple)x.fold=fold(x.key);
   return {...row,keys,keyWords,simple,pinyin,related:named,main:c(row.name),variants,roman,initials,terms,group};
  });
 }
 function search(rows,raw,{generation='',scope=''}={}){
  const q=compact(raw), folded=(window.TracklineHanFold??(x=>x))(q), bits=token(raw).map(compact).filter(Boolean), onlyJamo=/^[\u1100-\u1112]+$/u.test(q), qi=onlyJamo?initial(raw):'';
  const generationNumber=generation&&window.TracklineDirectorySort?window.TracklineDirectorySort.genNumber(generation):null;
  const pool=rows.filter(x=>(!generation||(x.directoryCategory&&window.TracklineDirectorySort?x.directoryCategory[0]===0&&x.directoryCategory[1]===generationNumber:x.meta.startsWith(generation+' ·')))&&(!scope||(scope==='limited'?x.scope==='artist'&&x.groupType==='limited':x.scope===scope)));
  if(!q)return {matches:pool.filter(x=>scope==='member'||x.scope==='artist'),suggested:false};
  // Short Latin words such as MY must be an entire Latin token; do not find MY inside ARMY.
  const latin=new Set(normal(raw).match(/[a-z0-9]+/g)??[]);
  const contains=(key,singleHan=false)=>multiHan.test(key)?singleHan&&q.includes(key)
   :/^[a-z0-9]{1,3}$/.test(key)?latin.has(key):key.length>=2&&q.includes(key);
  const output=[];
  const cjk=/^[\p{Script=Han}\p{Script=Hangul}]+$/u;
  const phraseMemo=new Map();
  const queryHasCjk=/[\p{Script=Han}\p{Script=Hangul}]/u.test(q);
  const uncachedCommonPhrase=(key)=>{
   if(!cjk.test(key)||key.length<2)return '';
   for(let n=Math.min(key.length,q.length,Math.max(2,Math.floor(key.length/2)+1));n>=2;n--){
    for(let i=0;i<=key.length-n;i++){const k=key.slice(i,i+n);if(q.includes(k))return k;}
   }return '';
  };
  const commonPhrase=key=>{if(!queryHasCjk)return '';if(!phraseMemo.has(key))phraseMemo.set(key,uncachedCommonPhrase(key));return phraseMemo.get(key);};
  for(const r of pool){
   let score=0, reason=null, namedMatch=null;
   const promote=(value,label,term,named=null)=>{if(value>score){score=value;reason={label,term};namedMatch=named;}};
   const exactName=r.related?.find(x=>x.key===q);
   if(exactName)promote(121,exactName.label,exactName.term,exactName);
   if(q===r.main)promote(120,'艺人名称',r.name);
   if(r.variants.includes(q))promote(116,'名称或别名',r.keyWords.get(q)??String(raw).trim());
   if(onlyJamo){
    if(r.initials.includes(qi))promote(111,'韩文初声',qi);
    else if(r.initials.some(v=>v.startsWith(qi)))promote(91,'韩文初声',qi);
    else if(r.initials.some(v=>v.includes(qi)))promote(64,'韩文初声',qi);
   }else{
    for(const x of r.simple){
     const k=x.key, named=r.related.includes(x)?x:null;
     if(q===k)promote(named?121:116,x.label,x.term,named);
     else if(contains(k,true))promote(multiHan.test(k)?(named?90:50):95+Math.min(k.length,14),x.label,x.term,named);
     else if(k.startsWith(q))promote(q.length===1?55:86,x.label+'片段',q,named);
     else if(k.includes(q))promote(q.length===1?48:76,x.label+'片段',q,named);
     else if(x.fold&&x.fold!==k&&x.fold.includes(folded))promote(q.length===1?46:79,x.label+'繁简体片段',q,named);
     else if(x.fold&&folded!==q&&x.fold.includes(folded))promote(q.length===1?46:79,x.label+'繁简体片段',q,named);
     else if(q.length>=2){const part=commonPhrase(k);if(part)promote(52+Math.min(part.length,12),x.label+'片段',part,named);}
    }
    if(r.main.startsWith(q))promote(q.length===1?58:89,'艺人名称片段',String(raw).trim());
    if(q.length>=2){
     if(bits.length>1&&bits.every(b=>r.variants.some(v=>v===b)||r.terms.some(t=>t.startsWith(b))||(r.group&&r.group===b))&&bits.some(b=>b!==r.group))promote(93,'名称与团体',bits.filter(b=>b!==r.group).join(' '));
     const found=r.keys?.find(k=>contains(k));
     if(found)promote(94+Math.min(found.length,14)+(r.group&&r.group!==found&&contains(r.group)?16:0),'名称或别名',r.keyWords.get(found));
     if(r.variants.some(v=>v.includes(q))||r.terms.some(t=>t.includes(q)))promote(65,'名称片段',String(raw).trim());
     for(const x of r.pinyin??[]){if(q===x.key)promote(103,'名称拼音',x.term);else if(q.length>=2&&x.key.startsWith(q))promote(75,'拼音片段',x.term);}
    }
   }
   // Keep exact named-alias ranking. When an exact Chinese fan nickname contains
   // a separately sourced shorter nickname, show that real associated keyword as
   // well as the full exact match (e.g. 爻妹 → 爻 / 爻妹). Never infer a new alias.
   if(score&&exactName&&namedMatch===exactName&&exactName.label==='花名'&&q.length>1&&/^[\p{Script=Han}]+$/u.test(q)){
    const core=(r.related??[]).filter(x=>x.label==='花名'&&x.key.length<q.length&&q.startsWith(x.key)&&/^[\p{Script=Han}]+$/u.test(x.key)&&/^(?:妹|人|子|粉|团|崽|宝)+$/u.test(q.slice(x.key.length))).sort((a,b)=>b.key.length-a.key.length)[0];
    if(core)reason={...reason,term:core.term,exactTerm:exactName.term};
   }
   if(score)output.push([{...r,...(namedMatch?{namedMatch}:{}),matchReason:reason,matchScore:score},score]);
  }
  if(output.length&&output.some(x=>x[1]>=65))return {matches:output.sort((a,b)=>b[1]-a[1]).map(x=>x[0]),suggested:false};
  if(/^[a-z][a-z0-9]{3,22}$/.test(q)){
   const suggestions=pool.filter(r=>r.roman.some(v=>typo(q,v)===1)).slice(0,8);
   if(suggestions.length)return {matches:suggestions.map(r=>({...r,matchReason:{label:'近似拼写',term:r.name}})),suggested:true};
  }
  return {matches:output.sort((a,b)=>b[1]-a[1]).map(x=>x[0]),suggested:false};
 }
 return {prepare,browse,search};
})();
