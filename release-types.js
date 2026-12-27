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
  // An unverified role stays unknown in data but is not a public badge.
  if(!known)return '';
  const badges=r.codes.map(code=>'<span class="badge track-role" data-track-role="'+esc(code)+'" title="'+(known?'已记录定位出处':'本发行中定位尚待核实')+'">'+esc(labels[code])+'</span>').join(' ');
  if(!detail)return ' '+badges;
  return '<p class="track-role-detail"><strong>发行内定位：</strong>'+badges+(known?' · <a href="'+esc(r.source)+'" target="_blank" rel="noopener noreferrer">定位出处</a>':' · 尚无已核实的定位来源，不按曲序推断')+(r.additionalSource?' · <a href="'+esc(r.additionalSource)+'" target="_blank" rel="noopener noreferrer">补充定位出处</a>':'')+(r.note?' · '+esc(r.note):'')+'</p>';
 }
 window.TracklineTrackRoles=Object.freeze({labels,normalize,render});
})();

// Recording-specific language/version evidence. A source is mandatory. Language
// tags describe the verified recording; neither artist origin nor title guesses
// supply a language, and an instrumental is not assigned its vocal counterpart.
(()=>{
 const labels=Object.freeze({ko:'韩语',en:'英语',ja:'日语',zh:'中文',cmn:'普通话',yue:'粤语',es:'西班牙语',fr:'法语',th:'泰语',vi:'越南语',id:'印度尼西亚语',ms:'马来语',pt:'葡萄牙语',de:'德语',it:'意大利语',ru:'俄语',hi:'印地语',fil:'菲律宾语',tl:'他加禄语',ar:'阿拉伯语',nl:'荷兰语',sv:'瑞典语',tr:'土耳其语',uk:'乌克兰语',ta:'泰米尔语',te:'泰卢固语',km:'高棉语',la:'拉丁语'});
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
 const source=s=>{try{const u=new URL(s);return typeof s==='string'&&u.protocol==='https:'&&!u.username&&!u.password}catch{return false}};
 function normalize(track){
  const l=track?.trackLanguage;
  if(!l||typeof l!=='object'||!source(l.source))return null;
  const codes=Array.isArray(l.codes)?[...new Set(l.codes)]:[];
  if(l.kind==='instrumental'&&codes.length===0)return {kind:'instrumental',codes:[],source:l.source,note:typeof l.note==='string'?l.note:''};
  if(l.kind!=='vocal'||!codes.length||codes.some(c=>typeof c!=='string'||!own(labels,c)))return null;
  return {kind:'vocal',codes,source:l.source,note:typeof l.note==='string'?l.note:''};
 }
 function render(track,detail=false){
  const l=normalize(track);if(!l)return '';
  const label=l.kind==='instrumental'?'伴奏／纯音乐':l.codes.map(c=>labels[c]).join(' / ');
  const badge='<span class="badge track-language" data-track-language="'+esc(l.kind==='instrumental'?'instrumental':l.codes.join(','))+'" title="有来源的具体录音语言或版本">'+esc(label)+'</span>';
  if(!detail)return ' '+badge;
  return '<p class="track-language-detail"><strong>语言详情：</strong>'+badge+' · <a href="'+esc(l.source)+'" target="_blank" rel="noopener noreferrer">语言出处</a>'+(l.note?' · '+esc(l.note):'')+'</p>';
 }
 window.TracklineTrackLanguages=Object.freeze({labels,normalize,render});
})();
