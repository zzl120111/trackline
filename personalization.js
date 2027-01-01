'use strict';
(function(){
 const KEY='trackline-personalization-v1';
 const icons={
 knot:'<defs><linearGradient id="knot-red"><stop stop-color="#a81432"/><stop offset=".52" stop-color="#ed5262"/><stop offset="1" stop-color="#bd2545"/></linearGradient><linearGradient id="knot-gold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff3b0"/><stop offset=".52" stop-color="#d99b3d"/><stop offset="1" stop-color="#8f552b"/></linearGradient></defs><g transform="scale(.5)"><path d="M32 5C20 2 11 11 16 19l16 14 16-14C53 11 44 2 32 5Z" fill="none" stroke="#9d2439" stroke-width="6.4" stroke-linejoin="round"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M32 5C20 2 11 11 16 19l16 14 16-14C53 11 44 2 32 5ZM32 16C21 6 9 18 15 27l17 15 17-15C55 18 43 6 32 16ZM32 22C23 27 17 37 11 32 5 27 7 21 15 21l17 16 17-16c8 0 10 6 4 11-6 5-12-5-21-10Z" stroke="url(#knot-red)" stroke-width="5.6"/><path d="M31 3C21 2 15 10 18 16l8 7M33 4c10-1 16 6 13 12l-8 7M14 18q-5 5 3 11l8 7m25-18q5 5-3 11l-8 7" stroke="#ff9b9d" stroke-opacity=".78" stroke-width="1.15"/><path d="M19 8l2 3m2-5 2 3m17-2-2 3m6 0-2 3M12 21l2 3m-3 1 2 2m38-6-2 3m3 1-2 2M22 31l2 2m16-2-2 2M26 48l2 1m-4 3 2 1m12-5-2 2m4 3-2 1" stroke="#ffda82" stroke-width="1.05"/><path d="M20 11l3 2m16 0 3-2M12 24l3 2m34 0 3-2M24 30l3 3m10 0 3-3" stroke="#ffe298" stroke-width="1.5"/><path d="M32 39v9" stroke="#971f37" stroke-width="4"/><path d="M32 46c-6 4-7 11-9 15m9-15c-2 6-2 11-1 15m1-15c5 4 7 11 9 15m-5-14 2 13m-12-13-1 13" stroke="url(#knot-red)" stroke-width="2.7"/><path d="M29 47l-2 13m6-13 3 13" stroke="url(#knot-gold)" stroke-width="1.2"/></g><circle cx="32" cy="31" r="5.6" fill="url(#knot-gold)" stroke="#934b2a" stroke-width="1"/><path d="M32 28l2.6 3-2.6 3-2.6-3z" fill="#fff0a7"/><circle cx="32" cy="42" r="3.2" fill="url(#knot-gold)" stroke="#91472d" stroke-width="1"/><path d="M32 7l2.1 5.1 5.5 1.4-5.5 1.4-2.1 5.1-2.1-5.1-5.5-1.4 5.5-1.4z" fill="#ffdf86" opacity=".86"/><circle cx="9" cy="12" r="1.9" fill="#f9c55b"/><circle cx="56" cy="13" r="1.7" fill="#f9c55b"/></g>',
 lantern:'<defs><radialGradient id="lantern-core" cx=".5" cy=".48"><stop stop-color="#fff5cb"/><stop offset=".35" stop-color="#ffc274"/><stop offset=".76" stop-color="#e97865"/><stop offset="1" stop-color="#ac3764"/></radialGradient><linearGradient id="lantern-gold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff2b6"/><stop offset=".45" stop-color="#f0be66"/><stop offset="1" stop-color="#9e6639"/></linearGradient></defs><g transform="scale(.5)"><path d="M32 3v8" stroke="#a87638" stroke-width="2.8" stroke-linecap="round"/><ellipse cx="32" cy="31" rx="27" ry="24" fill="#ffba71" opacity=".14"/><path d="M32 11C17 9 7 19 7 31s10 22 25 22 25-10 25-22-10-22-25-20Z" fill="url(#lantern-core)" stroke="#8b3052" stroke-width="2"/><g fill="none" stroke="url(#lantern-gold)" stroke-width="2.35" stroke-linecap="round"><path d="M32 12C14 15 10 27 17 40c4 7 9 10 15 12M32 12c18 3 22 15 15 28-4 7-9 10-15 12M32 12c-10 8-10 31 0 40 10-9 10-32 0-40Z"/><path d="M16 16c9 9 23 9 32 0M16 47c9-9 23-9 32 0M8 31h48"/><path d="M12 22l6 9-6 9m40-18-6 9 6 9"/></g><path d="M32 23c2.2 4.6 3.7 6.2 8.6 8-4.9 1.8-6.4 3.4-8.6 8-2.2-4.6-3.7-6.2-8.6-8 4.9-1.8 6.4-3.4 8.6-8Z" fill="#fff1c3" stroke="#b8604d" stroke-width="1"/><circle cx="32" cy="31" r="1.7" fill="#f9b659"/><rect x="22" y="9" width="20" height="4.1" rx="1.8" fill="url(#lantern-gold)" stroke="#985b35" stroke-width=".9"/><rect x="22" y="50" width="20" height="4.1" rx="1.8" fill="url(#lantern-gold)" stroke="#985b35" stroke-width=".9"/><path d="M32 54v7m-3-5 3 6 3-6" fill="none" stroke="#cb5759" stroke-width="2" stroke-linecap="round"/><path d="M5 11l2.5 5.5 5.5 2.5-5.5 2.5L5 27l-2.5-5.5L0 19l2.5-2.5z" fill="#ffdb86" opacity=".83"/><circle cx="59" cy="12" r="2.25" fill="#ffd990"/></g>',
 tree:'<path fill="#227a53" stroke="#153e35" stroke-width="1.2" stroke-linejoin="round" d="M16 2 8 12h4L5 21h5l-5 6h22l-5-6h5l-7-9h4Z"/><path fill="#78533c" d="M14 27h4v4h-4Z"/><path fill="#ffd87e" d="m16 0 1 3 3 .2-2.5 2 1 3-2.5-1.8-2.5 1.8 1-3L12 3.2 15 3Z"/><circle cx="13" cy="15" r="1.5" fill="#ffbfce"/><circle cx="20" cy="23" r="1.4" fill="#fff5a5"/>',
 disc:'<circle cx="16" cy="16" r="14" fill="#19284c" stroke="#8ea0e9"/><circle cx="16" cy="16" r="10.5" fill="none" stroke="#8995c4"/><circle cx="16" cy="16" r="7.5" fill="none" stroke="#8995c4"/><circle cx="16" cy="16" r="5" fill="#f5a8d6"/><circle cx="16" cy="16" r="1.6" fill="#1f2849"/><path d="M5 13q3-6 9-7" fill="none" stroke="#fff" stroke-opacity=".7"/>',
 star:'<path d="m16 2 4.2 9 10 1.5-7.3 7 1.7 10-8.6-4.7-8.6 4.7 1.7-10-7.3-7 10-1.5Z" fill="#ffdf81" stroke="#a57731" stroke-width="1.4" stroke-linejoin="round"/><path d="M16 2 15 17 24 29" fill="none" stroke="#fff0ad" stroke-width="1.4"/>',
 heart:'<path d="M16 29C8 23 1 17 1 10 1 2 11 1 16 8c5-7 15-6 15 2 0 7-7 13-15 19Z" fill="#ee8baf" stroke="#a84c75" stroke-width="1.4"/><path d="M6 9q2-5 6-2" fill="none" stroke="#ffe1f1" stroke-width="2" stroke-linecap="round"/>',
 snow:'<defs><linearGradient id="ice32" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f8fdff"/><stop offset=".5" stop-color="#c8ecfa"/><stop offset="1" stop-color="#83bad7"/></linearGradient></defs><g fill="none" stroke="#4c779e" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">'+[0,60,120,180,240,300].map(a=>'<g transform="rotate('+a+' 16 16)"><path d="M16 4v12M12.5 7.2 16 10.7 19.5 7.2M13.5 11 16 13.5 18.5 11"/></g>').join('')+'</g><g fill="none" stroke="url(#ice32)" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">'+[0,60,120,180,240,300].map(a=>'<g transform="rotate('+a+' 16 16)"><path d="M16 4v12M12.5 7.2 16 10.7 19.5 7.2M13.5 11 16 13.5 18.5 11"/></g>').join('')+'</g><path d="m16 12.7 2.85 1.65v3.3L16 19.3l-2.85-1.65v-3.3Z" fill="#e8f8ff" stroke="#6399b8" stroke-width=".9"/>',
 fireworks:'<defs><radialGradient id="fire-glow"><stop stop-color="#fff3be" stop-opacity=".8"/><stop offset=".42" stop-color="#f4bd70" stop-opacity=".29"/><stop offset="1" stop-color="#ee9ab6" stop-opacity="0"/></radialGradient><linearGradient id="fire-rays" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#f3ad67" stop-opacity=".25"/><stop offset=".56" stop-color="#f5c776"/><stop offset="1" stop-color="#fff3c4"/></linearGradient></defs><g transform="scale(.5)"><circle cx="32" cy="31" r="29" fill="url(#fire-glow)"/><g fill="none" stroke-linecap="round">'+[0,45,90,135,180,225,270,315].map((a,i)=>'<g transform="rotate('+a+' 32 32)"><path d="M32 24Q28 17 30 5" stroke="#784058" stroke-opacity=".75" stroke-width="2.9"/><path d="M32 24Q28 17 30 5" stroke="url(#fire-rays)" stroke-width="1.7"/><path d="M33 25Q38 17 36 11" stroke="'+['#d679ac','#8dcad1','#e8a15e','#d9bae3'][i%4]+'" stroke-width="1.5"/><circle cx="30" cy="5" r="1.55" fill="#fff1b6" stroke="#a87044" stroke-width=".55"/><circle cx="39" cy="9" r=".85" fill="#efd16f"/><circle cx="25" cy="11" r=".7" fill="#fff0b4"/></g>').join('')+'</g><g fill="#fff3c9" stroke="#b77950" stroke-width=".75"><path d="M32 23l2.3 6.6 6.6 2.4-6.6 2.4-2.3 6.6-2.4-6.6-6.6-2.4 6.6-2.4Z"/><circle cx="32" cy="32" r="2.3" fill="#fffdf1"/></g><g fill="#d4a56d"><circle cx="5" cy="24" r="1"/><circle cx="55" cy="39" r="1.2"/><circle cx="47" cy="56" r=".9"/><circle cx="17" cy="50" r=".8"/></g></g>',
 orbit:'<defs><radialGradient id="o" cx=".3" cy=".3"><stop stop-color="#fff1e0"/><stop offset=".55" stop-color="#a697ef"/><stop offset="1" stop-color="#544b9b"/></radialGradient></defs><ellipse cx="16" cy="16" rx="15" ry="5" transform="rotate(-25 16 16)" fill="none" stroke="#e6b971" stroke-width="2"/><circle cx="16" cy="16" r="9.5" fill="url(#o)" stroke="#7764bc"/><path d="M2.6 22.3C4 26.2 19 21 26.5 13.5c2.9-2.9 3.5-4.9 2-5.5" fill="none" stroke="#ffe5a1" stroke-width="2.1" stroke-linecap="round"/><circle cx="24" cy="5" r="1.6" fill="#fff0a7"/>'
 };
 const labels={native:'系统默认',tree:'圣诞树',disc:'黑胶唱片',star:'星光',heart:'爱心',orbit:'3D 星环',snow:'雪花',fireworks:'烟花',knot:'红金瑞结',lantern:'流光花灯'};
 const valid=(x,mobile)=>typeof x==='string'&&Object.prototype.hasOwnProperty.call(labels,x);
 function normalize(x){return {desktop:valid(x?.desktop,false)?x.desktop:'native',mobile:valid(x?.mobile,true)?x.mobile:'native',hideNative:valid(x?.desktop,false)&&x.desktop!=='native'&&x?.hideNative===true,motion:x?.motion!==false,trail:valid(x?.desktop,false)&&x.desktop!=='native'&&x?.trail===true,blur:valid(x?.desktop,false)&&x.desktop!=='native'&&x?.blur===true,snow:x?.snow!==false,fireworks:x?.fireworks!==false}}
 const svg=(name)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">'+(icons[name]||icons.star)+'</svg>';
 // Native CSS cursors cannot host live DOM. Use an actual orthographic projection
 // of the extruded silhouette; picker, hidden-system cursor and touch feedback use
 // the same art in a true CSS 3D scene with independent depth planes.
 const projectedSVG=(name)=>{
  const content=icons[name]||icons.star,face=(x,y,part,n)=>{
   const prefix='face'+n+'-',art=content.replace(/id="([^"]+)"/g,(_,id)=>'id="'+prefix+id+'"').replace(/url\(#([^)]+)\)/g,(_,id)=>'url(#'+prefix+id+')');
   return '<g transform="translate('+x+' '+y+') matrix(.91,-.08,.15,.9,-.6,3.4)" '+part+'>'+art+'</g>';
  };
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32">'+
   '<defs><filter id="tl-depthShade"><feColorMatrix type="matrix" values=".35 0 0 0 .06 0 .35 0 0 .04 0 0 .42 0 .09 0 0 0 1 0"/></filter></defs>'+
   face(2.2,2.1,'filter="url(#tl-depthShade)"',1)+face(1.35,1.25,'filter="url(#tl-depthShade)"',2)+face(.55,.55,'',3)+face(0,0,'',4)+'</svg>';
 };
 const cssCursor=(name)=>'url("data:image/svg+xml,'+encodeURIComponent(projectedSVG(name))+'") 16 16';
 const model=(name)=>{
  const uri=encodeURIComponent(svg(name)).replace(/'/g,'%27');
  return '<span class="tl-depth-model" data-tl-model="'+name+'" style="--tl-model-art:url(&quot;data:image/svg+xml,'+uri+'&quot;)" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>';
 };
 const localFestivalBurst=(kind,touch,random=Math.random)=>{
  if(kind!=='knot'&&kind!=='lantern')return null;
  const rand=(a,b)=>a+random()*(b-a),scale=touch?.85:1;
  const lifetime=Math.round(rand(kind==='knot'?1100:1250,kind==='knot'?1400:1550)),count=touch?6:9,offset=rand(0,Math.PI*2),particles=[];
  for(let i=0;i<count;i++){
   const angle=offset+2*Math.PI*i/count+rand(-.08,.08),distance=rand(kind==='knot'?17:23,kind==='knot'?29:39)*scale;
   particles.push({dx:Math.cos(angle)*distance,dy:Math.sin(angle)*distance-(kind==='knot'?8:0),rot:angle,delay:Math.round(rand(0,85)),size:rand(2,4.1),color:(kind==='knot'?['#d9a13c','#ffde7d','#ee7861']:['#f3bc7e','#fff1ab','#e8a0b5'])[i%3]});
  }
  return {lifetime,particles,rings:kind==='lantern'?2:0};
 };

 if(typeof module!=='undefined'&&module.exports)module.exports={normalize,svg,projectedSVG,cssCursor,model,labels,localFestivalBurst};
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
   button.innerHTML='<span class="tl-choice-art" aria-hidden="true">'+(icons[value]?model(value):nativeIcon)+'</span><span class="tl-choice-name">'+label+'</span><span class="tl-choice-tick" aria-hidden="true">✓</span>';
   button.addEventListener('click',()=>{state[mode]=value;if(mode==='desktop'&&value==='native'){state.hideNative=false;state.trail=false;state.blur=false;clear();}apply();grid.querySelector('[data-value="'+value+'"]')?.focus({preventScroll:true});});grid.append(button);
  }
 }
 tabs.forEach(t=>t.addEventListener('click',()=>{mode=t.dataset.tlMode;renderPicker();}));
 function clear(){for(const node of sparks)node.remove();sparks=[];}
 const customPointer=document.createElement('span');customPointer.className='tl-custom-pointer';customPointer.hidden=true;customPointer.setAttribute('aria-hidden','true');document.body.append(customPointer);
 function apply(save=true){
  document.documentElement.dataset.tlCursor=state.desktop;
  document.documentElement.dataset.tlHideNative=String(state.hideNative&&state.desktop!=='native');
  hide.checked=state.hideNative;hide.disabled=state.desktop==='native';customPointer.innerHTML=icons[state.desktop]?model(state.desktop):'';customPointer.hidden=true;
  document.documentElement.style.setProperty('--tl-cursor',icons[state.desktop]?cssCursor(state.desktop):'auto');
  motion.checked=state.motion;trail.checked=state.desktop!=='native'&&state.trail;blur.checked=state.desktop!=='native'&&state.blur;trail.disabled=blur.disabled=state.desktop==='native';snow.checked=state.snow;fireworks.checked=state.fireworks;document.documentElement.dataset.tlFestivalSnow=String(state.snow);document.documentElement.dataset.tlFestivalFireworks=String(state.fireworks);renderPicker();
  const kind=coarse.matches?state.mobile:state.desktop;
  preview.innerHTML=icons[kind]?model(kind):'✦';
  box.querySelector('.tl-personal-label').textContent='个性化';
  if(!state.motion||reduced.matches)clear();
  if(save){try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}}
 }
 function show(open){panel.hidden=!open;toggle.setAttribute('aria-expanded',String(open));if(open){mode=coarse.matches?'mobile':'desktop';renderPicker();close.focus({preventScroll:true});}}
 toggle.addEventListener('click',()=>{show(panel.hidden);});
 close.addEventListener('click',()=>{show(false);toggle.focus();});
 hide.addEventListener('change',()=>{state.hideNative=state.desktop!=='native'&&hide.checked;apply();});
 motion.addEventListener('change',()=>{state.motion=motion.checked;apply();});
 trail.addEventListener('change',()=>{state.trail=state.desktop!=='native'&&trail.checked;clear();apply();});
 blur.addEventListener('change',()=>{state.blur=state.desktop!=='native'&&blur.checked;clear();apply();});
 snow.addEventListener('change',()=>{state.snow=snow.checked;apply();});fireworks.addEventListener('change',()=>{state.fireworks=fireworks.checked;apply();});
 box.querySelector('.tl-personal-reset').addEventListener('click',()=>{state=normalize(null);apply();toggle.focus();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(state.hideNative){state.hideNative=false;apply()}if(!panel.hidden){show(false);toggle.focus();}}});
 document.addEventListener('pointerdown',e=>{if(!box.contains(e.target)&&!panel.hidden)show(false);},{passive:true});
 function effect(e,kind,move){
  if(!state.motion||reduced.matches||!icons[kind]||box.contains(e.target)||e.target?.closest?.('input,textarea,select,[contenteditable]'))return;
  const now=performance.now();if(move&&now-last<(state.trail?45:120))return;last=now;
  const node=document.createElement('i');node.className='tl-personal-spark tl-spark-'+kind+(move?' tl-spark-move':'')+(move&&state.trail?' tl-spark-trail':'')+(move&&state.blur?' tl-spark-blur':'');node.setAttribute('aria-hidden','true');node.style.left=e.clientX+'px';node.style.top=e.clientY+'px';node.innerHTML=model(kind);
  let lifetime=650;const rand=(a,b)=>a+Math.random()*(b-a);
  if(!move&&kind==='snow'){lifetime=Math.round(rand(1600,2400));const drift=rand(12,24)*(Math.random()>.5?1:-1);node.style.setProperty('--flake-life',lifetime+'ms');node.style.setProperty('--flake-drift',drift+'px');node.style.setProperty('--flake-return',(-drift*.42)+'px');node.style.setProperty('--flake-fall',rand(36,52)+'px');node.style.setProperty('--flake-turn',rand(24,66)*(drift>0?1:-1)+'deg');}
  if(!move&&kind==='fireworks'){lifetime=Math.round(rand(1050,1400));node.style.setProperty('--firework-life',lifetime+'ms');const total=e.pointerType==='touch'?10:14,angle=rand(0,Math.PI*2);const palettes=[['#ffd477','#f4a371','#d87d9e'],['#a9d9fc','#d9b7f4','#f7d98d'],['#efc46f','#aad8bc','#f1adc4'],['#ed9db6','#ffc97a','#a9c1f8']];const palette=palettes[Math.floor(Math.random()*palettes.length)];for(let i=0;i<total;i++){const inner=i%3===0,a=angle+2*Math.PI*i/total+rand(-.075,.075),dist=rand(inner?15:29,inner?24:44)*(e.pointerType==='touch'?.85:1);const particle=document.createElement('span');particle.className='tl-click-firework'+(inner?' tl-click-firework-inner':'');particle.style.setProperty('--dx',Math.cos(a)*dist+'px');particle.style.setProperty('--dy',Math.sin(a)*dist+'px');particle.style.setProperty('--rot',a+'rad');particle.style.setProperty('--tail',rand(inner?5:9,inner?8:14)+'px');particle.style.setProperty('--dot-color',palette[i%palette.length]);particle.style.setProperty('--ray-delay',Math.round(inner?rand(90,160):rand(0,65))+'ms');node.append(particle);}}

  if(!move&&(kind==='knot'||kind==='lantern')){
   const burst=localFestivalBurst(kind,e.pointerType==='touch');lifetime=burst.lifetime;node.style.setProperty('--local-festival-life',lifetime+'ms');
   for(let i=0;i<burst.rings;i++){const ring=document.createElement('span');ring.className='tl-lantern-ring';ring.style.setProperty('--ring-delay',i*120+'ms');node.append(ring);}
   for(const p of burst.particles){const particle=document.createElement('span');particle.className='tl-local-festival-particle';particle.style.setProperty('--local-dx',p.dx+'px');particle.style.setProperty('--local-dy',p.dy+'px');particle.style.setProperty('--local-rot',p.rot+'rad');particle.style.setProperty('--local-delay',p.delay+'ms');particle.style.setProperty('--local-size',p.size+'px');particle.style.setProperty('--local-color',p.color);node.append(particle);}
  }
  document.body.append(node);sparks.push(node);
  while(sparks.length>(state.trail?12:8))sparks.shift().remove();
  setTimeout(()=>{node.remove();sparks=sparks.filter(x=>x!==node)},lifetime+40);
 }
 document.addEventListener('pointerdown',e=>effect(e,e.pointerType==='touch'?state.mobile:state.desktop,false),{passive:true});
 document.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&e.buttons===0){if(state.hideNative&&icons[state.desktop]&&!e.target?.closest?.('input,textarea,select,option,[contenteditable],.tl-personal')){customPointer.hidden=false;customPointer.style.left=e.clientX+'px';customPointer.style.top=e.clientY+'px';}else customPointer.hidden=true;if(state.trail||state.blur)effect(e,state.desktop,true)}},{passive:true});
 document.addEventListener('pointerleave',()=>{customPointer.hidden=true});
 window.addEventListener('blur',()=>{customPointer.hidden=true});
 window.addEventListener('storage',e=>{if(e.key===KEY){state=read();apply(false)}});
 if(coarse.addEventListener)coarse.addEventListener('change',()=>{mode=coarse.matches?'mobile':'desktop';apply(false)});
 apply(false);
})();
