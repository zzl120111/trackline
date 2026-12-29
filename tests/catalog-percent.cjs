'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const src=fs.readFileSync('catalog-stats.js','utf8');
const f=src.match(/pct=(\(x,y\)=>\{[^\n]+\});/)[1];const pct=vm.runInNewContext(f);
assert.equal(pct(21579,21580),'<100%');assert.equal(pct(83761,83765),'<100%');assert.equal(pct(21636,21636),'100.00%');assert.equal(pct(21625,21636),'99.95%');assert.equal(pct(0,0),'待核');assert.equal(pct(100,99),'待核');assert.equal(pct(0,12),'0.00%');console.log('PASS near-complete never rounds to false 100%; exact positive denominators only');
