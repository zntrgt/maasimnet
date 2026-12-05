import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile,stat } from 'node:fs/promises';
import { join,resolve,extname } from 'node:path';
import { createRequire } from 'node:module';
import { calculatePayrollYear,summarizePayroll } from '../src/payroll-engine.js';
import { ESTIMATE_PRESETS_2027 } from '../src/data-2027.js';
import { compareRaises,estimateParameters } from '../src/estimate-2027.js';
const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const dist=resolve('dist');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const server=createServer(async(req,res)=>{
 try{
 const path=new URL(req.url,'http://localhost').pathname;
 let file=resolve(dist,'.'+path);
 if(!file.startsWith(dist+'/')&&file!==dist){res.writeHead(403).end();return;}
 if((await stat(file)).isDirectory())file=join(file,'index.html');
 res.writeHead(200,{'content-type':mime[extname(file)]||'application/octet-stream'}).end(await readFile(file));
 }catch{res.writeHead(404).end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true});
const money=n=>(n/100).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+' ₺';
try{
 const context=await browser.newContext({viewport:{width:390,height:844}});
 await context.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort());
 // Clipboard is mocked only at the browser API boundary; the actual button handler runs.
 await context.addInitScript(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.__testCopied=value;}}});});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 const homeReady=()=>page.waitForFunction(()=>typeof window.calculateAndShowPayroll==='function');
 const homeValue=()=>page.locator('#stat-avg-net').textContent();
 const homeCommitted=()=>page.waitForFunction(()=>document.body.dataset.calculationCommitted==='true'&&!document.querySelector('#home-share-link').disabled);
 const copy=async id=>{await page.locator('#'+id).click();await page.waitForFunction(()=>typeof window.__testCopied==='string');return page.evaluate(()=>window.__testCopied);};
 const expected=summarizePayroll(calculatePayrollYear({baseGrossKurusByMonth:Array(12).fill(10000000)}));
 await page.goto(origin+'/100000-brut-maas-hesaplama/');
 const cta=page.locator('a[data-calculation-cta="v1"]').first();
 assert.equal(await cta.getAttribute('href'),'/?brut=100000#hesaplayici');
 await cta.click();await homeReady();await homeCommitted();
 assert.equal(await page.locator('#input-salary').inputValue(),'100.000');
 assert.equal(await homeValue(),money(expected.averageNetKurus));
 assert.ok(await page.locator('#stat-avg-net').isVisible());
 const basic=await copy('home-share-link');assert.equal(new URL(basic).search,'');
 await page.goto('about:blank');await page.goto(basic);await homeReady();await homeCommitted();assert.equal(await homeValue(),money(expected.averageNetKurus));
 await page.goto(origin+'/?net=75000');await homeReady();await homeCommitted();
 assert.equal(await page.locator('#btn-mode-net').getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator('#input-salary').inputValue(),'75.000');
 await page.goto(origin+'/?brut=-1');await homeReady();
 assert.equal(await page.locator('#input-salary').inputValue(),'');
 assert.equal(await page.locator('#home-share-link').isDisabled(),true);
 await page.goto(origin+'/?brut=100000&emekli=1&engel=2&tesvik=none&ek=0,0,0,0,0,50000,0,0,0,0,0,0');await homeReady();await homeCommitted();
 const advanced=await homeValue(),advancedRows=await page.locator('#payroll-body').innerHTML();
 const advancedUrl=await copy('home-share-link');await page.goto('about:blank');await page.goto(advancedUrl);await homeReady();await homeCommitted();
 assert.equal(await homeValue(),advanced);assert.equal(await page.locator('#payroll-body').innerHTML(),advancedRows);
 const p=ESTIMATE_PRESETS_2027.middle;
 const expected27=compareRaises({salaryTl:100000,mode:'gross',parameters:estimateParameters(p.minimum,p.ceiling,p.brackets)}).scenarios.find(s=>s.rateBps===3000);
 await page.goto(origin+'/2027-maas-hesaplama/?brut=100000&zam=30');
 await page.waitForFunction(()=>!document.querySelector('#estimate-share-link').disabled);
 assert.equal(await page.locator('#estimate-primary-value').textContent(),money(expected27.summary.averageNetKurus));
 const estimateRows=await page.locator('#estimate-table-body').innerHTML(),estimateUrl=await copy('estimate-share-link');
 await page.goto('about:blank');await page.goto(estimateUrl);await page.waitForFunction(()=>!document.querySelector('#estimate-share-link').disabled);
 assert.equal(await page.locator('#estimate-table-body').innerHTML(),estimateRows);
 await page.goto(origin+'/2027-maas-hesaplama/?brut=not-a-number');
 await page.waitForFunction(()=>document.querySelector('#estimate-salary').value==='');
 assert.equal(await page.locator('#estimate-error').isHidden(),true);
 assert.equal(await page.locator('#estimate-primary-value').textContent(),'—');
 assert.equal(await page.locator('#estimate-share-link').isDisabled(),true);
 assert.deepEqual(errors,[]);
 console.log('Chromium: scenario CTA, gross/net prefill, invalid input, actual payroll, advanced options, clipboard, 2027 raise and round-trip all passed.');
 await context.close();
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
