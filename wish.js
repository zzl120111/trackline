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
window.TracklineWish={build};
if(typeof document==='undefined')return;
const $=id=>document.getElementById(id),form=$('wish-form');if(!form)return;
const error=$('wish-error'),kind=$('wish-kind'),details=$('wish-details'),count=$('wish-count'),send=$('wish-send'),receiptBox=$('wish-receipt'),receiptCode=$('wish-receipt-code'),statusForm=$('wish-status-form'),statusId=$('wish-status-id'),statusResult=$('wish-status-result'),query=$('wish-query');
function save(id){try{localStorage.setItem('trackline-wish-receipt-v2',id)}catch{}}
try{const id=localStorage.getItem('trackline-wish-receipt-v2');if(idRe.test(id||''))statusId.value=id}catch{}
details.addEventListener('input',()=>{count.textContent=details.value.length+' / 600'});
async function get(path,options={}) {
 const response=await fetch(endpoint+path,{...options,credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(12000)});
 let result;try{result=await response.json()}catch{throw Error('暂时无法联系收件服务，请稍后重试。')}
 if(!response.ok||!result.ok){if(response.status===429)throw Error('提交过于频繁或内容已提交，请不要重复上报。');if(response.status===404)throw Error('未查到该编号，或状态保存期限已过。');if(response.status===400)throw Error('请检查提交内容或编号。');throw Error('收件服务暂时不可用，请稍后重试。')}
 return result;
}
form.addEventListener('submit',async e=>{e.preventDefault();error.hidden=true;if(send.disabled)return;try{
 const data=build({kind:kind.value,subject:$('wish-subject').value,detail:details.value,source:$('wish-source').value,context:$('wish-context').value,consent:$('wish-consent').checked,trap:$('wish-trap').value});
 send.disabled=true;send.textContent='提交中…';
 const r=await get('/reports',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
 if(!idRe.test(r.receipt||''))throw Error('未收到有效编号，请稍后查询或重试。');
 receiptCode.textContent=r.receipt;statusId.value=r.receipt;save(r.receipt);statusResult.textContent='已收到';form.reset();count.textContent='0 / 600';form.hidden=true;receiptBox.hidden=false;
 }catch(err){error.textContent=err.message||'提交失败，请稍后重试。';error.hidden=false;}finally{send.disabled=false;send.textContent='直接上报'}});
$('wish-again').addEventListener('click',()=>{receiptBox.hidden=true;form.hidden=false;kind.focus()});
$('wish-copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(receiptCode.textContent);$('wish-copy-note').textContent='编号已复制。'}catch{$('wish-copy-note').textContent='无法自动复制，请长按编号复制。'}});
statusForm.addEventListener('submit',async e=>{e.preventDefault();if(query.disabled)return;const id=statusId.value.trim();if(!idRe.test(id)){statusResult.textContent='请输入有效的36位收件编号。';return}query.disabled=true;statusResult.textContent='查询中…';try{const r=await get('/status?receipt='+encodeURIComponent(id));statusResult.textContent=labels[r.state]||'状态待核查';save(id)}catch(err){statusResult.textContent=err.message||'查询失败，请稍后重试。'}finally{query.disabled=false}});
})();
