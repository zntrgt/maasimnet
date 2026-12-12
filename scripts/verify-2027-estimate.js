import { officialPayrollValidation2027, OFFICIAL_PAYROLL_2027, PAYROLL_TITLE_2027, PAYROLL_DESCRIPTION_2027, minimumWageRecord2027, officialValue, estimateSgkCeiling, PAYROLL_RULE_REVIEW_2027 } from '../src/data-2027.js';
import { access, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { DATA_2027, ESTIMATE_PRESETS_2027, PARAMETERS_2027, parameterStatus2027 } from '../src/data-2027.js';
import { compareRaises, estimateParameters, rowsFor, renderEstimateComparisonRows, renderEstimateMonthlyRows, DEFAULT_ESTIMATE_SALARY_TL } from '../src/estimate-2027.js';

import { getPageMetadata, formatSiteDateTr } from '../content/site-metadata.js';
const wage=minimumWageRecord2027(), status=parameterStatus2027(), full=OFFICIAL_PAYROLL_2027;
const h1=full?'2027 Brütten Nete ve Netten Brüte Maaş Hesaplama':'2027 Brütten Nete Maaş Hesaplama ve Netten Brüte Tahmin';
const meta=getPageMetadata('/2027-maas-hesaplama/');
const officialValidation = officialPayrollValidation2027();
if(officialValidation.error) throw new Error('2027 tam resmî mod doğrulaması başarısız: '+officialValidation.error);

const dist = join(process.cwd(), 'dist');
const pagePath = join(dist, '2027-maas-hesaplama', 'index.html');
const assetPath = join(dist, 'assets', 'estimate-2027.js');
await access(pagePath);
await access(assetPath);

const rawHtml = await readFile(pagePath, 'utf8');
// Asset revision queries are added by the final build step.
const html = rawHtml.replace(/(\/assets\/[^"?]+)\?rev=[^"&]+/g, '$1');
const app = await readFile(assetPath, 'utf8');
const sitemap = await readFile(join(dist, 'sitemap.xml'), 'utf8');
const blog = await readFile(join(dist, 'blog', '2027-maas-zammi-beklentileri', 'index.html'), 'utf8');
// Final HTML and JSON-LD must agree with the wage state in every isolated build.
const blogStatus=blog.match(/<strong data-blog-wage-status="([^"]+)">([^<]+)<\/strong>/);
assert.equal(blogStatus?.[1],wage.status,'blog wage state');
const blogFaq=[...blog.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].flatMap(m=>{const parsed=JSON.parse(m[1]);return parsed['@graph']||[parsed];}).find(n=>n['@type']==='FAQPage');
assert.ok(blogFaq,'blog FAQ schema missing');
const first=blogFaq.mainEntity.find(q=>q.name==='2027 asgari ücret belli oldu mu?');
assert.ok(first,'blog wage FAQ missing');
assert.ok(blog.includes(first.acceptedAnswer.text),'blog visible FAQ must match schema');
const blogDescription=blog.match(/<meta name="description" content="([^"]+)"/)?.[1]||'';
const blogOg=blog.match(/<meta property="og:description" content="([^"]+)"/)?.[1]||'';
if(wage.status==='pending'){
  assert.match(blogStatus[2],/açıklanmadı/);
  assert.match(blogDescription,/henüz açıklanmadı/);
  assert.match(first.acceptedAnswer.text,/hayır/);
}else{
  const label=wage.status==='announced'?'2027 asgari ücreti açıklandı; Resmî Gazete bekleniyor.':'2027 asgari ücreti kesinleşti.';
  assert.equal(blogStatus[2],label);
  for(const value of [blogDescription,blogOg,first.acceptedAnswer.text])assert.ok(value.includes(label),value);
  assert.doesNotMatch(blog,/2027 asgari ücret(?:i)? (?:henüz )?açıklanmadı|2027 için kesin bir oran yok|2027 asgari ücreti için tek bir oran söylemek için erken|Karar tarihi ilan edilmedi|Kesin rakam komisyon kararıyla açıklanacaktır/i);
  for(const key of ['gross','net']){
    const amount=(wage[key+'Kurus']/100).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+' TL';
    assert.ok(blog.includes(amount)&&first.acceptedAnswer.text.includes(amount));
    assert.ok(blog.includes(wage[key+'SourceUrl'].replaceAll('&','&amp;'))&&blog.includes(wage[key+'SourceDate']));
  }
}
if(full)assert.doesNotMatch(blog,/2027 ücret gelir vergisi tarifesi henüz yayımlanmadı|2027 vergi dilimleri, asgari ücret istisnası ve SGK tutarları açıklanmadan/);
const home = await readFile(join(dist, 'index.html'), 'utf8');
const css = await readFile(join(dist, 'assets', 'styles.css'), 'utf8');

for (const token of [
  '<title>'+PAYROLL_TITLE_2027+'</title>',
  'content="'+PAYROLL_DESCRIPTION_2027+'"',
  '<link rel="canonical" href="https://maasim.net/2027-maas-hesaplama/">',
  '<link rel="modulepreload" href="/assets/estimate-2027.js">',
  '<link rel="modulepreload" href="/assets/payroll-engine.js">',
  '<link rel="modulepreload" href="/assets/parameters-2026.js">',
  parameterStatus2027().text,
  full?'Resmî parametrelerle standart bordro hesaplanır':'Bu bir tahmin aracıdır; bordro veya resmî hesaplama değildir.',
  full?'Hesaplama kapsamı':'Son uyarı: Sonuçlar resmî değildir',
  '<h1>'+h1+'</h1>',
  'id="estimate-mode-gross"',
  'id="estimate-mode-net"',
  'id="estimate-salary"',
  'id="estimate-minimum-gross"',
  'id="estimate-sgk-ceiling"',
  'id="estimate-bracket-1"',
  'id="estimate-bracket-4"',
  'id="estimate-table-body"',
  '2027 brütten nete maaş nasıl hesaplanır?',
  '2027 netten brüte maaş nasıl hesaplanır?',
  full?'Doğrulanmış 2027 bordro parametreleri':'Temkinli, orta ve yüksek 2027 senaryoları',
  'Son güncelleme: <time datetime="'+meta.modifiedAt+'">'+formatSiteDateTr(meta.modifiedAt)+'</time>',
  'Parametreler: <time datetime="'+DATA_2027.checkedAt+'">'+formatSiteDateTr(DATA_2027.checkedAt)+'</time>',
  ...(full?[]:['%27,83','https://www.resmigazete.gov.tr/eskiler/2026/11/20261124-3.htm']),
  ...ESTIMATE_PRESETS_2027.middle.brackets.map(v=>'value="'+v+'"'),
  'value="'+ESTIMATE_PRESETS_2027.middle.minimum+'"',
  'value="'+ESTIMATE_PRESETS_2027.middle.ceiling+'"',
  full?'2027 standart bordro parametreleri doğrulandı':status.partial?'2027 parametreleri kısmen açıklandı':'Resmî 2027 parametreleri bekleniyor',
  'href="/hesaplama-metodolojisi/"',
  'href="/blog/2026-maas-vergi-dilimleri/"',
  'type="module" src="/assets/estimate-2027.js"',
  '"@type":"WebApplication"',
  '"@type":"FAQPage"',
  '"name":"2027 Brütten Nete Maaş Hesaplama"'
]) {
  if (!html.includes(token)) throw new Error(`2027 tahmin sayfası eksik: ${token}`);
}

const faqHtml = html.match(/<div class="estimate-faq">([\s\S]*?)<\/div>/i)?.[1] || '';
if ((faqHtml.match(/<details\b/g) || []).length !== 10) {
  throw new Error('2027 tahmin sayfasında görünür 10 SSS bulunmalı.');
}
if ((html.match(/"@type":"Question"/g) || []).length !== 10) {
  throw new Error('2027 tahmin sayfasında 10 soruluk FAQ schema bulunmalı.');
}

for (const token of [
  'calculatePayrollYear',
  'solveMonthlyGrossForFixedNet',
  'summarizePayroll',
  "currentMode = 'gross'",
  "setMode('net')",
  'incomeTaxBrackets',
  'ESTIMATE_PRESETS_2027[name]',
  'formatRates(row.incomeTaxRatesPpm)',
  "applyPreset('middle')"
]) {
  if (!app.includes(token)) throw new Error(`2027 tahmin uygulaması eksik: ${token}`);
}

if (!sitemap.includes('<loc>https://maasim.net/2027-maas-hesaplama/</loc>')) {
  throw new Error('2027 tahmin hesaplayıcı sitemap içinde değil.');
}
if (!blog.includes('href="/2027-maas-hesaplama/"')) {
  throw new Error('2027 beklenti yazısı tahmin hesaplayıcıya bağlanmıyor.');
}
for (const token of [
  'class="home-2027-estimate-cta"',
  '2027 ücret senaryolarını karşılaştır',
  'href="/2027-maas-hesaplama/">2027 brütten nete maaş hesaplama →</a>',
  full?'Standart 4/a için doğrulanmış 2027 parametreleri.':'Tahmin aracı resmî 2027 bordrosu değildir'
]) {
  if (!home.includes(token)) throw new Error(`2026 ana sayfa 2027 yönlendirmesi eksik: ${token}`);
}

if (home.includes('brütten nete veya netten brüte tahmin yap')) {
  throw new Error('Ana sayfa 2027 exact-query açıklamasını sahiplenmemeli; dedicated URL yalnız linkle desteklenmeli.');
}
const footer = home.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/i)?.[1] || '';
const expectedYearLabel=OFFICIAL_PAYROLL_2027?'2027 Maaş Hesaplama':'2027 Maaş Tahmini';
if (!new RegExp('href="/2027-maas-hesaplama/"[^>]*>'+expectedYearLabel+'</a>').test(footer)) {
  throw new Error('Sitewide footer 2027 tahmin aracına açıklayıcı iç link vermiyor.');
}

for (const token of [
  '/* 2027 tahmini maaş hesaplama sayfası */',
  'content-visibility:auto',
  'contain-intrinsic-size:600px',
  '.home-2027-estimate-cta',
  '.estimate-mode button[aria-pressed=true]'
]) {
  if (!css.includes(token)) throw new Error(`2027 tahmin performans veya görünüm kuralı eksik: ${token}`);
}
if (html.includes('/assets/site-shell.css')) {
  throw new Error('2027 sayfasında ikinci render-blocking site-shell.css isteği kaldı.');
}

// The required-copy checks above verify the hero, calculator and final warning.
// Counting repeated wording across metadata and JSON-LD does not verify visibility.

console.log('2027 dedicated URL arama niyeti, çift yönlü hesaplama, SEO/GEO içeriği, SSS, sitewide iç link ve cannibalization guardrail ile doğrulandı.');

assert.equal(DATA_2027.revaluation.valueBps, 2783);
assert.deepEqual(ESTIMATE_PRESETS_2027.middle.brackets,[242877,511320,1917450,6774990].map((v,i)=>(officialValue('gv_esik_'+(i+1))??v*100)/100));
assert.equal(ESTIMATE_PRESETS_2027.middle.minimum,wage.status==='pending'?42939:wage.grossKurus/100);
assert.equal(ESTIMATE_PRESETS_2027.middle.ceiling,(officialValue('sgk_tavan')??estimateSgkCeiling(ESTIMATE_PRESETS_2027.middle.minimum)*100)/100);
assert.ok(DATA_2027.pending.every(p => p.status === 'pending' && p.value === null));
for (const route of ['veriler', 'veriler/2027']) {
  const dataHtml = await readFile(join(dist, route, 'index.html'), 'utf8');
  assert.ok(dataHtml.includes('https://maasim.net/' + route + '/'));
  assert.ok(sitemap.includes('<loc>https://maasim.net/' + route + '/</loc>'));
  assert.ok(dataHtml.includes('%27,83'));
}
const annualHtml = await readFile(join(dist, 'veriler/2027/index.html'), 'utf8');
assert.ok(annualHtml.includes('[TAHMİN]') && annualHtml.includes(DATA_2027.revaluation.sourceUrl));
assert.ok((await readFile(join(dist,'llms.txt'),'utf8')).includes('https://maasim.net/veriler/2027/'));

const taxHtml = await readFile(join(dist,'vergi-dilimi-hesaplama/index.html'),'utf8');
for (const token of ['id="tax-bracket-form"','id="tax-prior"','id="tax-start-month"','id="tax-month-body"','id="tax-transition-body"','"@type":"WebApplication"','"@type":"FAQPage"','https://gib.gov.tr/mevzuat/kanun/433/madde/6937','istisna öncesi','/assets/tax-bracket-calculator.js']) assert.ok(taxHtml.includes(token),'Vergi dilimi sayfası eksik: '+token);
assert.ok(sitemap.includes('<loc>https://maasim.net/vergi-dilimi-hesaplama/</loc>'));
await access(join(dist,'assets/tax-bracket-engine.js'));
await access(join(dist,'assets/tax-bracket-calculator.js'));

for(const token of ['data-estimate-entry="raise" aria-pressed="true"','data-estimate-entry="direct"','data-estimate-raise="27"','data-estimate-raise="30"','data-estimate-raise="35"','id="estimate-custom-rate"','<details class="estimate-advanced">','id="estimate-compare-summary"','id="estimate-compare-body"','id="estimate-minimum-warning"','data-estimate-example="100k"','Net değişim (%)','Sabit net hedef','833.881,63 TL']) {
 if(!html.includes(token)&&!(token==='Sabit net hedef'&&app.includes(token)))throw new Error('2027 comparison missing: '+token);
}
const cta=home.match(/<aside class="home-2027-estimate-cta"[^>]*>[\s\S]*?<\/aside>/g)||[];
assert.equal(cta.length,1);
assert.ok(home.indexOf('data-enterprise-hero')<home.indexOf(cta[0]));
assert.ok(home.indexOf(cta[0])>home.indexOf('id="download-csv-button"'));
assert.ok(cta[0].includes('%27, %30 veya %35'));
const desktop=home.match(/<div class="site-nav site-nav--desktop"[^>]*>[\s\S]*?<\/div>/)?.[0]||'';
const mobile=home.match(/<div class="site-mobile-menu"[^>]*>[\s\S]*?<\/div>/)?.[0]||'';
assert.ok(desktop.includes('href="/2027-maas-hesaplama/"'));
assert.ok(mobile.includes('href="/2027-maas-hesaplama/"'));
assert.ok(home.includes('class="site-header__year-mobile" href="/2027-maas-hesaplama/"'));
for(const route of ['/','/veriler/2026/','/veriler/2027/','/maas-zam-hesaplama/','/senaryolar/','/temmuz-zam-senaryosu/','/100000-brut-maas-hesaplama/','/blog/maas-zam-gorusmesi-nasil-yapilir/','/maas-teklifi-karsilastirma/','/blog/2026-maas-vergi-dilimleri/','/blog/netten-brute-maas-neden-aylik-degisir/','/asgari-ucret-hesaplama/','/blog/2027-maas-zammi-beklentileri/']){
 const page=await readFile(join(dist,route.slice(1),'index.html'),'utf8');
 const main=page.match(/<main\b[^>]*>[\s\S]*?<\/main>/i)?.[0]||'';
 assert.ok(main.includes('href="/2027-maas-hesaplama/"'),route+': 2027 main-content link missing');
}
console.log('2027: two entry modes, 3 personal raises + custom, net change, static example and 13 contextual surfaces verified.');

// Raw build HTML must contain exactly the same rows as the browser renderers.
const body = id => html.match(new RegExp('<tbody id="'+id+'">([\\s\\S]*?)</tbody>'))?.[1];
const middle = ESTIMATE_PRESETS_2027.middle;
const data = compareRaises({salaryTl:DEFAULT_ESTIMATE_SALARY_TL,mode:'gross',parameters:estimateParameters(middle.minimum,middle.ceiling,middle.brackets)});
assert.equal(DEFAULT_ESTIMATE_SALARY_TL,50000);
assert.match(html,/id="estimate-salary"[^>]*value="50000"/);
assert.equal(body('estimate-compare-body'),renderEstimateComparisonRows(data,data.scenarios.find(s=>s.rateBps===3000)));
assert.equal(body('estimate-table-body'),renderEstimateMonthlyRows(data.scenarios.find(s=>s.rateBps===3000).rows));
const januaryRows = body('estimate-january-scenario-body').match(/<tr>[\s\S]*?<\/tr>/g);
assert.equal(januaryRows.length,6);
const format = n => (n/100).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+' TL';
for (const [index,gross] of [50000,60000,75000,100000,125000,150000].entries()) {
  const cells = [...januaryRows[index].matchAll(/<td>([^<]+)/g)].map(m=>m[1].trim());
  assert.ok(januaryRows[index].includes(format(gross*100)));
  assert.deepEqual(cells,(full?['middle']:['cautious','middle','high']).map(name=>{const p=ESTIMATE_PRESETS_2027[name];return format(rowsFor(estimateParameters(p.minimum,p.ceiling,p.brackets),gross,'gross')[0].netKurus);}));
}
assert.ok(html.includes(full?'Resmî 2027 parametreleriyle Ocak ayı hesabı; kişisel zam oranı değildir.':'Sütunlar asgari ücret ve vergi dilimi varsayımlarını gösterir; kişisel zam oranı değildir. Resmî 2027 parametreleri açıklandığında güncellenecektir.'));
assert.ok(html.includes('<h1>'+h1+'</h1><p class="page-update-meta"'));
const finalTitle=html.match(/<title>([^<]+)<\/title>/)[1];
// The explicitly approved official title is 67 characters; preserve it without relaxing the pending limit.
assert.equal(finalTitle,PAYROLL_TITLE_2027);
assert.ok(finalTitle.length<=(full?67:65));
assert.ok(html.match(/<meta name="description" content="([^"]+)"/)[1].length<=160);
for(const [attribute,key] of [['property','og:title'],['name','twitter:title']])assert.ok(html.includes('<meta '+attribute+'="'+key+'" content="'+finalTitle+'">'));

const heroEnd=html.indexOf('</header>',html.indexOf('<header class="estimate-2027-hero">'));
const heroHtml=html.slice(html.indexOf('<header class="estimate-2027-hero">'),heroEnd);
assert.match(heroHtml, /<\/h1><p class="page-update-meta"[\s\S]*?<\/p><p class="geo-direct-answer"[\s\S]*?<\/p><p class="estimate-compact-warning">/);
assert.match(html.slice(heroEnd), /^<\/header>\s*<section class="estimate-grid"/);
assert.ok(!html.includes('class="estimate-status-badge"'));
assert.ok(!html.includes('class="estimate-warning"'));
assert.equal((faqHtml.match(/<summary><h3>/g)||[]).length,10);
for(const id of ['senaryolar','aylik-tablo','nasil-hesaplanir','sss']){assert.ok(html.includes('id="'+id+'"'));assert.ok(html.includes('href="#'+id+'"'));}
assert.ok(html.indexOf('class="estimate-review-line"')>html.indexOf('id="estimate-error"'));
if(!full)assert.ok(html.indexOf('599 sıra numaralı VUK Genel Tebliği')>html.indexOf('Metodoloji ve kaynak tabanı'));
else assert.ok(html.includes('Doğrulanmış 2027 verileri ve istisna kuralları'));


const {parameterTable,parameterCsv}=await import('./add-annual-data-hub.js');
const {renderMinimumWagePage,OFFICIAL_2027_TITLE}=await import('./add-minimum-wage-calculator.js');
const fixture=PARAMETERS_2027.map(p=>p.key==='asgari_ucret_brut'||p.key==='asgari_ucret_net'?{...p,status:'aciklandi',value:p.key==='asgari_ucret_brut'?3303000:2807550,effective_from:'2027-01-01',source_name:'Test fixture',source_url:'https://www.resmigazete.gov.tr/',source_date:'2026-11-25',last_checked:'2026-11-25'}:p.key==='yeniden_degerleme'?p:{...p,status:'bekleniyor',value:null});
const pendingReview={...PAYROLL_RULE_REVIEW_2027,status:'bekleniyor'};
assert.equal(status.announced,PARAMETERS_2027.filter(p=>p.key!=='yeniden_degerleme'&&p.status==='aciklandi').length);
assert.equal(parameterStatus2027().total,16);
assert.ok(status.text.includes('('+status.announced+'/'+status.total+' bordro parametresi açıklandı'));
assert.ok(annualHtml.includes('Resmî olarak açıklanan: '+status.announced+'/'+status.total+' parametre'));
assert.equal(parameterStatus2027(fixture,pendingReview).announced,2);
assert.equal(parameterStatus2027(fixture,pendingReview).total,16);
assert.ok(parameterStatus2027(fixture,pendingReview).text.includes('(2/16 bordro parametresi açıklandı)'));
assert.ok(parameterStatus2027(fixture,pendingReview).text.includes('Asgari ücret resmî; vergi dilimleri tahmini; SGK tavanı tahmini'));
const partialParameters=estimateParameters(middle.minimum,middle.ceiling,middle.brackets,fixture,pendingReview);
assert.equal(partialParameters.minimumGrossKurus,3303000);
assert.equal(partialParameters.referenceMinimumNetKurus,2807550);
assert.equal(partialParameters.sgkCeilingKurus,Math.round(middle.ceiling*100));
assert.ok(parameterTable(fixture).includes('33.030,00 TL'));
assert.ok(parameterCsv(fixture).includes('"3303000"'));
const officialWagePage=renderMinimumWagePage({official2027:true,record:minimumWageRecord2027(fixture)});
assert.ok(officialWagePage.includes('<title>'+OFFICIAL_2027_TITLE+'</title>'));
assert.ok(officialWagePage.includes('<h1>Asgari Ücret Hesaplama 2027</h1>'));
assert.ok(officialWagePage.includes('2027 · Resmî asgari ücret'));
assert.ok(officialWagePage.includes('data-minimum-wage-2027="official"'));
assert.ok(officialWagePage.includes('33.030,00 TL'));
assert.equal(await readFile(join(dist,'veriler/2027/parametreler.csv'),'utf8'),parameterCsv());
assert.ok(annualHtml.includes('parametreler.csv'));
assert.ok((await readFile(join(dist,'veriler/2026/index.html'),'utf8')).includes('2026 parametre bazında kaynaklar'));
assert.throws(()=>officialValue('asgari_ucret_brut',fixture.map(p=>p.key==='asgari_ucret_brut'?{...p,source_url:null}:p)));
