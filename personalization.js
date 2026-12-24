'use strict';
(function(){
 const KEY='trackline-personalization-v1';
 const icons={
 tree:'<path fill="#227a53" stroke="#153e35" stroke-width="1.2" stroke-linejoin="round" d="M16 2 8 12h4L5 21h5l-5 6h22l-5-6h5l-7-9h4Z"/><path fill="#78533c" d="M14 27h4v4h-4Z"/><path fill="#ffd87e" d="m16 0 1 3 3 .2-2.5 2 1 3-2.5-1.8-2.5 1.8 1-3L12 3.2 15 3Z"/><circle cx="13" cy="15" r="1.5" fill="#ffbfce"/><circle cx="20" cy="23" r="1.4" fill="#fff5a5"/>',
 disc:'<circle cx="16" cy="16" r="14" fill="#19284c" stroke="#8ea0e9"/><circle cx="16" cy="16" r="10.5" fill="none" stroke="#8995c4"/><circle cx="16" cy="16" r="7.5" fill="none" stroke="#8995c4"/><circle cx="16" cy="16" r="5" fill="#f5a8d6"/><circle cx="16" cy="16" r="1.6" fill="#1f2849"/><path d="M5 13q3-6 9-7" fill="none" stroke="#fff" stroke-opacity=".7"/>',
 star:'<path d="m16 2 4.2 9 10 1.5-7.3 7 1.7 10-8.6-4.7-8.6 4.7 1.7-10-7.3-7 10-1.5Z" fill="#ffdf81" stroke="#a57731" stroke-width="1.4" stroke-linejoin="round"/><path d="M16 2 15 17 24 29" fill="none" stroke="#fff0ad" stroke-width="1.4"/>',
 heart:'<path d="M16 29C8 23 1 17 1 10 1 2 11 1 16 8c5-7 15-6 15 2 0 7-7 13-15 19Z" fill="#ee8baf" stroke="#a84c75" stroke-width="1.4"/><path d="M6 9q2-5 6-2" fill="none" stroke="#ffe1f1" stroke-width="2" stroke-linecap="round"/>',
 orbit:'<defs><radialGradient id="o" cx=".3" cy=".3"><stop stop-color="#fff1e0"/><stop offset=".55" stop-color="#a697ef"/><stop offset="1" stop-color="#544b9b"/></radialGradient></defs><ellipse cx="16" cy="16" rx="15" ry="5" transform="rotate(-25 16 16)" fill="none" stroke="#e6b971" stroke-width="2"/><circle cx="16" cy="16" r="9.5" fill="url(#o)" stroke="#7764bc"/><path d="M2.6 22.3C4 26.2 19 21 26.5 13.5c2.9-2.9 3.5-4.9 2-5.5" fill="none" stroke="#ffe5a1" stroke-width="2.1" stroke-linecap="round"/><circle cx="24" cy="5" r="1.6" fill="#fff0a7"/>'
 };
 const labels={native:'系统默认',tree:'圣诞树',disc:'黑胶唱片',star:'星光',heart:'爱心',orbit:'3D 星环',hidden:'隐藏电脑光标'};
 const valid=(x,mobile)=>typeof x==='string'&&Object.prototype.hasOwnProperty.call(labels,x)&&(!mobile||x!=='hidden');
 function normalize(x){return {desktop:valid(x?.desktop,false)?x.desktop:'native',mobile:valid(x?.mobile,true)?x.mobile:'native',motion:x?.motion!==false,trail:x?.trail===true,blur:x?.blur===true}}
 const svg=(name)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">'+(icons[name]||icons.star)+'</svg>';
 const cssCursor=(name)=>'url("data:image/svg+xml,'+encodeURIComponent(svg(name))+'") 16 16';
 if(typeof module!=='undefined'&&module.exports)module.exports={normalize,svg,cssCursor,labels};
 if(typeof document==='undefined'||!document.body||window.TracklinePersonalization)return;
 window.TracklinePersonalization=true;
 const read=()=>{try{return normalize(JSON.parse(localStorage.getItem(KEY)||'null'))}catch{return normalize(null)}};
 let state=read(),last=0,sparks=[];
 const box=document.createElement('aside');box.className='tl-personal';
 box.innerHTML='<button type="button" class="tl-personal-button" aria-haspopup="true" aria-expanded="false" aria-controls="tl-personal-panel"><span class="tl-personal-preview" aria-hidden="true">✦</span><span class="tl-personal-label">个性化</span></button><div class="tl-personal-panel" id="tl-personal-panel" role="group" aria-label="交互个性化" hidden><strong>音序 · 交互个性化</strong><label>电脑光标<select class="tl-personal-desktop"></select></label><label>手机触碰按键<select class="tl-personal-mobile"></select></label><label class="tl-personal-motion"><input class="tl-motion-toggle" type="checkbox"> 交互动效</label><label class="tl-personal-motion"><input class="tl-trail-toggle" type="checkbox"> 电脑光标拖尾</label><label class="tl-personal-motion"><input class="tl-blur-toggle" type="checkbox"> 电脑动感模糊</label><button type="button" class="tl-personal-reset">恢复系统默认</button><small>仅本站生效；按 Esc 可恢复隐藏的光标。手机触碰效果不阻止正常点击。</small></div>';
 document.body.append(box);
 const toggle=box.querySelector('.tl-personal-button'),panel=box.querySelector('.tl-personal-panel'),desktop=box.querySelector('.tl-personal-desktop'),mobile=box.querySelector('.tl-personal-mobile'),motion=box.querySelector('.tl-motion-toggle'),trail=box.querySelector('.tl-trail-toggle'),blur=box.querySelector('.tl-blur-toggle'),preview=box.querySelector('.tl-personal-preview');
 for(const [value,label] of Object.entries(labels)){const opt=document.createElement('option');opt.value=value;opt.textContent=label;desktop.append(opt);if(value!=='hidden')mobile.append(opt.cloneNode(true));}
 const coarse=matchMedia('(any-pointer: coarse) and (hover: none)'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function clear(){for(const node of sparks)node.remove();sparks=[];}
 function apply(save=true){
  document.documentElement.dataset.tlCursor=state.desktop;
  document.documentElement.style.setProperty('--tl-cursor',icons[state.desktop]?cssCursor(state.desktop):'auto');
  desktop.value=state.desktop;mobile.value=state.mobile;motion.checked=state.motion;trail.checked=state.trail;blur.checked=state.blur;
  const kind=coarse.matches?state.mobile:state.desktop;
  preview.innerHTML=icons[kind]?svg(kind):'✦';
  box.querySelector('.tl-personal-label').textContent=state.desktop==='hidden'&&!coarse.matches?'恢复光标':'个性化';
  if(!state.motion||reduced.matches)clear();
  if(save){try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}}
 }
 function show(open){panel.hidden=!open;toggle.setAttribute('aria-expanded',String(open));if(open)(coarse.matches?mobile:desktop).focus();}
 toggle.addEventListener('click',()=>{if(state.desktop==='hidden'&&!coarse.matches){state.desktop='native';apply();return;}show(panel.hidden);});
 desktop.addEventListener('change',()=>{state.desktop=desktop.value;apply();});
 mobile.addEventListener('change',()=>{state.mobile=mobile.value;apply();});
 motion.addEventListener('change',()=>{state.motion=motion.checked;apply();});
 trail.addEventListener('change',()=>{state.trail=trail.checked;clear();apply();});
 blur.addEventListener('change',()=>{state.blur=blur.checked;clear();apply();});
 box.querySelector('.tl-personal-reset').addEventListener('click',()=>{state=normalize(null);apply();toggle.focus();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(state.desktop==='hidden'){state.desktop='native';apply()}if(!panel.hidden){show(false);toggle.focus();}}});
 document.addEventListener('pointerdown',e=>{if(!box.contains(e.target)&&!panel.hidden)show(false);},{passive:true});
 function effect(e,kind,move){
  if(!state.motion||reduced.matches||!icons[kind]||box.contains(e.target)||e.target?.closest?.('input,textarea,select,[contenteditable]'))return;
  const now=performance.now();if(move&&now-last<(state.trail?45:120))return;last=now;
  const node=document.createElement('i');node.className='tl-personal-spark tl-spark-'+kind+(move?' tl-spark-move':'')+(move&&state.trail?' tl-spark-trail':'')+(move&&state.blur?' tl-spark-blur':'');node.setAttribute('aria-hidden','true');node.style.left=e.clientX+'px';node.style.top=e.clientY+'px';node.innerHTML=svg(kind);document.body.append(node);sparks.push(node);
  while(sparks.length>(state.trail?12:8))sparks.shift().remove();
  setTimeout(()=>{node.remove();sparks=sparks.filter(x=>x!==node)},650);
 }
 document.addEventListener('pointerdown',e=>effect(e,e.pointerType==='touch'?state.mobile:state.desktop,false),{passive:true});
 document.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&e.buttons===0){if(state.desktop==='hidden')return;const k=state.desktop==='native'&&(state.trail||state.blur)?'star':state.desktop;effect(e,k,true)}},{passive:true});
 window.addEventListener('storage',e=>{if(e.key===KEY){state=read();apply(false)}});
 if(coarse.addEventListener)coarse.addEventListener('change',()=>apply(false));
 apply(false);
})();
