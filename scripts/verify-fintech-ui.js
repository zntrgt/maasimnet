import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DATA_2026 } from '../src/data-2026.js';
import { runPayrollAudit } from '../src/payroll-audit.js';
import { remapColors } from './apply-design-tokens.js';

const root = process.cwd();
const dist = join(root, 'dist');
const html = await readFile(join(dist, 'index.html'), 'utf8');
// The home critical-CSS pass moves rules out of styles.css and minifies the inline copy.
// Validate the authored rules as well as the emitted page that consumes them.
const css = [
  await readFile(join(root, 'src', 'fintech-ui.css'), 'utf8'),
  await readFile(join(root, 'src', 'tax-chart-tooltips.css'), 'utf8'),
  await readFile(join(dist, 'assets', 'styles.css'), 'utf8')
].join('\n');
if (!html.includes('data-home-critical-css="v1"') || !html.includes('.enterprise-tax-tooltip')) {
  throw new Error('Enterprise fintech UI kritik CSS çıktısı eksik.');
}
const fintechJs = await readFile(join(dist, 'assets', 'fintech-ui.js'), 'utf8');
const taxTooltipJs = await readFile(join(dist, 'assets', 'tax-chart-tooltips.js'), 'utf8');
const humanizedJs = await readFile(join(dist, 'assets', 'humanized-ux.js'), 'utf8');
const app = await readFile(join(dist, 'assets', 'app.js'), 'utf8');
// Design token v3 build adımı eski sabit renkleri yeni token değerlerine eşler; karşılaştırma da aynı eşlemeyle yapılır.
const shellCss = remapColors((await readFile(join(root, 'src', 'site-shell.css'), 'utf8')).trim());

const requiredHtml = [
  'data-fintech-ui="v2"',
  'data-enterprise-hero="v2"',
  'data-enterprise-trust="v2"',
  'data-fintech-first-paint="v2"',
  '<h1>Maaş Hesaplama 2026: Brütten Nete ve Netten Brüte</h1>',
  'Bu hesap neye dayanıyor?',
  'class="calculator-layout',
  'class="calculator-results-column"',
  'class="calculator-table-full"',
  'data-dashboard-table="full-width"',
  'id="payroll-results-shell"',
  '>Vergi Dilimi</th>'
];
for (const token of requiredHtml) {
  if (!html.includes(token)) throw new Error(`Enterprise fintech UI HTML işareti eksik: ${token}`);
}
if (!/src="\/assets\/fintech-ui\.js\?[^\"]*rev=[^\"]+"/.test(html)) {
  throw new Error('Enterprise fintech UI scripti deployment revision taşımıyor.');
}
if (!/src="\/assets\/tax-chart-tooltips\.js\?[^\"]*rev=[^\"]+"/.test(html)) {
  throw new Error('Aylık net grafik tooltip scripti deployment revision taşımıyor.');
}
if (!/src="\/assets\/app\.js\?[^\"]*rev=[^\"]+"/.test(html)) {
  throw new Error('Ana hesaplama modülü deployment revision taşımıyor.');
}

if (html.includes('class="human-quick-amounts"')) {
  throw new Error('Hızlı maaş tutarları statik HTML içinde bırakılmış; click listener bağlanmadan görünür hale gelebilir.');
}
for (const token of [
  'function ensureQuickAmounts()',
  "quick.addEventListener('click'",
  'data-human-amount',
  "input.dispatchEvent(new Event('input', { bubbles: true }))",
  "const resultValue = qs('#stat-avg-net');",
  'empty.hidden = valid;',
  '.observe(resultValue, { childList: true, subtree: true, characterData: true });'
]) {
  if (!humanizedJs.includes(token)) throw new Error(`Humanized hesaplama etkileşimi/state sync eksik: ${token}`);
}

for (const token of [
  '/* Enterprise Fintech UI v2',
  '--primary: #222222',
  '--accent: #0f766e',
  'font-variant-numeric: tabular-nums',
  '.enterprise-hero',
  '.enterprise-trust-strip',
  'grid-template-columns: minmax(350px, .82fr) minmax(0, 1.18fr)',
  '.enterprise-form-card',
  '.enterprise-money-input',
  '.enterprise-input-clear',
  '.enterprise-advanced',
  '.cta-button--calculate',
  '.metric-hero',
  'position: sticky',
  '.enterprise-result-actions',
  '.enterprise-tax-bars',
  'grid-template-columns: repeat(12, minmax(0,1fr))',
  '/* Monthly net chart tooltips v1 */',
  '.enterprise-tax-tooltip',
  '.enterprise-tax-bar[data-tooltip-open="true"] .enterprise-tax-tooltip',
  '.enterprise-mobile-sticky',
  '@media print',
  'grid-template-columns: repeat(4, minmax(0, 1fr))',
  '#payroll-results-shell .payroll-table'
]) {
  if (!css.includes(token)) throw new Error(`Enterprise fintech UI CSS kuralı eksik: ${token}`);
}

for (const token of [
  "const ENTERPRISE_UI_VERSION = 'v2'",
  'enhanceFormStructure()',
  'enterprise-input-clear',
  'data-enterprise-action="copy"',
  'data-enterprise-action="print"',
  'data-enterprise-action="email"',
  'enterprise-mobile-sticky',
  'new MutationObserver(',
  'navigator.clipboard.writeText',
  'window.print()',
  'mailto:?subject=',
  'updateTaxVisual()'
]) {
  if (!fintechJs.includes(token)) throw new Error(`Enterprise fintech UI etkileşimi eksik: ${token}`);
}
for (const forbidden of ['gtag(', 'fetch(', 'XMLHttpRequest']) {
  if (fintechJs.includes(forbidden)) throw new Error(`Enterprise UI finansal sonucu ağ/analytics katmanına taşımamalı: ${forbidden}`);
}

for (const token of [
  "const TOOLTIP_VERSION = 'v1'",
  "bar.setAttribute('tabindex', '0')",
  "bar.setAttribute('aria-describedby', tooltipId)",
  'enterprise-tax-tooltip__delta',
  'differenceText(rows, index)',
  "container.addEventListener('click'",
  "container.addEventListener('keydown'",
  "document.addEventListener('pointerdown'"
]) {
  if (!taxTooltipJs.includes(token)) throw new Error(`Aylık net grafik tooltip etkileşimi eksik: ${token}`);
}
if (!taxTooltipJs.trim().startsWith('(() => {')) {
  throw new Error('Aylık net grafik tooltip runtimeı global lexical çakışmaları önlemek için IIFE içinde olmalı.');
}
for (const forbidden of ['gtag(', 'fetch(', 'XMLHttpRequest']) {
  if (taxTooltipJs.includes(forbidden)) throw new Error(`Tooltip runtime finansal sonucu ağ/analytics katmanına taşımamalı: ${forbidden}`);
}

for (const token of ['class="tax-bracket-badge"', "'İşveren Maliyeti', 'Vergi Dilimi'"]) {
  if (!app.includes(token)) throw new Error(`Mevcut vergi dilimi uygulama çıktısı korunamadı: ${token}`);
}

const representativePages = [
  'index.html',
  join('blog', 'index.html'),
  join('veriler', '2026', 'index.html'),
  join('sss', 'index.html'),
  join('2027-maas-hesaplama', 'index.html'),
  join('yillik-izin-ucreti-hesaplama', 'index.html')
];

for (const relativePath of representativePages) {
  const page = await readFile(join(dist, relativePath), 'utf8');
  for (const token of [
    'data-site-shell-css="v3"',
    'class="site-header"',
    'class="site-footer"',
    '.site-header{',
    '.site-footer{',
    '.site-footer__grid{',
    '/* Legacy sayfa CSS\'lerinden ortak shell izolasyonu */'
  ]) {
    if (!page.includes(token)) throw new Error(`Ortak shell eksik (${token}): ${relativePath}`);
  }
  if (!page.includes(shellCss)) throw new Error(`Ortak shell CSS içeriği farklı: ${relativePath}`);
  if (page.includes('/assets/site-shell.css')) throw new Error(`Ayrı shell CSS isteği kaldı: ${relativePath}`);
  for (const navCopy of ['Hesaplama Araçları', 'İşveren Maliyeti', 'Kıdem &amp; İhbar', '2026 Verileri', 'SSS']) {
    if (!page.includes(navCopy)) throw new Error(`Enterprise header linki eksik (${navCopy}): ${relativePath}`);
  }
}

for (const route of [
  'tazminat-hesaplama',
  'issizlik-maasi-hesaplama',
  'fazla-mesai-hesaplama',
  'yillik-izin-ucreti-hesaplama',
  'asgari-ucret-hesaplama'
]) {
  const page = await readFile(join(dist, route, 'index.html'), 'utf8');
  if (!page.includes('--mn-emerald-500:#0f766e')) throw new Error(`${route}: ortak enterprise token sistemi eksik`);
  if (!page.includes('background:var(--mn-ink-950)!important')) throw new Error(`${route}: koyu sonuç paneli enterprise standardı eksik`);
  if (!page.includes('min-height:50px!important')) throw new Error(`${route}: form kontrol yüksekliği enterprise standardı eksik`);
}

if (!css.includes('@media (max-width: 700px)')) throw new Error('Enterprise UI mobile-first breakpoint eksik.');
if (!css.includes('@media (prefers-reduced-motion: reduce)')) throw new Error('Reduced-motion erişilebilirlik kuralı eksik.');

console.log('Enterprise fintech UI v2 doğrulandı: revisioned app graph, first-paint beyaz shell, desktop/mobile, humanized hero, hızlı tutar etkileşimi, aylık net hover/focus/tap tooltipleri, result-state sync, live output, paylaşım, trust ve sitewide token sistemi.');

for (const token of ['id="stat-hero-gross"', 'id="stat-avg-net"', 'id="toggle-net-gross-table"']) {
  if (!html.includes(token)) throw new Error('A4 sonuç işareti eksik: '+token);
}
if (/<details class="secondary-metrics"[^>]*\bopen\b/.test(html)) throw new Error('A4 detaylar ilk açılışta kapalı olmalı.');
for (const token of ["hero.dataset.resultMode = grossMode ? 'gross' : 'net'", "netValue.hidden = !grossMode", "grossValue.hidden = grossMode || !valid", "toggle.hidden = grossMode || !valid", "context.dataset.januaryNet", "Gerekli aylık ortalama brüt maaş", "secondary.removeAttribute('open')"]) {
  if (!humanizedJs.includes(token)) throw new Error('A4 sonuç modu eksik: '+token);
}
if (!app.includes(".dataset.januaryNet = formatCurrency(januaryNet)")) throw new Error('A4 Ocak neti merkezi sonuçtan alınmalı.');
console.log('A4 brüt/net sonuç hiyerarşisi, detay ve aylık dağılım kontrolü doğrulandı.');

const trustStrip=html.match(/<section\b[^>]*data-trust-disclosure="a16"[^>]*>[\s\S]*?<\/section>/i)?.[0]||'';
const audit=runPayrollAudit();
if(!trustStrip||/<article class="enterprise-trust-item">/.test(trustStrip)||html.indexOf(trustStrip)<html.indexOf('id="stat-avg-net-context"'))throw new Error('Prompt 7: tek güven şeridi sonuç altında olmalı');
for(const token of ['Bu hesap neye dayanıyor?','ÇSGB · GİB · SGK',audit.passed+'/'+audit.total+' bordro sınır testi geçti','href="/veriler/2026/"','href="/hesaplama-metodolojisi/#test-raporu"','href="/hesaplama-metodolojisi/#net-maas-formulu"','href="/gizlilik/"','data-cookiebot-renew','İstatistik izniyle ücret aralığı ve özet kullanım bilgileri ölçülebilir'])if(!trustStrip.includes(token))throw new Error('A16 trust strip missing: '+token);
if(/\bhidden\b/i.test(trustStrip)||humanizedJs.includes("trustItems.slice(1)"))throw new Error('Prompt 7 trust strip must remain visible');
const resultTrust=html.match(/<aside\b[^>]*data-result-trust="a16"[^>]*>[\s\S]*?<\/aside>/i)?.[0]||'';
for(const token of ['gerçek bordron farklı olabilir','href="/hesaplama-metodolojisi/#net-maas-formulu"','href="/iletisim/"'])if(!resultTrust.includes(token))throw new Error('A16 result note missing: '+token);
const trustCss=await readFile(join(root,'src','humanized-ux.css'),'utf8');
for(const token of ['.enterprise-trust-strip{display:block!important','body[data-calculation-committed="true"] .metric-hero.has-human-result .calculation-result-trust{display:block}'])if(!trustCss.includes(token))throw new Error('A16 responsive/state rule missing: '+token);
console.log('Prompt 7: sonuç altındaki güven şeridi, gerçek test sayısı, istatistik izni ve sonuç kapsamı doğrulandı.');
