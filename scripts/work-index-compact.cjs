'use strict';
// Build-only projection: dictionary-encode repeated fields and split a release
// URL into a shared exact base and optional &track= suffix. No record is merged.
function encode(items){
  const strings=[], stringIDs=new Map(), aliases=[], aliasIDs=new Map(), bases=[], baseIDs=new Map();
  const intern=(value,list,map)=>{if(!map.has(value)){map.set(value,list.length);list.push(value);}return map.get(value)};
  const s=x=>intern(x,strings,stringIDs);
  const rows=items.map(([scope,name,artist,url,alt,detail,date])=>{
    const a=(Array.isArray(alt)?alt:[]).map(s), k=JSON.stringify(a);
    if(!aliasIDs.has(k)){aliasIDs.set(k,aliases.length);aliases.push(a);}
    const i=url.indexOf('&track='), base=i<0?url:url.slice(0,i), track=i<0?'':url.slice(i+7);
    return [scope==='song'?1:0,s(name),s(artist),intern(base,bases,baseIDs),track,aliasIDs.get(k),s(detail),s(date)];
  });
  return {format:'trackline-work-index-1',count:items.length,strings,aliases,bases,rows};
}
module.exports={encode};
