import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { DATA_2027, ASGARI_UCRET_2027_RESMI } from '../src/data-2027.js';
import { DATA_2026 } from '../src/data-2026.js';
import { estimateMinimumWage2027, minimumWageEquivalents } from '../src/minimum-wage-engine.js';
import { renderMinimumWagePage, OFFICIAL_2027_TITLE, MINIMUM_WAGE_SCENARIO_RATES } from './add-minimum-wage-calculator.js';

const root = process.cwd();
const html = await readFile(join(root, 'dist', 'asgari-ucret-hesaplama', 'index.html'), 'utf8');
const engine = await readFile(join(root, 'src', 'minimum-wage-engine.js'), 'utf8');
const ui = await readFile(join(root, 'src', 'minimum-wage-calculator.js'), 'utf8');
const failures = [];

for (const token of [
  '<h1>Asgari Ücret Hesaplama 2026</h1>',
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
const pending = renderMinimumWagePage({official2027:false});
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
if (!ASGARI_UCRET_2027_RESMI) {
  assert.ok(html.includes(estimatedBlock));
  assert.ok(!html.includes('data-minimum-wage-2027="official"'));
}
// Test fixture only: reuse known 2026 values, never publish them as 2027 data.
const fixture = {status:'official',grossKurus:DATA_2026.payroll.minimumGrossKurus,netKurus:DATA_2026.payroll.referenceMinimumNetKurus,sourceDate:DATA_2026.checkedAt,sourceUrl:'https://www.resmigazete.gov.tr/'};
const official = renderMinimumWagePage({official2027:true,record:fixture});
assert.ok(official.includes('<title>'+OFFICIAL_2027_TITLE+'</title>'));
assert.ok(official.includes('data-minimum-wage-2027="official"'));
assert.ok(!official.includes('data-minimum-wage-2027="estimated"'));
assert.ok(official.includes('data-minimum-wage-official-source'));
assert.ok(official.includes(fixture.sourceUrl));
const equivalents = minimumWageEquivalents(fixture.grossKurus,fixture.netKurus);
const officialBlock = official.match(/<section[^>]*data-minimum-wage-2027="official"[^>]*>[\s\S]*?<\/section>/)[0];
for (const n of [fixture.grossKurus,fixture.netKurus,equivalents.dailyGrossKurus,equivalents.dailyNetKurus,equivalents.hourlyGrossKurus,equivalents.hourlyNetKurus]) assert.ok(officialBlock.includes('<td>'+fmt(n)+'</td>'));
assert.throws(()=>renderMinimumWagePage({official2027:true,record:{status:'pending'}}));
if (ASGARI_UCRET_2027_RESMI) {
  assert.ok(html.includes('<title>'+OFFICIAL_2027_TITLE+'</title>'));
  assert.ok(html.includes('data-minimum-wage-2027="official"'));
  assert.ok(html.includes(DATA_2027.minimumWage.sourceUrl));
  assert.ok(!html.includes('data-minimum-wage-2027="estimated"'));
}
console.log('2027 asgari ücret senaryoları ve resmî geçiş doğrulandı.');
