'use strict';
(()=>{
const api=window.TracklinePreferences;if(!api||typeof document==='undefined')return;
const id=/^\/trackline\/artists\/((?:artist|member)-[a-z0-9-]+)\.html$/.exec(location.pathname)?.[1];
if(!id||!api.people[id])return;
const first=document.querySelector('main section'),heading=first?.querySelector('h1,h2');if(!heading)return;
let host=first.querySelector('#profile-actions');
if(!host){host=document.createElement('div');host.id='profile-actions';host.className='line';heading.after(host)}
let note=first.querySelector('#pref-result');
if(!note){note=document.createElement('p');note.id='pref-result';note.className='muted';note.setAttribute('role','status');host.after(note)}
host.dataset.artist=id;
function draw(){const p=api.read(),state=api.effective(p,id),direct=api.explicit(p,id);host.replaceChildren();
 for(const [kind,label,selected] of [['follow','关注','取消关注'],['hide','不感兴趣','取消不感兴趣']]){
  const on=state.kind===kind,b=document.createElement('button');b.type='button';b.textContent=on?selected:label;b.setAttribute('aria-pressed',String(on));b.onclick=()=>{const q=api.read(),current=api.effective(q,id);api.set(q,id,current.kind===kind?'neutral':kind);api.save(q);draw()};host.append(b)
 }
 if(direct){const b=document.createElement('button');b.type='button';b.textContent=api.parents[id]?.length?'恢复团体默认':'清除个人偏好';b.onclick=()=>{const q=api.read();api.set(q,id,'inherit');api.save(q);draw()};host.append(b)}
 note.textContent=state.explicit?(state.kind==='neutral'?'个人设置：不继承关注或不感兴趣。':'个人已设置：'+(state.kind==='follow'?'关注':'不感兴趣')+'。'):state.source?'继承 '+api.label(state.source)+'：'+(state.kind==='follow'?'已关注':'不感兴趣')+'。':'未设偏好；团体设置将默认传递给成员及分队。';
}
draw();
})();
