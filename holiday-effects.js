'use strict';
(()=>{
 const START=Date.parse('2026-12-24T16:00:00Z'),END=Date.parse('2027-01-05T12:00:00Z');
 const active=(now,enabled,reduced=false,hidden=false)=>enabled&&!reduced&&!hidden&&now>=START&&now<END;
 const budget=mobile=>({flakes:mobile?16:32,burst:mobile?16:28,interval:mobile?11000:8000,fps:30});
 if(typeof module!=='undefined'&&module.exports)module.exports={active,budget,START,END};
 if(typeof document==='undefined'||!document.body||typeof matchMedia!=='function'||typeof requestAnimationFrame!=='function')return;
 const root=document.documentElement,reduced=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(pointer: coarse),(max-width:680px)');
 let canvas,ctx,frame=0,w=0,h=0,t0=0,last=0,next=0,flakes=[],dots=[];
 const rand=(a,b)=>a+Math.random()*(b-a);
 function prefs(){return {snow:root.dataset.tlFestivalSnow!=='false',fireworks:root.dataset.tlFestivalFireworks!=='false'};}
 function enabled(){const p=prefs();return active(Date.now(),root.hasAttribute('data-tl-holiday-logo')&&(p.snow||p.fireworks),reduced.matches,document.hidden);}
 function resize(){
  if(!canvas)return;w=window.innerWidth;h=window.innerHeight;const r=Math.min(devicePixelRatio||1,1.5);
  canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);ctx.setTransform(r,0,0,r,0,0);
  const n=budget(mobile.matches).flakes;
  flakes=Array.from({length:n},()=>flake(true));dots=[];
 }
 function flake(first){return{x:rand(0,w),y:first?rand(0,h):-18,r:rand(1.2,3.2),speed:rand(13,34),drift:rand(-7,7),phase:rand(0,6.3)};}
 function burst(){
  const o=budget(mobile.matches),x=rand(w*.16,w*.84),y=rand(Math.max(54,h*.08),Math.min(h*.32,h-20)),colors=['#c99b43','#d66b87','#68a994','#9b8de1'];
  dots=Array.from({length:o.burst},(_,i)=>{const a=i/o.burst*Math.PI*2;const speed=rand(25,78);return{x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,age:0,life:rand(.65,1.3),color:colors[i%colors.length],size:rand(1.5,2.4)};});
 }
 function draw(time){
  frame=0;if(!enabled()){stop();return}
  const o=budget(mobile.matches),dt=Math.min((time-(t0||time))/1000,.09);t0=time;
  if(time-last<1000/o.fps){frame=requestAnimationFrame(draw);return}
  const delta=Math.min((time-(last||time))/1000,.09);last=time;ctx.clearRect(0,0,w,h);const p=prefs();
  if(p.snow){for(const f of flakes){f.y+=f.speed*delta;f.x+=(f.drift+Math.sin(time*.001+f.phase)*5)*delta;if(f.y>h+10)Object.assign(f,flake(false));if(f.x<0)f.x=w;else if(f.x>w)f.x=0;ctx.fillStyle='rgba(240,252,255,.75)';ctx.strokeStyle='rgba(93,156,177,.34)';ctx.lineWidth=.8;ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fill();ctx.stroke();}}
  if(p.fireworks){if(!next)next=time+1000;if(time>=next){burst();next=time+o.interval+rand(0,3000)}
   for(const d of dots){d.age+=delta;d.x+=d.vx*delta;d.y+=d.vy*delta;d.vy+=23*delta;d.vx*=.985;const a=Math.max(0,1-d.age/d.life);if(!a)continue;ctx.globalAlpha=a*.62;ctx.fillStyle=d.color;ctx.beginPath();ctx.arc(d.x,d.y,d.size*a+.5,0,Math.PI*2);ctx.fill();}
   ctx.globalAlpha=1;dots=dots.filter(d=>d.age<d.life);
  }else{dots=[];next=0;}
  frame=requestAnimationFrame(draw);
 }
 function stop(){if(frame)cancelAnimationFrame(frame);frame=0;if(canvas){canvas.remove();canvas=null;ctx=null}flakes=[];dots=[];t0=last=next=0;}
 function update(){if(!enabled()){stop();return}if(canvas)return;canvas=document.createElement('canvas');canvas.className='tl-festival-canvas';canvas.setAttribute('aria-hidden','true');document.body.append(canvas);ctx=canvas.getContext('2d');if(!ctx){stop();return}resize();frame=requestAnimationFrame(draw);}
 new MutationObserver(update).observe(root,{attributes:true,attributeFilter:['data-tl-holiday-logo','data-tl-festival-snow','data-tl-festival-fireworks']});
 document.addEventListener('visibilitychange',update);reduced.addEventListener?.('change',update);mobile.addEventListener?.('change',()=>{resize();update()});window.addEventListener('resize',resize,{passive:true});update();
})();
