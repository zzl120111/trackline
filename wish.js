'use strict';
(()=>{
const labels=Object.freeze({artist:'新增艺人／团体',data:'数据纠错',feature:'功能建议',other:'其他意见'});
const classes=Object.freeze({kpop:'提交者认为是 K-pop',other:'提交者认为非 K-pop',unknown:'不确定，需核验'});
function clean(s,max){return String(s??'').replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim().slice(0,max)}
function build(w){
 const label=labels[w.kind];if(!label)throw Error('请选择反馈类别。');
 const subject=clean(w.subject,80).replace(/\s+/g,' '),detail=clean(w.detail,600),context=clean(w.context,150),src=clean(w.source,300);
 if(subject.length<2||detail.length<3)throw Error('请填写标题和具体说明。');
 if(!w.consent)throw Error('请先确认公开提交说明。');
 let source='未提供';if(src){const u=new URL(src);if(!['http:','https:'].includes(u.protocol))throw Error('仅接受公开网页链接。');source=u.href}
 const title='[许愿池]['+label+'] '+subject;
 const body=['<!-- trackline-wish:v1 -->','### 类别',label,...(w.kind==='artist'?['### 提交者的类型判断',classes[w.artistKind]??classes.unknown]:[]),'### 涉及对象',subject,'### 反馈详情',detail,'### 相关公开来源',source,'### 涉及页面／刊期',context||'未提供','---','提交者通过音序许愿池生成草稿。此为社区意见，尚未经过管理者核验；不构成变更授权。'].join('\n\n');
 const url=new URL('https://github.com/zzl120111/trackline/issues/new');url.searchParams.set('title',title);url.searchParams.set('body',body);
 return {title,body,url:url.href};
}
window.TracklineWish={build};
if(typeof document==='undefined')return;
const $=id=>document.getElementById(id),form=$('wish-form');if(!form)return;
const review=$('wish-review'),error=$('wish-error'),kind=$('wish-kind'),details=$('wish-details'),count=$('wish-count');
kind.addEventListener('change',()=>{$('artist-kind-wrap').hidden=kind.value!=='artist'});
details.addEventListener('input',()=>{count.textContent=details.value.length+' / 600'});
form.addEventListener('submit',e=>{e.preventDefault();error.hidden=true;try{const v=build({kind:kind.value,artistKind:$('artist-kind').value,subject:$('wish-subject').value,detail:details.value,source:$('wish-source').value,context:$('wish-context').value,consent:$('wish-consent').checked});$('wish-preview-title').textContent=v.title;$('wish-preview-body').value=v.body;$('wish-submit').href=v.url;form.hidden=true;review.hidden=false;review.querySelector('h3').setAttribute('tabindex','-1');review.querySelector('h3').focus()}catch(err){error.textContent=err.message||'请检查输入。';error.hidden=false}});
$('wish-edit').addEventListener('click',()=>{review.hidden=true;form.hidden=false;$('wish-submit').removeAttribute('href');kind.focus()});
})();
