'use strict';
(()=>{
const q=document.getElementById('q'),count=document.getElementById('count'),select=document.getElementById('ytm-week'),tbody=document.querySelector('#ytm-chart tbody'),status=document.getElementById('ytm-load');
if(!q||!count||!select||!tbody||!status)return;
const params=new URLSearchParams(location.search),rank=/^(?:[1-9]|[1-9][0-9]|100)$/.test(params.get('rank')??'')?+params.get('rank'):null,requested=params.get('week');
const validDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v??'')&&Number.isFinite(Date.parse(v+'T00:00:00Z'));
const norm=s=>String(s??'').normalize('NFKC').toLocaleLowerCase().trim();
const fmt=v=>Number.isInteger(v)?v.toLocaleString('zh-CN'):'—';
function filter(){const needle=norm(q.value);let n=0;for(const row of tbody.rows){row.hidden=!norm(row.cells[1]?.textContent).includes(needle);if(!row.hidden)n++}count.textContent=n+' / '+tbody.rows.length}
q.addEventListener('input',filter);
let serial=0;
const api=async f=>{const x=await fetch(f,{cache:'no-cache'});if(!x.ok)throw Error('archive');return x.json()};
function cell(value,tag='td'){const td=document.createElement(tag);td.textContent=String(value??'—');return td}
function safeSource(url){try{const u=new URL(url);if(u.protocol==='https:'&&['charts.youtube.com','www.chartradar.app','chartradar.app'].includes(u.hostname))return u.href}catch{}return null}
async function render(entry,targetRank,update=true){const seq=++serial;status.textContent='读取所选周榜…';select.disabled=true;try{
 const d=await api(entry.file);if(seq!==serial)return;
 if(d.platform!=='YouTube Music KR'||d.chart!=='Weekly Top Songs'||d.region!=='KR'||d.periodEnd!==entry.periodEnd||d.periodStart!==entry.periodStart||d.rows?.length!==100||!d.rows.every((r,i)=>r.rank===i+1&&r.title&&r.artist&&Number.isInteger(r.views)))throw Error('invalid archive');
 if(Boolean(d.referenceOnly)!==Boolean(entry.referenceOnly))throw Error('archive label mismatch');
 const ref=!!d.referenceOnly;
 document.getElementById('ytm-kind').textContent=ref?'韩国区 · 历史周榜参考':'韩国区 · 独立官方周榜';
 const period=document.getElementById('ytm-period');period.replaceChildren();const strong=document.createElement('strong');strong.textContent=d.periodStart+' — '+d.periodEnd;period.append(strong,document.createTextNode(' · 100 个实际榜位'+(ref?'（第三方参考，不作官方排名）':'')));
 const a=document.getElementById('ytm-source'),href=safeSource(d.source);
 if(href){a.href=href;a.hidden=false;a.textContent=ref?'参考来源 ↗':'官方来源 ↗'}else{a.hidden=true;a.removeAttribute('href')}
 document.getElementById('ytm-json').href=entry.file;
 const frag=document.createDocumentFragment();
 for(const r of d.rows){const tr=document.createElement('tr');tr.id='rank-'+r.rank;tr.className='ytm-row-target';if(r.rank===targetRank)tr.dataset.hit='1';
 const td=cell(''),name=document.createElement('strong');name.textContent=r.title;
 const artist=document.createElement('span');artist.className='artist';artist.textContent=r.artist;
 td.append(name,artist);if(r.identityAmbiguous){const note=document.createElement('small');note.textContent='同名榜位，保持独立';td.append(note)}
 tr.append(cell(r.rank),td,cell(r.lastWeek??'—'),cell(r.weeks??'—'),cell(fmt(r.views)));frag.append(tr)}
 tbody.replaceChildren(frag);q.value='';filter();select.value=entry.periodEnd;status.textContent=ref?'参考榜期已载入':'官方榜期已载入';
 if(update){const u=new URL(location.href);u.searchParams.set('week',entry.periodEnd);if(targetRank)u.searchParams.set('rank',String(targetRank));else u.searchParams.delete('rank');history.replaceState(null,'',u)}
 if(targetRank)requestAnimationFrame(()=>document.getElementById('rank-'+targetRank)?.scrollIntoView({block:'center',behavior:'auto'}));
 }catch{if(seq===serial)status.textContent='无法读取此历史周榜；已保留上一次正确数据，未用其他日期填充。'}finally{if(seq===serial)select.disabled=false}}
(async()=>{try{const m=await api('ytm-kr-index.json');if(m.platform!=='YouTube Music KR'||!Array.isArray(m.periods)||m.periods.length<1)throw Error('bad index');const allEntries=m.periods.filter(e=>validDate(e.periodEnd)&&validDate(e.periodStart)&&e.file==='ytm-kr-'+e.periodEnd+'.json'&&e.count===100).sort((a,b)=>b.periodEnd.localeCompare(a.periodEnd));const entries=allEntries.slice(0,7);const historical=allEntries.find(e=>e.periodEnd===requested);if(historical&&!entries.some(e=>e.periodEnd===historical.periodEnd))entries.push(historical);if(!entries.length)throw Error('empty');for(const e of entries){const option=document.createElement('option');option.value=e.periodEnd;option.textContent=e.periodStart+' — '+e.periodEnd+(e.referenceOnly?' · 参考':' · 官方');select.append(option)}const e=entries.find(e=>e.periodEnd===requested)||entries[0];select.value=e.periodEnd;select.addEventListener('change',()=>{const e=entries.find(e=>e.periodEnd===select.value);if(e)render(e,null)});await render(e,requested&&requested!==e.periodEnd?null:rank,false);if(requested&&!entries.some(e=>e.periodEnd===requested))status.textContent='该榜期尚未纳入历史索引，显示最新真实榜期。';}catch{status.textContent='历史索引读取失败；仍保留当前页面公布的榜单。';select.disabled=true}})();
})();
