'use strict';
// Profile shards are loaded with ordinary script tags. Keep the assignment
// synchronous and self-contained. Source JSON and the full database stay intact.
function unpackMetadata(base64,size){
 const src=atob(base64),bytes=new Uint8Array(size);
 let n=0,p=0;
 while(p<src.length){
  const t=src.charCodeAt(p++);
  if(t<128)for(let j=0;j<=t;j++)bytes[n++]=src.charCodeAt(p++);
  else{
   const d=src.charCodeAt(p++)*256+src.charCodeAt(p++);
   if(!d||d>n)throw Error('Invalid reference');
   for(let j=0;j<t-125;j++){bytes[n]=bytes[n-d];n++}
  }
 }
 if(n!==size||p!==src.length)throw Error('Invalid profile data');
 return new TextDecoder().decode(bytes);
}
// 0..127 => 1..128 literal bytes. 128..255 => a 3..130 byte
// back-reference with an unsigned 16-bit, big-endian distance.
function packMetadata(buf){
 const out=[],chains=new Map(),prev=new Int32Array(buf.length);let start=0;
 function put(i){
  if(i+2>=buf.length)return -1;
  const k=buf[i]*65536+buf[i+1]*256+buf[i+2];
  const x=chains.get(k)??-1;prev[i]=x;chains.set(k,i);return x;
 }
 function literal(i){
  while(start<i){
   const end=Math.min(i,start+128);out.push(end-start-1);
   while(start<end)out.push(buf[start++]);
  }
 }
 for(let i=0;i<buf.length;){
  let m=put(i),length=3,distance=0;
  const limit=Math.min(130,buf.length-i);
  for(let tries=0;tries<48&&m>=0&&i-m<=65535;tries++,m=prev[m]){
   let n=3;
   while(n<limit&&buf[m+n]===buf[i+n])n++;
   if(n>length){length=n;distance=i-m;if(n===limit)break}
  }
  if(!distance){i++;continue}
  literal(i);out.push(length+125,distance>>8,distance&255);
  for(let j=1;j<length;j++)put(i+j);
  i+=length;start=i;
 }
 literal(buf.length);
 return Buffer.from(out).toString('base64');
}
function metadataPayload(projection){
 const json=JSON.stringify(projection),head='window.TracklineMetaData=',plain=head+json+';\n';
 if(Buffer.byteLength(json)<1450)return plain;
 const size=Buffer.byteLength(json),b64=packMetadata(Buffer.from(json));
 if(unpackMetadata(b64,size)!==json)throw Error('Profile metadata round trip failed');
 const reader=unpackMetadata.toString().replace(/\n */g,' ');
 const packed=head+'JSON.parse(('+reader+')("'+b64+'",'+size+'));\n';
 return Buffer.byteLength(packed)<Buffer.byteLength(plain)?packed:plain;
}
module.exports={metadataPayload,packMetadata,unpackMetadata};