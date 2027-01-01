'use strict';
(()=>{
 const START=Date.parse('2026-12-24T16:00:00Z'),END=Date.parse('2027-01-05T12:00:00Z');
 const active=(now,enabled,reduced=false,hidden=false)=>enabled&&!reduced&&!hidden&&now>=START&&now<END;
 const budget=(mobile,low=false)=>({flakes:low?7:mobile?12:30,burst:low?12:mobile?18:32,interval:low?15000:mobile?11000:8000,fps:low?15:mobile?20:30});
 const renderScale=(w,h,dpr,low=false)=>Math.max(.5,Math.min(dpr||1,low?1:1.5,Math.sqrt((low?650000:1800000)/Math.max(1,w*h))));
 const project=(x,y,z,cx,cy)=>{const s=260/(260+Math.max(-90,z));return{x:cx+(x-cx)*s,y:cy+(y-cy)*s,s}};
 if(typeof module!=='undefined'&&module.exports)module.exports={active,budget,project,renderScale,START,END};
 if(typeof document==='undefined'||!document.body||typeof matchMedia!=='function'||typeof requestAnimationFrame!=='function')return;
 const root=document.documentElement,reduced=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(pointer: coarse),(max-width:680px)');
 const conn=typeof navigator!=="undefined"?navigator.connection:null;
 const low=()=>!!conn&&(conn.saveData||/^(slow-2g|2g|3g)$/.test(conn.effectiveType??""));
 let canvas,ctx,frame=0,w=0,h=0,t0=0,last=0,next=0,flakes=[],dots=[];
 const rand=(a,b)=>a+Math.random()*(b-a);
 function prefs(){return {snow:root.dataset.tlFestivalSnow!=='false',fireworks:root.dataset.tlFestivalFireworks!=='false'};}
 function enabled(){const p=prefs();return active(Date.now(),root.hasAttribute('data-tl-holiday-logo')&&(p.snow||p.fireworks),reduced.matches,document.hidden);}
 function resize(){
  if(!canvas)return;w=window.innerWidth;h=window.innerHeight;const r=renderScale(w,h,devicePixelRatio,low()||mobile.matches);
  canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);ctx.setTransform(r,0,0,r,0,0);
  const n=budget(mobile.matches,low()).flakes;
  flakes=Array.from({length:n},()=>flake(true));dots=[];
 }
 function flake(first){return{x:rand(0,w),y:first?rand(0,h):-18,r:rand(2.4,5.2),speed:rand(7,19),drift:rand(-4.5,4.5),phase:rand(0,6.3),turn:rand(-.35,.35),angle:rand(0,6.3),z:rand(-40,110),tilt:rand(-.6,.6)};}
 function burst(){
  const o=budget(mobile.matches,low()),x=rand(w*.16,w*.84),y=rand(Math.max(54,h*.08),Math.min(h*.32,h-20)),palettes=[['#e8b85c','#d987a5','#c9a1e9'],['#82b9e5','#e4cb8a','#a891d9'],['#dbac62','#85bdad','#e7a2bf']];const colors=palettes[Math.floor(Math.random()*palettes.length)],offset=rand(0,6.3);
  dots=Array.from({length:o.burst},(_,i)=>{const inner=i%3===0,a=offset+i/o.burst*Math.PI*2+rand(-.06,.06),speed=rand(inner?23:43,inner?39:68),elev=rand(-.85,.85);return{x,y,cx:x,cy:y,z:0,vz:Math.sin(elev)*speed,vx:Math.cos(a)*Math.cos(elev)*speed,vy:Math.sin(a)*Math.cos(elev)*speed,age:0,life:rand(inner?1.0:1.25,inner?1.42:1.78),color:colors[i%colors.length],size:rand(inner?.8:1.1,inner?1.35:1.8),tail:rand(inner?.045:.075,inner?.075:.12),delay:inner?rand(.08,.15):rand(0,.06),inner};});
 }
 function drawCrystal(f,delta){
  ctx.save();ctx.translate(f.x,f.y);f.angle+=f.turn*delta;ctx.rotate(f.angle);const scale=project(f.x,f.y,f.z,f.x,f.y).s;ctx.scale(scale*Math.cos(f.tilt+Math.sin(f.angle)*.35),scale);ctx.lineCap='round';ctx.strokeStyle='rgba(106,162,189,.53)';ctx.lineWidth=.65;
  for(let i=0;i<6;i++){ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-f.r);ctx.moveTo(-f.r*.26,-f.r*.58);ctx.lineTo(0,-f.r*.34);ctx.lineTo(f.r*.26,-f.r*.58);ctx.stroke();ctx.rotate(Math.PI/3)}
  ctx.restore();
 }
 function draw(time){
  frame=0;if(!enabled()){stop();return}
  const o=budget(mobile.matches,low()),dt=Math.min((time-(t0||time))/1000,.09);t0=time;
  if(time-last<1000/o.fps){frame=requestAnimationFrame(draw);return}
  const delta=Math.min((time-(last||time))/1000,.09);last=time;ctx.clearRect(0,0,w,h);const p=prefs();
  if(p.snow){for(const f of flakes){f.y+=f.speed*delta;f.x+=(f.drift+Math.sin(time*.00085+f.phase)*13)*delta;if(f.y>h+10)Object.assign(f,flake(false));if(f.x<0)f.x=w;else if(f.x>w)f.x=0;drawCrystal(f,delta);}}
  if(p.fireworks){if(!next)next=time+1000;if(time>=next){burst();next=time+o.interval+rand(0,3000)}
   for(const d of dots){d.age+=delta;if(d.age<d.delay)continue;const t=(d.age-d.delay)/d.life;d.x+=d.vx*delta;d.y+=d.vy*delta;d.z+=d.vz*delta;d.vy+=23*delta;d.vx*=.985;const smooth=Math.max(0,1-t),a=Math.min(1,t*12)*smooth*smooth;if(a<.015)continue;const tail=d.tail*(.45+.55*smooth),point=project(d.x,d.y,d.z,d.cx,d.cy),trail=project(d.x-d.vx*tail,d.y-d.vy*tail,d.z-d.vz*tail,d.cx,d.cy),sx=trail.x,sy=trail.y;ctx.globalAlpha=a*.72;ctx.strokeStyle=d.color;ctx.lineCap='round';ctx.lineWidth=(d.inner?.65:1.05)*smooth+.35;ctx.beginPath();ctx.moveTo(sx,sy);ctx.quadraticCurveTo((point.x+sx)/2,(point.y+sy)/2+1.1,point.x,point.y);ctx.stroke();ctx.fillStyle='#fff0bf';ctx.globalAlpha=a*.8;ctx.beginPath();ctx.arc(point.x,point.y,(d.size*smooth+.18)*point.s,0,Math.PI*2);ctx.fill();if(!d.inner){ctx.fillStyle='#eac47c';ctx.globalAlpha=a*.4;ctx.beginPath();ctx.arc(sx,sy,.55*smooth+.15,0,Math.PI*2);ctx.fill();}}
   ctx.globalAlpha=1;dots=dots.filter(d=>d.age<d.life+d.delay);
  }else{dots=[];next=0;}
  frame=requestAnimationFrame(draw);
 }
 function stop(){if(frame)cancelAnimationFrame(frame);frame=0;if(canvas){canvas.remove();canvas=null;ctx=null}flakes=[];dots=[];t0=last=next=0;}
 function update(){if(!enabled()){stop();return}if(canvas)return;canvas=document.createElement('canvas');canvas.className='tl-festival-canvas';canvas.setAttribute('aria-hidden','true');document.body.append(canvas);ctx=canvas.getContext('2d');if(!ctx){stop();return}resize();frame=requestAnimationFrame(draw);}
 new MutationObserver(update).observe(root,{attributes:true,attributeFilter:['data-tl-holiday-logo','data-tl-festival-snow','data-tl-festival-fireworks']});
 document.addEventListener('visibilitychange',update);reduced.addEventListener?.('change',update);mobile.addEventListener?.('change',()=>{resize();update()});window.addEventListener('resize',resize,{passive:true});conn?.addEventListener?.('change',()=>{resize();update()});update();
})();
