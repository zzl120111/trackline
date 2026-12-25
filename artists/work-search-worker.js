'use strict';
// Same search implementation as the former main-thread path; no change to ranking or matching.
self.window=self;
const v=new URL(self.location.href).searchParams.get('v')??'1';
importScripts('search-pinyin.js?v='+encodeURIComponent(v),'work-search.js?v='+encodeURIComponent(v));
let prepared;
self.onmessage=async ({data})=>{
 const {request,term,scope}=data;
 try{
  prepared??=fetch('work-index.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('work index');return r.json()}).then(window.TracklineWorkSearch.prepare);
  const rows=await prepared;
  const results=window.TracklineWorkSearch.search(rows,term,scope).map(({variants,...r})=>r);
  self.postMessage({request,results});
 }catch{self.postMessage({request,error:true});}
};
