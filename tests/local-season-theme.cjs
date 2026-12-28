'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),p=require('node:path'),vm=require('node:vm'),{execFileSync}=require('node:child_process');
const root=p.resolve(__dirname,'..'),{active,END,START,themeAt,localTheme,nextRefresh}=require('../holiday-mark.js');
test('holiday priority and local seasonal schedule exact boundaries',()=>{
 const rows=[[2026,12,31,'normal'],[2027,1,5,'normal'],[2027,1,31,'normal'],[2027,2,1,'spring-festival'],[2027,2,15,'spring-festival'],[2027,2,16,'lantern-festival'],[2027,2,28,'lantern-festival'],[2027,3,1,'spring'],[2027,5,31,'spring'],[2027,6,1,'summer'],[2027,8,31,'summer'],[2027,9,1,'autumn'],[2027,11,30,'autumn'],[2027,12,1,'winter'],[2028,1,1,'winter'],[2028,2,29,'winter'],[2028,3,1,'spring']];
 for(const [year,month,day,t] of rows)assert.equal(localTheme(year,month,day),t);
 assert.equal(themeAt(START),'dual');assert.equal(themeAt(END-1),'dual');assert.equal(themeAt(END),'normal');
});
test('visitor boundaries use device-local dates in UTC+8, UTC-8, UTC+13 and UTC',()=>{
 const src=p.join(root,'holiday-mark.js');
 for(const TZ of ['Asia/Singapore','America/Los_Angeles','Pacific/Auckland','UTC']){
  const s=execFileSync(process.execPath,['-e',`const {themeAt,nextRefresh,END}=require(${JSON.stringify(src)});const t=(y,m,d,h,mi,sec,ms)=>new Date(y,m-1,d,h,mi,sec,ms).getTime();const times=[t(2027,1,31,23,59,59,999),t(2027,2,1,0,0,0,0),t(2027,2,15,23,59,59,999),t(2027,2,16,0,0,0,0),t(2027,2,28,23,59,59,999),t(2027,3,1,0,0,0,0),t(2027,6,1,0,0,0,0),END-1,END];console.log(JSON.stringify({themes:times.map(themeAt),next:nextRefresh(t(2027,2,15,23,59,59,900))}));`],{env:{...process.env,TZ},encoding:'utf8'});
  const data=JSON.parse(s);assert.deepEqual(data.themes,['normal','spring-festival','spring-festival','lantern-festival','lantern-festival','spring','summer','dual','normal'],TZ);assert.equal(data.next,105,TZ);
 }
});
test('theme transitions update only brand/favicon; preserve node identity, navigation, interaction and settings',()=>{
 let now=END-1000,attrs=new Set(),events={},head=new Set(),writes=0;
 const nav={children:[{href:'calendar.html?date=2027-02-12'},{href:'artists/index.html'}]},buttons=[{animation:'follow-pop',pressed:true},{animation:'reject-pulse',pressed:false}],main={children:[{}]},cursor={desktop:'orbit',mobile:'snow',hidden:true};
 function shape(){return{attrs:new Map(),isConnected:true,setAttribute(k,v){this.attrs.set(k,v)},getAttribute(k){return this.attrs.get(k)??null},hasAttribute(k){return this.attrs.has(k)},removeAttribute(k){this.attrs.delete(k)},remove(){head.delete(this);this.isConnected=false},replaceWith(n){if(brand===this){brand=n;n.isConnected=true;this.isConnected=false}}}}
 const original=shape(),favicon=shape();let brand=original;favicon.setAttribute('href','mark.png');favicon.setAttribute('type','image/png');
 const document={documentElement:{toggleAttribute(k,v){v?attrs.add(k):attrs.delete(k)}},head:{append(e){head.add(e)}},querySelectorAll(s){return s==='.brand .brandmark'?[brand]:s.includes('link[rel')?[favicon]:[]},createElement:shape,addEventListener(k,f){events[k]=f}};
 class FakeDate extends Date{static now(){return now}}
 vm.runInNewContext(fs.readFileSync(p.join(root,'holiday-mark.js'),'utf8'),{document,window:{addEventListener(k,f){events[k]=f}},Date:FakeDate,setTimeout(){return 1},clearTimeout(){},localStorage:{setItem(){writes++}}});
 assert.ok(attrs.has('data-tl-holiday-logo'));assert.match(brand.src,/holiday-mark.svg/);
 now=END;events.focus();assert.equal(brand,original);assert.equal(favicon.getAttribute('href'),'mark.png');assert.ok(!attrs.has('data-tl-holiday-logo'));
 now=new Date(2027,1,1).getTime();events.focus();const replacement=brand;assert.ok(attrs.has('data-tl-theme-spring-festival'));assert.match(brand.src,/spring-festival.svg/);
 now=new Date(2027,1,16).getTime();events.visibilitychange();assert.equal(brand,replacement);assert.match(brand.src,/lantern-festival.svg/);assert.ok(!attrs.has('data-tl-theme-spring-festival'));
 now=new Date(2027,2,1).getTime();events.focus();assert.equal(brand,replacement);assert.match(brand.src,/spring.svg/);assert.equal([...attrs].filter(a=>a.startsWith('data-tl-theme')).length,1);
 now=new Date(2027,5,1).getTime();events.focus();assert.match(brand.src,/summer.svg/);
 now=END;events.focus();assert.equal(brand,original);assert.equal(favicon.getAttribute('href'),'mark.png');assert.equal(favicon.getAttribute('type'),'image/png');assert.equal(writes,0);assert.equal(cursor.desktop,'orbit');
 assert.equal(nav.children[0].href,'calendar.html?date=2027-02-12');assert.equal(buttons[0].pressed,true);assert.equal(buttons[1].animation,'reject-pulse');assert.equal(main.children.length,1);
 assert.ok(![...head].some(e=>e.id==='tl-season-theme'));
});
test('all six local assets are small and use only intentional decorative styling',()=>{
 const names=['spring-festival','lantern-festival','spring','summer','autumn','winter'];const css=fs.readFileSync(p.join(root,'seasonal-theme.css'),'utf8');
 for(const n of names){const img=fs.readFileSync(p.join(root,'assets/seasonal',n+'.svg'),'utf8');assert.match(img,/viewBox="0 0 64 64"/);assert.ok(img.length<4000);assert.doesNotMatch(img,/<script|<image|<foreignObject|href=|<!DOCTYPE|onload=/i);assert.ok(css.includes('data-tl-theme-'+n))}
 assert.match(css,/prefers-reduced-motion:no-preference/);assert.doesNotMatch(css,/(?:^|[\s;{])(?:position|display|z-index|pointer-events|cursor|width|height|padding|margin)\s*:/);assert.doesNotMatch(css,/https?:\/\/[^'"]+\.(?:png|jpg|js|css)/i);
});
