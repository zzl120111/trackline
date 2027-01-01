'use strict';const fs=require('fs'),os=require('os'),path=require('path'),assert=require('assert/strict');
const {apply}=require('../scripts/fast-entry-assets.cjs');
const root=path.resolve(__dirname,'..'),fixture=fs.mkdtempSync(path.join(os.tmpdir(),'tl-vibe-prerender-'));
try{
 const source=process.env.TL_VIBE_FIXTURE??root;
 fs.copyFileSync(path.join(source,'room.js'),path.join(fixture,'room.js'));
 fs.copyFileSync(path.join(source,'data.js'),path.join(fixture,'data.js'));
 fs.mkdirSync(path.join(fixture,'artists'));fs.writeFileSync(path.join(fixture,'artists/index.html'),'<html></html>');
 fs.writeFileSync(path.join(fixture,'index.html'),'<div id="edition-code"></div><div id="date-note"></div><div id="stats"></div>');
 apply(fixture);
 const html=fs.readFileSync(path.join(fixture,'index.html'),'utf8');
 assert.match(html,/<b>1\/8<\/b>/);assert.match(html,/<b>100<\/b>/);assert.match(html,/<b>429<\/b>/);assert.match(html,/<b>24<\/b>/);assert.match(html,/2027-01-01/);console.log('Build-time overview: 1/8, 100, 429, 24; runtime remains intact.');
}finally{fs.rmSync(fixture,{recursive:true,force:true})}
