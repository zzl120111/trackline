const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
class D extends Date{constructor(...x){super(...(x.length?x:['2026-12-22T00:05:00']));}}
const ids=['calendar','days','selected-date','month','events','event-filter','event-view','today-local','prev-month','next-month','event-form','event-title','event-time','event-feedback'];
const n=Object.fromEntries(ids.map(k=>['#'+k,{value:'',selectedOptions:[{textContent:'整月'}],listeners:{},addEventListener(e,cb){this.listeners[e]=cb}}]));
const win={RoomData:{date:'2026-12-21',charts:[],calendar:[
{date:'2026-12-21',kind:'schedule',title:'昨天的活动',artist:'A'},
{date:'2026-12-22',kind:'schedule',title:'今天的独奏',artist:'A'},
{date:'2026-12-22',kind:'release',title:'新专辑',artist:'A'},
{date:'2026-12-28',kind:'schedule',title:'未来活动',artist:'A'}]},
RoomCalendar:{birthdays:[{id:'a',date:'2000-12-22',stage:'甲',artist:'A'}],debuts:[{id:'a',date:'2011-12-22',artist:'A'}]},addEventListener(){}};
const c=vm.createContext({window:win,document:{querySelector:k=>n[k]??null},localStorage:{getItem:()=>null},Date:D,URL});
for(const p of ['event-status.js','room.js'])vm.runInContext(fs.readFileSync(p,'utf8'),c);
let html=n['#events'].innerHTML;
for(const t of ['event-today','kind-birthday','kind-debut','kind-release','kind-schedule','今天'])assert.ok(html.includes(t),t);
assert.ok(html.indexOf('甲 的生日')<html.indexOf('出道 15 周年')&&html.indexOf('出道 15 周年')<html.indexOf('新专辑')&&html.indexOf('新专辑')<html.indexOf('今天的独奏'));
assert.ok(n['#days'].innerHTML.includes('aria-current="date"')&&n['#days'].innerHTML.includes('dot kind-birthday'));
n['#event-view'].value='month';n['#event-view'].listeners.change();
html=n['#events'].innerHTML; assert.ok(html.indexOf('今天的独奏')<html.indexOf('未来活动')&&html.indexOf('未来活动')<html.indexOf('昨天的活动'));
assert.ok(html.includes('6 天后')&&html.includes('昨天')&&html.includes('event-group event-past'));
n['#event-filter'].value='birthday';n['#event-filter'].listeners.change();
assert.ok(n['#events'].innerHTML.includes('甲 的生日')&&!n['#events'].innerHTML.includes('新专辑'));
assert.equal(win.TracklineEventStatus.info('2027-01-05','2026-12-22').label,'14 天后');
assert.equal(win.TracklineEventStatus.info('2027-01-01','2027-01-02').label,'昨天');
console.log('Passed: date layers, type priority, grid, filters and rollover.');
