'use strict';
(()=>{
 const root=document.querySelector('#member-related-works');
 if(!root)return;
 const norm=x=>String(x??'').normalize('NFKC').toUpperCase().replace(/[\p{P}\p{S}\s]/gu,'');
 const member=norm(root.dataset.memberCredit);
 const includes=x=>String(x??'').split(/\s*[/,&]\s*/).some(n=>norm(n)===member);
 const catalogs=String(root.dataset.relatedCatalogs??'').split(',').filter(k=>/^[a-z0-9-]+$/.test(k));
 const make=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;return node};
 const list=make('ul','');
 Promise.allSettled(catalogs.map(key=>fetch('../releases/'+key+'.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('catalog');return r.json()}).then(d=>({
  key,rows:d.releases.flatMap((r,i)=>(r.tracks??[]).map((t,j)=>({r,i,t,j})).filter(({t})=>includes(t.credit)))
 })))).then(results=>{
  for(const result of results){if(result.status!=='fulfilled')continue;
   const {key,rows}=result.value;
   for(const {r,i,t,j} of rows){
    const li=make('li',''),a=make('a',t.title);
    a.href='../release.html?artist='+key+'&id='+i+'&track='+j;li.append(a,document.createTextNode(' · '+r.title+' · '+(r.date??'日期待核')));list.append(li);
   }
  }
  const status=root.querySelector('p');
  status.textContent=list.childNodes.length?'下列曲目按实际署名链接原曲库，不复制发行。':'暂无已核实的关联曲目。';
  if(results.some(r=>r.status==='rejected'))status.textContent+=' 部分关联资料未能读取。';
  if(list.childNodes.length)root.append(list);
 });
})();
