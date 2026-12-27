'use strict';
window.TracklineReleaseTypes=Object.freeze({'ep':'EP','album':'专辑','single-album':'单曲专辑','single':'单曲','ost':'OST','compilation':'精选辑／合辑','live':'现场录音','repackage':'再版专辑','remix':'混音发行','mixtape':'Mixtape／混音带','special':'特别发行','video-only':'音乐视频（非商业音频发行）','unknown':'类型待核'});
// Release-specific role facts. Source and explicit editorial classification are required;
// track number, title similarity and edition type never imply a promotional role.
(()=>{
 const labels=Object.freeze({'title':'主打曲','co-title':'共同主打曲','b-side':'收录曲','pre-release':'先行曲','promotional':'宣传曲','intro':'序曲','outro':'尾曲','interlude':'间奏曲','instrumental':'伴奏／纯音乐','remix':'混音曲','bonus':'附赠曲','special':'特别曲目','unknown':'定位待核'});
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
 const validSource=s=>{try{return typeof s==='string'&&new URL(s).protocol==='https:'}catch{return false}};
 function normalize(track){
  const role=track?.trackRole;
  if(!role||typeof role!=='object'||!own(labels,role.code)||role.code==='unknown'||!validSource(role.source))return {codes:['unknown'],source:null,additionalSource:null,note:''};
  const codes=[...new Set([role.code,...(Array.isArray(role.additionalCodes)?role.additionalCodes:[]).filter(c=>own(labels,c)&&c!=='unknown')])];
  return {codes,source:role.source,additionalSource:validSource(role.additionalSource)&&role.additionalSource!==role.source?role.additionalSource:null,note:typeof role.note==='string'?role.note:''};
 }
 function render(track,detail=false){
  const r=normalize(track),known=!!r.source;
  const badges=r.codes.map(code=>'<span class="badge track-role" data-track-role="'+esc(code)+'" title="'+(known?'已记录定位出处':'本发行中定位尚待核实')+'">'+esc(labels[code])+'</span>').join(' ');
  if(!detail)return ' '+badges;
  return '<p class="track-role-detail"><strong>发行内定位：</strong>'+badges+(known?' · <a href="'+esc(r.source)+'" target="_blank" rel="noopener noreferrer">定位出处</a>':' · 尚无已核实的定位来源，不按曲序推断')+(r.additionalSource?' · <a href="'+esc(r.additionalSource)+'" target="_blank" rel="noopener noreferrer">补充定位出处</a>':'')+(r.note?' · '+esc(r.note):'')+'</p>';
 }
 window.TracklineTrackRoles=Object.freeze({labels,normalize,render});
})();
