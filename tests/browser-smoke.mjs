import {chromium,firefox,webkit} from 'playwright';
import assert from 'node:assert/strict';
const name=process.argv[2],engine={chromium,firefox,webkit}[name];
assert.ok(engine,'Unknown browser engine');
const browser=await engine.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8080/');
 await page.locator('#start').waitFor({state:'visible'});
 await page.waitForFunction(()=>!document.getElementById('start').disabled);
 await page.locator('#start').click();
 await page.locator('#intro').waitFor({state:'hidden'});
 await page.locator('#miningPolicy').selectOption('silicate');await page.waitForFunction(()=>document.getElementById('resourceScan').textContent.includes('Silicate'));await page.keyboard.press('x');await page.locator('#expeditionPanel').waitFor({state:'visible'});
 await page.locator('#expeditionTarget').selectOption('trojans');
 assert.match(await page.locator('#expeditionSector').innerText(),/ore remaining/);
 await page.locator('#startMiningMission').waitFor();assert.equal(await page.locator('#advancedExpeditions').getAttribute('open'),null);
 await page.locator('#expeditionClose').click();
 await page.keyboard.press('n');await page.locator('#networkPanel').waitFor({state:'visible'});
 await page.locator('#commandOverview').getByRole('heading',{name:'Station status'}).waitFor();
 await page.locator('#commandOverview').getByRole('button',{name:'Manage stations'}).click();
 await page.locator('#commandStationRows').getByRole('heading',{name:'Station Kepler'}).waitFor();
 await page.locator('#commandStationRows').locator('summary').first().click();
 await page.locator('#commandStationRows').getByRole('button',{name:'Enable continuous refining'}).click();
 await page.locator('#commandStationRows').getByRole('button',{name:'Stop continuous refining'}).waitFor();
 await page.locator('[data-command="fleet"]').click();
 await page.locator('#commandFleetRows').getByRole('heading',{name:'Primary mothership'}).waitFor();
 await page.locator('[data-command="map"]').click();
 await page.locator('#networkCanvas').waitFor({state:'visible'});
 await page.locator('#networkClose').click();
 await page.keyboard.press('l');await page.locator('#eventPanel').waitFor({state:'visible'});
 await page.locator('#eventClose').click();
 await page.locator('#checkUpdate').click();await page.waitForFunction(()=>document.getElementById('releaseStatus').textContent==='Up to date');
 await page.waitForFunction(()=>document.getElementById('saveIndicator').textContent.startsWith('Saved'));
 await page.reload();await page.locator('#resume').waitFor({state:'visible'});await page.locator('#resume').click();await page.locator('#intro').waitFor({state:'hidden'});
 assert.equal(await page.locator('#miningPolicy').inputValue(),'silicate');assert.deepEqual(errors,[]);
 console.log(name+' browser smoke passed');
}finally{await browser.close()}

