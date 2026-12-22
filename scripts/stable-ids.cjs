'use strict';
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const h=(tag,parts)=>tag+createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0,20);
const fields=(o,keys)=>keys.map(k=>o[k]??null);
function assign(k,d){const albums=new Set();for(const r of d.releases){
 const id=r.routeId??h('e',[k,...fields(r,['source','date','title'])]);if(!/^e[0-9a-f]{20}$/.test(id)||albums.has(id))throw Error('Ambiguous edition '+k+' '+r.title);albums.add(id);r.routeId=id;
 const songs=new Set();for(const t of r.tracks){const id2=t.routeId??h('t',[id,...fields(t,['url','disc','number','title','credit'])]);if(!/^t[0-9a-f]{20}$/.test(id2)||songs.has(id2))throw Error('Ambiguous track '+k+' '+t.title);songs.add(id2);t.routeId=id2;}
}return d}
const walk=(p)=>fs.readdirSync(path.join(p,'releases')).filter(f=>/^[a-z0-9-]+\.json$/.test(f)).sort();
function seed(roots){const out={};for(const p of roots)for(const f of walk(p)){const k=f.slice(0,-5),rs=assign(k,JSON.parse(fs.readFileSync(path.join(p,'releases',f)))).releases,idx=out[k]??(out[k]=[]);rs.forEach((r,i)=>{const pair=[r.routeId,r.tracks.map(t=>t.routeId)],row=idx[i]??(idx[i]=[]);if(!row.some(x=>JSON.stringify(x)===JSON.stringify(pair)))row.push(pair)})}return out}
function build(p){const hist=JSON.parse(fs.readFileSync(path.join(__dirname,'positional-routes-v1.json'),'utf8'));const tp=path.join(__dirname,'historical-work-labels-v1.json'),labels=fs.existsSync(tp)?JSON.parse(fs.readFileSync(tp,'utf8')):{};for(const f of walk(p)){const k=f.slice(0,-5),file=path.join(p,'releases',f),old=fs.readFileSync(file,'utf8'),d=assign(k,JSON.parse(old));d.routeHistory=hist[k]??[];if(labels[k])d.historicalWorkLabels=labels[k];else delete d.historicalWorkLabels;const t=JSON.stringify(d,null,2)+'\n';if(t!==old)fs.writeFileSync(file,t)}}
if(require.main===module){const [mode,...args]=process.argv.slice(2);if(mode==='seed'){fs.writeFileSync(args[0],JSON.stringify(seed(args.slice(1)))+'\n')}else if(mode==='build')build(args[0]);else throw Error('expected seed or build')}
module.exports={assign,build}
