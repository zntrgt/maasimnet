import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { minimumWageRecord2027, PARAMETERS_2027 } from '../src/data-2027.js';
import { DATA_2026 } from '../src/data-2026.js';
import { estimateMinimumWage2027, minimumWageEquivalents } from '../src/minimum-wage-engine.js';
import { renderMinimumWagePage, OFFICIAL_2027_TITLE, MINIMUM_WAGE_SCENARIO_RATES } from './add-minimum-wage-calculator.js';

const root = process.cwd();
const html = await readFile(join(root, 'dist', 'asgari-ucret-hesaplama', 'index.html'), 'utf8');
const engine = await readFile(join(root, 'src', 'minimum-wage-engine.js'), 'utf8');
const ui = await readFile(join(root, 'src', 'minimum-wage-calculator.js'), 'utf8');
const failures = [];
const record=minimumWageRecord2027();
const year=record.status==='pending'?2026:2027;

for (const token of [
  '<h1>Asgari Ücret Hesaplama '+year+'</h1>',
  'data-wage-year="'+year+'"',
  'rel="canonical" href="https://maasim.net/asgari-ucret-hesaplama/"',
  'WebApplication',
  'FAQPage',
  '33.030,00 TL',
  '28.075,50 TL',
  '4.624,20 TL',
  '330,30 TL',
  'asgari-ucret-isveren-maliyeti',
  'csgb.gov.tr'
]) if (!html.includes(token)) failures.push(`Asgari ücret sayfasında zorunlu içerik eksik: ${token}`);

for (const token of ['payroll.minimumGrossKurus', 'payroll.referenceMinimumNetKurus', 'employeeRatesPpm.sgk', 'employeeRatesPpm.unemployment']) {
  if (!engine.includes(token)) failures.push(`Asgari ücret motoru merkezi 2026 verisini kullanmıyor: ${token}`);
}
if (!engine.includes("throw new Error('2026 resmî net asgari ücret referansı ile hesap motoru eşleşmiyor.')")) failures.push('Resmî net asgari ücret benchmark guardı eksik.');
if (!ui.includes("globalThis.gtag('event', 'minimum_wage_calculator_complete')")) failures.push('Asgari ücret completion eventi eksik.');
if (!ui.includes('Cookiebot?.consent?.statistics !== true')) failures.push('Asgari ücret analytics consent guard eksik.');

if (failures.length) throw new Error(`Asgari ücret hesaplayıcı doğrulaması başarısız:\n${failures.join('\n')}`);
console.log('Asgari ücret hesaplayıcısı doğrulandı: resmî benchmark, SEO, intent ayrımı ve privacy guardları aktif.');

// Verify the actual build and both rendering branches without changing production data.
const pending = renderMinimumWagePage({record:minimumWageRecord2027(PARAMETERS_2027.map(p=>p.key.startsWith('asgari_ucret_')?{...p,status:'bekleniyor',value:null,source_url:null,source_date:null}:p))});
const estimatedBlock = pending.match(/<section[^>]*data-minimum-wage-2027="estimated"[^>]*>[\s\S]*?<\/section>/)?.[0];
assert.ok(estimatedBlock);
const rows = [...estimatedBlock.matchAll(/<tr><th scope="row">([^<]+)<\/th>([\s\S]*?)<\/tr>/g)];
assert.equal(rows.length,5);
assert.deepEqual(MINIMUM_WAGE_SCENARIO_RATES,[2000,2500,3000,3500,4000]);
const fmt = n => (n/100).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+' TL';
for (const [i,rate] of MINIMUM_WAGE_SCENARIO_RATES.entries()) {
  const x = estimateMinimumWage2027(rate);
  assert.equal(rows[i][1],'%'+rate/100);
  assert.deepEqual([...rows[i][2].matchAll(/<td>([^<]+) <small>Tahmini<\/small><\/td>/g)].map(m=>m[1]),[x.monthlyGrossKurus,x.monthlyNetKurus,x.dailyNetKurus,x.hourlyNetKurus].map(fmt));
}
assert.ok(pending.includes('<title>Asgari Ücret Hesaplama 2026: Brüt ve Net | Maaşım.net</title>'));
assert.ok(estimatedBlock.includes('href="/2027-maas-hesaplama/">2027 maaşını senaryolarla hesapla'));
if (record.status==='pending') {
  assert.ok(html.includes(estimatedBlock));
  assert.ok(!html.includes('data-minimum-wage-2027="official"'));
}
// Test fixture only: reuse known 2026 values, never publish them as 2027 data.
const fixture = {status:'official',grossKurus:DATA_2026.payroll.minimumGrossKurus,netKurus:DATA_2026.payroll.referenceMinimumNetKurus,grossSourceDate:DATA_2026.checkedAt,grossSourceUrl:'https://www.resmigazete.gov.tr/',netSourceDate:DATA_2026.checkedAt,netSourceUrl:'https://www.csgb.gov.tr/',effectiveFrom:'2027-01-01',lastChecked:DATA_2026.checkedAt};
const official = renderMinimumWagePage({official2027:true,record:fixture});
assert.ok(official.includes('<title>'+OFFICIAL_2027_TITLE+'</title>'));
assert.ok(official.includes('data-minimum-wage-2027="official"'));
assert.ok(!official.includes('data-minimum-wage-2027="estimated"'));
assert.ok(official.includes('data-minimum-wage-official-source'));
assert.ok(official.includes(fixture.grossSourceUrl)&&official.includes(fixture.netSourceUrl));
const equivalents = minimumWageEquivalents(fixture.grossKurus,fixture.netKurus);
const officialBlock = official.match(/<section[^>]*data-minimum-wage-2027="official"[^>]*>[\s\S]*?<\/section>/)[0];
for (const n of [fixture.grossKurus,fixture.netKurus,equivalents.dailyGrossKurus,equivalents.dailyNetKurus,equivalents.hourlyGrossKurus,equivalents.hourlyNetKurus]) assert.ok(officialBlock.includes('<td>'+fmt(n)+'</td>'));
assert.throws(()=>renderMinimumWagePage({official2027:true,record:{status:'pending'}}));
if (record.status!=='pending') {
  assert.ok(html.includes('<title>'+OFFICIAL_2027_TITLE+'</title>'));
  assert.ok(html.includes('data-minimum-wage-2027="'+record.status+'"'));
  for(const key of ['gross','net']){
    const marker='data-minimum-wage-'+(record.status==='official'?'official':'announced')+'-source="'+key+'"';
    const block=html.match(new RegExp('<p '+marker+'[^>]*>[\\s\\S]*?</p>'))?.[0]||'';
    assert.ok(block.includes(record[key+'SourceUrl'].replaceAll('&','&amp;'))&&block.includes(record[key+'SourceDate']),key+' source/date missing');
  }
  const block=html.match(/<section[^>]*data-minimum-wage-2027="(?:official|announced)"[^>]*>[\s\S]*?<\/section>/)?.[0]||'';
  for(const value of [record.grossKurus,record.netKurus])assert.ok(block.includes(fmt(value)));
  assert.ok(!html.includes('data-minimum-wage-2027="estimated"'));
}
console.log('2027 asgari ücret senaryoları ve resmî geçiş doğrulandı.');
