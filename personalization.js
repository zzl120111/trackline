'use strict';
(function(){
 const KEY='trackline-personalization-v1';
 const icons={
 tree:'<path fill="#227a53" stroke="#153e35" stroke-width="1.2" stroke-linejoin="round" d="M16 2 8 12h4L5 21h5l-5 6h22l-5-6h5l-7-9h4Z"/><path fill="#78533c" d="M14 27h4v4h-4Z"/><path fill="#ffd87e" d="m16 0 1 3 3 .2-2.5 2 1 3-2.5-1.8-2.5 1.8 1-3L12 3.2 15 3Z"/><circle cx="13" cy="15" r="1.5" fill="#ffbfce"/><circle cx="20" cy="23" r="1.4" fill="#fff5a5"/>',
 disc:'<circle cx="16" cy="16" r="14" fill="#19284c" stroke="#8ea0e9"/><circle cx="16" cy="16" r="10.5" fill="none" stroke="#8995c4"/><circle cx="16" cy="16" r="7.5" fill="none" stroke="#8995c4"/><circle cx="16" cy="16" r="5" fill="#f5a8d6"/><circle cx="16" cy="16" r="1.6" fill="#1f2849"/><path d="M5 13q3-6 9-7" fill="none" stroke="#fff" stroke-opacity=".7"/>',
 star:'<path d="m16 2 4.2 9 10 1.5-7.3 7 1.7 10-8.6-4.7-8.6 4.7 1.7-10-7.3-7 10-1.5Z" fill="#ffdf81" stroke="#a57731" stroke-width="1.4" stroke-linejoin="round"/><path d="M16 2 15 17 24 29" fill="none" stroke="#fff0ad" stroke-width="1.4"/>',
 heart:'<path d="M16 29C8 23 1 17 1 10 1 2 11 1 16 8c5-7 15-6 15 2 0 7-7 13-15 19Z" fill="#ee8baf" stroke="#a84c75" stroke-width="1.4"/><path d="M6 9q2-5 6-2" fill="none" stroke="#ffe1f1" stroke-width="2" stroke-linecap="round"/>',
 snow:'<g stroke="#6597bf" stroke-width="2.1" stroke-linecap="round" fill="none"><path d="M16 3v26M4.7 9.5l22.6 13M4.7 22.5l22.6-13M11 6l5 5 5-5M11 26l5-5 5 5M5 15l6-2-1-6M27 17l-6 2 1 6M5 17l6 2-1 6M27 15l-6-2 1-6"/></g><circle cx="16" cy="16" r="3" fill="#d1f3ff" stroke="#5b8ebc"/>',
 fireworks:'<g fill="none" stroke-linecap="round" stroke-width="2.3"><path d="M16 3v6M16 23v6M3 16h6M23 16h6M6.8 6.8 11 11m10 10 4.2 4.2M6.8 25.2 11 21m10-10 4.2-4.2" stroke="#cc7b36"/><path d="M12.7 3.8l1.2 4.4m4.2 15.6 1.2 4.4M3.8 19.3l4.4-1.2m15.6-4.2 4.4-1.2" stroke="#f09fa6"/></g><circle cx="16" cy="16" r="3.4" fill="#ffe1a0" stroke="#bb7c48"/>',
 orbit:'<defs><radialGradient id="o" cx=".3" cy=".3"><stop stop-color="#fff1e0"/><stop offset=".55" stop-color="#a697ef"/><stop offset="1" stop-color="#544b9b"/></radialGradient></defs><ellipse cx="16" cy="16" rx="15" ry="5" transform="rotate(-25 16 16)" fill="none" stroke="#e6b971" stroke-width="2"/><circle cx="16" cy="16" r="9.5" fill="url(#o)" stroke="#7764bc"/><path d="M2.6 22.3C4 26.2 19 21 26.5 13.5c2.9-2.9 3.5-4.9 2-5.5" fill="none" stroke="#ffe5a1" stroke-width="2.1" stroke-linecap="round"/><circle cx="24" cy="5" r="1.6" fill="#fff0a7"/>'
 };
 const labels={native:'系统默认',tree:'圣诞树',disc:'黑胶唱片',star:'星光',heart:'爱心',orbit:'3D 星环',snow:'雪花',fireworks:'烟花'};
 const valid=(x,mobile)=>typeof x==='string'&&Object.prototype.hasOwnProperty.call(labels,x);
 function normalize(x){return {desktop:valid(x?.desktop,false)?x.desktop:'native',mobile:valid(x?.mobile,true)?x.mobile:'native',hideNative:valid(x?.desktop,false)&&x.desktop!=='native'&&x?.hideNative===true,motion:x?.motion!==false,trail:x?.trail===true,blur:x?.blur===true,snow:x?.snow!==false,fireworks:x?.fireworks!==false}}
 const svg=(name)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">'+(icons[name]||icons.star)+'</svg>';
 const cssCursor=(name)=>'url("data:image/svg+xml,'+encodeURIComponent(svg(name))+'") 16 16';
 if(typeof module!=='undefined'&&module.exports)module.exports={normalize,svg,cssCursor,labels};
 if(typeof document==='undefined'||!document.body||window.TracklinePersonalization)return;
 window.TracklinePersonalization=true;
 const read=()=>{try{return normalize(JSON.parse(localStorage.getItem(KEY)||'null'))}catch{return normalize(null)}};
 let state=read(),last=0,sparks=[];
 const box=document.createElement('aside');box.className='tl-personal';
 box.innerHTML='<button type="button" class="tl-personal-button" aria-haspopup="true" aria-expanded="false" aria-controls="tl-personal-panel"><span class="tl-personal-preview" aria-hidden="true">✦</span><span class="tl-personal-label">个性化</span></button><div class="tl-personal-panel" id="tl-personal-panel" role="group" aria-label="交互个性化" hidden><div class="tl-personal-head"><div><span class="tl-personal-kicker">TRACKLINE STYLE</span><strong>交互个性化</strong></div><button type="button" class="tl-personal-close" aria-label="关闭个性化">×</button></div><div class="tl-personal-tabs" role="group" aria-label="设备样式"><button type="button" data-tl-mode="mobile" aria-pressed="false">手机触碰</button><button type="button" data-tl-mode="desktop" aria-pressed="false">电脑光标</button></div><p class="tl-personal-caption">选择你喜欢的样式</p><div class="tl-personal-grid" role="group" aria-label="光标和触碰款式"></div><div class="tl-personal-settings"><label class="tl-personal-motion"><span>交互动效<small>轻量点按反馈</small></span><input class="tl-motion-toggle" type="checkbox" role="switch"></label><div class="tl-personal-pc-effects"><label class="tl-personal-motion tl-hide-row"><span>隐藏系统光标<small>保留所选自定义光标</small></span><input class="tl-hide-toggle" type="checkbox" role="switch"></label><label class="tl-personal-motion"><span>光标拖尾</span><input class="tl-trail-toggle" type="checkbox" role="switch"></label><label class="tl-personal-motion"><span>动感模糊</span><input class="tl-blur-toggle" type="checkbox" role="switch"></label></div><div class="tl-festival-settings"><label class="tl-personal-motion"><span>节日飘雪</span><input class="tl-snow-toggle" type="checkbox" role="switch"></label><label class="tl-personal-motion"><span>节日烟花</span><input class="tl-fireworks-toggle" type="checkbox" role="switch"></label></div></div><div class="tl-personal-footer"><button type="button" class="tl-personal-reset">恢复默认</button><small>仅本站生效 · Esc 恢复隐藏光标</small></div></div>';
 document.body.append(box);
 const toggle=box.querySelector('.tl-personal-button'),panel=box.querySelector('.tl-personal-panel'),motion=box.querySelector('.tl-motion-toggle'),hide=box.querySelector('.tl-hide-toggle'),trail=box.querySelector('.tl-trail-toggle'),blur=box.querySelector('.tl-blur-toggle'),preview=box.querySelector('.tl-personal-preview'),grid=box.querySelector('.tl-personal-grid'),tabs=Array.from(box.querySelectorAll('[data-tl-mode]')),pcEffects=box.querySelector('.tl-personal-pc-effects'),close=box.querySelector('.tl-personal-close'),snow=box.querySelector('.tl-snow-toggle'),fireworks=box.querySelector('.tl-fireworks-toggle');
 const coarse=matchMedia('(pointer: coarse), (max-width: 680px)'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let mode=coarse.matches?'mobile':'desktop';
 const nativeIcon='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 3L27 20h-9l-4 9-4-12-3 3z" fill="#e5dffd" stroke="#6658a7" stroke-width="1.6" stroke-linejoin="round"/></svg>';
 function renderPicker(){
  tabs.forEach(t=>t.setAttribute('aria-pressed',String(t.dataset.tlMode===mode)));
  pcEffects.hidden=mode!=='desktop';
  grid.replaceChildren();
  for(const [value,label] of Object.entries(labels)){
   const button=document.createElement('button');button.type='button';button.className='tl-personal-choice';button.dataset.value=value;button.setAttribute('aria-pressed',String(state[mode]===value));
   button.innerHTML='<span class="tl-choice-art" aria-hidden="true">'+(icons[value]?svg(value):nativeIcon)+'</span><span class="tl-choice-name">'+label+'</span><span class="tl-choice-tick" aria-hidden="true">✓</span>';
   button.addEventListener('click',()=>{state[mode]=value;if(mode==='desktop'&&value==='native')state.hideNative=false;apply();grid.querySelector('[data-value="'+value+'"]')?.focus({preventScroll:true});});grid.append(button);
  }
 }
 tabs.forEach(t=>t.addEventListener('click',()=>{mode=t.dataset.tlMode;renderPicker();}));
 function clear(){for(const node of sparks)node.remove();sparks=[];}
 const customPointer=document.createElement('span');customPointer.className='tl-custom-pointer';customPointer.hidden=true;customPointer.setAttribute('aria-hidden','true');document.body.append(customPointer);
 function apply(save=true){
  document.documentElement.dataset.tlCursor=state.desktop;
  document.documentElement.dataset.tlHideNative=String(state.hideNative&&state.desktop!=='native');
  hide.checked=state.hideNative;hide.disabled=state.desktop==='native';customPointer.innerHTML=icons[state.desktop]?svg(state.desktop):'';customPointer.hidden=true;
  document.documentElement.style.setProperty('--tl-cursor',icons[state.desktop]?cssCursor(state.desktop):'auto');
  motion.checked=state.motion;trail.checked=state.trail;blur.checked=state.blur;snow.checked=state.snow;fireworks.checked=state.fireworks;document.documentElement.dataset.tlFestivalSnow=String(state.snow);document.documentElement.dataset.tlFestivalFireworks=String(state.fireworks);renderPicker();
  const kind=coarse.matches?state.mobile:state.desktop;
  preview.innerHTML=icons[kind]?svg(kind):'✦';
  box.querySelector('.tl-personal-label').textContent='个性化';
  if(!state.motion||reduced.matches)clear();
  if(save){try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}}
 }
 function show(open){panel.hidden=!open;toggle.setAttribute('aria-expanded',String(open));if(open){mode=coarse.matches?'mobile':'desktop';renderPicker();close.focus({preventScroll:true});}}
 toggle.addEventListener('click',()=>{show(panel.hidden);});
 close.addEventListener('click',()=>{show(false);toggle.focus();});
 hide.addEventListener('change',()=>{state.hideNative=state.desktop!=='native'&&hide.checked;apply();});
 motion.addEventListener('change',()=>{state.motion=motion.checked;apply();});
 trail.addEventListener('change',()=>{state.trail=trail.checked;clear();apply();});
 blur.addEventListener('change',()=>{state.blur=blur.checked;clear();apply();});
 snow.addEventListener('change',()=>{state.snow=snow.checked;apply();});fireworks.addEventListener('change',()=>{state.fireworks=fireworks.checked;apply();});
 box.querySelector('.tl-personal-reset').addEventListener('click',()=>{state=normalize(null);apply();toggle.focus();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(state.hideNative){state.hideNative=false;apply()}if(!panel.hidden){show(false);toggle.focus();}}});
 document.addEventListener('pointerdown',e=>{if(!box.contains(e.target)&&!panel.hidden)show(false);},{passive:true});
 function effect(e,kind,move){
  if(!state.motion||reduced.matches||!icons[kind]||box.contains(e.target)||e.target?.closest?.('input,textarea,select,[contenteditable]'))return;
  const now=performance.now();if(move&&now-last<(state.trail?45:120))return;last=now;
  const node=document.createElement('i');node.className='tl-personal-spark tl-spark-'+kind+(move?' tl-spark-move':'')+(move&&state.trail?' tl-spark-trail':'')+(move&&state.blur?' tl-spark-blur':'');node.setAttribute('aria-hidden','true');node.style.left=e.clientX+'px';node.style.top=e.clientY+'px';node.innerHTML=svg(kind);
  if(!move&&kind==='fireworks'){const total=e.pointerType==='touch'?8:10;for(let i=0;i<total;i++){const a=2*Math.PI*i/total,dist=(i%2?26:38)*(e.pointerType==='touch'?.85:1);const particle=document.createElement('span');particle.className='tl-click-firework';particle.style.setProperty('--dx',Math.cos(a)*dist+'px');particle.style.setProperty('--dy',Math.sin(a)*dist+'px');particle.style.setProperty('--dot-color',['#e6b24f','#e88fa8','#80c4b7','#a89ae8'][i%4]);node.append(particle);}}
  document.body.append(node);sparks.push(node);
  while(sparks.length>(state.trail?12:8))sparks.shift().remove();
  setTimeout(()=>{node.remove();sparks=sparks.filter(x=>x!==node)},650);
 }
 document.addEventListener('pointerdown',e=>effect(e,e.pointerType==='touch'?state.mobile:state.desktop,false),{passive:true});
 document.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&e.buttons===0){if(state.hideNative&&icons[state.desktop]){customPointer.hidden=false;customPointer.style.left=e.clientX+'px';customPointer.style.top=e.clientY+'px';}else customPointer.hidden=true;const k=state.desktop==='native'&&(state.trail||state.blur)?'star':state.desktop;effect(e,k,true)}},{passive:true});
 document.addEventListener('pointerleave',()=>{customPointer.hidden=true});
 window.addEventListener('blur',()=>{customPointer.hidden=true});
 window.addEventListener('storage',e=>{if(e.key===KEY){state=read();apply(false)}});
 if(coarse.addEventListener)coarse.addEventListener('change',()=>{mode=coarse.matches?'mobile':'desktop';apply(false)});
 apply(false);
})();
