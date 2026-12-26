'use strict';
// Directory browse ordering is separate from search scoring. Canonical name starts
// determine the section; a leading symbol is never stripped just to force A–Z.
window.TracklineDirectorySort=(()=>{
 const norm=x=>String(x??'').normalize('NFKD').replace(/\p{M}/gu,'').normalize('NFC').trim();
 const collator=new Intl.Collator('en',{sensitivity:'base',numeric:true});
 const han=/\p{Script=Han}/u, hangul=/\p{Script=Hangul}/u;
 const latin=/^[A-Za-z]/u;
 const syllables=['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','k','t','p','h'];
 const vowels=['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i'];
 const finals=['','k','k','ks','n','nj','nh','t','l','lk','lm','lb','ls','lt','lp','lh','m','p','ps','t','t','ng','t','t','k','t','p','h'];
 const korean=s=>[...s].map(c=>{const n=c.codePointAt(0)-0xAC00;return n>=0&&n<11172?syllables[Math.floor(n/588)]+vowels[Math.floor(n%588/28)]+finals[n%28]:c;}).join('');
 const pinyin=s=>[...s].map(c=>han.test(c)?(window.TracklinePinyin?.(c)?.find(x=>/^[a-z]+$/i.test(x))??c):c).join('');
 function nameKey(row){
  const n=norm(row.name),first=[...n][0]??'';
  if(/^\p{N}$/u.test(first))return [1,n];
  if(latin.test(n))return [0,n];
  if(han.test(first))return [0,pinyin(n)];
  if(hangul.test(first)){
   // Prefer an actual Latin-script alias. Do not infer an artist identity from a
   // search hit or romanize an English alias whose content is not a name.
   const alias=(row.aliases??[]).map(norm).find(v=>/^[A-Za-z][A-Za-z0-9 .’'_-]*$/.test(v));
   return [0,alias??korean(n)];
  }
  return [2,n];
 }
 const zhDigits={'零':0,'〇':0,'一':1,'二':2,'两':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9};
 function genNumber(text){
  const m=String(text??'').match(/(?:^|[ ·（(])第?([0-9]+|[零〇一二两三四五六七八九十百千]+)代/);
  if(!m)return null;
  if(/^\d+$/.test(m[1]))return Number(m[1])||null;
  let total=0,part=0;
  for(const c of m[1])if(c in zhDigits)part=zhDigits[c];else {const unit={十:10,百:100,千:1000}[c];total+=(part||1)*unit;part=0;}
  return total+part||null;
 }
 const groupKey=x=>norm(x).toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 const soloIDs=new Set(['artist-boa']) // BoA's existing profile explicitly records solo status.;
 function category(row){
  const m=String(row.meta??'');
  if(row.scope==='artist'&&(soloIDs.has(row.id)||/个人|独唱|solo/i.test(m)))return [2,0];
  const g=genNumber(m);
  return g==null?[1,0]:[0,g];
 }
 function attach(rows,meta){
  const map=new Map();
  for(const r of rows.filter(x=>x.scope==='artist')){
   // Prefer explicit category in a verified metadata field if the directory
   // label does not itself establish generation.
   let value=category(r);
   if(value[0]===1){
    const field=(meta?.[r.id]?.fields??[]).find(x=>/^(?:代际|团体代际|艺人类型|档案类型)$/.test(x[0])&&/^https:\/\//.test(x[2]??''));
    if(field)value=category({...r,meta:field[1]});
   }
   r.directoryCategory=value;const key=groupKey(r.name);if(!map.has(key))map.set(key,value);else map.set(key,null);
  }
  for(const r of rows.filter(x=>x.scope==='member'))r.directoryCategory=map.get(r.group)||map.get(groupKey(r.meta))||[1,0];
  return map;
 }
 function compare(a,b,mode='alpha'){
  if(mode==='generation'){
   const ac=a.directoryCategory??[1,0],bc=b.directoryCategory??[1,0];
   if(ac[0]!==bc[0])return ac[0]-bc[0];
   if(ac[1]!==bc[1])return ac[1]-bc[1];
  }
  const ak=a.directoryNameKey??(a.directoryNameKey=nameKey(a)),bk=b.directoryNameKey??(b.directoryNameKey=nameKey(b));
  return ak[0]-bk[0]||collator.compare(ak[1],bk[1]);
 }
 function ordered(rows,mode,hasQuery){
  // Array.sort is stable; equal keys retain their original order.
  return [...rows].sort((a,b)=>(hasQuery?((b.matchScore??0)-(a.matchScore??0)):0)||compare(a,b,mode));
 }
 return {nameKey,category,genNumber,attach,compare,ordered};
})();
