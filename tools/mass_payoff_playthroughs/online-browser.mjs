/** Server-free production-build browser smoke test. See online-infrastructure/README.md. */
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const repo=fileURLToPath(new URL('../../',import.meta.url));
import {readFile,mkdir} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH??'/usr/bin/google-chrome',args:['--no-sandbox']});
const dir=repo+'planning/mass-payoff/online-infrastructure';
try{
 const page=await browser.newPage({viewport:{width:1440,height:1100}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://mass-payoff.test/**',async route=>{const path=new URL(route.request().url()).pathname.replace('/gravity-games/','');const file=repo+'dist/'+(path||'index.html');try{await route.fulfill({body:await readFile(file),contentType:file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.svg')?'image/svg+xml':'text/html'});}catch{await route.fulfill({status:404,body:'Missing'});}});
 await page.goto('https://mass-payoff.test/gravity-games/#mass-payoff');await page.locator('.mp-flight-chart').waitFor();
 await page.locator('[data-tab="transport"]').click();await page.locator('[data-action="launch"]').click();
 await page.locator('[data-tab="map"]').first().click();await page.locator('[data-map-flight]').click();assert.match(await page.locator('[data-flight-details]').innerText(),/Cargo aboard/);
 await page.locator('[data-speed="3600"]').click();const position=await page.locator('[data-map-flight]').getAttribute('style');await page.locator('[data-action="pause"]').click();await page.waitForTimeout(700);assert.notEqual(await page.locator('[data-map-flight]').getAttribute('style'),position);await page.locator('[data-action="pause"]').click();
 await page.locator('[data-import]').setInputFiles(dir+'/browser-fixture-save.json');await page.getByRole('status').filter({hasText:'Backup loaded'}).waitFor();
 await page.locator('[data-tab="processors"]').click();assert.match(await page.locator('body').innerText(),/Online infrastructure/);assert.equal(await page.locator('.mp-error').count(),0);
 const config=page.locator('details').filter({has:page.locator('[data-auto="online-plasma-arc-plant"]')}).first();await config.locator('summary').first().click();
 const rows=config.locator('[data-auto-row]');const original=await rows.first().getAttribute('data-recipe-id');await config.locator('[data-order][data-direction="1"]').first().click();assert.notEqual(await rows.first().getAttribute('data-recipe-id'),original);await config.locator('[data-reset-auto]').click();assert.equal(await rows.first().getAttribute('data-recipe-id'),original);
 await config.locator('[data-auto]').click();assert.match(await config.locator('[data-auto]').innerText(),/off/);await config.locator('[data-auto]').click();
 await page.locator('[data-action="run-batch"]').click();assert.ok(await page.locator('[data-cancel-batch]').count()>0);await page.locator('[data-cancel-batch]').first().click();assert.equal(await page.locator('[data-cancel-batch]').count(),0);
 await page.locator('[data-tab="blueprints"]').click();assert.equal(await page.locator('[data-action="solution"]').isEnabled(),true);await page.locator('[data-action="solution"]').click();await page.locator('[data-tab="processors"]').click();await page.getByText('Saved construction solution',{exact:true}).click();assert.ok(await page.locator('.mp-saved-solution li').count()>0);await page.screenshot({path:dir+'/construction-browser.png',fullPage:true});await page.locator('[data-cancel-tree]').first().click();assert.equal(await page.locator('[data-cancel-batch]').count(),0);
 await page.locator('[data-import]').setInputFiles(dir+'/mars-person-true-believer-1000-3600-save.json');await page.getByRole('status').filter({hasText:'Backup loaded'}).waitFor();await page.locator('[data-tab="map"]').first().click();await page.locator('[data-location="mars"]').first().click();await page.locator('[data-tab="processors"]').click();assert.equal(await page.locator('.mp-error').count(),0);assert.match(await page.locator('body').innerText(),/Convergent instrumentality/);
 const repair=page.locator('details').filter({has:page.locator('[data-auto="online-repair-bot"]')}).first();await repair.locator('summary').first().click();await repair.screenshot({path:dir+'/mars-browser.png'});
 await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await page.screenshot({path:dir+'/mobile-browser.png'});await page.setViewportSize({width:1440,height:1100});
 await page.locator('[data-tab="map"]').first().click();await page.locator('[data-speed="3600"]').click();await page.locator('[data-action="pause"]').click();await page.locator('[data-location="leo"]').hover();
 const lost=await page.evaluate(async()=>{const button=document.querySelector('[data-location="leo"]');let lost=0;const start=performance.now();await new Promise(resolve=>{const frame=now=>{if(!button.isConnected||!button.matches(':hover'))lost++;if(now-start>2200)resolve();else requestAnimationFrame(frame);};requestAnimationFrame(frame);});return lost;});assert.equal(lost,0);await page.locator('[data-action="pause"]').click();
 await page.waitForFunction(()=>document.querySelector('[data-save]').textContent.startsWith('Saved'));await page.reload();await page.locator('.mp-flight-chart').waitFor({timeout:10000}).catch(async e=>{console.log('RELOAD BODY',await page.locator('body').innerText());console.log('PAGE ERRORS',errors);throw e;});assert.deepEqual(errors,[]);
 console.log('PASS: real launch and moving cargo, Auto toggle/order/reset, batch/solution cancellation, saved solution display, Mars maintained save import, mobile overflow, stable hover, cookie reload. No server or page errors.');
}finally{await browser.close();}
