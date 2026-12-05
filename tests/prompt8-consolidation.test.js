import test from 'node:test';
import assert from 'node:assert/strict';
import worker,{permanentRedirectFor} from '../src/worker.js';
import { CONSOLIDATED_REDIRECTS,consolidatedRedirectFor } from '../src/consolidated-redirects.js';
import { RETIRED_GUIDE_REDIRECTS } from '../src/retired-guide-redirects.js';
import { DATA_2026 } from '../src/data-2026.js';
import { blogPosts, consolidatedBlogSlugs } from '../content/blog-manifest.js';
import { benefitSummaryTable, besLimits2026, besPayrollSection, gross100kDescription, julyNetExplanation, rewritePrompt8Links } from '../scripts/apply-prompt8-consolidation.js';
import { createGross100kScenarioData } from '../scripts/render-scenarios.js';

test('stable benefits hub and old articles have direct canonical redirects',async()=>{
 const target='/blog/yan-haklar-ve-vergi/';
 assert.ok(blogPosts.some(p=>p.slug==='yan-haklar-ve-vergi'));
 assert.equal(consolidatedRedirectFor(target),null);
 for(const slug of consolidatedBlogSlugs){
   assert.ok(!blogPosts.some(p=>p.slug===slug));
   assert.ok(consolidatedRedirectFor('/blog/'+slug+'/'));
 }
 for(const slug of ['is-yerinde-finansal-saglik','mental-saglik-yan-haklari-burnout','yasam-evresine-gore-yan-haklar','sirket-destekli-spor-wellness'])assert.equal(consolidatedRedirectFor('/blog/'+slug+'/'),target+'#vergi-disi-yan-haklar');
 assert.equal(consolidatedRedirectFor('/veriler/2026-yemek-yardimi-istisnasi/'),target);
 for(const [legacy,destination] of Object.entries({...CONSOLIDATED_REDIRECTS,...RETIRED_GUIDE_REDIRECTS})){
   assert.equal(consolidatedRedirectFor(destination.split('#')[0]),null,legacy+' redirect chain');
   const result=await worker.fetch(new Request('https://maasim.net'+legacy),{ASSETS:{fetch:async()=>new Response('',{status:404})}});
   assert.equal(result.status,301,legacy);
   assert.equal(result.headers.get('location'),'https://maasim.net'+destination,legacy);
 }
 assert.equal(permanentRedirectFor('/brutten-nete-2020/'),'/2020-maas-hesaplama/');
});

test('summary table values and source links come from the same parameter records',()=>{
 const html=benefitSummaryTable();
 const rows=[...html.matchAll(/<tr><th scope="row">[\s\S]*?<\/tr>/g)].map(m=>m[0]);
 const m=DATA_2026.publishedData.mealAllowance;
 assert.equal(rows.length,5);
 for(const [i,value,key] of [[0,m.incomeTaxDailyKurus,m.incomeTaxSourceKey],[1,m.sgkDailyKurus,m.sgkSourceKey],[2,m.sgkPreviousDailyKurus,m.sgkSourceKey]]){
   assert.ok(rows[i].includes(new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2}).format(value/100)+' TL'));
   assert.ok(rows[i].includes(DATA_2026.sources[key].url.replace(/&/g,'&amp;')));
 }
 const b=DATA_2026.publishedData.bes, min=DATA_2026.payroll.minimumGrossKurus;
 const fmt=n=>new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2}).format(n/100)+' TL';
 assert.ok(rows[3].includes(fmt(min*12))&&rows[3].includes('%15'));
 assert.ok(rows[3].includes(DATA_2026.sources[b.incomeTaxSourceKey].url));
 assert.ok(rows[4].includes(fmt(Math.round(min*b.sgkCombinedMonthlyRatePpm/1000000)))&&rows[4].includes('%30'));
 assert.ok(rows[4].includes(DATA_2026.sources[b.sgkSourceKey].url));
 for(const row of rows.slice(3))assert.ok(row.includes(DATA_2026.sources.minimumWage.url));
 assert.doesNotMatch(rows.slice(0,3).join(''),/9\.909 TL|%20|%30/);
});

test('100k meta is a complete sentence; July explanation is derived from payroll engine',()=>{
 assert.ok(gross100kDescription.length>=150&&gross100kDescription.length<=160);
 assert.match(gross100kDescription,/\.$/);
 const rows=createGross100kScenarioData().rows;
 assert.match(julyNetExplanation(rows),/asgari ücret gelir vergisi istisnası/);
 assert.throws(()=>julyNetExplanation(rows.map((row,i)=>i===6?{...row,netKurus:row.netKurus+1}:row)));
});

test('internal old article links resolve directly to final destinations',()=>{
 assert.equal(rewritePrompt8Links('<a href="/blog/100000-tl-brut-maas-neti-2026/">x</a>'),'<a href="/100000-brut-maas-hesaplama/">x</a>');
 assert.equal(rewritePrompt8Links('<a href="https://maasim.net/blog/mental-saglik-yan-haklari-burnout/">x</a>'),'<a href="https://maasim.net/blog/yan-haklar-ve-vergi/#vergi-disi-yan-haklar">x</a>');
});

test('BES source rates, monetary caps and example are preserved and dynamically derived',()=>{
 const limits=besLimits2026();
 assert.equal(limits.annualMinimumKurus,39636000);
 assert.equal(limits.monthlySgkLimitKurus,990900);
 assert.equal(limits.maxStateContributionKurus,7927200);
 const sample={...DATA_2026,payroll:{...DATA_2026.payroll,minimumGrossKurus:4000000}};
 const changed=besLimits2026(sample);
 assert.equal(changed.annualMinimumKurus,48000000);
 assert.equal(changed.monthlySgkLimitKurus,1200000);
 assert.equal(changed.maxStateContributionKurus,9600000);
 const html=besPayrollSection();
 for(const token of ['GVK 40/9','GVK 63/1-3','%15','%30','396.360 TL','9.909 TL','79.272 TL','%20','5.000 TL','15.000 TL','60.000 TL','100.000 TL','data-bes-example="v1"','devlet katkısı verilmez'])assert.ok(html.includes(token),token);
 for(const key of ['besIncomeTax','sgk','besStateContribution'])assert.ok(html.includes(DATA_2026.sources[key].url),key);
 const changedHtml=besPayrollSection(sample);
 for(const token of ['480.000 TL','12.000 TL','96.000 TL'])assert.ok(changedHtml.includes(token),token);
 assert.doesNotMatch(changedHtml,/396\.360 TL|9\.909 TL|79\.272 TL/);
});
