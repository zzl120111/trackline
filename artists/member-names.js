'use strict';
/* One public, sourced name record is shared by every group and member view. */
(()=>{
 const root=document.querySelector('main');if(!root)return;
 const pageKey=value=>{try{const u=new URL(value,location.href);if(u.origin!==location.origin||!u.pathname.startsWith(location.pathname.slice(0,location.pathname.lastIndexOf('/')+1)))return '';const key=u.pathname.split('/').pop().replace(/\.html$/,'');return /^(?:member|artist)-[a-z0-9-]+$/.test(key)?key:''}catch{return ''}};
 const safeRecord=(x)=>{try{return x&&typeof x.name==='string'&&/[\u3400-\u9fff]/u.test(x.name)&&typeof x.label==='string'&&new URL(x.source).protocol==='https:'?x:null}catch{return null}};
 const norm=x=>String(x??'').normalize('NFKC').replace(/\s+/g,'');
 function apply(records){
  const rows=new Map(Object.entries(records??{}));
  for(const section of root.querySelectorAll('section')){
   const h=section.querySelector('h2')?.textContent??'';
   if(!/成员|阵容/.test(h))continue;
   for(const a of section.querySelectorAll('li > a[href], dd > a[href]')){
    const key=pageKey(a.getAttribute('href'));const record=safeRecord(rows.get(key));if(!record||a.querySelector('.member-chinese-name'))continue;
    // Only the member's own link is extended, never cited source links or namesakes.
    if(norm(a.parentElement?.textContent).includes(norm(record.name)))continue;
    const span=document.createElement('span');span.className='member-chinese-name';span.lang='zh-Hans';span.textContent='（'+record.name+'）';a.append(span);
   }
  }
  const record=safeRecord(rows.get(pageKey(location.href)));
  if(!record||!pageKey(location.href).startsWith('member-'))return;
  const dl=root.querySelector('section dl');if(!dl)return;
  const present=[...dl.querySelectorAll('dt')].find(dt=>/中文名|其他写法/.test(dt.textContent)&&norm(dt.nextElementSibling?.textContent).includes(norm(record.name)));
  if(present){
   const dd=present.nextElementSibling;
   if(!dd.querySelector('[data-official-name-source]')){
    const src=document.createElement('a');src.href=record.source;src.target='_blank';src.rel='noopener noreferrer';src.dataset.officialNameSource='1';src.textContent=record.label;const small=document.createElement('small');small.append(' · ',src);dd.append(small);
   }
   return;
  }
  const dt=document.createElement('dt');dt.textContent='官方中文名';const dd=document.createElement('dd');dd.textContent=record.name;
  const src=document.createElement('a');src.href=record.source;src.target='_blank';src.rel='noopener noreferrer';src.dataset.officialNameSource='1';src.textContent=record.label;
  const small=document.createElement('small');small.append(' · ',src);dd.append(small);dl.append(dt,dd);
 }
 window.TracklineMemberNames={apply};
 const url=new URL('member-chinese-names.json',location.href);
 const revision=window.TracklineMetaData?.profileData?.namesRevision;
 const versioned=/^[a-f0-9]{16}$/.test(revision||'');
 if(versioned)url.searchParams.set('v',revision);
 fetch(url,{cache:versioned?'default':'no-cache'}).then(r=>r.ok?r.json():null).then(x=>{if(x?.records)apply(x.records)}).catch(()=>{});
})();
