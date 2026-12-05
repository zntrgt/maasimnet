import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { auditHeadingOutline, isCalculator, headingList } from './apply-prompt9-semantics.js';

const years=[2025,2024,2023,2022,2021,2020];
const jump='/hesaplama-araclari/#historical-payroll-calculators';
const label='Geçmiş yıllar için maaş hesaplama (2020–2025)';
const h1='Maaş Hesaplama 2026: Brütten Nete ve Netten Brüte';
const htmlText=html=>html.replace(/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi,'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
async function walk(dir,out=[]){
 for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())await walk(p,out);else if(e.name.endsWith('.html'))out.push(p);}
 return out;
}
export async function auditPrompt9(dist){
 const home=await readFile(join(dist,'index.html'),'utf8');
 const hub=await readFile(join(dist,'hesaplama-araclari','index.html'),'utf8');
 assert.equal(headingList(home).filter(h=>h.level===1).map(h=>h.text).join(''),h1);
 const main=home.match(/<main\b[^>]*>[\s\S]*?<\/main>/i)?.[0]||'';
 assert.ok(main,'home main missing');
 assert.equal([...main.matchAll(/href="\/hesaplama-araclari\/#historical-payroll-calculators"/g)].length,1);
 assert.ok(main.includes('href="'+jump+'">'+label+'</a>'));
 assert.doesNotMatch(main,/data-historical-discovery="v1"|calculator-discovery--historical-home/);
 // Actual dated source evidence is not a historical-year search target; preserve it under Prompt 7.
 const withoutSourceDates=main.replace(/<time\b[^>]*>[\s\S]*?<\/time>/gi,'');
 const residual=htmlText(withoutSourceDates).replace(label,'').match(/\b202[0-5]\b/g)||[];
 assert.deepEqual(residual,[],'Historical year mentions in home main: '+[...htmlText(withoutSourceDates).replace(label,'').matchAll(/.{0,110}\b202[0-5]\b.{0,110}/g)].map(m=>m[0]).join(' | '));
 const target=hub.match(/<section id="historical-payroll-calculators"[^>]*>[\s\S]*?<\/section>/i)?.[0]||'';
 assert.ok(target,'approved hub anchor missing');
 assert.equal([...hub.matchAll(/id="historical-payroll-calculators"/g)].length,1);
 const footer=home.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/i)?.[0]||'';
 for(const year of years){
   const href='href="/'+year+'-maas-hesaplama/"';
   assert.equal(target.split(href).length-1,1,year+' hub card');
   assert.ok(footer.includes(href),year+' footer link');
   assert.ok(!main.includes(href),year+' homepage duplicate card');
 }
 assert.match(main,/<p class="page-update-meta"[\s\S]*?<\/p><p class="geo-direct-answer"/);
 assert.ok(main.includes('Maaşını gir, 12 aylık tablo burada görünsün.'));
 assert.match(main,/<p id="stat-avg-net" class="metric-value">—<\/p>/);
 const csv=main.match(/<button\b[^>]*id="download-csv-button"[^>]*>/)?.[0]||'';
 assert.match(csv,/\bdisabled\b/);
 const client=await readFile(join(dist,'assets','humanized-ux.js'),'utf8');
 assert.doesNotMatch(client,/heading\.textContent = 'Maaşını hesapla'/);
 const files=await walk(dist);
 let calculators=0, headings=0;
 const failures=[];
 for(const file of files){
   const html=await readFile(file,'utf8'),route='/'+relative(dist,file).replace(/index\.html$/,'');
   try{headings+=auditHeadingOutline(html,route);}catch(error){failures.push(error.message);}
   const ft=html.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/i)?.[0]||'';
   if(/<h[1-6]\b/i.test(ft))failures.push(route+': footer heading');
   if(isCalculator(html)){
     calculators++;
     if(/(?<![\d.,])0,00(?:\s|&nbsp;|&#160;)*₺/.test(html.replace(/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi,'')))failures.push(route+': zero result placeholder');
   }
 }
 assert.ok(files.length>=10&&calculators>0);
 assert.deepEqual(failures,[]);
 console.log('Prompt 9 audit: '+JSON.stringify({pages:files.length,headings,calculators,homeYearLinks:1,hubYears:years,footerYears:years,failures}));
}
