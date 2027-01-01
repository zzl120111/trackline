'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),p=require('node:path'),vm=require('node:vm');
const root=p.resolve(__dirname,'..'),{normalize,svg,cssCursor,labels,localFestivalBurst}=require('../personalization.js');
test('festival cursors are permanent opt-in choices and old settings normalize without migration',()=>{
 assert.equal(labels.knot,'红金瑞结');assert.equal(labels.lantern,'流光花灯');
 assert.deepEqual(normalize({desktop:'orbit',mobile:'snow',hideNative:true,motion:false,trail:true,blur:true,snow:false,fireworks:false}),{desktop:'orbit',mobile:'snow',hideNative:true,motion:false,trail:true,blur:true,snow:false,fireworks:false});
 assert.deepEqual(normalize(null),{desktop:'native',mobile:'native',hideNative:false,motion:true,trail:false,blur:false,snow:true,fireworks:true});
 assert.equal(normalize({desktop:'knot',mobile:'lantern',hideNative:true}).hideNative,true);
 assert.equal(normalize({desktop:'native',mobile:'knot',hideNative:true}).hideNative,false);
 for(const k of ['knot','lantern','fireworks']){const s=svg(k);assert.match(s,/viewBox="0 0 32 32"/);assert.ok(s.length<6500);assert.doesNotMatch(s,/<(?:script|image|foreignObject)|href=/i);assert.ok(cssCursor(k).endsWith('16 16'))}
 assert.match(svg('knot'),/knot-gold/);assert.match(svg('lantern'),/lantern-core/);assert.match(svg('fireworks'),/fire-rays/);
});
test('click particle recipes keep fixed maximum budget, finite randomized motion and modest range',()=>{
 for(const kind of ['knot','lantern'])for(const touch of [false,true])for(const v of [0,.5,.9999]){
  const b=localFestivalBurst(kind,touch,()=>v);
  assert.equal(b.particles.length,touch?6:9);assert.equal(b.rings,kind==='lantern'?2:0);assert.ok(b.lifetime>=1100&&b.lifetime<=1550);
  for(const t of b.particles){assert.ok(Math.hypot(t.dx,t.dy)<48);assert.ok(t.size>=2&&t.size<=4.1);assert.ok(t.delay>=0&&t.delay<=85);assert.ok(Number.isFinite(t.rot));}
 }
 assert.equal(localFestivalBurst('native',false),null);
});
function setup(){
 const listeners={},windows={},bodyChildren=[],writes=[],timers=[],attrs={},styleProps={}; let modeNodes={};
 class Node{
  constructor(tag='div'){this.tag=tag;this.dataset={};this.children=[];this.attrs={};this.style={setProperty:(k,v)=>{styleProps[k]=v}};this.ev={};this.hidden=false;this.className='';}
  append(...children){for(const n of children){n.parent=this;this.children.push(n);if(this.tag==='body')bodyChildren.push(n);}}
  remove(){this.removed=true;this.parent&&(this.parent.children=this.parent.children.filter(n=>n!==this));}
  setAttribute(k,v){this.attrs[k]=v}
  getAttribute(k){return this.attrs[k]??null}
  addEventListener(k,f){(this.ev[k]??=[]).push(f)}
  trigger(k,e={}){for(const f of this.ev[k]??[])f({target:this,...e})}
  focus(){this.focused=true}contains(n){return n===this||this.children.includes(n)}
  replaceChildren(){this.children=[]}
  querySelector(s){if(s.startsWith('[data-value=')){const v=s.match(/"([^"]+)"/)?.[1];return this.children.find(n=>n.dataset.value===v)}return modeNodes[s]??null}
  querySelectorAll(s){return s==='[data-tl-mode]'?[modeNodes.mobile,modeNodes.desktop]:[]}
 }
 const body=new Node('body');const doc={body,documentElement:{dataset:attrs,style:{setProperty:(k,v)=>styleProps[k]=v}},createElement:tag=>new Node(tag),addEventListener(k,f){(listeners[k]??=[]).push(f)}};
 const sel=['.tl-personal-button','.tl-personal-panel','.tl-motion-toggle','.tl-hide-toggle','.tl-trail-toggle','.tl-blur-toggle','.tl-personal-preview','.tl-personal-grid','.tl-personal-pc-effects','.tl-personal-close','.tl-snow-toggle','.tl-fireworks-toggle','.tl-personal-label','.tl-personal-reset'];
 modeNodes=Object.fromEntries(sel.map(s=>[s,new Node()]));modeNodes.mobile=new Node();modeNodes.mobile.dataset.tlMode='mobile';modeNodes.desktop=new Node();modeNodes.desktop.dataset.tlMode='desktop';modeNodes['.tl-personal-panel'].hidden=true;
 const reduced={matches:false,addEventListener(){}},coarse={matches:false,addEventListener(){}};
 const ctx={document:doc,window:{addEventListener(k,f){(windows[k]??=[]).push(f)}},localStorage:{getItem:()=>JSON.stringify({desktop:'orbit',mobile:'snow',hideNative:true,motion:true,trail:true,blur:true,snow:false,fireworks:false}),setItem(k,v){writes.push(JSON.parse(v))}},matchMedia:q=>q.includes('reduced')?reduced:coarse,performance:{now:()=>10000},setTimeout:(f,t)=>{timers.push({f,t})}};
 vm.runInNewContext(fs.readFileSync(p.join(root,'personalization.js'),'utf8'),ctx);
 const emit=(k,e)=>{for(const fn of listeners[k]??[])fn(e)};
 return {doc,attrs,styleProps,modeNodes,writes,reduced,coarse,emit,bodyChildren,timers,Node};
}
test('native desktop/touch events honor chosen modes, hide, trail, blur, editable exclusion and reduced motion',()=>{
 const h=setup(),{modeNodes:n,attrs,writes}=h,grid=n['.tl-personal-grid'];assert.equal(writes.length,0);assert.equal(attrs.tlCursor,'orbit');assert.equal(attrs.tlHideNative,'true');assert.equal(attrs.tlFestivalSnow,'false');
 function choose(name){grid.children.find(x=>x.dataset.value===name).trigger('click')}
 choose('knot');assert.equal(attrs.tlCursor,'knot');assert.equal(attrs.tlHideNative,'true');assert.equal(writes.at(-1).trail,true);assert.equal(writes.at(-1).blur,true);
 n.mobile.trigger('click');choose('lantern');assert.equal(writes.at(-1).mobile,'lantern');assert.equal(writes.at(-1).desktop,'knot');
 const e={pointerType:'touch',target:{closest:()=>false},clientX:100,clientY:80,buttons:0};h.emit('pointerdown',e);
 let node=h.bodyChildren.find(n=>n.className.includes('tl-spark-lantern'));assert.ok(node);assert.equal(node.children.filter(n=>n.className==='tl-lantern-ring').length,2);assert.equal(node.children.filter(n=>n.className==='tl-local-festival-particle').length,6);assert.ok(h.timers.at(-1).t<=1590);
 h.emit('pointerdown',{...e,pointerType:'mouse'});node=h.bodyChildren.find(n=>n.className.includes('tl-spark-knot'));assert.ok(node);assert.equal(node.children.length,9);
 // User still controls cursor visibility; custom overlay responds and native remains recoverable.
 h.emit('pointermove',{...e,pointerType:'mouse'});const pointer=h.bodyChildren.find(n=>n.className==='tl-custom-pointer');assert.equal(pointer.hidden,false);
 const count=h.bodyChildren.length;h.reduced.matches=true;h.emit('pointerdown',e);assert.equal(h.bodyChildren.length,count);h.reduced.matches=false;
 h.emit('pointerdown',{...e,target:{closest:()=>true}});assert.equal(h.bodyChildren.length,count);
 h.emit('keydown',{key:'Escape'});assert.equal(attrs.tlHideNative,'false');
 n.desktop.trigger('click');choose('native');assert.equal(n['.tl-hide-toggle'].disabled,true);assert.equal(attrs.tlCursor,'native');assert.equal(attrs.tlHideNative,'false');
 assert.equal(n['.tl-trail-toggle'].disabled,true);assert.equal(n['.tl-blur-toggle'].disabled,true);
 assert.equal(n['.tl-trail-toggle'].checked,false);assert.equal(n['.tl-blur-toggle'].checked,false);
 n['.tl-trail-toggle'].checked=true;n['.tl-trail-toggle'].trigger('change');assert.equal(writes.at(-1).trail,false);assert.equal(n['.tl-trail-toggle'].checked,false);
 n['.tl-blur-toggle'].checked=true;n['.tl-blur-toggle'].trigger('change');assert.equal(writes.at(-1).blur,false);assert.equal(n['.tl-blur-toggle'].checked,false);
 const priorNative=h.bodyChildren.length;h.emit('pointermove',{...e,pointerType:'mouse'});assert.equal(h.bodyChildren.length,priorNative);
 choose('lantern');assert.equal(n['.tl-trail-toggle'].disabled,false);assert.equal(n['.tl-blur-toggle'].disabled,false);assert.equal(n['.tl-trail-toggle'].checked,false);

 // Timed cleanup eliminates transient nodes.
 for(const t of h.timers)t.f();assert.ok(h.bodyChildren.filter(n=>n.className.includes('tl-personal-spark')).every(n=>n.removed===true));
});
test('old fireworks preserved in settings and multi-layer page renderer keeps existing scope and budgets',()=>{
 const {active,budget,END,START}=require('../holiday-effects.js'),css=fs.readFileSync(p.join(root,'personalization.css'),'utf8'),fx=fs.readFileSync(p.join(root,'holiday-effects.js'),'utf8');
 assert.equal(budget(true).burst,18);assert.equal(budget(true).fps,20);assert.equal(budget(true,true).burst,12);assert.equal(budget(true,true).fps,15);assert.equal(budget(false).burst,32);assert.equal(budget(false).fps,30);
 assert.equal(active(START,true,true),false);assert.equal(active(END,true),false);assert.equal(active(START,false),false);
 assert.match(fx,/inner=i%3===0/);assert.match(fx,/smooth\*smooth/);assert.match(fx,/length:o\.burst/);assert.match(fx,/d\.age<d\.life\+d\.delay/);
 assert.match(css,/tl-click-firework::before/);assert.match(css,/tl-click-firework::after/);assert.match(css,/tl-lantern-ring\{[^}]*pointer-events:none/);assert.match(css,/prefers-reduced-motion:reduce[^]*tl-local-festival-particle/);
});

test('page-firework canvas actually renders and removes itself on disable, expiry and reduced motion',()=>{
 const events={},media={},attrs=new Set(['data-tl-holiday-logo']),calls={strokes:0,arcs:0,quadratics:0},nodes=[],raf=new Map();let now=Date.parse('2027-01-02T00:00:00Z'),seq=0;
 class FakeDate extends Date{static now(){return now}}
 const canvasCtx={setTransform(){},clearRect(){},save(){},restore(){},translate(){},rotate(){},beginPath(){},moveTo(){},lineTo(){},quadraticCurveTo(){calls.quadratics++},stroke(){calls.strokes++},arc(){calls.arcs++},fill(){}};
 const mk=()=>({className:'',style:{},setAttribute(){},getContext(){return canvasCtx},remove(){this.removed=true}});
 const root={dataset:{tlFestivalSnow:'false',tlFestivalFireworks:'true'},hasAttribute:k=>attrs.has(k)};
 const body={append(n){nodes.push(n)}};const doc={body,documentElement:root,hidden:false,createElement:mk,addEventListener(k,f){events[k]=f}};
 const win={innerWidth:1024,innerHeight:768,addEventListener(k,f){events['window:'+k]=f}};
 let update;
 const context={document:doc,window:win,devicePixelRatio:1,Date:FakeDate,matchMedia(q){return media[q]??=( {matches:false,addEventListener(k,f){this.listener=f}} )},requestAnimationFrame(f){const id=++seq;raf.set(id,f);return id},cancelAnimationFrame(id){raf.delete(id)},MutationObserver:class{constructor(f){update=f}observe(){}}};
 vm.runInNewContext(fs.readFileSync(p.join(rootPath(),'holiday-effects.js'),'utf8'),context);
 function rootPath(){return p.resolve(__dirname,'..')}
 assert.equal(nodes.length,1);assert.equal(nodes[0].className,'tl-festival-canvas');
 const tick=t=>{const it=raf.entries().next().value;if(it){raf.delete(it[0]);it[1](t)}};
 for(let t=1;t<=2500;t+=34)tick(t);
 assert.ok(calls.quadratics>0);assert.ok(calls.arcs>0);assert.ok(calls.strokes>0);
 const reduced=media['(prefers-reduced-motion: reduce)'];reduced.matches=true;reduced.listener();assert.equal(nodes[0].removed,true);assert.equal(raf.size,0);
 reduced.matches=false;reduced.listener();assert.equal(nodes.length,2);assert.equal(raf.size,1);
 now=Date.parse('2027-01-05T12:00:00Z');update();assert.equal(nodes[1].removed,true);assert.equal(raf.size,0);
 // No spring or lantern default selection starts the Christmas automatic canvas.
 attrs.delete('data-tl-holiday-logo');attrs.add('data-tl-theme-spring-festival');now=Date.parse('2027-02-02T02:00:00Z');update();assert.equal(nodes.length,2);
});
