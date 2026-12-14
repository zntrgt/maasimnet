import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

// Local pages only. Keep the contact form and external integrations out of this test.
function fillExample() {
  const values={
    gender:'E','scenario-gender':'E','scenario-days':6500,'scenario-birth':'1980-01-01',
    'scenario-start':'2004-01-01',birthDate:'1980-01-01',birth:'1980-01-01',
    startDate:'2004-01-01',start:'2004-01-01',endDate:'2026-08-01',
    'ns-start':'2004-01-01','ns-end':'2026-08-01',currentDays:6500,
    from:'2026-01-01',target:'2030-01-01',unusedLeaveDays:5,overtime50Hours:9,
    old_salary:40000,new_salary:50000,rate:25,'tb-prior-days':180,
    'tb-report-days':10,'tb-pek':350000,premiumDaysLast3Years:800,applicationAfterDays:5
  };
  if(document.querySelector('[name=birth]'))Object.assign(values,{rate:360,days:6500});
  if(location.pathname.includes('borclanma'))Object.assign(values,{pek:1500,days:120});
  for(const c of document.querySelectorAll('[id^="tb-"][type=checkbox]'))c.checked=true;
  for(const input of document.querySelectorAll('form input,form select')){
    const key=input.name||input.id;
    if(!input.getClientRects().length||input.disabled||['radio','checkbox','hidden'].includes(input.type))continue;
    let value=values[key];
    if(value===undefined && (!input.value||key==='gross'&&input.value==='0') &&
      (input.required||/^(pek\d?|monthly_gross|full_time_gross)$/.test(key)))value=70000;
    if(value===undefined)continue;
    input.value=value;
    for(const e of ['input','change'])input.dispatchEvent(new Event(e,{bubbles:true}));
  }
}

export async function verifyCalculatorButtons(context,origin,dist){
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',err=>errors.push([page.url(),err.message]));
  await page.emulateMedia({reducedMotion:'reduce'});
  let count=0;
  try{
    for(const path of await readdir(dist,{recursive:true})){
      if(!path.endsWith('index.html'))continue;
      const html=await readFile(join(dist,path),'utf8');
      if(!/<button\b[^>]*\btype=["']submit["']/i.test(html)||html.includes('id="contact-form"'))continue;
      const url=origin+'/'+path.slice(0,-10);
      await page.goto(url);
      await page.evaluate(()=>{
        window.Cookiebot={consent:{statistics:false,marketing:true}};
        window.dispatchEvent(new Event('CookiebotOnAccept'));
      });
      const articleAds=await page.locator('aside[data-ad-slot-name]:not([data-ad-slot-name=toolResult])').count();
      assert.equal(await page.locator('#maasim-adsense-script').count(),Number(articleAds>0),'Initial ad state '+url);
      await page.evaluate(fillExample);
      await page.evaluate(()=>document.addEventListener('maasim-result',e=>{window.resultPanel=e.detail;},{once:true}));
      const button=page.locator('form button[type=submit]');
      assert.equal(await button.count(),1,url);
      await button.click({timeout:5000});
      await page.waitForFunction(()=>{
        const node=window.resultPanel;
        const rect=node?.getBoundingClientRect();
        return node?.innerText.trim() && rect.height>0 && rect.top>=60 && rect.top<innerHeight-100;
      },null,{timeout:3500}).catch(()=>assert.fail('Sonuç mobil ekranda görünmüyor '+url));
      const expected=articleAds+await page.locator('[data-ad-slot-name="toolResult"]').count();
      assert.equal(await page.locator('[data-maasim-ad-requested]').count(),expected,url);
      assert.equal(await page.locator('#maasim-adsense-script').count(),Number(expected>0),url);
      count++;
    }
    assert.ok(count>=44,'Eksik hesaplama formu');
    assert.deepEqual(errors,[]);
    console.log(count+' mobile calculator buttons displayed their result below the fixed header.');
  }finally{await page.close();}
}
