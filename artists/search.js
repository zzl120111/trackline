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
 'artist-aespa':['吒'],
 'artist-le-sserafim':['炽','熾'],
 'artist-ive':['芙'],
 'artist-newjeans':['鲸','鯨'],
 'artist-day6':['デイシックス'],
 'artist-nmixx':['엔믹스']
 };
 const multiHan=/^\p{Script=Han}$/u;
 function prepare(artists,members){
  const basic=artists.filter(x=>/^artist-[a-z0-9-]+$/.test(x.id)).map(x=>({...x,name:decode(x.name),scope:'artist',aliases:[...new Set([x.name,...(names[x.id]??[]),...(Array.isArray(x.aliases)?x.aliases:[]),...(x.find??'').split(/[\/／、]/).map(x=>x.trim())].filter(Boolean))]}));
  const personal=members.filter(([id])=>/^[a-z0-9-]+$/.test(id)).map(([id,name,native,group,aliases])=>({id:'member-'+id,name:decode(name),status:'成员档案',meta:group,group,scope:'member',aliases:[name,native,...aliases].filter(Boolean)}));
  return [...basic,...personal].map(row=>{
   const alias=[...row.aliases,...row.aliases.flatMap(s=>normal(s).match(/[가-힣]+/g)??[])];
   const variants=[...new Set(alias.map(compact).filter(Boolean))];
   const roman=[...new Set([compact(row.name),...token(row.name),...alias.map(compact)].filter(x=>/^[a-z][a-z0-9]{2,22}$/.test(x)))];
   const initials=[...new Set(alias.filter(s=>/^[가-힣]+$/u.test(normal(s))).map(initial).filter(Boolean))];
   const terms=token([row.name,...alias].join(' ')),group=compact(row.group??'');
   return {...row,main:compact(row.name),variants,roman,initials,terms,group};
  });
 }
 function search(rows,raw,{generation='',scope=''}={}){
  const q=compact(raw), bits=token(raw).map(compact).filter(Boolean), onlyJamo=/^[\u1100-\u1112]+$/u.test(q), qi=onlyJamo?initial(raw):'';
  const pool=rows.filter(x=>(!generation||x.meta.startsWith(generation+' ·'))&&(!scope||x.scope===scope));
  if(!q)return {matches:pool.filter(x=>scope==='member'||x.scope==='artist'),suggested:false};
  const output=[];
  for(const r of pool){
   let score=0;
   if(q===r.main)score=100;
   else if(r.variants.includes(q))score=96;
   else if(onlyJamo){if(qi.length>1&&r.initials.includes(qi))score=93;else if(qi.length>1&&r.initials.some(v=>v.startsWith(qi)))score=77;}
   else if(!multiHan.test(q)){
    if(r.main.startsWith(q))score=88;
    else if(r.variants.some(v=>v.startsWith(q)))score=80;
    else if(bits.length>1&&bits.every(b=>r.variants.some(v=>v===b)||r.terms.some(t=>t.startsWith(b))||(r.group&&r.group===b))&&bits.some(b=>b!==r.group))score=78;
    else if(q.length>1&&(r.terms.some(t=>t.includes(q))||r.variants.some(v=>v.includes(q))))score=65;
   }
   if(score)output.push([r,score]);
  }
  if(output.length)return {matches:output.sort((a,b)=>b[1]-a[1]).map(x=>x[0]),suggested:false};
  if(/^[a-z][a-z0-9]{3,22}$/.test(q)){
   const suggestions=pool.filter(r=>r.roman.some(v=>typo(q,v)===1)).slice(0,8);
   if(suggestions.length)return {matches:suggestions,suggested:true};
  }
  return {matches:[],suggested:false};
 }
 return {prepare,search};
})();
