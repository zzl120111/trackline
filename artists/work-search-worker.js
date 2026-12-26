'use strict';
// Same search implementation as the former main-thread path; no change to ranking or matching.
self.window=self;
const v=new URL(self.location.href).searchParams.get('v')??'1';
importScripts('search-pinyin.js?v='+encodeURIComponent(v),'work-search.js?v='+encodeURIComponent(v),'directory-sort.js?v='+encodeURIComponent(v));
let prepared,latestRequest;
self.onmessage=async ({data})=>{
 const {request,term,scope}=data;
 latestRequest=request;
 try{
  prepared??=fetch('work-index.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('work index');return r.json()}).then(window.TracklineWorkSearch.prepare);
  const rows=await prepared;
  // While the large initial index loads, ignore queued obsolete searches.
  if(request!==latestRequest)return;
  if(data.page!=null){const result=window.TracklineWorkSearch.page(rows,data,window.TracklineDirectorySort);self.postMessage({request,result});return;}
  const results=window.TracklineWorkSearch.search(rows,term,scope).map(({variants,...r})=>r);
  self.postMessage({request,results});
 }catch{self.postMessage({request,error:true});}
};
