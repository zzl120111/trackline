'use strict';
(()=>{
const endpoint='https://trackline-wish.zzl2006120111.workers.dev/v1';
const kinds=new Set(['artist','data','feature','other']);
const labels={received:'已收到',reviewing:'核查中',processed:'已处理',declined:'暂不采纳'};
const idRe=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function clean(s,max){return String(s??'').replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim().slice(0,max)}
function build(w){
 if(!kinds.has(w.kind))throw Error('请选择反馈类别。');
 const subject=clean(w.subject,80).replace(/\s+/g,' '),detail=clean(w.detail,600),context=clean(w.context,150),src=clean(w.source,300);
 if(subject.length<2||detail.length<3)throw Error('请填写标题和具体说明。');
 if(!w.consent)throw Error('请确认匿名提交说明。');
 let source='';if(src){const u=new URL(src);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error('仅接受公开网页链接。');source=u.href}
 return {kind:w.kind,subject,detail,context,source,trap:clean(w.trap,100)};
}
const NETWORK_MESSAGE='暂时无法连接收件服务（中国大陆部分网络可能不可用），提交结果尚未确认。请不要连续提交，已填写的内容保留在下方。';
function failure(message,kind){const e=Error(message);e.kind=kind;return e}
window.TracklineWish={build};
if(typeof document==='undefined')return;
const $=id=>document.getElementById(id),form=$('wish-form');if(!form)return;
const error=$('wish-error'),kind=$('wish-kind'),details=$('wish-details'),count=$('wish-count'),send=$('wish-send'),receiptBox=$('wish-receipt'),receiptCode=$('wish-receipt-code'),statusForm=$('wish-status-form'),statusId=$('wish-status-id'),statusResult=$('wish-status-result'),query=$('wish-query');
function save(id){try{localStorage.setItem('trackline-wish-receipt-v2',id)}catch{}}
try{const id=localStorage.getItem('trackline-wish-receipt-v2');if(idRe.test(id||''))statusId.value=id}catch{}
details.addEventListener('input',()=>{count.textContent=details.value.length+' / 600'});
const networkActions=$('wish-network-actions'),cooldown=$('wish-cooldown'),draftNote=$('wish-draft-note');
function stored(key){try{return Number(sessionStorage.getItem(key))||0}catch{return 0}}
function remember(key,until){try{sessionStorage.setItem(key,String(until))}catch{}}
function control(btn,key,seconds,normal,desc){
 let until=stored(key),timer=null;
 function tick(){const left=Math.max(0,Math.ceil((until-Date.now())/1000));btn.disabled=left>0;btn.textContent=left>0?normal+'（'+left+'秒）':normal;if(desc)desc.textContent=left>0?'请先暂停，'+left+' 秒后才可手动尝试。':'如服务仍不可用，请暂时关闭提交页面前先复制内容。';if(!left){clearInterval(timer);timer=null;remember(key,0)}}
 function lock(){until=Date.now()+seconds*1000;remember(key,until);if(timer)clearInterval(timer);tick();timer=setInterval(tick,1000)}
 if(until>Date.now()){if(desc)networkActions.hidden=false;tick();timer=setInterval(tick,1000)}
 return {lock,active:()=>until>Date.now()};
}
const submissionLock=control(send,'trackline-wish-submit-pause',60,'直接上报',cooldown);
const queryLock=control(query,'trackline-wish-query-pause',30,'查询进度');
function fields(){return {kind:kind.value,subject:$('wish-subject').value,detail:details.value,source:$('wish-source').value,context:$('wish-context').value,consent:$('wish-consent').checked,trap:$('wish-trap').value}}
$('wish-copy-draft').addEventListener('click',async()=>{const x=fields();const text=['类别：'+kind.options[kind.selectedIndex]?.text,'标题：'+x.subject,'详细说明：'+x.detail,'公开网址：'+x.source,'页面／刊期：'+x.context].join('\n');try{await navigator.clipboard.writeText(text);draftNote.textContent='已复制填写内容；并未提交。'}catch{draftNote.textContent='无法自动复制，请长按输入框中的文字复制。'}});
async function get(path,options={}) {
 if(navigator.onLine===false)throw failure(NETWORK_MESSAGE,'network');
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 let response;
 try{response=await fetch(endpoint+path,{...options,credentials:'omit',cache:'no-store',signal:controller.signal})}catch{throw failure(NETWORK_MESSAGE,'network')}finally{clearTimeout(timer)}
 let result;try{result=await response.json()}catch{throw failure(NETWORK_MESSAGE,'network')}
 if(!response.ok||!result.ok){
  if(response.status===429)throw failure('提交过于频繁或内容已经提交，请不要重复上报。','limited');
  if(response.status===404)throw Error('未查到该编号，或状态保存期限已过。');
  if(response.status===400||response.status===413||response.status===415)throw Error('请检查提交内容或编号。');
  throw failure(NETWORK_MESSAGE,'network');
 }
 return result;
}
form.addEventListener('submit',async e=>{e.preventDefault();error.hidden=true;if(send.disabled||submissionLock.active())return;draftNote.textContent='';try{
 const data=build(fields());
 send.disabled=true;send.textContent='提交中…';
 const r=await get('/reports',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
 if(!idRe.test(r.receipt||''))throw failure(NETWORK_MESSAGE,'network');
 receiptCode.textContent=r.receipt;statusId.value=r.receipt;save(r.receipt);statusResult.textContent='已收到';form.reset();count.textContent='0 / 600';form.hidden=true;receiptBox.hidden=false;networkActions.hidden=true;
 }catch(err){error.textContent=err.message||'提交失败，请检查内容。';error.hidden=false;if(err.kind==='network'||err.kind==='limited'){networkActions.hidden=false;submissionLock.lock()}}finally{if(!submissionLock.active()){send.disabled=false;send.textContent='直接上报'}}});
$('wish-again').addEventListener('click',()=>{receiptBox.hidden=true;form.hidden=false;kind.focus()});
$('wish-copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(receiptCode.textContent);$('wish-copy-note').textContent='编号已复制。'}catch{$('wish-copy-note').textContent='无法自动复制，请长按编号复制。'}});
statusForm.addEventListener('submit',async e=>{e.preventDefault();if(query.disabled||queryLock.active())return;const id=statusId.value.trim();if(!idRe.test(id)){statusResult.textContent='请输入有效的36位收件编号。';return}query.disabled=true;statusResult.textContent='查询中…';try{const r=await get('/status?receipt='+encodeURIComponent(id));statusResult.textContent=labels[r.state]||'状态待核查';save(id)}catch(err){if(err.kind==='network'||err.kind==='limited'){statusResult.textContent='暂时无法连接收件服务（中国大陆部分网络可能不可用）。请保留编号，不要连续查询。';queryLock.lock()}else statusResult.textContent=err.message||'查询失败，请稍后再试。'}finally{if(!queryLock.active())query.disabled=false}});
})();
