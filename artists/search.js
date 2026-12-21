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
 const fandomField=/^(?:官方粉丝名|粉丝名|粉丝名中文释义|中文(?:区)?粉丝(?:名|称呼)|(?:日本|韩国|全球)官方粉丝会)$/u;
 const nickField=/^(?:花名|艺人花名|团体花名|中文(?:区)?(?:单字)?花名|别称)$/u;
 function related(meta,id){
  const r=(meta?.[id]?.fields??[]).flatMap(([k,value,source])=>{
   const label=fandomField.test(k)?(k==='粉丝名中文释义'?'粉丝名中文释义':'粉丝名'):nickField.test(k)?'花名':'';
   if(!label||typeof value!=='string'||!/^https:\/\//.test(source??''))return [];
   const alternatives=[];
   const outer=value.replace(/[（(]([^）)]+)[）)]/g,(_,inner)=>{
    // Korean/Latin spelling in parentheses can be a name, editorial notes aren't.
    if(/^[가-힣]{1,15}$|^[a-z][a-z0-9.'-]{1,24}$/iu.test(inner.trim()))alternatives.push(inner.trim());
    return '';
   });
   const parts=[...outer.split(/[、／/；;,，]/),...alternatives].map(v=>v.trim()).filter(Boolean);
   return parts.map(term=>({label,term,key:compact(term)}));
  });
  return r.filter(x=>x.key);
 }
 function prepare(artists,members,meta={}){
  const basic=artists.filter(x=>/^artist-[a-z0-9-]+$/.test(x.id)).map(x=>({...x,name:decode(x.name),scope:'artist',aliases:[...new Set([x.name,...(names[x.id]??[]),...(Array.isArray(x.aliases)?x.aliases:[]),...(x.find??'').split(/[\/／、]/).map(x=>x.trim())].filter(Boolean))]}));
  const personal=members.filter(([id])=>/^[a-z0-9-]+$/.test(id)).map(([id,name,native,group,aliases])=>({id:'member-'+id,name:decode(name),status:'成员档案',meta:group,group,scope:'member',aliases:[name,native,...aliases].filter(Boolean)}));
  return [...basic,...personal].map(row=>{
   const alias=[...row.aliases,...row.aliases.flatMap(s=>normal(s).match(/[가-힣]+/g)??[])];
   const variants=[...new Set(alias.map(compact).filter(Boolean))];
   const roman=[...new Set([compact(row.name),...token(row.name),...alias.map(compact)].filter(x=>/^[a-z][a-z0-9]{2,22}$/.test(x)))];
   const initials=[...new Set(alias.filter(s=>/^[가-힣]+$/u.test(normal(s))).map(initial).filter(Boolean))];
   const terms=token([row.name,...alias].join(' ')),group=compact(row.group??'');
   const keyWords=new Map();
   for(const term of [row.name,...alias,...alias.flatMap(s=>normal(s).match(/\p{Script=Han}{2,}/gu)??[])]){
    const key=compact(term);if(key&&!keyWords.has(key))keyWords.set(key,term);
   }
   const keys=[...keyWords.keys()].filter(k=>k.length>=2&&!/^\d+$/.test(k)).sort((a,b)=>b.length-a.length);
   return {...row,keys,keyWords,related:related(meta,row.id),main:compact(row.name),variants,roman,initials,terms,group};
  });
 }
 function search(rows,raw,{generation='',scope=''}={}){
  const q=compact(raw), bits=token(raw).map(compact).filter(Boolean), onlyJamo=/^[\u1100-\u1112]+$/u.test(q), qi=onlyJamo?initial(raw):'';
  const pool=rows.filter(x=>(!generation||x.meta.startsWith(generation+' ·'))&&(!scope||x.scope===scope));
  if(!q)return {matches:pool.filter(x=>scope==='member'||x.scope==='artist'),suggested:false};
  // Short Latin words such as MY must be an entire Latin token; do not find MY inside ARMY.
  const latin=new Set(normal(raw).match(/[a-z0-9]+/g)??[]);
  const contains=(key,singleHan=false)=>multiHan.test(key)?singleHan&&q.includes(key)
   :/^[a-z0-9]{1,3}$/.test(key)?latin.has(key):key.length>=2&&q.includes(key);
  const output=[];
  for(const r of pool){
   let score=0;
   const exactName=r.related?.find(x=>x.key===q);
   const named=exactName??r.related?.filter(x=>contains(x.key,true)).sort((a,b)=>b.key.length-a.key.length)[0];
   if(exactName)score=102;
   else if(q===r.main)score=100;
   else if(r.variants.includes(q))score=96;
   else if(onlyJamo){if(qi.length>1&&r.initials.includes(qi))score=93;else if(qi.length>1&&r.initials.some(v=>v.startsWith(qi)))score=77;}
   else if(!multiHan.test(q)){
    if(r.main.startsWith(q))score=88;
    else if(r.variants.some(v=>v.startsWith(q)))score=80;
    else if(bits.length>1&&bits.every(b=>r.variants.some(v=>v===b)||r.terms.some(t=>t.startsWith(b))||(r.group&&r.group===b))&&bits.some(b=>b!==r.group))score=78;
    else if(q.length>1&&(r.terms.some(t=>t.includes(q))||r.variants.some(v=>v.includes(q))))score=65;
   }
   const found=q.length>1?r.keys?.find(k=>contains(k)):null;
   if(q.length>1){
    if(found)score=Math.max(score,72+Math.min(found.length,14)+(r.group&&r.group!==found&&contains(r.group)?5:0));
    if(named&&!exactName)score=Math.max(score,multiHan.test(named.key)?53:76+Math.min(named.key.length,13));
   }
   if(score){
    const term=r.keyWords?.get(q)??(found?r.keyWords?.get(found):null)??String(raw).trim();
    const reason=named?{label:named.label,term:named.term}:{label:onlyJamo?'韩文初声':r.keyWords?.has(q)||found?'名称或别名':'名称片段',term};
    output.push([{...r,...(named?{namedMatch:named}:{}),matchReason:reason},score]);
   }
  }
  if(output.length)return {matches:output.sort((a,b)=>b[1]-a[1]).map(x=>x[0]),suggested:false};
  if(/^[a-z][a-z0-9]{3,22}$/.test(q)){
   const suggestions=pool.filter(r=>r.roman.some(v=>typo(q,v)===1)).slice(0,8);
   if(suggestions.length)return {matches:suggestions.map(r=>({...r,matchReason:{label:'近似拼写',term:r.name}})),suggested:true};
  }
  return {matches:[],suggested:false};
 }
 return {prepare,search};
})();
