'use strict';
(()=> {
 const norm=x=>String(x??'').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
 const resolve=name=>window.TracklineArtistRoute?.resolve(name);
 // Source-backed aliases scoped to one exact release; not used for unrelated homonyms.
 const goodDay='ebf6f7eddc1114f04bc5a';
 const aliases={'hwang kwang hee':'member-zea-kwanghee','yim siwan':'member-zea-siwan'};
 function parts(raw){
  raw=String(raw??'');if(!raw)return [];
  if(resolve(raw))return [{text:raw,name:raw.trim()}];
  let depth=0,start=0,result=[];
  const delim=/^(?:\s*[,，、;；]\s*|\s+(?:&|＆|×|\/|feat\.?|featuring|ft\.?)\s+)/i;
  function push(end){if(end>start){const s=raw.slice(start,end);result.push({text:s,name:s.trim()});}}
  for(let i=0;i<raw.length;i++){
   if('([（【'.includes(raw[i]))depth++;
   else if(')]）】'.includes(raw[i]))depth=Math.max(0,depth-1);
   if(depth===0){const m=raw.slice(i).match(delim);if(m&&i>start&&raw.slice(i+m[0].length).trim()){push(i);result.push({text:m[0]});i+=m[0].length-1;start=i+1;}}
  }
  push(raw.length);return result;
 }
 function chosen(raw,contributor){return !contributor?raw:parts(raw).find(p=>p.name===contributor)?.name??null;}
 function render(raw,fallback,esc,context={}){
  return parts(raw).map(p=>{
   if(!p.name)return esc(p.text);
   const verified=(context.contributors??[]).find(v=>norm(v.name)===norm(p.name)&&v.source&&v.identitySource);
   const profile=verified?.id||(context.releaseId===goodDay?aliases[norm(p.name)]:null)||resolve(p.name)?.id;
   const target=/^(artist|member)-[a-z0-9-]+$/.test(profile??'')?'artists/'+profile+'.html':fallback+(fallback.includes('?')?'&':'?')+'contributor='+encodeURIComponent(p.name);
   return '<a href="'+esc(target)+'">'+esc(p.text)+'</a>';
  }).join('');
 }
 window.TracklineCreditParts={parts,chosen,render};
})();
