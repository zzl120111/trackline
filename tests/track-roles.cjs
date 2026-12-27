'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=p=>fs.readFileSync(p,'utf8');
const types=read('release-types.js');
const c={window:{},URL};vm.runInNewContext(types,c);
const role=c.window.TracklineTrackRoles;
const known={routeId:'t'+'a'.repeat(20),title:'Known song',number:3,trackRole:{code:'title',source:'https://example.test/official',additionalCodes:['pre-release','title','bad'],note:'<safe>'}};
const none={routeId:'t'+'b'.repeat(20),title:'Unverified song',number:1};
assert.equal(role.normalize(none).codes[0],'unknown');
assert.equal(role.normalize({trackRole:{code:'title',source:'javascript:alert(1)'}}).codes[0],'unknown');
assert.equal(role.normalize({trackRole:{code:'b-side'}}).codes[0],'unknown');
assert.equal(role.normalize({trackRole:{code:'constructor',source:'https://example.test'}}).codes[0],'unknown');
assert.deepEqual(Array.from(role.normalize(known).codes),['title','pre-release']);
assert.match(role.render(known,true),/主打曲.*先行曲.*定位出处.*&lt;safe&gt;/);
assert.equal(role.render(none,true),'');assert.equal(role.render(none),'');
const edition={routeId:'e'+'c'.repeat(20),title:'Test Edition',date:'2020-01-01',credit:'Test Artist',type:'ep',full:true,tracks:[none,known]},catalog={artistId:'artist-test',artist:'Test Artist',releases:[edition]};
const settle=()=>new Promise(r=>setImmediate(r));
async function detail(track){const root={innerHTML:''},ctx={window:{},URL,URLSearchParams,document:{querySelector:()=>root},location:{search:'?artist=test&id='+edition.routeId+(track?'&track='+track.routeId:'')},fetch:async()=>({ok:true,json:async()=>catalog})};vm.runInNewContext(types,ctx);vm.runInNewContext(read('release.js'),ctx);await settle();return root.innerHTML;}
class El{constructor(){this.innerHTML='';this.value='';this.style={};this.events={}}addEventListener(e,f){this.events[e]=f}focus(){}scrollIntoView(){}}
async function artist(){const area=new El(),els=new Map();area.dataset={catalog:'test'};area.before=()=>{};area.querySelector=s=>{if(!els.has(s))els.set(s,new El());return els.get(s)};const ctx={window:{},URL,document:{querySelector:()=>area,createElement:()=>({style:{},insertAdjacentHTML(){}})},fetch:async u=>({ok:true,json:async()=>u.includes('releases/')?catalog:{}}),requestAnimationFrame:f=>{f();return 1},cancelAnimationFrame:()=>{}};vm.runInNewContext(types,ctx);vm.runInNewContext(read('artist-releases.js'),ctx);await settle();const results=els.get('#release-results'),open=new El(),target=new El();open.id='release-entry-0';open.open=true;open.querySelector=()=>target;results.events.toggle({target:open});return target.innerHTML;}
(async()=>{const album=await detail();assert.match(album,/Unverified song/);assert.doesNotMatch(album,/定位待核/);assert.match(album,/Known song.*主打曲.*先行曲/);assert.match(await detail(known),/发行内定位：.*主打曲.*定位出处/);assert.doesNotMatch(await detail(none),/发行内定位：|定位待核/);const ar=await artist();assert.match(ar,/Unverified song.*Known song.*主打曲.*先行曲/);assert.doesNotMatch(ar,/定位待核/);console.log('PASS shared role registry, evidence validation & escaping, unknown first song not inferred, artist expanded list, release & recording details')})().catch(e=>{console.error(e);process.exitCode=1});
