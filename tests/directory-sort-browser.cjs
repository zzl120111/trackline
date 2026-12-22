const {chromium}=require('playwright'), fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const base=path.resolve(process.argv[2]??'../trackline-publish-base-2135'), candidate=path.resolve(__dirname,'..');
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 await page.route('http://trackline.test/**',async r=>{let f=decodeURIComponent(new URL(r.request().url()).pathname).slice(1);if(f.endsWith('/'))f+='index.html';let location=path.join(candidate,f);if(!fs.existsSync(location))location=path.join(base,f);if(!fs.existsSync(location))return r.fulfill({status:404,body:'missing'});return r.fulfill({status:200,body:fs.readFileSync(location),contentType:mime[path.extname(location)]??'application/octet-stream'});});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('http://trackline.test/artists/');await page.waitForSelector('#cards article');assert.equal(await page.locator('#directory-sort').inputValue(),'alpha');
 assert.equal(await page.locator('#cards article').count(),12);
 let all=[];for(let i=0;i<100;i++){all.push(...await page.locator('#cards article strong').allTextContents());if(await page.locator('#next').isDisabled())break;await page.locator('#next').click();}
 const firstNonLetter=all.findIndex(n=>/^[0-9+]/.test(n));assert.ok(firstNonLetter>0);assert.ok(all.slice(firstNonLetter).every(n=>/^[0-9+]/.test(n)));assert.match(all.at(-1),/^\+/);
 await page.selectOption('#directory-sort','generation');assert.match(await page.locator('#page').textContent(),/^1 \/ /);assert.match(await page.locator('#cards article').first().textContent(),/一代/);
 assert.match(page.url(),/sort=generation/);
 await page.locator('#term').fill('爻妹');await page.waitForFunction(()=>document.querySelector('#cards').textContent.includes('关联字/词：爻'));assert.match(await page.locator('#cards article').first().textContent(),/NMIXX/);
 await page.locator('#term').fill('O.O');await page.waitForFunction(()=>document.querySelector('#cards a[href*="track="]')||document.querySelector('#cards a[href*="song.html"]'));
 await page.selectOption('#record-type','member');await page.locator('#term').fill('LILY');await page.selectOption('#generation','四代');await page.waitForFunction(()=>document.querySelector('#cards a[href*="member-nmixx-lily"]'));assert.ok(await page.locator('#cards a[href*="member-nmixx-lily"]').count());
 await page.selectOption('#generation','');await page.selectOption('#record-type','song');await page.locator('#term').fill('O.O');await page.waitForFunction(()=>document.querySelector('#cards a[href*="track="]')||document.querySelector('#cards a[href*="song.html"]'));assert.ok((await page.locator('#cards').textContent()).includes('歌曲'));
 await page.setViewportSize({width:390,height:844});await page.locator('#term').fill('');await page.selectOption('#record-type','');await page.selectOption('#directory-sort','alpha');await page.waitForFunction(()=>document.querySelector('#cards article'));
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'mobile overflow');
 assert.deepEqual(errors,[]);console.log('PASS actual Chromium desktop/mobile directory, all pages A-Z→numeric→symbol, generation toggle, search reason, works, member filter, no page errors or mobile horizontal overflow.');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
