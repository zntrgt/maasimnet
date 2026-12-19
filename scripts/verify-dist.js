import { access, readFile, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildScenarioComparisons, scenarioHubBlock, raiseBlock } from './apply-scenario-comparisons.js';
import { createGross100kScenarioData } from './render-scenarios.js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dist = join(root, 'dist');
const coreBlogPaths = [
  'blog/2026-yemek-karti-istisnasi/index.html',
  'blog/2026-maas-vergi-dilimleri/index.html',
  'blog/is-degistirince-vergi-matrahi/index.html',
  'blog/netten-brute-maas-neden-degisir/index.html',
  'blog/maas-hesaplama-siteleri-neden-farkli/index.html',
  'blog/2026-sgk-tavani/index.html',
  'blog/100000-tl-brut-maas-2026-neti/index.html',
  'blog/prim-ikramiye-net-maasi-neden-dusurur/index.html',
  'blog/kidem-tazminatina-hangi-odemeler-dahil/index.html',
  'blog/is-teklifinin-yillik-degeri/index.html'
];
const benefitsBlogPaths = [
  'blog/isveren-katkili-bes/index.html',
  'blog/esnek-yan-hak-butcesi/index.html',
  'blog/ev-ofis-destegi-vergi/index.html',
  'blog/mental-saglik-yan-haklari-burnout/index.html',
  'blog/sirket-destekli-spor-wellness/index.html',
  'blog/yasam-evresine-gore-yan-hak/index.html'
];
const required = [
  'index.html','assets/styles.css','assets/app.js','assets/payroll-engine.js',
  'assets/data-2026.js','assets/parameters-2026.js','assets/mobile-payroll-view.js','assets/calculator-actions.js',
  'assets/blog.css','assets/p0-content.css','assets/site-shell.js',
  'assets/2027-maas-zammi-veri-ozeti.svg','assets/2027-maas-takvimi.svg','assets/is-yerinde-finansal-saglik.svg',
  'blog/index.html','blog/2027-maas-zammi-beklentileri/index.html','blog/yan-haklar-ve-vergi/index.html',
  ...coreBlogPaths,
  ...benefitsBlogPaths,
  'sss/index.html','sozluk/index.html',
  'cerez-politikasi/index.html','veriler/2026/index.html',
  'indexability-report.json','llms.txt','robots.txt','sitemap.xml','ads.txt','version.json'
];
for (const path of required) await access(join(dist, path));

const indexHtml = await readFile(join(dist, 'index.html'), 'utf8');
const stylesCss = await readFile(join(dist, 'assets/styles.css'), 'utf8');
const appJs = await readFile(join(dist, 'assets/app.js'), 'utf8');
const siteShellJs = await readFile(join(dist, 'assets/site-shell.js'), 'utf8');
const cookiePolicy = await readFile(join(dist, 'cerez-politikasi', 'index.html'), 'utf8');
if (!indexHtml.includes('<script type="module" src="/assets/app.js"></script>')) throw new Error('index.html merkezi app modülünü yüklemiyor.');
if (indexHtml.includes('function runPayroll(') || indexHtml.includes('const PARAMS =')) throw new Error('Eski inline hesap motoru index içinde kaldı.');

const configurationPosition = indexHtml.indexOf('id="CookiebotConfiguration"');
const cookiebotPosition = indexHtml.indexOf('id="Cookiebot"');
const consentModePosition = indexHtml.indexOf('data-maasim-consent-mode');
const appPosition = indexHtml.indexOf('<script type="module" src="/assets/app.js"></script>');
if (configurationPosition < 0 || cookiebotPosition < configurationPosition || consentModePosition < cookiebotPosition || appPosition < consentModePosition) throw new Error('Cookiebot kısıtları, CMP, Consent Mode ve uygulama script sırası hatalı.');
for (const token of [
  '"AllowedVendors": [755]',
  '"AllowedGoogleACVendors": []',
  '"AllowedSpecialFeatures": []',
  'data-cbid="fc0797fc-6cb3-4086-98c8-c276a7024462"',
  'data-blockingmode="auto"',
  'data-framework="TCFv2.2"',
  'data-culture="TR"',
  'data-cookieconsent="ignore"',
  "window['gtag_enable_tcf_support'] = true",
  "analytics_storage: 'denied'",
  "ad_storage: 'denied'",
  "ad_user_data: 'denied'",
  "ad_personalization: 'denied'",
  "gtag('set', 'ads_data_redaction', true)",
  'data-cookiebot-renew>Çerez Tercihleri'
]) if (!indexHtml.includes(token)) throw new Error(`Cookiebot veya Consent Mode production çıktısı eksik: ${token}`);
if (indexHtml.includes('consent-manager.js') || indexHtml.includes('consent-manager.css') || indexHtml.includes('data-maasim-consent-bootstrap')) throw new Error('Eski özel izin yöneticisi production çıktısında kaldı.');
if (!siteShellJs.includes('cmp.renew()') || !siteShellJs.includes("localStorage.removeItem('maasim_consent_v1')")) throw new Error('Cookiebot tercih bağlantısı veya eski izin kaydı temizliği eksik.');
if (!cookiePolicy.includes('Çerez Politikası') || !cookiePolicy.includes('id="CookieDeclaration"') || !cookiePolicy.includes('/cd.js') || !cookiePolicy.includes('data-culture="TR"') || !cookiePolicy.includes('Google Advertising Products') || !cookiePolicy.includes('Reklamlar') || !cookiePolicy.includes('İzin verilene kadar kapalı')) throw new Error('Çerez politikası Cookiebot bildirimi, Türkçe kültür veya sağlayıcı kapsamını içermiyor.');

const calculatorStart = indexHtml.indexOf('<section class="calculator-layout');
const resultsColumn = indexHtml.indexOf('<div class="calculator-results-column">', calculatorStart);
const representativeGross = indexHtml.indexOf('id="representative-gross"', resultsColumn);
const resultHierarchy = indexHtml.indexOf('class="result-hierarchy"', resultsColumn);
const payrollShell = indexHtml.indexOf('id="payroll-results-shell"', resultsColumn);
const quickNav = indexHtml.indexOf('<!-- Quick Nav -->', payrollShell);
if (calculatorStart < 0 || resultsColumn < calculatorStart || representativeGross < resultsColumn || resultHierarchy < representativeGross || payrollShell < resultHierarchy || quickNav < payrollShell) throw new Error('Hesap sonucu kolonu doğru sırada üretilmedi.');
if (!stylesCss.includes('.calculator-results-column') || !stylesCss.includes('.calculator-results-column > #payroll-results-shell')) throw new Error('Bordro geniş sonuç kolonu stilleri eksik.');
if (!appJs.includes('netGrossTableExpanded = false;')) throw new Error('Netten brüte dağılımı varsayılan kapalı değil.');

for (const type of ['Organization','WebSite','WebApplication','WebPage','BreadcrumbList','FAQPage','Dataset']) {
  if (!indexHtml.includes(`"@type":"${type}"`)) throw new Error(`Ana sayfa schema graph eksik: ${type}`);
}
const homeFaqSection = indexHtml.match(/<section class="mb-24" id="sss">[\s\S]*?<\/section>/)?.[0] || '';
if ((homeFaqSection.match(/<details/g) || []).length !== 6) throw new Error('Ana sayfada tam 6 görünür SSS olmalı.');
const homeScenarioSection = indexHtml.match(/<section class="mb-24" id="senaryolar">[\s\S]*?<\/section>/)?.[0] || '';
if ((homeScenarioSection.match(/<a class="block bg-white/g) || []).length !== 6) throw new Error('Ana sayfada tam 6 senaryo olmalı.');
if (!indexHtml.includes('href="/sss/"') || !indexHtml.includes('href="/sozluk/"') || !indexHtml.includes('href="/veriler/2026/"')) throw new Error('Ana sayfa yeni içerik merkezlerine bağlanmıyor.');
if (indexHtml.includes('id="glossary-container"')) throw new Error('Tam sözlük ana sayfada kalmış.');

const article = await readFile(join(dist,'blog','2027-maas-zammi-beklentileri','index.html'),'utf8');
const financialHealthArticle = await readFile(join(dist,'blog','yan-haklar-ve-vergi','index.html'),'utf8');
const blogIndex = await readFile(join(dist,'blog','index.html'),'utf8');
const sitemap = await readFile(join(dist,'sitemap.xml'),'utf8');
for (const token of ['2027 Asgari Ücret ve Maaş Zammı Ne Kadar Olabilir?','%30,08','%28,94','%29,5','%21','%23,57','%30,04','%24,04','%18,02','%27,83','9 Aralık','33.030,00 TL','28.075,50 TL','Asgari Ücret Tespit Komisyonu','yeniden değerleme oranı','TÜİK','Piyasa Katılımcıları Anketi']) if (!article.includes(token)) throw new Error(`Blog yazısında beklenen içerik yok: ${token}`);
for (const schema of ['"@type":"Article"','"@type":"FAQPage"','"@type":"BreadcrumbList"']) if (!article.includes(schema)) throw new Error(`Blog şeması eksik: ${schema}`);
for (const token of ['2026 Yan Haklar ve Vergi Rehberi','Finansal sağlık','Mental sağlık','Yaşam evresi','İşveren katkılı BES','GVK 40/9','GVK 63/1-3','%15','%30','396.360 TL','9.909 TL','%20','79.272 TL','5.000 TL','15.000 TL','60.000 TL','devlet katkısı verilmez','data-bes-example="v1"','data-benefit-parameter-table="v1"','vergi-disi-yan-haklar']) if (!financialHealthArticle.includes(token)) throw new Error(`Finansal sağlık yazısında beklenen içerik yok: ${token}`);
for (const schema of ['"@type":"Article"','"@type":"FAQPage"','"@type":"BreadcrumbList"']) if (!financialHealthArticle.includes(schema)) throw new Error(`Finansal sağlık şeması eksik: ${schema}`);
if (!blogIndex.includes('href="/blog/yan-haklar-ve-vergi/"')) throw new Error('Finansal sağlık yazısı blog merkezinde listelenmiyor.');
if (!blogIndex.includes('"@type":"CollectionPage"')) throw new Error('Blog CollectionPage şeması eksik.');
for (const path of [...coreBlogPaths, ...benefitsBlogPaths]) {
  const route = `/${path.replace(/index\.html$/, '')}`;
  if (!blogIndex.includes(`href="${route}"`)) throw new Error(`Yeni blog yazısı blog merkezinde listelenmiyor: ${route}`);
  if (!sitemap.includes(`<loc>https://maasim.net${route}</loc>`)) throw new Error(`Yeni blog URL sitemap içinde yok: ${route}`);
  const html = await readFile(join(dist, path), 'utf8');
  for (const schema of ['"@type":"Article"','"@type":"FAQPage"','"@type":"BreadcrumbList"']) {
    if (!html.includes(schema)) throw new Error(`Yeni blog şeması eksik (${schema}): ${route}`);
  }
}

const sss = await readFile(join(dist,'sss','index.html'),'utf8');
if ((sss.match(/<details/g) || []).length !== 25) throw new Error('/sss/ sayfasında 25 soru bulunmuyor.');
if (sss.includes('"@type":"FAQPage"')) throw new Error('/sss/ sayfasında 25 soruluk FAQPage schema basılmamalı.');
const glossary = await readFile(join(dist,'sozluk','index.html'),'utf8');
if (!glossary.includes('Maaş ve Bordro Terimleri Sözlüğü') || !glossary.includes('<dl class="glossary">')) throw new Error('Sözlük ayrı URL’de doğru üretilmedi.');

for (const path of ['/blog/yan-haklar-ve-vergi/','/veriler/2026/','/asgari-ucret-hesaplama/','/blog/2026-maas-vergi-dilimleri/','/blog/2026-sgk-tavani/','/kidem-tazminati-hesaplama/','/blog/yan-haklar-ve-vergi/','/sss/','/sozluk/']) {
  if (!sitemap.includes(`<loc>https://maasim.net${path}</loc>`)) throw new Error(`Yeni URL sitemap içinde yok: ${path}`);
}
const sgkPage = await readFile(join(dist,'blog','2026-sgk-tavani','index.html'),'utf8');
if (!sgkPage.includes('297.270,00 TL') || !sgkPage.includes('5510 sayılı') || !sgkPage.includes('"@type":"Dataset"')) throw new Error('SGK kanonik sayfasında değer, dayanak veya Dataset schema eksik.');
const mealPage = await readFile(join(dist,'blog','yan-haklar-ve-vergi','index.html'),'utf8');
if (!mealPage.includes('300,00 TL') || !mealPage.includes('158,00 TL')) throw new Error('Yemek yardımı GV/SGK ayrımı eksik.');
const severancePage = await readFile(join(dist,'kidem-tazminati-hesaplama','index.html'),'utf8');
if (!severancePage.includes('64.948,77 TL') || !severancePage.includes('73.729,87 TL')) throw new Error('Kıdem tazminatı iki dönem değeri eksik.');

const indexability = JSON.parse(await readFile(join(dist,'indexability-report.json'),'utf8'));
if (indexability.scenarios.length !== 8) throw new Error('Sekiz senaryo için indexability raporu bekleniyordu.');
for (const row of indexability.scenarios) {
  if (!row.selfCanonical || !row.indexable || !row.inSitemap || !row.linkedFromHub) throw new Error(`Senaryo indexability kontrolü başarısız: ${row.url}`);
}

const htmlFiles=[];
async function walk(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const path=join(dir,entry.name);if(entry.isDirectory())await walk(path);else if(entry.name.endsWith('.html'))htmlFiles.push(path)}}
await walk(dist);
const minimumExpectedHtml = 28 + coreBlogPaths.length + benefitsBlogPaths.length;
if (htmlFiles.length < minimumExpectedHtml) throw new Error(`En az ${minimumExpectedHtml} HTML sayfası bekleniyordu, ${htmlFiles.length} bulundu.`);
for (const path of htmlFiles) {
  const html = await readFile(path,'utf8');
  if (!html.includes('id="CookiebotConfiguration"') || !html.includes('id="Cookiebot"') || !html.includes('data-maasim-consent-mode')) throw new Error(`Cookiebot kısıtları, CMP veya Consent Mode eksik: ${path}`);
  // 404 içerik sayfası değil; güncellik bloğu yalnızca yayın/mevzuat içeriği için anlamlı.
  if (path !== join(dist, '404.html') && /<h1\b[^>]*>/i.test(html) && !html.includes('data-page-update="v1">Son güncelleme:')) throw new Error(`Güncellik bloğu eksik: ${path}`);
}

const scenarioHtml=await readFile(join(dist,'100000-brut-maas-hesaplama','index.html'),'utf8');
const scenario=createGross100kScenarioData();
for(const value of Object.values(scenario.replacements)) if(!scenarioHtml.includes(value)) throw new Error(`100.000 TL senaryosunda merkezi motor değeri yok: ${value}`);
if (/\{\{SCENARIO_[A-Z0-9_]+\}\}/.test(scenarioHtml)) throw new Error('Senaryo sayfasında çözümlenmemiş token kaldı.');

console.log(`dist doğrulaması başarılı: ${htmlFiles.length} HTML, ${coreBlogPaths.length + benefitsBlogPaths.length + 1} SEO/GEO blog içeriği, sınırlandırılmış Cookiebot TCF sağlayıcıları, Consent Mode v2, sade ana sayfa, tek veri kaynağı, schema graph, güncellik ve indexability hazır.`);

const scenarioData=buildScenarioComparisons();
for(const [route,kind,expected,count] of [
 ['senaryolar','hub',scenarioHubBlock(scenarioData),9],
 ['temmuz-zam-senaryosu','raise',raiseBlock(scenarioData),12]
]){
 const html=await readFile(join(dist,route,'index.html'),'utf8');
 const actual=html.match(new RegExp('<section\\b[^>]*data-scenario-comparison="'+kind+'"[^>]*>[\\s\\S]*?<\\/section>','i'))?.[0]||'';
 if(!actual|| (actual.match(/<th scope="row">/g)||[]).length!==count)throw new Error('A15 senaryo tablosu eksik: '+route);
 const expectedCells=[...expected.matchAll(/<td>([^<]+)<\/td>/g)].map(m=>m[1]);
 const actualCells=[...actual.matchAll(/<td>([^<]+)<\/td>/g)].map(m=>m[1]);
 if(JSON.stringify(actualCells)!==JSON.stringify(expectedCells))throw new Error('A15 senaryo değerleri motorla eşleşmiyor: '+route);
 if(!sitemap.includes('<loc>https://maasim.net/'+route+'/</loc>'))throw new Error('A15 sitemap hedefi eksik: '+route);
}
const bonusHtml=await readFile(join(dist,'prim-ikramiye-maas-hesaplama','index.html'),'utf8');
if(!bonusHtml.includes('net artış 30.645,50 TL, toplam Haziran neti 96.398,53 TL'))throw new Error('A15 prim GEO cevabı senaryo ile eşleşmiyor');
console.log('A15: 9 senaryo ve 12 aylık zam tablosu motor sonuçlarıyla doğrulandı.');

// A18: static policy validation is not proof of verified crawler access through Cloudflare.
const {verifyAiCrawlerPolicy}=await import('./ai-crawl-policy.js');
console.log('A18 robots: '+JSON.stringify(verifyAiCrawlerPolicy(await readFile(join(dist,'robots.txt'),'utf8'))));

const {verifyGoogleIntegration}=await import('./verify-google-integration.js');
const googleDashboard=JSON.parse(await readFile(join(root,'analytics','gsc-ga4-dashboard.json'),'utf8'));
console.log('Google integration content checks: '+JSON.stringify(verifyGoogleIntegration({html:indexHtml,adsTxt:await readFile(join(dist,'ads.txt'),'utf8'),sitemap,robots:await readFile(join(dist,'robots.txt'),'utf8')},googleDashboard.sources.google_analytics_4.measurement_id)));

const {auditCoverageBuild}=await import('./audit-gsc-coverage.js');
await auditCoverageBuild(dist);

const {auditPrompt8}=await import('./verify-prompt8.js');
await auditPrompt8(dist);

const { auditPrompt9 } = await import('./verify-prompt9.js');
await auditPrompt9(dist);

const { auditPrompt10 } = await import('./verify-prompt10.js');
await auditPrompt10(dist);

const { auditPrompt12 } = await import('./verify-prompt12.js');
await auditPrompt12(dist);

const {auditPrompt13}=await import('./verify-prompt13.js');
await auditPrompt13(dist);
