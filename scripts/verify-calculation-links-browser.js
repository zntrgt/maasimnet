import assert from 'node:assert/strict';
import { verifyCalculatorButtons } from './verify-calculator-buttons.js';
import { createServer } from 'node:http';
import { readFile,stat } from 'node:fs/promises';
import { join,resolve,extname } from 'node:path';
import { historicalExamples } from './add-historical-payroll-calculators.js';
import { solveHistoricalGrossForNet } from '../src/historical-payroll-engine.js';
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
 // Verify the amount itself after layout settles, not just a nonempty DOM value.
 const visibleAmount=async selector=>{
   await page.waitForFunction(sel=>{
     const amount=document.querySelector(sel);
     const rect=amount?.getBoundingClientRect();
     return document.activeElement?.matches('.metric-hero') && rect?.height>0 &&
       rect.top>=65 && rect.bottom<innerHeight-70 && amount.innerText.includes('₺');
   },selector,{timeout:3500});
   await page.waitForTimeout(470);
   const box=await page.locator(selector).boundingBox();
   assert.ok(box?.y>65 && box.y+box.height<page.viewportSize().height-70,selector);
 };
 const sticky=page.locator('[data-human-home-cta]');
 const returnToSalary=async label=>{
   await page.evaluate(()=>window.scrollTo({top:document.body.scrollHeight-1600,behavior:'instant'}));
   await sticky.waitFor({state:'visible',timeout:5000});
   assert.equal(await sticky.textContent(),label);
   await sticky.click();
   await page.waitForFunction(()=>{
     const field=document.querySelector('#input-salary');
     return document.activeElement===field && field.getBoundingClientRect().bottom<innerHeight &&
       document.querySelector('#salary-input-label').getBoundingClientRect().top>60;
   },null,{timeout:3000});
   assert.ok(await sticky.isHidden());
 };
 await page.goto(origin+'/');
 await homeReady();
 await returnToSalary('Brüt maaşını gir');
 assert.equal(await page.textContent('#human-salary-feedback'),'');
 await page.setViewportSize({width:390,height:375});
 assert.ok(await page.locator('#input-salary').evaluate(el=>el.getBoundingClientRect().bottom<innerHeight));
 await page.setViewportSize({width:390,height:844});
 await page.click('.cta-button--calculate');
 assert.match(await page.textContent('#human-salary-feedback'),/brüt maaş/);
 await page.click('#btn-mode-net');
 await returnToSalary('Net maaşını gir');
 await page.fill('#input-salary','80000');
 await page.click('.cta-button--calculate');
 await homeCommitted();
 await visibleAmount('#stat-hero-gross');
 await page.click('#toggle-net-gross-table');
 await page.waitForFunction(()=>Math.abs(document.querySelector('#payroll-results-shell').getBoundingClientRect().top-96)<4,null,{timeout:3000});
 await page.click('#toggle-net-gross-table');
 await returnToSalary('Net maaşını değiştir');
 assert.equal(await page.inputValue('#input-salary'),'80.000');
 assert.equal(await page.textContent('#human-salary-feedback'),'');
 console.log('Homepage sticky CTA reveals salary mode, label and input before typing and after calculation.');
 await page.goto(origin+'/');
 await homeReady();
 await page.fill('#input-salary','100000');
 await page.setViewportSize({width:390,height:385});
 await page.click('.cta-button--calculate');
 await page.setViewportSize({width:390,height:844});
 await homeCommitted();
 await visibleAmount('#stat-avg-net');
 assert.equal(await homeValue(),money(expected.averageNetKurus));
 await page.goto(origin+'/maas-teklifi-karsilastirma/');
 await page.fill('#offer-salary','100000');
 assert.match(await page.innerText('#compare-annual-net-diff'),/^-/);
 const savedOffer = () => page.evaluate(() => localStorage.getItem('maasim-offer-comparison-v1'));
 assert.equal(await savedOffer(),null);
 await page.check('#comparison-remember');
 assert.equal(JSON.parse(await savedOffer()).offerSalary,'100000');
 await page.reload();
 assert.equal(await page.inputValue('#offer-salary'),'100000');
 await page.uncheck('#comparison-remember');
 assert.equal(await savedOffer(),null);
 await page.check('#comparison-remember');
 await page.click('#comparison-reset');
 assert.equal(await savedOffer(),null);
 await page.waitForFunction(()=>document.activeElement?.id==='comparison-status' && document.activeElement.getBoundingClientRect().top>=60);
 assert.equal(await page.inputValue('#offer-salary'),'200000');
 console.log('Mobile result positions, payroll toggle, negative offer and reset passed.');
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

 // Historical pages deliberately start with a pre-rendered example (Prompt 13).
 for(const year of [2024,2020,2021,2022,2023,2025]){
   await page.goto(origin+'/'+year+'-maas-hesaplama/');
   const root=page.locator('[data-historical-payroll-calculator]');
   const rows=page.locator('[data-historical-table] tr');
   const fmt=n=>(n/100).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+' TL';
   const expected=historicalExamples(year)[1];
   await page.waitForFunction(()=>document.querySelector('[data-historical-results]')?.hidden===false&&document.querySelectorAll('[data-historical-table] tr').length===12);
   assert.equal(await rows.count(),12);
   assert.deepEqual(await rows.locator('td:last-child').allTextContents(),expected.rows.map(r=>fmt(r.netKurus)));
   await root.locator('[data-copy-historical]').click();
   await page.waitForFunction(()=>typeof window.__testCopied==='string');
   assert.ok((await page.evaluate(()=>window.__testCopied)).includes(fmt(expected.summary.annualNetKurus)));
   await root.locator('label.historical-mode').nth(1).click();
   await root.locator('[name="first_amount"]').fill('25000');
   await root.locator('[name="second_amount"]').fill('');
   await root.locator('button[type="submit"]').click();
   await page.waitForFunction(()=>document.querySelector('[data-primary-label]')?.textContent==='Aylık ortalama brüt');
   const solved=solveHistoricalGrossForNet({year,targetNetKurusByMonth:Array(12).fill(2500000)});
   assert.deepEqual(await rows.locator('td:first-of-type').allTextContents(),solved.rows.map(r=>fmt(r.grossKurus)));
   assert.deepEqual(await rows.locator('td:last-child').allTextContents(),solved.rows.map(r=>fmt(r.netKurus)));
 }
 console.log('Chromium: 2020–2025 historical initial example, copy and net-to-gross recalculation passed for all six years.');

 await page.goto(origin+'/kademeli-emeklilik/');
 const submitScenario=()=>page.locator('#emadder-scenario-form button[type=submit]').click();
 const inView=selector=>page.waitForFunction(sel=>{
   const node=document.querySelector(sel);
   const box=node?.getBoundingClientRect();
   return box?.height>0 && box.top>=60 && box.top<innerHeight-80;
 },selector,{timeout:5000});
 await submitScenario();
 await inView('#emadder-scenario-form [role=alert]');
 assert.equal(await page.locator('#scenario-gender').getAttribute('aria-invalid'),'true');
 await page.selectOption('#scenario-gender','E');
 await page.fill('#scenario-birth','1980-01-01');
 await page.fill('#scenario-start','1999-09-08');
 await page.fill('#scenario-days','6500');
 await submitScenario();
 await inView('#emadder-scenario-form [role=alert]');
 assert.match(await page.innerText('#emadder-scenario-form [role=alert]'),/9 Eylül 1999/);
 await page.fill('#scenario-start','2006-01-01');
 await submitScenario();
 await inView('#emadder-scenario-result');
 await page.waitForFunction(()=>Math.abs(document.querySelector('#emadder-scenario-result').getBoundingClientRect().top-96)<4);
 assert.match(await page.innerText('#emadder-scenario-result'),/Yürürlükteki.*EMADDER.*yasalaşmadı/s);
 await page.locator('[data-result-actions] button').nth(1).click();
 assert.match(await page.evaluate(()=>window.__testCopied),/EMADDER/);
 const [download]=await Promise.all([page.waitForEvent('download',{timeout:12000}),page.locator('[data-result-actions] button').first().click()]);
 assert.equal(await download.failure(),null);
 assert.equal((await readFile(await download.path())).subarray(0,5).toString(),'%PDF-');
 await page.fill('#scenario-days','');
 assert.ok(await page.isHidden('#emadder-scenario-result'));
 await submitScenario();
 await inView('#emadder-scenario-form [role=alert]');
 assert.equal(await page.locator('[data-result-actions]').count(),0);
 assert.deepEqual(errors,[]);
 console.log('Kademeli emeklilik mobile validation, result scroll, copy and PDF passed.');
 // A footer click while the previous dialog fades out must survive its delayed close.
 await page.evaluate(()=>{
   const dialog=document.createElement('div');
   dialog.id='CybotCookiebotDialog';
   dialog.style.cssText='height:10px;width:10px;pointer-events:none';
   document.body.append(dialog);
   window.__renewals=0;
   window.Cookiebot={hasResponse:true,consent:{statistics:false},renew(){
     window.__renewals++;
     dialog.hidden=false;
     window.dispatchEvent(new Event('CookiebotOnDialogDisplay'));
   }};
   document.querySelector('footer [data-cookiebot-renew]').click();
   setTimeout(()=>{dialog.hidden=true;window.__closed=true;},160);
 });
 await page.waitForFunction(()=>window.__closed && window.__renewals===1 && !document.getElementById('CybotCookiebotDialog').hidden,null,{timeout:3000});
 assert.deepEqual(errors,[]);
 await verifyCalculatorButtons(context,origin,dist);
 await context.close();

 // Real generated loaders run in Chromium; intercept third-party scripts locally so CI
 // sends no Google/Cookiebot traffic and does not create real analytics events or ads.
 const consentContext=await browser.newContext({viewport:{width:390,height:844}});
 await consentContext.addInitScript(()=>{
   window.Cookiebot={consent:{statistics:false,marketing:false}};
 });
 await consentContext.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.origin===origin)return route.continue();
   if(url.href==='https://www.googletagmanager.com/gtm.js?id=GTM-WNGD293X'){
     return route.fulfill({contentType:'application/javascript',body:'window.__testGtm=(window.__testGtm||0)+1;'});
   }
   if(url.hostname==='www.googletagmanager.com'&&url.pathname==='/gtag/js'){
     return route.fulfill({contentType:'application/javascript',body:
       'window.__testGaConfig=Array.from(window.dataLayer).map(x=>Array.from(x)).find(x=>x[0]==="config");window.__testGaPageLocation=window.__testGaConfig?.[2]?.page_location??location.href;'});
   }
   if(url.hostname==='pagead2.googlesyndication.com'&&url.pathname==='/pagead/js/adsbygoogle.js'){
     return route.fulfill({contentType:'application/javascript',body:'window.__testAdsLoaded=true;'});
   }
   return route.abort();
 });
 const consentPage=await consentContext.newPage(),consentErrors=[];
 consentPage.on('pageerror',e=>consentErrors.push(e.message));
 await consentPage.setViewportSize({width:320,height:700});
 await consentPage.goto(origin+'/blog/2026-sgk-tavani/');
 assert.ok(await consentPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.equal(await consentPage.locator('[data-maasim-ad-requested]').count(),0);
 await consentPage.evaluate(()=>{
   window.Cookiebot.consent.marketing=true;
   window.dispatchEvent(new Event('CookiebotOnAccept'));
 });
 const sidebarAd=consentPage.locator('.ad-slot--sidebar [data-maasim-ad-requested]');
 assert.equal(await sidebarAd.count(),0);
 assert.ok(await consentPage.locator('[data-maasim-ad-requested]').count()>0);
 await consentPage.setViewportSize({width:1280,height:800});
 await sidebarAd.waitFor({state:'attached'});
 const requests=await consentPage.evaluate(()=>window.adsbygoogle.length);
 assert.equal(requests,await consentPage.locator('ins.adsbygoogle').count());
 assert.equal(await consentPage.locator('#maasim-gtm-script').count(),0);
 await consentPage.evaluate(()=>{
   window.Cookiebot.consent.statistics=true;
   for(const name of ['CookiebotOnAccept','CookiebotOnConsentReady'])window.dispatchEvent(new Event(name));
 });
 await consentPage.waitForFunction(()=>window.__testGtm===1);
 assert.equal(await consentPage.evaluate(()=>window.dataLayer.filter(v=>v.event==='gtm.js').length),1);
 await consentPage.setViewportSize({width:390,height:844});
 for(const path of ['/','/2027-maas-hesaplama/','/maas-teklifi-karsilastirma/','/gizlilik/','/iletisim/','/cerez-politikasi/','/kullanim-kosullari/','/150000-brut-maas-hesaplama/']){
   await consentPage.goto(origin+path);
   await consentPage.evaluate(()=>{
     window.Cookiebot.consent.marketing=true;
     window.dispatchEvent(new Event('CookiebotOnAccept'));
   });
   assert.equal(await consentPage.locator('#maasim-adsense-script').count(),0,path);
   if(path==='/'){
     await consentPage.fill('#input-salary','100000');
     await consentPage.click('.cta-button--calculate');
   }else if(path==='/2027-maas-hesaplama/')await consentPage.fill('#estimate-salary','100000');
   else if(path==='/maas-teklifi-karsilastirma/')await consentPage.fill('#current-salary','100000');
   else continue;
   await consentPage.waitForFunction(()=>window.__testAdsLoaded===true,null,{timeout:3500});
 }
 for(const [path,expectedPath,expectedSalary] of [
   ['/?brut=100000','/','100.000'],
   ['/?brut=100000#hesaplayici','/','100.000'],
   ['/#hesap=brut=100000','/','100.000'],
   ['/2027-maas-hesaplama/?brut=100000&zam=30','/2027-maas-hesaplama/',null]
 ]){
   await consentPage.goto('about:blank');
   await consentPage.goto(origin+path);
   if(expectedSalary!==null){
     await consentPage.waitForFunction(()=>document.body.dataset.calculationCommitted==='true');
     assert.equal(await consentPage.locator('#input-salary').inputValue(),expectedSalary);
   }else await consentPage.waitForFunction(()=>!document.querySelector('#estimate-share-link').disabled);
   assert.equal(await consentPage.locator('#maasim-ga4-script').count(),0,'GA requires statistics consent');
   assert.equal(await consentPage.locator('#maasim-adsense-script').count(),0,'AdSense requires marketing consent');
   assert.equal(new URL(consentPage.url()).search,'');
   assert.ok(!new URL(consentPage.url()).hash.startsWith('#hesap='));
   await consentPage.evaluate(()=>{
     window.Cookiebot.consent.statistics=true;
     window.dispatchEvent(new Event('CookiebotOnAccept'));
   });
   await consentPage.waitForFunction(()=>typeof window.__testGaPageLocation==='string');
   const ga=await consentPage.evaluate(()=>({location:window.__testGaPageLocation,config:window.__testGaConfig}));
   assert.equal(ga.location,origin+expectedPath,'GA page_location must be the sanitized URL');
   assert.equal(ga.config[2].page_location,origin+expectedPath,'explicit GA page_location');
   assert.equal(ga.config[2].send_page_view,true);
   assert.doesNotMatch(ga.location,/brut|hesap=|zam=|net=/i);
   assert.equal(await consentPage.locator('#maasim-adsense-script').count(),0);
   await consentPage.evaluate(()=>{
     window.Cookiebot.consent.marketing=true;
     window.dispatchEvent(new Event('CookiebotOnAccept'));
   });
   await consentPage.waitForFunction(()=>window.__testAdsLoaded===true&&document.documentElement.dataset.ads==='on');
   assert.equal(await consentPage.locator('#maasim-ga4-script').count(),1);
   assert.equal(await consentPage.locator('#maasim-adsense-script').count(),1);
   if(expectedSalary!==null){
     const lazyRequest=consentPage.waitForRequest(req=>new URL(req.url()).pathname==='/assets/calculator-analytics.js');
     await consentPage.evaluate(()=>document.dispatchEvent(new Event('pointerdown')));
     await lazyRequest;
   }
 }
 assert.deepEqual(consentErrors,[]);
 await consentContext.close();
 console.log('Chromium consent: GA clean page_location, normal consent-gated AdSense and lazy calculator analytics passed for query, CTA and fragment visits.');

}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
