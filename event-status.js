'use strict';
window.TracklineEventStatus=(()=>{
 const day=x=>/^\d{4}-\d{2}-\d{2}$/.test(x??'')?Date.parse(x+'T00:00:00Z')/86400000:NaN;
 function info(date,today){
  const n=day(date)-day(today);
  if(n===0)return {level:'today',label:'今天'};
  if(n>0)return {level:'next',label:n+' 天后'};
  if(n<0)return {level:'past',label:n===-1?'昨天':'已过去'};
  return {level:'',label:''};
 }
 const types={schedule:'公开日程',release:'发行',birthday:'生日',debut:'出道纪念',personal:'我的日程',news:'新闻'};
 const keys=Object.keys(types);
 const kind=value=>keys.find(k=>k===value||types[k]===value);
 const priority={birthday:0,debut:1,release:2,schedule:3,personal:4,news:5};
 const order=(a,b)=>(priority[kind(a.kind)]??9)-(priority[kind(b.kind)]??9)||String(a.time??'').localeCompare(String(b.time??''));
 const badge=(value,esc)=>{const k=kind(value);return k?'<span class="event-kind kind-'+k+'">'+esc(types[k])+'</span>':esc(value)};
 const badgeDate=(date,today,esc)=>{const v=info(date,today);return v.level?'<span class="event-when">'+esc(v.label)+'</span>':''};
 const groups=(items,today)=>[
  ['today','今天',items.filter(x=>x.date===today).sort(order)],
  ['next','即将到来',items.filter(x=>x.date>today).sort((a,b)=>a.date.localeCompare(b.date)||order(a,b))],
  ['past','已过去',items.filter(x=>x.date<today).sort((a,b)=>b.date.localeCompare(a.date)||order(a,b))]
 ];
 return {info,badge,badgeDate,groups,kind,order};
})();
