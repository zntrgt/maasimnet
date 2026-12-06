import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DATA_2026 } from '../src/data-2026.js';
import { DATA_2027, ANNOUNCED_LABEL, ANNOUNCED_NOTE } from '../src/data-2027.js';
import { estimateMinimumWage2027, minimumWageEquivalents } from '../src/minimum-wage-engine.js';

const SITE = 'https://maasim.net';
const ROUTE = '/asgari-ucret-hesaplama/';
const TITLE = 'Asgari Ücret Hesaplama 2026: Brüt ve Net | Maaşım.net';
const DESCRIPTION = '2026 net ve brüt asgari ücreti, SGK ve işsizlik primi kesintilerini, günlük ve saatlik karşılıkları ve seçtiğiniz dönem toplamını hesaplayın.';
const MIN_WAGE_SOURCE = DATA_2026.sources.minimumWage.url;
const SGK_SOURCE = DATA_2026.sources.sgk.url;
const TAX_EXEMPTION_SOURCE = DATA_2026.sources.minimumWageTaxExemption.url;

const FAQ = [
  ['2026 net asgari ücret ne kadar?', '1 Ocak 2026–31 Aralık 2026 döneminde aylık brüt asgari ücret 33.030,00 TL, net asgari ücret 28.075,50 TL’dir.'],
  ['2026 asgari ücrette çalışan SGK primi ne kadar?', 'Aylık brüt 33.030 TL üzerinden çalışan SGK primi yüzde 14 ile 4.624,20 TL’dir. İşsizlik sigortası çalışan payı yüzde 1 ile 330,30 TL’dir.'],
  ['Asgari ücretten gelir vergisi kesiliyor mu?', 'Asgari ücrete isabet eden ücret gelir vergisi ve damga vergisi tutarları ilgili yasal istisna kapsamında olduğundan standart asgari ücret bordrosunda ödenecek gelir ve damga vergisi sıfırdır.'],
  ['2026 günlük asgari ücret ne kadar?', 'Brüt günlük asgari ücret 1.101,00 TL’dir. Standart aylık net tutarın 30’a bölünmesiyle günlük net karşılık 935,85 TL’dir.'],
  ['2026 saatlik asgari ücret ne kadar?', 'Aylık 225 saatlik standart ücret bölümü üzerinden brüt saatlik karşılık 146,80 TL, net saatlik karşılık 124,78 TL’dir. Bu değer bordro karşılığıdır; fazla mesai için ayrı zamlı katsayılar uygulanır.'],
  ['İşverene asgari ücret maliyeti burada hesaplanıyor mu?', 'Bu sayfa çalışan tarafındaki brüt-net asgari ücret niyetini hedefler. İşveren SGK teşviki ve toplam maliyet için ayrı Asgari Ücret İşveren Maliyeti aracını kullanabilirsiniz.']
];

function monthOptions() {
  return Array.from({ length: 12 }, (_, index) => `<option value="${index + 1}">${index + 1} ay</option>`).join('');
}

function schema(title = TITLE, description = DESCRIPTION, year = 2026, questions = FAQ, modified = DATA_2026.checkedAt) {
  const url = `${SITE}${ROUTE}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': `${url}#page`, url, name: title, description, inLanguage: 'tr-TR', datePublished: DATA_2026.checkedAt, dateModified: modified },
      { '@type': 'WebApplication', '@id': `${url}#calculator`, url, name: 'Asgari Ücret Hesaplama '+year, applicationCategory: 'FinanceApplication', operatingSystem: 'Web', isAccessibleForFree: true, description, offers: { '@type': 'Offer', price: 0, priceCurrency: 'TRY' } },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'Hesaplama Araçları', item: `${SITE}/hesaplama-araclari/` },
        { '@type': 'ListItem', position: 3, name: 'Asgari Ücret Hesaplama', item: url }
      ]},
      { '@type': 'FAQPage', mainEntity: questions.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }
    ]
  };
}

export const OFFICIAL_2027_TITLE = 'Asgari Ücret Hesaplama 2027: Net, Brüt, Günlük ve Saatlik | Maaşım.net';
export const MINIMUM_WAGE_SCENARIO_RATES = Object.freeze([2000,2500,3000,3500,4000]);
const money = n => (n / 100).toLocaleString('tr-TR', {minimumFractionDigits:2, maximumFractionDigits:2}) + ' TL';
const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function officialSource(record) {
  if (!['official','announced'].includes(record.status)) throw new Error('2027 asgari ücret kaynağı eksik.');
  const announced=record.status==='announced';
  return ['gross','net'].map(key=>{
    const sourceUrl=record[key+'SourceUrl'],sourceDate=record[key+'SourceDate'];
    if(!sourceUrl||!/^\d{4}-\d{2}-\d{2}$/.test(sourceDate||''))throw new Error('2027 asgari ücret kaynağı eksik: '+key);
    const url=new URL(sourceUrl);
    const csgb=['csgb.gov.tr','www.csgb.gov.tr'],rg=['resmigazete.gov.tr','www.resmigazete.gov.tr'];
    const hosts=announced?csgb:key==='net'?[...rg,...csgb]:rg;
    if(url.protocol!=='https:'||url.username||url.password||url.port||!hosts.includes(url.hostname))throw new Error('2027 asgari ücret durumuna uygun kaynak gerekli: '+key);
    return '<p '+(announced?'data-minimum-wage-announced-source':'data-minimum-wage-official-source')+'="'+key+'">'+(key==='gross'?'Brüt':'Net')+' kaynak: <a href="'+escapeHtml(url.href)+'" rel="noopener noreferrer">'+(csgb.includes(url.hostname)?'ÇSGB':'Resmî Gazete')+' · '+escapeHtml(sourceDate)+'</a></p>';
  }).join('');
}

function render2027Block(official, record) {
  if (official) {
    const values = minimumWageEquivalents(record.grossKurus, record.netKurus);
    return '<section class="minimum-wage-section" data-minimum-wage-2027="'+record.status+'"><h2>2027 '+(record.status==='announced'?'açıklanan':'resmî')+' asgari ücret sonucu</h2><table><thead><tr><th>Brüt</th><th>Net</th><th>Günlük brüt</th><th>Günlük net</th><th>Saatlik brüt (225 saat)</th><th>Saatlik net (225 saat)</th></tr></thead><tbody><tr>'+[record.grossKurus,record.netKurus,values.dailyGrossKurus,values.dailyNetKurus,values.hourlyGrossKurus,values.hourlyNetKurus].map(n=>'<td>'+money(n)+'</td>').join('')+'</tr></tbody></table><p><a href="/2027-maas-hesaplama/">2027 maaşını hesapla</a></p></section>';
  }
  const rows = MINIMUM_WAGE_SCENARIO_RATES.map(rate => {
    const x = estimateMinimumWage2027(rate);
    return '<tr><th scope="row">%'+rate/100+'</th>'+[x.monthlyGrossKurus,x.monthlyNetKurus,x.dailyNetKurus,x.hourlyNetKurus].map(n=>'<td>'+money(n)+' <small>Tahmini</small></td>').join('')+'</tr>';
  }).join('');
  return '<section class="minimum-wage-section" data-minimum-wage-2027="estimated"><h2>2027 asgari ücret ne zaman açıklanacak, ne kadar olabilir?</h2><p>Asgari Ücret Tespit Komisyonu 2027 kararını aralık ayında verecek; yeni ücret 1 Ocak 2027\'de yürürlüğe girer. Karar açıklanana kadar aşağıdaki tablo yalnızca senaryodur.</p><p>Hesaplamada 2026 brüt asgari ücreti, çalışan prim oranları ve asgari ücret vergi istisnalarının değişmediği varsayılmıştır. Günlük ve saatlik tutarlar aylık netin 30 ve 225\'e bölünmesiyle elde edilir.</p><table><thead><tr><th>Zam oranı</th><th>Brüt</th><th>Net (tahmini)</th><th>Günlük net</th><th>Saatlik net (225 saat)</th></tr></thead><tbody>'+rows+'</tbody></table><p><a href="/2027-maas-hesaplama/">2027 maaşını senaryolarla hesapla</a></p></section>';
}

export function renderMinimumWagePage({record = DATA_2027.minimumWage, official2027 = record.status === 'official'} = {}) {
  const announced=record.status==='announced';
  const active=official2027||announced;
  if(official2027 && record.status!=='official') throw new Error('Resmî kayıt gerekli');
  const title = active ? OFFICIAL_2027_TITLE : TITLE;
  const source = active ? officialSource(record) : '';
  const year=active?2027:2026;
  const description=announced?'2027 açıklanan brüt ve net asgari ücret, günlük ve saatlik karşılıklar. Resmî Gazete bekleniyor.':official2027?'2027 resmî brüt ve net asgari ücretini, günlük ve saatlik karşılıklarını kaynaklarıyla incele.':DESCRIPTION;
  const questions=active?[
    ['2027 net ve brüt asgari ücret ne kadar?', 'Aylık net '+money(record.netKurus)+', brüt '+money(record.grossKurus)+'. '+(announced?ANNOUNCED_NOTE:'Brüt ve net tutarların kaynakları ayrı ayrı yukarıda gösterilmiştir.')],
    ['2027 günlük asgari ücret ne kadar?', 'Günlük brüt '+money(minimumWageEquivalents(record.grossKurus,record.netKurus).dailyGrossKurus)+', net karşılık '+money(minimumWageEquivalents(record.grossKurus,record.netKurus).dailyNetKurus)+'.'],
    ['2027 saatlik asgari ücret ne kadar?', '225 saat üzerinden brüt '+money(minimumWageEquivalents(record.grossKurus,record.netKurus).hourlyGrossKurus)+', net karşılık '+money(minimumWageEquivalents(record.grossKurus,record.netKurus).hourlyNetKurus)+'.'],
    ['2027 asgari ücret kesinleşti mi?',announced?ANNOUNCED_NOTE:'Resmî Gazete kaydı yayımlandı.'],
    ['2027 dönem toplamı nasıl hesaplanır?','Aylık açıklanan tutar seçilen ay sayısıyla çarpılır; aylık tutarın değişmediği varsayılır.']
  ]:FAQ;
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><meta name="description" content="${description}"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="${SITE}${ROUTE}"><meta property="og:type" content="website"><meta property="og:title" content="${active ? title : 'Asgari Ücret Hesaplama 2026'}"><meta property="og:description" content="${description}"><meta property="og:url" content="${SITE}${ROUTE}"><meta property="og:site_name" content="Maaşım.net"><script type="application/ld+json">${JSON.stringify(schema(title,description,year,questions,active?(record.lastChecked||record.sourceDate):DATA_2026.checkedAt))}</script><link rel="stylesheet" href="/assets/minimum-wage-calculator.css"></head><body class="minimum-wage-page"><main><div class="minimum-wage-shell"><header class="minimum-wage-hero"><span class="minimum-wage-eyebrow">${year} · ${announced?ANNOUNCED_LABEL:'Resmî asgari ücret'}</span><h1>Asgari Ücret Hesaplama ${year}</h1>${source}${announced?'<p>'+ANNOUNCED_NOTE+'</p>':''}<p>${active?description:"2026 brüt ve net asgari ücreti, çalışan kesintilerini, günlük/saatlik karşılıkları ve 1–12 aylık toplamı resmî verilerle görün."}</p><div class="minimum-wage-freshness"><span>${active?'Geçerlilik başlangıcı: '+escapeHtml(record.effectiveFrom||'Belirtilmedi'):'Geçerlilik: 01.01.2026–31.12.2026'}</span><span>Son veri kontrolü: ${active?escapeHtml(record.lastChecked||record.sourceDate):DATA_2026.checkedAt}</span></div></header>
${active?render2027Block(true,record):""}
<section class="minimum-wage-grid" data-minimum-wage-calculator data-wage-year="${year}"><div class="minimum-wage-panel"><form novalidate><h2>Dönem toplamını hesapla</h2><p>${active?'Açıklanan aylık brüt ve net tutarın değişmediği varsayımıyla dönem toplamını hesaplayın. Kesinti ayrıntıları ayrıca doğrulanmalıdır.':'Aylık resmî asgari ücret sabittir. Kaç aylık toplam görmek istediğinizi seçin.'}</p><div class="minimum-wage-field"><label for="months">Dönem</label><select id="months" name="months">${monthOptions()}</select></div><button class="minimum-wage-submit" type="submit">Toplamı hesapla</button><div class="minimum-wage-help"><strong>Çalışan tarafı:</strong> Bu araç net/brüt asgari ücreti gösterir. İşveren maliyeti ve teşvikler ayrı hesaplayıcıda tutulur.</div></form></div>
<div class="minimum-wage-results" data-calculator-results><h2>${year} asgari ücret sonucu${announced?' (duyuru)':''}</h2><div class="minimum-wage-error" data-calculator-error hidden></div><div class="minimum-wage-result-grid"><article class="minimum-wage-result"><span>Aylık brüt asgari ücret</span><strong data-result="monthly-gross">—</strong></article>${active?'':"<article class=\"minimum-wage-result\"><span>Çalışan SGK primi (%14)</span><strong data-result=\"sgk\">—</strong></article><article class=\"minimum-wage-result\"><span>İşsizlik sigortası (%1)</span><strong data-result=\"unemployment\">—</strong></article><article class=\"minimum-wage-result\"><span>Gelir vergisi</span><strong data-result=\"income-tax\">—</strong></article><article class=\"minimum-wage-result\"><span>Damga vergisi</span><strong data-result=\"stamp-tax\">—</strong></article>"}<article class="minimum-wage-result minimum-wage-result--primary"><span>Aylık net asgari ücret</span><strong data-result="monthly-net">—</strong></article><article class="minimum-wage-result"><span>Günlük brüt</span><strong data-result="daily-gross">—</strong></article><article class="minimum-wage-result"><span>Günlük net karşılık</span><strong data-result="daily-net">—</strong></article><article class="minimum-wage-result"><span>Saatlik brüt (225 saat)</span><strong data-result="hourly-gross">—</strong></article><article class="minimum-wage-result"><span>Saatlik net karşılık</span><strong data-result="hourly-net">—</strong></article><article class="minimum-wage-result"><span data-result="period-label">1 aylık toplam</span><strong data-result="period-gross">—</strong><small>Brüt</small></article><article class="minimum-wage-result"><span>Seçilen dönem net toplam</span><strong data-result="period-net">—</strong></article></div></div></section>
${active?"":render2027Block(false, record)}
<section class="minimum-wage-section"><h2>2026 asgari ücret kesintileri${active?' (arşiv)':''}</h2><table><thead><tr><th>Kalem</th><th>Aylık tutar</th></tr></thead><tbody><tr><td>Brüt asgari ücret</td><td>33.030,00 TL</td></tr><tr><td>Çalışan SGK primi (%14)</td><td>4.624,20 TL</td></tr><tr><td>Çalışan işsizlik sigortası (%1)</td><td>330,30 TL</td></tr><tr><td>Gelir vergisi</td><td>0,00 TL — asgari ücret istisnası</td></tr><tr><td>Damga vergisi</td><td>0,00 TL — asgari ücret istisnası</td></tr><tr><td><strong>Net asgari ücret</strong></td><td><strong>28.075,50 TL</strong></td></tr></tbody></table><p>Çalışma ve Sosyal Güvenlik Bakanlığı 2026 için brüt 33.030,00 TL ve net 28.075,50 TL tutarlarını yayımlamıştır. Motor bu referansla birebir eşleşmediğinde hesap üretmez.</p></section>
<section class="minimum-wage-section"><h2>2025’ten 2026’ya ne kadar arttı?</h2><p>2025 aylık brüt asgari ücret 26.005,50 TL, net asgari ücret 22.104,67 TL idi. 2026’da hem brüt hem net tutar yaklaşık %27,01 arttı. Bu karşılaştırma Bakanlığın 2025–2026 resmî tablosuyla uyumludur.</p></section>
<section class="minimum-wage-section"><h2>İlgili hesaplama araçları</h2><div class="minimum-wage-links"><a class="minimum-wage-link" href="/"><strong>Maaş Hesaplama 2026</strong><span>Asgari ücret üzerindeki brüt/net maaşları hesapla.</span></a><a class="minimum-wage-link" href="/asgari-ucret-isveren-maliyeti/"><strong>Asgari Ücret İşveren Maliyeti</strong><span>Teşviklere göre işveren toplam maliyetini gör.</span></a><a class="minimum-wage-link" href="/fazla-mesai-hesaplama/"><strong>Fazla Mesai Hesaplama</strong><span>Saatlik ücret ve zamlı mesai tutarını hesapla.</span></a></div></section>
<section class="minimum-wage-section"><h2>Resmî kaynaklar</h2>${active?source+'<h3>2026 kaynak arşivi</h3>':""}<div class="minimum-wage-source-list"><a href="${MIN_WAGE_SOURCE}" rel="noopener noreferrer">Çalışma ve Sosyal Güvenlik Bakanlığı — 2026 Asgari Ücretin Net Hesabı ve İşverene Maliyeti ↗</a><a href="${SGK_SOURCE}" rel="noopener noreferrer">SGK — 2026 Prime Esas Kazanç Miktarları ↗</a><a href="${TAX_EXEMPTION_SOURCE}" rel="noopener noreferrer">Gelir İdaresi Başkanlığı — 2026 ücret geliri / asgari ücret istisnası ↗</a></div></section>
<section class="minimum-wage-section"><h2>Sık sorulan sorular</h2>${questions.map(([q,a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}${active?'<h3>2026 soru arşivi</h3>'+FAQ.map(([q,a])=>'<details><summary>'+q+'</summary><p>'+a+'</p></details>').join(''):''}</section>
</div></main><script type="module" src="/assets/minimum-wage-calculator.js"></script></body></html>`;
}

export async function addMinimumWageCalculator(dist) {
  const dir = join(dist, ROUTE.replace(/^\/+|\/+$/g, ''));
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'index.html'), renderMinimumWagePage(), 'utf8');
  console.log('Asgari ücret hesaplayıcısı üretildi:', ROUTE);
  return Object.freeze({ generated: 1, route: ROUTE });
}
