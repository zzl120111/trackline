'use strict';
const assert=require('node:assert/strict'),{isChristmasLocal}=require('../christmas.js');
for(const tz of ['Asia/Singapore','America/Los_Angeles','Pacific/Kiritimati','UTC','Asia/Seoul']){
 process.env.TZ=tz;
 assert(!isChristmasLocal(new Date(2026,11,24,23,59,59)),tz);
 assert(isChristmasLocal(new Date(2026,11,25,0,0,0)),tz);
 assert(isChristmasLocal(new Date(2026,11,25,23,59,59)),tz);
 assert(!isChristmasLocal(new Date(2026,11,26,0,0,0)),tz);
 assert(!isChristmasLocal(new Date(2026,0,25)),tz);
 assert(isChristmasLocal(new Date(2027,11,25)),tz);
}
process.env.TZ='Asia/Singapore';assert(isChristmasLocal(new Date('2026-12-24T16:30:00Z')));
process.env.TZ='America/Los_Angeles';assert(!isChristmasLocal(new Date('2026-12-24T16:30:00Z')));
assert(!isChristmasLocal(new Date(NaN)));
console.log('PASS five local timezone boundaries, yearly recurrence, one instant across timezones');
