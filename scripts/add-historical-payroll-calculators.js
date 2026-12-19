import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  HISTORICAL_WAGE_RATES,
  getHistoricalParameterSources,
  HISTORICAL_AGI_OPTIONS,
  HISTORICAL_PAYROLL_CHECKED_AT,
  HISTORICAL_YEARS,
  getHistoricalPayrollData,
  getHistoricalPeriod
} from '../src/historical-payroll-data.js';

import { DATA_2026 } from '../src/data-2026.js';
import { calculateHistoricalPayrollYear, historicalPayrollSummary, solveHistoricalGrossForNet } from '../src/historical-payroll-engine.js';

const SITE = 'https://maasim.net';
const MONTHS = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
const money = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const amount = (kurus) => money.format(kurus / 100);
const route = (year) => `/${year}-maas-hesaplama/`;

function description(year, data) {
  if (data.agiEnabled) return `${year} brüt maaşı nete veya net maaşı brüte çevirin. ${year} vergi dilimleri, SGK tavanı ve AGİ ile 12 aylık tarihsel bordroyu hesaplayın.`;
  return `${year} brüt maaşı nete veya net maaşı brüte çevirin. ${year} vergi dilimleri, SGK tavanı ve asgari ücret vergi istisnasıyla bordroyu hesaplayın.`;
}
export function pageTitle(year) { return `${year} Maaş Hesaplama: Brütten Nete ve Netten Brüte (Resmî Parametreler) | Maaşım.net`; }
function heading(year) { return `${year} Maaş Hesaplama: Brütten Nete & Netten Brüte`; }

const faqTl = (kurus) => amount(kurus);
const rate = (ppm) => '%' + (ppm / 10_000).toLocaleString('tr-TR');
// Yıla özgü, veri dosyasından üretilen SSS: her tarihsel sayfanın özgün cevabı.
export function minimumWageFaq(year, data) {
  const parts = data.periods.map((p) => {
    const label = data.periods.length > 1 ? (p.fromMonth === 0 ? 'Ocak–Haziran' : MONTHS[p.fromMonth] + '–Aralık') + ' döneminde aylık brüt asgari ücret ' : 'aylık brüt asgari ücret ';
    return label + faqTl(p.minimumGrossKurus) + ', net ' + faqTl(p.referenceMinimumNetKurus);
  });
  const change = data.periods.length > 1 ? ` ${year} yılında asgari ücret Temmuz'da ara zamla yeniden belirlendi.` : ` ${year} yılında asgari ücret yıl boyunca değişmedi.`;
  return [`${year} yılında asgari ücret ne kadardı?`, `${data.periods.length > 1 ? '' : year + ' yılında '}${parts.join('; ')} idi.${change} Net tutar ${data.agiEnabled ? 'AGİ dahil' : 'asgari ücret vergi istisnası dahil'} ÇSGB'nin yayımladığı referans değerdir.`];
}
export function bracketFaq(year, data) {
  const b = data.incomeTaxBrackets;
  const lines = b.map((x, i) => {
    const from = i === 0 ? 0 : b[i - 1].upToKurus;
    if (!Number.isFinite(x.upToKurus)) return faqTl(from) + ' üzeri ' + rate(x.ratePpm);
    return (i === 0 ? faqTl(x.upToKurus) + ' tutarına kadar ' : faqTl(from) + '–' + faqTl(x.upToKurus) + ' arası ') + rate(x.ratePpm);
  });
  return [`${year} ücret gelirleri vergi dilimleri nelerdi?`, `${year} yılında ücret gelirlerine uygulanan yıllık tarife: ${lines.join('; ')}. Dilimler yıllık kümülatif matraha uygulanır; bu nedenle aynı brüt ücretle yılın sonraki aylarında net ücret düşebilir.`];
}

function faq(year, data) {
  const items = [
    [`${year} brütten nete maaş nasıl hesaplanır?`, `Aylık brüt ücretten çalışan SGK ve işsizlik sigortası primi düşülür. Kalan vergi matrahına ${year} ücret gelirleri tarifesi kümülatif uygulanır; ${data.agiEnabled ? 'AGİ aile durumu seçimine göre hesaplanır' : 'asgari ücret gelir ve damga vergisi istisnası uygulanır'} ve damga vergisi hesaba katılır.`],
    [`${year} netten brüte maaş hesaplanabilir mi?`, `Evet. Araç hedef net ücreti, yılın her ayındaki kümülatif vergi matrahını koruyarak kuruş hassasiyetinde brüt ücrete çözer.`],
    [`${year} SGK tavanı hesaplamada dikkate alınıyor mu?`, `Evet. Her ay için ${year} döneminde geçerli prime esas kazanç üst sınırı uygulanır; ${data.periods.length>1?'Yılın ilk ve ikinci yarısı ayrı parametrelerle hesaplanır.':'Yıl boyunca aynı SGK tavanı geçerlidir.'}`],
    ['Bu hesaplama bugünkü mevzuatı mı kullanıyor?', `Hayır. Bu sayfa tarihsel bir bordro aracıdır ve ${year} yılında geçerli olan ücret vergisi, SGK ve asgari ücret parametrelerini kullanır. Güncel 2026 hesabı için ana Maaş Hesaplama sayfasını kullanın.`],
    ['Maaş yıl ortasında değiştiyse hesaplanabilir mi?', 'Evet. Ocak–Haziran ve Temmuz–Aralık için iki ayrı aylık tutar girebilirsiniz. İkinci alan boş bırakılırsa ilk tutar yılın tamamında kullanılır.']
  ];
  items.unshift(minimumWageFaq(year, data), bracketFaq(year, data));
  if (data.agiEnabled) items.splice(4, 0, [`${year} AGİ hesaplamaya dahil mi?`, `Evet. ${year} yılında yürürlükte olan asgari geçim indirimi aile durumu seçimine göre uygulanır. Vergi dilimi nedeniyle net ücretin kanundaki taban netin altına düştüğü uygun durumlarda ilave AGİ koruması da hesaba katılır.`]);
  else items.splice(4, 0, [`${year} asgari ücret gelir ve damga vergisi istisnası uygulanıyor mu?`, `Evet. ${year} yılında yürürlükte olan asgari ücret düzeyine kadar gelir vergisi ve damga vergisi istisnası, kümülatif vergi tarifesi dikkate alınarak aylık olarak hesaplanır.`]);
  return items;
}

function schema(year, data) {
  const url = `${SITE}${route(year)}`;
  const desc = description(year, data);
  const faqs = faq(year, data);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': `${url}#page`, url, name: pageTitle(year), description: desc, inLanguage: 'tr-TR', dateModified: HISTORICAL_PAYROLL_CHECKED_AT },
      { '@type': 'WebApplication', '@id': `${url}#calculator`, url, name: `${year} Maaş Hesaplama`, alternateName: [`Brütten Nete ${year}`, `Netten Brüte ${year}`, `${year} Brüt Net Maaş Hesaplama`], applicationCategory: 'FinanceApplication', operatingSystem: 'Web', isAccessibleForFree: true, description: desc, offers: { '@type': 'Offer', price: 0, priceCurrency: 'TRY' } },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'Hesaplama Araçları', item: `${SITE}/hesaplama-araclari/` },
        { '@type': 'ListItem', position: 3, name: `${year} Maaş Hesaplama`, item: url }
      ]},
      { '@type': 'FAQPage', mainEntity: faqs.map(([q,a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }
    ]
  };
}

const tl=kurus=>new Intl.NumberFormat('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2}).format(kurus/100)+' TL';
const inputAmount=kurus=>new Intl.NumberFormat('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2}).format(kurus/100);
const pct=ppm=>'%'+new Intl.NumberFormat('tr-TR',{maximumFractionDigits:3}).format(ppm/10000);
const link=(url,label)=>'<a href="'+url.replaceAll('&','&amp;')+'">'+label+'</a>';
const periodDate=(year,month,day)=>String(day).padStart(2,'0')+'.'+String(month+1).padStart(2,'0')+'.'+year;
const periodLabel=(year,period,next)=>periodDate(year,period.fromMonth,1)+' – '+(next?periodDate(year,next.fromMonth-1,new Date(Date.UTC(year,next.fromMonth,0)).getUTCDate()):periodDate(year,11,31));
export function historicalParameterTable(year){
 const data=getHistoricalPayrollData(year),source=getHistoricalParameterSources(year),rates=HISTORICAL_WAGE_RATES;
 const rows=[];
 for(const [i,p] of data.periods.entries()){
   const dates=periodLabel(year,p,data.periods[i+1]),pek=source.pek[i];
   rows.push(['Aylık asgari ücret (brüt / referans net)',tl(p.minimumGrossKurus)+' / '+tl(p.referenceMinimumNetKurus),dates,link(source.wage,'ÇSGB asgari ücret arşivi')]);
   rows.push(['Aylık SGK tabanı / tavanı (30 gün)',tl(p.sgkFloorKurus)+' / '+tl(p.sgkCeilingKurus),dates,link(pek.url,'SGK '+pek.number+' genelgesi (üçüncü taraf nüshası)')]);
 }
 const dates=periodLabel(year,data.periods[0],null);
 let previous=0;
 for(const bracket of data.incomeTaxBrackets){
   const upper=bracket.upToKurus;
   const label=Number.isFinite(upper)?(previous===0?tl(upper)+'’ye kadar':tl(previous)+' üzeri – '+tl(upper)):(tl(previous)+' üzeri');
   rows.push(['Ücret gelir vergisi: '+label,pct(bracket.ratePpm),dates,link(source.tax,'GİB '+year+' ücret geliri rehberi (tarife)')]);
   previous=upper;
 }
 rows.push(['Ücret damga vergisi (istisna öncesi)','Binde '+(rates.stampTaxPpm/1000).toLocaleString('tr-TR'),dates,link(source.stamp,'GİB Damga Vergisi Kanunu (1) sayılı tablo')]);
 return '<div class="historical-table-wrap" role="region" aria-label="'+year+' resmî bordro parametreleri" tabindex="0"><table class="historical-table" data-historical-parameters="'+year+'"><thead><tr><th scope="col">Parametre</th><th scope="col">Tutar / oran</th><th scope="col">Yürürlük dönemi</th><th scope="col">Kaynak</th></tr></thead><tbody>'+rows.map(([label,value,date,src])=>'<tr><th scope="row">'+label+'</th><td>'+value+'</td><td>'+date+'</td><td>'+src+'</td></tr>').join('')+'</tbody></table></div><p>Referans net asgari ücret '+(data.agiEnabled?'bekâr, çocuksuz çalışan için AGİ dahil':'asgari ücret vergi istisnası dahil')+' gösterilmiştir. SGK tavanları ilgili genelgedeki yayımlanmış aylık tutarlardır.</p>';
}
export function historicalExamples(year){
 const january=getHistoricalPeriod(year,0),july=getHistoricalPeriod(year,6);
 // Relative minimum-wage ratio, not a CPI or purchasing-power conversion.
 const middle=Math.round(january.minimumGrossKurus*5_000_000/DATA_2026.payroll.minimumGrossKurus/100)*100;
 const high=Math.max(Math.round(january.minimumGrossKurus*5/100)*100,middle+100);
 return [
  ['Asgari ücret',january.minimumGrossKurus,july.minimumGrossKurus],
  ['50.000 TL (2026 asgari ücretine oranla)',middle,middle],
  ['Yüksek ücret (Ocak asgari ücretinin 5 katı, TL’ye yuvarlanmış)',high,high]
 ].map(([label,first,second])=>{
   const rows=calculateHistoricalPayrollYear({year,grossKurusByMonth:Array.from({length:12},(_,i)=>i<6?first:second),agiOptionId:'single'});
   return {label,first,second,rows,summary:historicalPayrollSummary(rows)};
 });
}
export function historicalExampleTable(year){
 return '<div class="historical-table-wrap" role="region" aria-label="'+year+' brütten nete örnekleri" tabindex="0"><table class="historical-table" data-historical-examples="'+year+'"><thead><tr><th scope="col">Örnek</th><th scope="col">Ocak brüt</th><th scope="col">Temmuz brüt</th><th scope="col">Ocak net</th><th scope="col">Aralık net</th><th scope="col">Ortalama net</th></tr></thead><tbody>'+historicalExamples(year).map(e=>'<tr><th scope="row">'+e.label+'</th><td>'+tl(e.first)+'</td><td>'+tl(e.second)+'</td><td>'+tl(e.rows[0].netKurus)+'</td><td>'+tl(e.rows[11].netKurus)+'</td><td>'+tl(e.summary.averageNetKurus)+'</td></tr>').join('')+'</tbody></table></div><p>Varsayım: 12 tam ay, aynı işveren, sıfır başlangıç matrahı, ek ödeme yok'+(getHistoricalPayrollData(year).agiEnabled?', bekâr ve çocuksuz çalışan':'')+'. Orta örnek, 2026’da 50.000 TL brütün '+tl(DATA_2026.payroll.minimumGrossKurus)+' brüt asgari ücrete oranını '+year+' Ocak asgari ücretine uygular ve en yakın TL’ye yuvarlar. Bu bir TÜFE veya satın alma gücü eşdeğeri değildir. Asgari ücret örneğinde varsa Temmuz artışı uygulanır; diğer iki örnekte brüt sabittir. <a href="'+getHistoricalParameterSources(year).wage+'">Asgari ücret arşivi</a>.</p>';
}
export function historicalDefaultRows(year){
 return historicalExamples(year)[1].rows.map(row=>'<tr><th scope="row">'+MONTHS[row.month]+'</th><td>'+tl(row.grossKurus)+'</td><td>'+tl(row.employeeSgkKurus+row.employeeUnemploymentKurus)+'</td><td>'+tl(row.payableIncomeTaxKurus)+'</td><td>'+tl(row.payableStampTaxKurus)+'</td><td>'+row.incomeTaxRatesPpm.map(pct).join(' → ')+'</td><td><strong>'+tl(row.netKurus)+'</strong></td></tr>').join('');
}
function yearLinks(currentYear) {
 return '<p class="historical-year-links" data-other-years="v1"><strong>Diğer yıllar:</strong> '+HISTORICAL_YEARS.filter(year=>year!==currentYear).map(year=>'<a href="'+route(year)+'">'+year+'</a>').join(' · ')+' · <a href="/">2026</a> · <a href="/2027-maas-hesaplama/">2027</a></p>';
}
function net2024(){
 const target=2_500_000, result=solveHistoricalGrossForNet({year:2024,targetNetKurusByMonth:Array(12).fill(target)});
 return '<section class="historical-section"><h2>2024 netten brüte maaş hesaplama</h2><p>2024 yılında aylık '+tl(target)+' hedef net için gerekli brüt Ocakta '+tl(result.rows[0].grossKurus)+', Aralıkta '+tl(result.rows[11].grossKurus)+' olur. Hesap 12 tam ay, aynı işveren, sıfır başlangıç matrahı ve ek ödeme olmadan yapılır. Asgari ücret istisnası ve kümülatif vergi tarifesi her ay ayrı hesaplanır. Netten brüte seçeneğiyle kendi hedefinizi deneyebilirsiniz.</p></section>';
}

function sourceList(data) {
  return data.sourceUrls.map((url, index) => {
    const label = url.includes('csgb.gov.tr') ? 'ÇSGB — yıllar itibarıyla asgari ücret hesaplamaları' : url.includes('2020_ucret') ? 'GİB — 2020 Ücret Geliri Rehberi ve AGİ tablosu' : url.includes('2021_ucret') ? 'GİB — 2021 Ücret Geliri Rehberi ve AGİ tablosu' : url.includes('2025Ucret') ? 'GİB — 2025 Ücret Geliri Vergi Rehberi' : index === data.sourceUrls.length - 1 ? 'GİB — Gelir Vergisi Kanunu ve tarihsel ücret tarifeleri' : 'Gelir İdaresi Başkanlığı';
    return `<li><a href="${url}" rel="noopener noreferrer">${label}</a></li>`;
  }).join('');
}

function agiField(data) {
  if (!data.agiEnabled) return '';
  return `<div class="historical-field"><label for="agi-option">AGİ aile durumu</label><select id="agi-option" name="agi_option">${HISTORICAL_AGI_OPTIONS.map((item) => `<option value="${item.id}">${item.label}</option>`).join('')}</select><small>${data.year} yılında AGİ yürürlükteydi. Seçim aylık AGİ tutarını değiştirir.</small></div>`;
}

function benchmarkCards(year) {
  const january = getHistoricalPeriod(year, 0);
  const july = getHistoricalPeriod(year, 6);
  return `<div class="historical-benchmarks"><article class="historical-benchmark"><span>${year} resmî asgari ücret</span><strong data-official-minimum>${amount(january.minimumGrossKurus)} brüt · ${amount(january.referenceMinimumNetKurus)} net</strong></article><article class="historical-benchmark" data-official-minimum-july${july.minimumGrossKurus === january.minimumGrossKurus ? ' hidden' : ''}><span>Temmuz–Aralık</span><strong>${amount(july.minimumGrossKurus)} brüt · ${amount(july.referenceMinimumNetKurus)} net</strong></article><article class="historical-benchmark"><span>SGK aylık tavan${july.sgkCeilingKurus !== january.sgkCeilingKurus ? ' (Ocak / Temmuz)' : ''}</span><strong>${amount(january.sgkCeilingKurus)}${july.sgkCeilingKurus !== january.sgkCeilingKurus ? ` / ${amount(july.sgkCeilingKurus)}` : ''}</strong></article></div>`;
}

function historicalYearContext(year) {
  const stories = {
    2020: '2020 hesaplamasında AGİ yürürlükteydi. Bu nedenle aile durumu, kümülatif gelir vergisi dilimlerine ek olarak net maaşı etkileyebilir.',
    2021: '2021 hesaplamasında AGİ yürürlükteydi. Aile durumu seçimi ve yıl içinde biriken gelir vergisi matrahı birlikte aylık neti belirler.',
    2022: '2022’de AGİ uygulaması sona erdi ve asgari ücret istisnası başladı. Temmuzdaki asgari ücret artışı nedeniyle yılın ilk ve ikinci yarısı farklı parametrelerle hesaplanır.',
    2023: '2023’te Temmuz ayında asgari ücret ve SGK tavanı değişti. Hesaplama bu nedenle Ocak–Haziran ve Temmuz–Aralık dönemlerini ayrı ele alır.',
    2024: '2024’te asgari ücret yalnız Ocak ayında belirlendi ve Temmuz ara zammı yapılmadı. 2023’teki iki dönemli yapının aksine bütün yıl tek asgari ücret ve tek SGK tavanıyla hesaplanır. Gelir vergisi istisnası ise asgari ücretin kümülatif matrahına bağlı olduğu için yıl içinde aydan aya artar.',
    2025: '2025’te asgari ücret yine yalnız Ocak ayında belirlendi; brüt asgari ücret %30 artarken birinci gelir vergisi diliminin sınırı %43,6 yükseldi. Böylece %15 dilimi yıllık sınırı, 2024’teki yaklaşık 5,5 aylık brüt asgari ücretten 6,1 aylığa çıktı; aynı reel ücretin %15’le vergilenen bölümü büyüdü.'
  };
  return `<section class="historical-section historical-year-context" data-year-context="${year}"><h2>${year} bordrosunda yılın belirleyici farkı</h2><p>${stories[year]}</p>${historicalYearComparison(year)}</section>`;
}

const pctChange = (current, previous) => `%${((current / previous - 1) * 100).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;

// Asgari ücretin iki katı brüt alan çalışanın %15'i aşan bir dilime ilk geçtiği ay.
export function secondBracketMonth(year) {
  const gross = Array.from({ length: 12 }, (_, month) => getHistoricalPeriod(year, month).minimumGrossKurus * 2);
  const rows = calculateHistoricalPayrollYear({ year, grossKurusByMonth: gross });
  const first = getHistoricalPayrollData(year).incomeTaxBrackets[0].ratePpm;
  const index = rows.findIndex((row) => row.incomeTaxRatesPpm.some((rate) => rate > first));
  return index === -1 ? null : index;
}

export function historicalYearComparison(year) {
  const previousYear = year - 1;
  if (!HISTORICAL_YEARS.includes(previousYear)) return '';
  const now = getHistoricalPayrollData(year), before = getHistoricalPayrollData(previousYear);
  const nowJan = getHistoricalPeriod(year, 0), beforeJan = getHistoricalPeriod(previousYear, 0);
  const nowLimit = now.incomeTaxBrackets[0].upToKurus, beforeLimit = before.incomeTaxBrackets[0].upToKurus;
  const monthLabel = (index) => index === null ? 'yıl içinde geçmez' : MONTHS[index];
  const rows = [
    ['Ocak brüt asgari ücret', amount(beforeJan.minimumGrossKurus), amount(nowJan.minimumGrossKurus), pctChange(nowJan.minimumGrossKurus, beforeJan.minimumGrossKurus)],
    ['Ocak aylık SGK tavanı', amount(beforeJan.sgkCeilingKurus), amount(nowJan.sgkCeilingKurus), pctChange(nowJan.sgkCeilingKurus, beforeJan.sgkCeilingKurus)],
    ['Birinci gelir vergisi dilimi sınırı (yıllık)', amount(beforeLimit), amount(nowLimit), pctChange(nowLimit, beforeLimit)],
    ['Asgari ücretin 2 katı brütte ikinci dilime geçiş ayı', monthLabel(secondBracketMonth(previousYear)), monthLabel(secondBracketMonth(year)), '—']
  ];
  return `<div class="historical-table-wrap" data-year-comparison="${year}"><table class="historical-table"><caption>${previousYear} ile ${year} bordro parametreleri</caption><thead><tr><th scope="col">Parametre</th><th scope="col">${previousYear}</th><th scope="col">${year}</th><th scope="col">Değişim</th></tr></thead><tbody>${rows.map(([label, ...cells]) => `<tr><th scope="row">${label}</th>${cells.map((cell) => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p>Son satır, her ayın asgari ücretinin iki katı brüt alan, AGİ'de bekâr seçeneğiyle hesaplanan standart çalışan için merkezi motorun sonucudur.</p>`;
}

function historicalRelatedLinks(year) {
  return `<section class="historical-section historical-related-links" data-related-tools="${year}"><h2>İlgili maaş hesaplama ve rehberler</h2><p><a href="/">2026 güncel brütten nete ve netten brüte maaş hesaplama</a></p><p><a href="/hesaplama-araclari/#historical-payroll-calculators">2020–2025 tarihsel maaş hesaplamaları</a></p><p><a href="/hesaplama-metodolojisi/">Maaş hesaplama metodolojisi</a> · <a href="/veriler/2026/">2026 vergi ve SGK parametreleri</a></p><p><a href="/blog/netten-brute-maas-neden-aylik-degisir/">Netten brüte hesaplamada aylık brüt neden değişir?</a></p></section>`;
}

function page(year) {
  const data = getHistoricalPayrollData(year);
  const desc = description(year, data);
  const faqs = faq(year, data);
  const january = getHistoricalPeriod(year, 0);
  const example=historicalExamples(year)[1], initial=example.summary;
  const hasMidYearMinimumChange = getHistoricalPeriod(year, 6).minimumGrossKurus !== january.minimumGrossKurus;
  const taxMechanism = data.agiEnabled
    ? `${year} yılında AGİ yürürlükteydi. Aile durumuna göre AGİ hesaplanır; Gelir Vergisi Kanunu'nun o dönemdeki ilave AGİ taban koruması uygun bordrolarda ayrıca uygulanır.`
    : `${year} yılında ücretlerin asgari ücret düzeyine kadar olan kısmı için gelir ve damga vergisi istisnası uygulanır. İstisna tutarı da kümülatif vergi tarifesiyle ay ay ilerler.`;

  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${pageTitle(year)}</title><meta name="description" content="${desc}"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="${SITE}${route(year)}"><meta property="og:type" content="website"><meta property="og:title" content="${heading(year)}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${SITE}${route(year)}"><meta property="og:site_name" content="Maaşım.net"><meta name="twitter:card" content="summary"><meta name="twitter:title" content="${heading(year)}"><meta name="twitter:description" content="${desc}"><script type="application/ld+json">${JSON.stringify(schema(year, data))}</script><link rel="stylesheet" href="/assets/historical-payroll-calculator.css"></head><body class="historical-payroll-page" data-historical-year="${year}"><main><div class="historical-shell"><header class="historical-hero"><span class="historical-eyebrow">Tarihsel bordro · ${year} mevzuatı</span><h1>${heading(year)}</h1><p>${year} yılında geçerli gerçek ücret vergisi, SGK tavanı ve ${data.agiEnabled ? 'AGİ' : 'asgari ücret vergi istisnası'} kurallarıyla 12 aylık bordroyu yeniden hesaplayın. ${hasMidYearMinimumChange ? `${year} Temmuz asgari ücret değişikliği ayrı dönem olarak uygulanır.` : ''}</p><div class="historical-trust"><span>Resmî ÇSGB benchmarkları</span><span>GİB ücret vergi tarifesi</span><span>SGK tavanı ay bazında</span><span>Veri kontrolü: ${HISTORICAL_PAYROLL_CHECKED_AT}</span></div></header>${historicalYearContext(year)}
<section class="historical-grid" data-historical-payroll-calculator data-historical-year="${year}"><div class="historical-panel"><form novalidate><h2>${year} bordronu hesapla</h2><p>Aynı yıl içinde maaş değişikliği varsa ikinci yarı tutarını ayrı girebilirsiniz.</p><fieldset class="historical-modes"><label class="historical-mode"><input type="radio" name="direction" value="gross_to_net" checked><span><strong>Brütten nete</strong><small>Brüt ücret → aylık net</small></span></label><label class="historical-mode"><input type="radio" name="direction" value="net_to_gross"><span><strong>Netten brüte</strong><small>Hedef net → gerekli brüt</small></span></label></fieldset><div class="historical-row"><div class="historical-field"><label for="first-amount"><span data-amount-label>Aylık brüt ücret</span> · Ocak–Haziran</label><input id="first-amount" name="first_amount" type="text" inputmode="decimal" autocomplete="off" value="${inputAmount(example.first)}" placeholder="Örn. ${inputAmount(example.first)}"></div><div class="historical-field"><label for="second-amount">Temmuz–Aralık tutarı</label><input id="second-amount" name="second_amount" type="text" inputmode="decimal" autocomplete="off" placeholder="Boş bırakırsanız ilk tutar kullanılır"><small data-second-helper>Temmuz–Aralık için maaş değiştiyse girin.</small></div></div>${agiField(data)}<button class="historical-submit" type="submit">${year} maaşını hesapla</button><div class="historical-note"><strong>Kapsam:</strong> Standart 4/a ücret bordrosu, tam ay çalışma ve yalnız ücret geliri varsayılır. BES/özel sigorta, engellilik indirimi, özel teşvik veya ek bordro kalemleri dahil değildir. Asgari ücret altındaki tam zamanlı brütler için uyarı gösterilir.</div><div class="historical-error" data-historical-error hidden></div></form></div><aside class="historical-results" data-historical-results><h2>${year} sonuç özeti</h2><p>Aylar kümülatif gelir vergisi matrahıyla birbirine bağlı hesaplanır.</p><div class="historical-primary"><span data-primary-label>Aylık ortalama net</span><strong data-primary-value>${tl(initial.averageNetKurus)}</strong></div><div class="historical-metrics"><article class="historical-metric"><span>Yıllık brüt</span><strong data-result="annual-gross">${tl(initial.annualGrossKurus)}</strong></article><article class="historical-metric"><span>Yıllık net</span><strong data-result="annual-net">${tl(initial.annualNetKurus)}</strong></article><article class="historical-metric"><span>Gelir + damga vergisi</span><strong data-result="annual-tax">${tl(initial.annualTaxKurus)}</strong></article><article class="historical-metric"><span>Çalışan SGK + işsizlik</span><strong data-result="annual-premium">${tl(initial.annualEmployeePremiumKurus)}</strong></article></div><p class="historical-warning" data-result="minimum-warning">${year} tam zamanlı asgari ücret tabanı açısından ay bazında uyarı yok.</p><button type="button" class="historical-copy" data-copy-historical>Sonucu kopyala</button></aside></section>
<section class="historical-section"><h2>${year} resmî bordro benchmarkları</h2><p>Motorun temel referansları Çalışma ve Sosyal Güvenlik Bakanlığının yayımladığı dönemsel net/brüt asgari ücret rakamlarıyla kilitlenmiştir.</p>${benchmarkCards(year)}</section>
<section class="historical-section"><h2>${year} resmî bordro parametreleri</h2>${historicalParameterTable(year)}</section>
<section class="historical-section"><h2>${year} brütten nete örnekleri</h2>${historicalExampleTable(year)}</section>
<section class="historical-section"><h2>12 aylık bordro detayı</h2><p data-historical-example-note>Başlangıçta örnek brüt ücret ile hesaplanan 12 aylık bordro gösterilir. Kendi ücretinizi girip hesaplayabilirsiniz.</p><div class="historical-table-wrap"><table class="historical-table"><thead><tr><th>Ay</th><th>Brüt</th><th>SGK + işsizlik</th><th>Gelir vergisi</th><th>Damga vergisi</th><th>Vergi dilimi</th><th>Net</th></tr></thead><tbody data-historical-table>${historicalDefaultRows(year)}</tbody></table></div></section>
<section class="historical-section"><h2>${year} hesaplama mantığı</h2><p>Çalışan SGK primi ${pct(HISTORICAL_WAGE_RATES.employeeSgkPpm)} ve işsizlik sigortası çalışan payı ${pct(HISTORICAL_WAGE_RATES.employeeUnemploymentPpm)} olarak prime esas kazanç üzerinden hesaplanır; prime esas kazanç ilgili dönemin SGK tavanını aşamaz. Gelir vergisi matrahı brüt ücretten bu çalışan primleri düşüldükten sonra bulunur ve yıl içinde kümülatif ilerler. ${taxMechanism}</p><p>Damga vergisi oranı binde ${(HISTORICAL_WAGE_RATES.stampTaxPpm/1000).toLocaleString('tr-TR')}'dur. Netten brüte modunda her ay hedef net için gerekli brüt tutar çözülürken önceki ayların kümülatif vergi matrahı korunur; bu nedenle aynı hedef net için yılın ilerleyen aylarında gerekli brüt değişebilir.</p></section>
${year===2024?net2024():''}
${historicalRelatedLinks(year)}
<section class="historical-section"><h2>Resmî kaynaklar ve güncellik</h2><p>Bu tarihsel parametre seti ${HISTORICAL_PAYROLL_CHECKED_AT} tarihinde yeniden kontrol edildi. Sayfa bugünkü 2026 parametrelerini geçmiş yıllara uygulamaz; her yıl kendi tarihsel veri setini kullanır.</p><ul class="historical-sources">${sourceList(data)}</ul></section>
<section class="historical-section"><h2>Sık sorulan sorular</h2>${faqs.map(([q,a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</section>
${yearLinks(year)}</div></main><script type="module" src="/assets/historical-payroll-calculator.js"></script></body></html>`;
}

export async function addHistoricalPayrollCalculators(dist) {
  for (const year of HISTORICAL_YEARS) {
    const dir = join(dist, `${year}-maas-hesaplama`);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, 'index.html'), page(year), 'utf8');
  }
  console.log(`Tarihsel maaş hesaplayıcıları üretildi: ${HISTORICAL_YEARS.join(', ')}`);
  return Object.freeze({ generated: HISTORICAL_YEARS.length, years: HISTORICAL_YEARS });
}
