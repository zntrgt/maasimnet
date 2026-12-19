// Aralık 2026 derin rehberleri: bordro, asgari ücret etkisi, kıdem hak kazanma ve rapor parası.
// Tablolardaki bütün tutarlar build sırasında sitenin kendi hesap motorlarından üretilir;
// metne elle sayı yazılmaz. 2027 değerleri resmî açıklamaya kadar senaryo olarak etiketlenir.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { calculatePayrollYear, summarizePayroll, tlToKurus } from '../src/payroll-engine.js';
import { PAYROLL_PARAMETERS_2026 as P26 } from '../src/parameters-2026.js';
import { DATA_2026 } from '../src/data-2026.js';
import { ASSUMED_SGK_CEILING_MULTIPLIER } from '../src/data-2027.js';
import { calculateSeverance } from '../src/termination-engine.js';
import { calculateTemporaryBenefit, BENEFIT_2026 } from '../src/temporary-benefit-engine.js';
import { calculatePartialMonthPay } from '../src/worktime-engines.js';

export const DEEP_GUIDE_DATE = '2026-12-19';
const DATE_TR = '19 Aralık 2026';
const base = 'https://maasim.net';
const YDO_BPS = 2783;

const nav = `<nav class="nav"><div><a class="brand" href="/"><img src="/assets/logo.svg" width="40" height="40" alt=""><b>Maaşım<span>.net</span></b></a><p><a href="/#hesaplayici">Hesapla</a><a href="/senaryolar/">Senaryolar</a><a href="/blog/">Blog</a><a href="/hesaplama-metodolojisi/">Metodoloji</a></p><a class="cta" href="/#hesaplayici">Maaşını Hesapla</a></div></nav>`;
const footer = `<footer><div><b>Maaşım.net</b><p>Brüt-net maaş hesaplama ve kaynaklı ücret rehberleri.</p></div><p><a href="/hakkimizda/">Hakkımızda</a> · <a href="/hesaplama-metodolojisi/">Metodoloji</a> · <a href="/iletisim/">İletişim</a> · <a href="/sitemap.xml">Sitemap</a></p><small>© 2026 Maaşım.net · Genel bilgilendirme amaçlıdır.</small></footer>`;

const src = {
  gibSalary: [DATA_2026.sources.incomeTax.url, 'GİB, Ücret geliri ve 2026 gelir vergisi tarifesi'],
  gibExemption: [DATA_2026.sources.minimumWageTaxExemption.url, 'GİB, 2026 Ücret Geliri Rehberi: asgari ücret istisnası'],
  stamp: [DATA_2026.sources.stampTax.url, 'GİB, 71 Seri No.lu Damga Vergisi Genel Tebliği'],
  sgkPek: [DATA_2026.sources.sgk.url, 'SGK, 2026 prime esas kazanç alt ve üst sınırları'],
  csgbMin: [DATA_2026.sources.minimumWage.url, 'ÇSGB, asgari ücretin net hesabı ve işverene maliyeti'],
  ydo: ['https://www.resmigazete.gov.tr/eskiler/2026/11/20261124-3.htm', 'Resmî Gazete, 24 Kasım 2026: 599 Sıra No.lu VUK Genel Tebliği (yeniden değerleme oranı %27,83)'],
  law1475: ['https://www.mevzuat.gov.tr/mevzuatmetin/1.5.1475.pdf', '1475 sayılı İş Kanunu, m.14 (kıdem tazminatı)'],
  law4857: ['https://www.mevzuat.gov.tr/mevzuatmetin/1.5.4857.pdf', '4857 sayılı İş Kanunu, m.24 ve m.25 (haklı nedenle fesih)'],
  law7036: ['https://www.mevzuat.gov.tr/mevzuatmetin/1.5.7036.pdf', '7036 sayılı İş Mahkemeleri Kanunu, m.15 (zamanaşımı)'],
  csgbFaq: [DATA_2026.sources.annualLeave.url, 'ÇSGB, İş Kanunu sıkça sorulan sorular (kıdem tazminatı bölümü)'],
  severanceCeiling: [DATA_2026.sources.severance.url, 'ÇSGB, Temmuz 2026 kıdem tazminatı tavanı'],
  sickness: [BENEFIT_2026.sources.sickness, 'SGK, Hastalık hâli ve geçici iş göremezlik ödeneği'],
  accident: [BENEFIT_2026.sources.accident, 'SGK, İş kazası ve meslek hastalığı'],
  art18: [BENEFIT_2026.sources.article18, '5510 sayılı Kanun m.18 (madde metni)'],
  law5510: [BENEFIT_2026.sources.law, '5510 sayılı Kanun m.17–18 (UYAP Mevzuat)'],
  edevlet: ['https://www.turkiye.gov.tr/4ab-isgoremezlik-odemesi-gorme', 'e-Devlet, 4A/4B iş göremezlik ödemesi görme'],
  method: ['/hesaplama-metodolojisi/', 'Maaşım.net hesaplama metodolojisi ve sınır testleri']
};

// --- Biçimlendirme ---------------------------------------------------------
const moneyFmt = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const tl = (kurus) => `${moneyFmt.format(kurus / 100)} TL`;
const signed = (kurus) => `${kurus >= 0 ? '+' : '−'}${tl(Math.abs(kurus))}`;
const pct = (bps) => `%${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 }).format(bps / 100)}`;
const ratePct = (ppm) => `%${ppm / 10000}`;
const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const table = (head, rows, cls = 'table') => `<div class="table-scroll"><table class="${cls}"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => i === 0 ? `<td><strong>${c}</strong></td>` : `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

// --- Senaryo parametreleri -------------------------------------------------
// Asgari ücret artışı (bps) ve gelir vergisi dilimi artışı (bps). SGK tavanı mevcut çarpanla (9 kat) türetilir.
function scenarioParameters(wageBps, taxBps) {
  const minimumGrossKurus = Math.round(P26.minimumGrossKurus * (10000 + wageBps) / 10000);
  return {
    ...P26,
    year: 2027,
    minimumGrossKurus,
    sgkCeilingKurus: Math.round(minimumGrossKurus * ASSUMED_SGK_CEILING_MULTIPLIER),
    incomeTaxBrackets: P26.incomeTaxBrackets.map((b) => Number.isFinite(b.upToKurus)
      ? { ...b, upToKurus: Math.round(b.upToKurus * (10000 + taxBps) / 10000) }
      : b)
  };
}
const year = (grossTl, parameters) => calculatePayrollYear({ baseGrossKurusByMonth: Array(12).fill(tlToKurus(grossTl)), parameters });

// --- 1. Ocak 2027 bordrosu -------------------------------------------------
function januaryData() {
  const middle = scenarioParameters(3000, YDO_BPS);
  const sample = 100000;
  const dec = year(sample, P26)[11];
  const jan = year(sample, P26)[0];
  const janMid = year(sample, middle)[0];
  const lines = [
    ['Brüt ücret', 'grossKurus'],
    ['SGK işçi payı (%14)', 'employeeSgkKurus'],
    ['İşsizlik sigortası işçi payı (%1)', 'employeeUnemploymentKurus'],
    ['Bu ayın gelir vergisi matrahı', 'incomeTaxBaseKurus'],
    ['Yıl başından beri kümülatif matrah', 'cumulativeTaxBaseKurus'],
    ['Hesaplanan gelir vergisi', 'calculatedIncomeTaxKurus'],
    ['Asgari ücret gelir vergisi istisnası', 'minimumWageIncomeTaxExemptionKurus'],
    ['Ödenecek gelir vergisi', 'payableIncomeTaxKurus'],
    ['Ödenecek damga vergisi', 'payableStampTaxKurus'],
    ['Net ücret', 'netKurus']
  ].map(([label, key]) => [label, tl(dec[key]), tl(jan[key]), tl(janMid[key])]);
  const levels = [50000, 75000, 100000, 150000, 250000].map((g) => {
    const d = year(g, P26)[11].netKurus;
    const j = year(g, P26)[0].netKurus;
    const m = year(g, middle)[0].netKurus;
    return { g, d, j, m };
  });
  return { sample, dec, jan, janMid, lines, levels, middle };
}

// --- 2. Asgari ücret zammının brüt maaşlara etkisi -------------------------
function minimumWageData() {
  const wages = [0, 2000, 3000, 4000];
  const params = wages.map((w) => scenarioParameters(w, YDO_BPS));
  const levels = [50000, 75000, 100000, 150000, 250000, 350000].map((g) => ({
    g,
    cells: params.map((p) => {
      const rows = year(g, p);
      return { jan: rows[0].netKurus, annual: summarizePayroll(rows).annualNetKurus };
    })
  }));
  const minimums = params.map((p, i) => ({
    wageBps: wages[i],
    gross: p.minimumGrossKurus,
    ceiling: p.sgkCeilingKurus,
    net: year(p.minimumGrossKurus / 100, p)[0].netKurus,
    janExemption: year(100000, p)[0].minimumWageIncomeTaxExemptionKurus + year(100000, p)[0].minimumWageStampTaxExemptionKurus
  }));
  return { wages, levels, minimums };
}

// --- 3. Kıdem tazminatı ----------------------------------------------------
function severanceData() {
  const endIso = '2026-12-31';
  const startFor = (years) => new Date(Date.UTC(2026, 11, 31) - years * 365 * 86400000).toISOString().slice(0, 10);
  const tenures = [1, 3, 5, 10, 15];
  const salaries = [40000, 60000, 100000];
  const rows = salaries.map((s) => ({
    s,
    cells: tenures.map((y) => calculateSeverance({ startIso: startFor(y), endIso, baseGrossKurus: tlToKurus(s) }))
  }));
  const short = calculateSeverance({ startIso: '2026-02-01', endIso, baseGrossKurus: tlToKurus(60000) });
  return { tenures, rows, ceiling: DATA_2026.publishedData.severanceCeiling.secondHalfKurus, firstHalf: DATA_2026.publishedData.severanceCeiling.firstHalfKurus, short };
}

// --- 4. Rapor parası -------------------------------------------------------
function sickLeaveData() {
  const salaries = [P26.minimumGrossKurus / 100, 50000, 80000];
  const reportDays = [5, 10];
  const rows = salaries.map((s) => {
    const monthly = tlToKurus(s);
    const pek = Math.min(monthly, P26.sgkCeilingKurus) * 12;
    const normal = calculatePartialMonthPay({ normalMonthlyGrossKurus: monthly, paidDays: 30, monthIndex: 2 }).netKurus;
    const cells = reportDays.map((d) => {
      const pay = calculatePartialMonthPay({ normalMonthlyGrossKurus: monthly, paidDays: 30 - d, monthIndex: 2 }).netKurus;
      const benefit = calculateTemporaryBenefit({ kind: 'sickness', priorDays: 360, priorPekKurus: pek, reportDays: d, treatment: 'outpatient', activeInsurance: true, authorizedReport: true, noWork: true, ordinaryWagesOnly: true });
      return { d, pay, benefit: benefit.totalKurus, payable: benefit.payableDays, daily: benefit.dailyPaymentKurus, total: pay + benefit.totalKurus, gap: normal - pay - benefit.totalKurus };
    });
    return { s, normal, cells };
  });
  const accident = calculateTemporaryBenefit({ kind: 'accident', priorDays: 360, priorPekKurus: tlToKurus(50000) * 12, reportDays: 10, treatment: 'outpatient', activeInsurance: true, authorizedReport: true, noWork: true, ordinaryWagesOnly: true });
  const inpatient = calculateTemporaryBenefit({ kind: 'sickness', priorDays: 360, priorPekKurus: tlToKurus(50000) * 12, reportDays: 10, treatment: 'inpatient', activeInsurance: true, authorizedReport: true, noWork: true, ordinaryWagesOnly: true });
  return { rows, reportDays, accident, inpatient };
}

// --- Grafikler (build sırasında üretilen açıklamalı SVG) ------------------
function barChart({ title, desc, subtitle, bars, unit = 'TL', note }) {
  const max = Math.max(...bars.map((b) => b.value));
  const left = 360, width = 560, top = 175, gap = 18;
  const h = Math.min(64, Math.floor((420 - gap * (bars.length - 1)) / bars.length));
  const rows = bars.map((b, i) => {
    const y = top + i * (h + gap);
    const w = Math.max(6, Math.round(width * b.value / max));
    return `<text x="${left - 20}" y="${y + h / 2 + 7}" text-anchor="end" font-family="Arial" font-size="21" fill="#334155">${esc(b.label)}</text><rect x="${left}" y="${y}" width="${w}" height="${h}" rx="10" fill="${b.color || '#0d9488'}"/><text x="${left + w + 14}" y="${y + h / 2 + 7}" font-family="Arial" font-size="20" font-weight="700" fill="#0f172a">${esc(b.text || `${moneyFmt.format(b.value / 100)} ${unit}`)}</text>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675" role="img"><title>${esc(title)}</title><desc>${esc(desc)}</desc><rect width="1200" height="675" fill="#f8fafc"/><rect x="40" y="40" width="1120" height="595" rx="28" fill="#ffffff" stroke="#cbd5e1"/><text x="80" y="105" font-family="Arial" font-size="34" font-weight="800" fill="#0f172a">${esc(title)}</text><text x="80" y="145" font-family="Arial" font-size="20" fill="#475569">${esc(subtitle)}</text>${rows}<text x="80" y="610" font-family="Arial" font-size="16" fill="#64748b">${esc(note)}</text></svg>`;
}

const methodBlock = (text) => `<p class="original-data-method"><strong>Yöntem:</strong> ${text} Hesaplar Maaşım.net’in kuruş hassasiyetli merkezi bordro motoruyla yapıldı; ayrıntılar <a href="/hesaplama-metodolojisi/">hesaplama metodolojisi</a> sayfasında.</p>`;

// --- Yazılar ---------------------------------------------------------------
function buildPosts() {
  const J = januaryData();
  const M = minimumWageData();
  const S = severanceData();
  const R = sickLeaveData();
  const midMin = J.middle.minimumGrossKurus;
  const j100 = J.levels.find((l) => l.g === 100000);
  const m350 = M.levels.find((l) => l.g === 350000);
  const m100 = M.levels.find((l) => l.g === 100000);
  const per10 = Math.round((M.minimums[3].janExemption - M.minimums[1].janExemption) / 2);
  const r50 = R.rows.find((r) => r.s === 50000);

  return [
    {
      slug: 'ocak-2027-bordrosu-neler-degisecek',
      tag: 'Bordro · Ocak 2027',
      title: 'Ocak 2027 Bordrosunda Ne Değişecek? Satır Satır Rehber',
      h1: 'Ocak 2027 bordrosunda ne değişecek? Satır satır kontrol rehberi',
      description: 'Aynı brüt maaşla Ocak 2027 neti neden Aralık’tan yüksek çıkar? Kümülatif matrah, asgari ücret istisnası ve SGK satırlarını tabloyla kontrol edin.',
      answer: `Ocak bordrosunda yıl başından beri biriken vergi matrahı sıfırlanır ve herkes yeniden %15 diliminden başlar. Bu yüzden brüt maaşınız hiç değişmese bile Ocak neti Aralık’tan yüksek çıkar. 100.000 TL brütte Aralık 2026 neti ${tl(J.dec.netKurus)}; aynı brüt, aynı parametrelerle Ocak’ta ${tl(J.jan.netKurus)} olur. Asgari ücret, SGK tavanı ve vergi dilimleri değişince bu tutar bir kez daha oynar. ${DATE_TR} itibarıyla bu üç parametreden hiçbiri resmîleşmedi; açıklanan tek veri %27,83’lük yeniden değerleme oranı.`,
      facts: [['Aralık 2026 neti', tl(J.dec.netKurus), '100.000 TL brüt'], ['Ocak neti (parametre aynı)', tl(J.jan.netKurus), 'Yalnız matrah sıfırlanır'], ['Ocak 2027 neti (senaryo)', tl(J.janMid.netKurus), 'Asgari +%30, dilimler +%27,83']],
      chart: barChart({
        title: 'Aynı brüt, farklı net: Aralık’tan Ocak’a',
        subtitle: '100.000 TL sabit aylık brüt, tek çalışan, standart 4/a bordro',
        desc: `100.000 TL brüt maaşın Aralık 2026 neti ${tl(J.dec.netKurus)}, parametreler değişmezse Ocak neti ${tl(J.jan.netKurus)}, orta senaryoda Ocak 2027 neti ${tl(J.janMid.netKurus)}.`,
        bars: [
          { label: 'Aralık 2026', value: J.dec.netKurus, color: '#94a3b8' },
          { label: 'Ocak, parametre aynı', value: J.jan.netKurus, color: '#14b8a6' },
          { label: 'Ocak 2027, senaryo', value: J.janMid.netKurus, color: '#0f766e' }
        ],
        note: 'Senaryo: asgari ücret +%30, vergi dilimleri +%27,83, SGK tavanı asgari ücretin 9 katı. Resmî değer değildir.'
      }),
      chartAlt: 'Aralık 2026 ile Ocak 2027 arasında 100.000 TL brüt maaşın net karşılığını karşılaştıran grafik',
      body: `
<h2 id="neden">Brüt aynı kalırken Ocak neti neden yükselir?</h2>
<p>Ücretin gelir vergisi her ay tek başına hesaplanmaz. Bordro programı Ocak’tan itibaren her ayın vergi matrahını bir önceki ayın üzerine ekler ve vergiyi bu birikmiş tutarın düştüğü dilimden keser. 100.000 TL brüt alan biri Aralık 2026’ya geldiğinde kümülatif matrahı ${tl(J.dec.cumulativeTaxBaseKurus)} olur; bu tutar %27 dilimine düşer. Ocak’ta sayaç sıfırlanır, matrah ${tl(J.jan.cumulativeTaxBaseKurus)} olur ve vergi yeniden %15’ten hesaplanır.</p>
<p>Fark büyük: aynı brütle Ocak neti Aralık netinden ${tl(J.jan.netKurus - J.dec.netKurus)} fazla. Bu bir zam değildir, yıl içinde artan vergi yükünün başa dönmesidir. Bütçenizi Ocak netine göre kurarsanız yaz aylarında aynı açıkla tekrar karşılaşırsınız. Konuyu ay ay görmek için <a href="/blog/netten-brute-maas-neden-aylik-degisir/">net maaşın neden her ay değiştiğini anlatan rehbere</a> bakabilirsiniz.</p>

<h2 id="satir-satir">Ocak bordrosu satır satır: Aralık 2026 ile karşılaştırma</h2>
<section class="maasim-original-data" aria-labelledby="ocak-bordro-tablo">
<h3 id="ocak-bordro-tablo">100.000 TL brüt maaşta Aralık 2026 ve Ocak 2027 bordrosu</h3>
<p>İlk sütun bu ayki bordronuzdur. İkinci sütun 2027 parametreleri hiç değişmeseydi Ocak’ta ne göreceğinizi, üçüncü sütun ise bir senaryoyu gösterir: asgari ücret %30 artar, vergi dilimleri yeniden değerleme oranı kadar (%27,83) yükselir, SGK tavanı bugünkü gibi asgari ücretin 9 katı olur. Üçüncü sütun tahmin değil, varsayımdır.</p>
${table(['Bordro satırı', 'Aralık 2026', 'Ocak 2027 (parametre aynı)', 'Ocak 2027 (senaryo)'], J.lines, 'table decision-table')}
${methodBlock('Tek işverende, tam ay çalışan, engellilik indirimi ve ek ödeme bulunmayan 4/a çalışan varsayıldı. Senaryo sütununda brüt asgari ücret ' + tl(midMin) + ' kabul edildi.')}
</section>
<p>Tabloda üç şeye bakın. SGK ve işsizlik kesintisi değişmiyor, çünkü brüt aynı ve tavanın altında. Hesaplanan vergi Aralık’ta ${tl(J.dec.calculatedIncomeTaxKurus)} iken Ocak’ta ${tl(J.jan.calculatedIncomeTaxKurus)}’ye iniyor; asıl farkı yaratan satır bu. Senaryo sütununda ise hesaplanan vergi aynı kalırken asgari ücret istisnası büyüyor ve ödenecek damga vergisi azalıyor. Net ücreti ikinci kez yukarı iten şey bu istisnalardır.</p>

<h2 id="maas-duzeyleri">Farklı brüt maaşlarda Aralık–Ocak farkı</h2>
${table(['Aylık brüt', 'Aralık 2026 neti', 'Ocak neti (parametre aynı)', 'Ocak 2027 neti (senaryo)', 'Aralık’a göre fark (senaryo)'], J.levels.map((l) => [tl(l.g * 100), tl(l.d), tl(l.j), tl(l.m), signed(l.m - l.d)]))}
<p>Fark yüksek maaşlarda büyüyor, çünkü yıl sonunda %27 ya da %35 dilimine ulaşan biri Ocak’ta en büyük oran düşüşünü yaşıyor. Brüt asgari ücret alan çalışan için ise iki ay arasında fark yoktur: istisna, asgari ücretin gelir ve damga vergisinin tamamını sıfırlar ve 2026’nın her ayında net ${tl(P26.referenceMinimumNetKurus)} olur.</p>

<h2 id="parametreler">2027 parametrelerinde hangisi belli, hangisi bekleniyor?</h2>
${table(['Parametre', 'Durum (' + DATE_TR + ')', 'Ocak bordrosuna etkisi'], [
  ['Yeniden değerleme oranı', `Açıklandı: %27,83 (<a href="${src.ydo[0]}" rel="noopener noreferrer">Resmî Gazete, 24.11.2026</a>)`, 'Vergi dilimlerinin ve birçok maktu tutarın güncellenmesinde esas alınır'],
  ['Brüt asgari ücret', 'Bekleniyor; Asgari Ücret Tespit Komisyonu görüşmeleri sürüyor', 'Gelir ve damga vergisi istisnasını, SGK tabanını ve tavanını belirler'],
  ['SGK prime esas kazanç tavanı', 'Bekleniyor; asgari ücrete bağlı', 'Tavanın üzerindeki maaşlarda SGK kesintisini artırır'],
  ['Ücret gelir vergisi dilimleri', 'Bekleniyor; GİB tebliğiyle yayımlanır', 'Yıl içinde üst dilime geçiş ayını belirler, Ocak’ı çoğu maaşta etkilemez'],
  ['SGK ve işsizlik prim oranları', 'Bekleniyor; değişiklik ilan edilmedi', 'Oran değişirse her maaşta kesinti satırı değişir']
])}
<p>Vergi dilimleri yeniden değerleme oranıyla bire bir artmak zorunda değil. 2026 tarifesinde oran %25,49 iken dilim sınırları %20,25 ile %25 arasında yükseldi. Ayrıntıları <a href="/blog/2027-maas-zammi-beklentileri/">2027 asgari ücret ve maaş zammı beklentileri</a> yazısında tablo hâlinde topladık; resmî kayıtların güncel durumu ise <a href="/veriler/2027/">2027 veri sayfasında</a> tutuluyor.</p>

<h2 id="kontrol">Ocak bordronuzu aldığınızda neyi kontrol etmelisiniz?</h2>
<ol class="action-checklist">
<li><strong>Kümülatif matrah satırı:</strong> Ocak bordrosunda yalnız Ocak ayının matrahı yazmalı. Aralık’tan devreden bir tutar görüyorsanız bordro yılı doğru kapatılmamış olabilir.</li>
<li><strong>Asgari ücret istisnası:</strong> Gelir vergisi ve damga vergisi istisnası 2027 asgari ücretine göre hesaplanmalı. Yeni asgari ücret ilan edildiği hâlde istisna 2026 tutarında kaldıysa insan kaynaklarına sorun.</li>
<li><strong>SGK matrahı:</strong> Brütünüz yeni tavanın altındaysa SGK kesintisi brütün %14’ü olmalı. Tavanın üzerindeyseniz kesinti yeni tavan üzerinden hesaplanır ve artabilir.</li>
<li><strong>Zam ayrımı:</strong> Ocak’ta zam aldıysanız net farkın ne kadarının zamdan, ne kadarının matrahın sıfırlanmasından geldiğini ayırın. Aksi hâlde yaz aylarında “maaşım düştü” sanabilirsiniz.</li>
<li><strong>Yıl içi iş değişikliği:</strong> 2026’da işveren değiştirdiyseniz yeni işverenin önceki matrahı devralıp almadığını kontrol edin. Bu Ocak’ı değil, 2026’nın son aylarını etkiler.</li>
</ol>
<div class="cta-box"><h3>Ocak netinizi kendi brütünüzle görün</h3><p>2026 için 12 aylık tabloyu, 2027 için senaryo hesabını açın.</p><a class="button" href="/#hesaplayici">2026 maaş hesaplama</a> <a class="button" href="/2027-maas-hesaplama/">2027 tahmini hesaplama</a></div>

<h2 id="guncelleme">Bu yazı ne zaman güncellenecek?</h2>
<p>Asgari ücret, SGK tavanı ve 2027 vergi tarifesi resmî olarak yayımlandığında senaryo sütununu resmî değerlerle değiştireceğiz ve sütun başlığındaki “senaryo” etiketini kaldıracağız. O güne kadar üçüncü sütunu kesin rakam olarak kullanmayın.</p>`,
      faq: [
        ['Ocak maaşı neden Aralık’tan yüksek yatar?', 'Kümülatif gelir vergisi matrahı her yıl Ocak’ta sıfırlanır ve vergi yeniden %15 diliminden hesaplanır. Brüt aynı kalsa bile net bu yüzden artar.'],
        ['2027 Ocak bordrosunda asgari ücret istisnası nasıl uygulanır?', 'İstisna, 2027 için ilan edilecek brüt asgari ücretin gelir vergisi ve damga vergisi tutarı kadardır. Asgari ücret yükselirse asgari ücretin üzerindeki maaşlarda da istisna büyür.'],
        ['2027 vergi dilimleri açıklandı mı?', `${DATE_TR} itibarıyla 2027 ücret gelir vergisi tarifesi yayımlanmadı. Açıklanan veri %27,83 yeniden değerleme oranıdır.`],
        ['Ocak’ta SGK kesintim neden arttı?', 'Brütünüz 2026 SGK tavanının üzerindeyse ve 2027 tavanı yükselirse SGK ve işsizlik kesintisi daha yüksek bir matrah üzerinden hesaplanır.'],
        ['Ocak netini bütçe için esas almak doğru mu?', 'Hayır. Yıl içinde matrah birikip üst dilime geçildikçe net düşer. Bütçeyi yılın en düşük net ayına göre kurmak daha güvenlidir.']
      ],
      sources: [src.ydo, src.gibSalary, src.gibExemption, src.stamp, src.sgkPek, src.csgbMin, src.method]
    },
    {
      slug: 'asgari-ucret-zammi-brut-maaslara-etkisi',
      tag: 'Asgari ücret · Bordro etkisi',
      title: 'Asgari Ücret Zammı Brüt Maaşlara Nasıl Yansır?',
      h1: 'Asgari ücret zammı brüt maaşlara nasıl yansır?',
      description: 'Brütünüz değişmese de asgari ücret zammı netinizi artırır mı? İstisna ve SGK tavanı etkisini 50.000–350.000 TL brüt maaşlar için tabloyla görün.',
      answer: `Asgari ücret artınca, asgari ücretin üzerinde maaş alan herkesin brütü aynı kalsa bile neti biraz yükselir. Bunun nedeni gelir vergisi ve damga vergisi istisnasının asgari ücrete bağlı olmasıdır. Bizim hesabımızda asgari ücretteki her 10 puanlık artış, Ocak netine maaş düzeyinden bağımsız olarak yaklaşık ${tl(per10)} ekliyor. SGK tavanının üzerinde maaş alanlarda tablo tersine dönebilir: tavan da asgari ücretle birlikte yükseldiği için SGK kesintisi artar ve net düşebilir. 2027 asgari ücreti ${DATE_TR} itibarıyla açıklanmadığı için tablodaki oranlar senaryodur.`,
      facts: [['10 puanlık artışın etkisi', `≈ ${tl(per10)}`, 'Ocak neti, tavan altı maaş'], ['2026 SGK tavanı', tl(P26.sgkCeilingKurus), 'Asgari ücretin 9 katı'], ['Brüt asgari ücret 2026', tl(P26.minimumGrossKurus), '2027 değeri bekleniyor']],
      chart: barChart({
        title: 'Asgari ücret artarsa 100.000 TL brütün Ocak neti',
        subtitle: 'Brüt maaş sabit; yalnız asgari ücret senaryosu değişiyor (dilimler +%27,83)',
        desc: `100.000 TL brüt maaşın Ocak 2027 neti asgari ücret artmazsa ${tl(m100.cells[0].jan)}, %20 artarsa ${tl(m100.cells[1].jan)}, %30 artarsa ${tl(m100.cells[2].jan)}, %40 artarsa ${tl(m100.cells[3].jan)} olur.`,
        bars: M.wages.map((w, i) => ({ label: w === 0 ? 'Asgari ücret aynı' : `Asgari ücret +${pct(w)}`, value: m100.cells[i].jan, color: ['#94a3b8', '#5eead4', '#14b8a6', '#0f766e'][i] })),
        note: 'Senaryo hesabıdır. 2027 asgari ücreti, SGK tavanı ve vergi dilimleri resmî olarak açıklanmadı.'
      }),
      chartAlt: 'Asgari ücret senaryolarına göre 100.000 TL brüt maaşın Ocak 2027 net karşılığını gösteren grafik',
      body: `
<h2 id="mekanizma">Asgari ücret, asgari ücretin üzerindeki maaşı nereden etkiler?</h2>
<p>Asgari ücret yalnız en düşük maaşı belirlemez. Bordroda üç ayrı satır doğrudan ona bağlıdır:</p>
<ul>
<li><strong>Gelir vergisi istisnası.</strong> 2022’den beri asgari ücretin gelir vergisi her çalışanın vergisinden düşülüyor. Asgari ücret artınca düşülen tutar da artar.</li>
<li><strong>Damga vergisi istisnası.</strong> Brüt asgari ücretin %0,759’u kadar damga vergisi her bordrodan indirilir. 2026’da bu ${tl(Math.round(P26.minimumGrossKurus * P26.stampTaxRatePpm / 1e6))}.</li>
<li><strong>SGK alt ve üst sınırı.</strong> Prime esas kazancın tabanı brüt asgari ücrettir; 2026’da tavan bunun 9 katı, ${tl(P26.sgkCeilingKurus)}.</li>
</ul>
<p>İlk ikisi neti artırır ve bu artış maaş büyüdükçe büyümez; 50.000 TL alan da 250.000 TL alan da istisnadan aynı TL’yi kazanır. Üçüncüsü ise yalnız tavanın üzerinde maaş alanları etkiler ve onların netini düşürür.</p>

<h2 id="tablo">Senaryo tablosu: brüt sabitken Ocak 2027 neti</h2>
<section class="maasim-original-data" aria-labelledby="asgari-etki-tablo">
<h3 id="asgari-etki-tablo">Asgari ücret senaryolarına göre Ocak 2027 neti</h3>
<p>Bütün sütunlarda vergi dilimleri %27,83 artırıldı ve maaşın brütü sabit tutuldu. Değişen tek şey asgari ücret ve ona bağlı SGK tavanı. Böylece tablo yalnız asgari ücretin etkisini ayırıyor.</p>
${table(['Aylık brüt', 'Asgari ücret aynı', 'Asgari +%20', 'Asgari +%30', 'Asgari +%40'], M.levels.map((l) => [tl(l.g * 100), ...l.cells.map((c) => tl(c.jan))]), 'table decision-table')}
${methodBlock('Standart 4/a, tam ay, ek ödeme ve engellilik indirimi yok. SGK tavanı her senaryoda o senaryonun asgari ücretinin 9 katı alındı.')}
</section>
<p>Senaryoların ardındaki asgari ücret ve tavan değerleri şöyle:</p>
${table(['Senaryo', 'Brüt asgari ücret', 'Net asgari ücret (Ocak)', 'SGK tavanı'], M.minimums.map((m) => [m.wageBps === 0 ? 'Asgari ücret aynı' : `+${pct(m.wageBps)}`, tl(m.gross), tl(m.net), tl(m.ceiling)]))}

<h2 id="yillik">Yıllık toplamda fark ne kadar?</h2>
${table(['Aylık brüt', 'Yıllık net, asgari aynı', 'Yıllık net, asgari +%30', 'Fark'], M.levels.map((l) => [tl(l.g * 100), tl(l.cells[0].annual), tl(l.cells[2].annual), signed(l.cells[2].annual - l.cells[0].annual)]))}
<p>Tavanın altındaki maaşlarda yıllık fark maaş düzeyinden bağımsız olarak hemen hemen aynı: 100.000 TL brütte ${tl(m100.cells[2].annual - m100.cells[0].annual)}. Bu tutar Ocak’taki farkın on iki katından büyüktür, çünkü asgari ücretin kendi vergi matrahı da yıl içinde üst dilime geçer ve sonraki aylarda istisna büyür. 350.000 TL brütte ise asgari ücret %30 artınca yıllık net ${tl(Math.abs(m350.cells[2].annual - m350.cells[0].annual))} düşüyor, çünkü SGK kesintisi artık maaşın tamamı üzerinden hesaplanıyor.</p>

<h2 id="zam-ile-karistirma">Bu artışı zam sanmayın</h2>
<p>İstisnadan gelen artış işverenin size verdiği bir zam değildir; vergi kesintisinin azalmasıdır. İşverenin maliyeti değişmez. Zam görüşmesinde “Ocak’ta netim zaten arttı” cümlesi bu yüzden yanıltıcı olur. Gerçek zammı brüt üzerinden konuşun ve netteki değişimi iki parçaya ayırın: matrahın sıfırlanması ile istisnanın büyümesi bir tarafta, brüt artışınız diğer tarafta. Bu ayrımı <a href="/blog/ocak-2027-bordrosu-neler-degisecek/">Ocak 2027 bordrosu rehberinde</a> satır satır gösterdik.</p>
<p>Asgari ücretin kendisi ne kadar olacak sorusu bu yazının konusu değil. Açıklanan veriler ve senaryolar için <a href="/blog/2027-maas-zammi-beklentileri/">2027 asgari ücret beklentileri</a> yazısına bakabilirsiniz.</p>

<h2 id="tavan">SGK tavanının üzerinde maaş alanlar ne yapmalı?</h2>
<p>Brütünüz 2026 tavanı olan ${tl(P26.sgkCeilingKurus)}’nin üzerindeyse Ocak bordrosunda SGK satırına özellikle bakın. Tavan yükseldiğinde SGK ve işsizlik kesintisi de yükselir; buna karşılık ileride bağlanacak emekli aylığının hesabında daha yüksek prime esas kazanç dikkate alınır. Kısa vadede net düşer, uzun vadede prim kaydınız güçlenir. Kendi durumunuzu <a href="/sgk-prim-hesaplama/">SGK primi hesaplama</a> aracıyla görebilirsiniz.</p>
<div class="cta-box"><h3>Kendi brütünüzle senaryo kurun</h3><p>Asgari ücret ve vergi dilimi varsayımını değiştirip 12 aylık 2027 tahminini görün.</p><a class="button" href="/2027-maas-hesaplama/">2027 maaş hesaplama</a></div>

<h2 id="guncelleme">Resmî rakam açıklanınca ne değişecek?</h2>
<p>2027 brüt asgari ücreti ilan edildiğinde tabloya resmî rakamla bir sütun ekleyeceğiz, SGK tavanını ve vergi dilimlerini de resmî değerlerle güncelleyeceğiz. Ölçtüğümüz mekanizma aynı kalacak; değişen yalnız rakamlar olacak.</p>`,
      faq: [
        ['Asgari ücret zammı asgari ücretin üzerindeki maaşları etkiler mi?', 'Evet. Gelir vergisi ve damga vergisi istisnası asgari ücrete bağlı olduğu için brüt aynı kalsa bile net bir miktar artar. SGK tavanının üzerinde maaş alanlarda ise kesinti artabilir.'],
        ['Asgari ücret artınca işveren benim maaşımı artırmak zorunda mı?', 'Hayır. Maaşınız yeni asgari ücretin üzerinde kaldıkça işverenin yasal bir artış yükümlülüğü yoktur. Sözleşme veya toplu iş sözleşmesi farklı bir kural getirebilir.'],
        ['Asgari ücret istisnası herkese aynı tutarda mı uygulanır?', 'Standart tam ay çalışan için evet; istisna asgari ücretin vergisi kadardır ve maaşınızın büyüklüğüne göre değişmez. Yıl içinde asgari ücretin kendi matrahı üst dilime geçerse istisna tutarı da aylara göre değişir.'],
        ['Yüksek maaşta asgari ücret zammı neti neden düşürebilir?', 'SGK tavanı asgari ücretin katı olarak belirlenir. Tavan yükselince tavanın üzerindeki maaşlarda SGK ve işsizlik kesintisi daha büyük bir matrahtan hesaplanır.'],
        ['2027 asgari ücreti açıklandı mı?', `${DATE_TR} itibarıyla resmî karar yayımlanmadı. Bu yazıdaki oranlar senaryodur ve karar açıklandığında güncellenecek.`]
      ],
      sources: [src.gibExemption, src.stamp, src.sgkPek, src.csgbMin, src.ydo, src.gibSalary, src.method]
    },
    {
      slug: 'kidem-tazminati-alma-sartlari-istifa',
      tag: 'Kıdem tazminatı · Hak kazanma',
      title: 'Kıdem Tazminatı Alma Şartları: İstifa Eden Hangi Durumda Alır?',
      h1: 'Kıdem tazminatı alma şartları: İstifa eden hangi durumda alır?',
      description: 'Kıdem tazminatı hangi ayrılışta ödenir? İstifa, emeklilik şartı, evlilik, askerlik ve haklı fesih durumlarını 2026 tavanıyla hesaplanmış tablolarla görün.',
      answer: `Kıdem tazminatı için aynı işverende en az bir yıl çalışmış olmak ve iş sözleşmesinin kanunda sayılan bir yolla sona ermesi gerekir. Sebepsiz istifa eden işçi kural olarak kıdem tazminatı alamaz. İstisnalar şunlar: işçinin haklı nedenle feshi (örneğin ücretin ödenmemesi), emeklilik için yaş dışındaki şartları doldurup ayrılma, kadın çalışanın evlendikten sonraki bir yıl içinde ayrılması ve muvazzaf askerlik. 1 Temmuz–31 Aralık 2026 döneminde bir yıllık kıdem için ödenebilecek en yüksek brüt tutar ${tl(S.ceiling)}.`,
      facts: [['Asgari kıdem süresi', '1 yıl', 'Aynı işverende'], ['Tavan (Tem–Ara 2026)', tl(S.ceiling), 'Bir yıl için brüt'], ['Zamanaşımı', '5 yıl', '7036 s. Kanun m.15']],
      chart: barChart({
        title: 'Kıdem süresine göre kıdem tazminatı',
        subtitle: '60.000 TL giydirilmiş brüt, Aralık 2026 fesih, 2026 ikinci yarı tavanı',
        desc: `60.000 TL giydirilmiş brüt ücretle 1, 3, 5, 10 ve 15 yıllık kıdem için brüt kıdem tazminatı tutarları. Tavan ${tl(S.ceiling)}.`,
        bars: S.tenures.map((y, i) => ({ label: `${y} yıl kıdem`, value: S.rows[1].cells[i].grossKurus })),
        note: 'Damga vergisi öncesi brüt tutar. Ücret tavanı aşarsa hesap tavan üzerinden yapılır.'
      }),
      chartAlt: 'Kıdem süresine göre 60.000 TL giydirilmiş brüt ücretli çalışanın kıdem tazminatını gösteren grafik',
      body: `
<h2 id="sartlar">Kıdem tazminatı hangi ayrılışlarda ödenir?</h2>
<p>Kıdem tazminatını hâlâ eski 1475 sayılı İş Kanunu’nun 14. maddesi düzenliyor; 4857 sayılı Kanun bu maddeyi yürürlükte bıraktı. Madde iki şart arar: aynı işverene bağlı en az bir yıllık kıdem ve sözleşmenin aşağıdaki yollardan biriyle bitmesi.</p>
${table(['Ayrılma şekli', 'Kıdem tazminatı', 'Dikkat edilecek nokta'], [
  ['İşverenin feshi', 'Ödenir', 'İşveren 4857 m.25/II’deki ahlak ve iyi niyet kurallarına aykırılık sebebiyle feshederse ödenmez'],
  ['İşçinin haklı nedenle feshi (4857 m.24)', 'Ödenir', 'Ücretin ödenmemesi, sağlık sebepleri, iş şartlarının esaslı değişmesi gibi gerekçe yazılı bildirilmeli'],
  ['Emeklilik için yaş dışındaki şartları doldurma', 'Ödenir', 'SGK’dan alınan “kıdem tazminatı alabilir” yazısıyla birlikte istifa edilir'],
  ['Yaşlılık aylığı veya toptan ödeme için ayrılma', 'Ödenir', 'Emeklilik başvurusuyla bağlantılı ayrılış'],
  ['Kadın çalışanın evlilikten sonra 1 yıl içinde ayrılması', 'Ödenir', 'Süre resmî nikâh tarihinden itibaren işler'],
  ['Muvazzaf askerlik', 'Ödenir', 'Ayrılışın askerlik sebebiyle olduğu belgelenmeli'],
  ['İşçinin ölümü', 'Mirasçılara ödenir', 'Mirasçılık belgesi istenir'],
  ['Sebepsiz istifa', 'Ödenmez', 'İhbar süresine uyulmazsa işçi ihbar tazminatı ödemek zorunda kalabilir'],
  ['Bir yıldan kısa çalışma', 'Ödenmez', 'Ayrılma şekli ne olursa olsun bir yıl şartı aranır']
])}
<p>Bu liste kanunun saydığı hâllerdir. Bir işten ayrılışın hangi kategoriye girdiği tartışmalıysa son sözü iş mahkemesi söyler ve dava açmadan önce arabulucuya başvurmak zorunludur.</p>

<h2 id="istifa">İstifa eden kıdem tazminatı alabilir mi?</h2>
<p>Sebep göstermeden “artık çalışmak istemiyorum” diyerek istifa eden işçi kıdem tazminatı alamaz. Ancak istifa dilekçesinin başlığı belirleyici değildir; içerik önemlidir. İşçi ayrılışını 4857 sayılı Kanun’un 24. maddesindeki bir sebebe dayandırıyorsa bu, hukuken haklı nedenle fesihtir ve tazminat doğurur.</p>
<p>Uygulamada en sık görülen haklı sebepler şunlar: ücretin, fazla mesainin veya yasal hakların ödenmemesi; çalışma koşullarının işçinin rızası olmadan esaslı biçimde değiştirilmesi; işçinin sağlığını tehlikeye atan çalışma şartları; işyerinde taciz veya hakaret. Gerekçeyi fesih bildiriminde açıkça yazmak ve mümkünse noter ya da KEP gibi ispatlanabilir bir yolla iletmek, sonradan “bu bir istifaydı” itirazına karşı en güçlü kanıttır.</p>
<div class="note"><b>Sık yapılan hata:</b> İşverenin hazırladığı matbu istifa dilekçesini gerekçe yazmadan imzalamak. Haklı bir sebebiniz varsa onu kendi cümlelerinizle yazın.</div>

<h2 id="emeklilik-yazisi">Emeklilik şartı ile ayrılma: “kıdem tazminatı alabilir” yazısı</h2>
<p>Emeklilik yaşını beklemekte olan ama sigortalılık süresi ve prim günü şartını dolduran çalışan, SGK’dan alacağı yazıyla istifa edip kıdem tazminatı alabilir. Gereken süre ve gün sayısı işe ilk giriş tarihine göre değişir:</p>
${table(['İlk sigorta girişi', 'Yaş dışındaki şart'], [
  ['8 Eylül 1999 öncesi', '15 yıl sigortalılık ve 3.600 prim günü'],
  ['8 Eylül 1999 – 30 Nisan 2008', '7.000 prim günü ya da 25 yıl sigortalılık ve 4.500 prim günü'],
  ['1 Mayıs 2008 sonrası', 'Giriş yılına göre 4.600 ile 5.400 gün arasında kademeli şart ya da 7.200 prim günü']
])}
<p>Haberlerde sık geçen “10 yıl ya da 15 yıl çalışan kendi isteğiyle ayrılıp tazminat alabilecek” başlıkları bu kuralın kendisinden ya da Meclis’teki tekliflerden söz eder; yürürlükte yeni bir “süre doldu, istifa et” kuralı yoktur. Kendi durumunuz için SGK’nın düzenlediği yazı esas alınır. Bu yazıyla ayrılan çalışanın sonra başka bir işte çalışması tazminat hakkını tek başına ortadan kaldırmaz; ancak hakkın yalnız tazminat almak amacıyla kötüye kullanıldığı izlenimi veren durumlar yargıda tartışma konusu olabilir. Emeklilik takviminizi <a href="/emeklilik-hesaplama/">emeklilik hesaplama</a> aracıyla kontrol edebilirsiniz.</p>

<h2 id="tutar">Hak kazanınca ne kadar alırsınız? Kıdem süresine göre tablo</h2>
<section class="maasim-original-data" aria-labelledby="kidem-sure-tablo">
<h3 id="kidem-sure-tablo">Kıdem süresi ve ücrete göre brüt kıdem tazminatı (Aralık 2026 fesih)</h3>
<p>Kıdem tazminatı her tam yıl için 30 günlük giydirilmiş brüt ücrettir; yıldan artan süre oranlanır. Ücret tavanı aşarsa hesap tavan üzerinden yapılır. Aşağıdaki tutarlar damga vergisi öncesidir.</p>
${table(['Giydirilmiş brüt ücret', ...S.tenures.map((y) => `${y} yıl`)], S.rows.map((r) => [tl(r.s * 100) + (r.cells[0].ceilingApplied ? ' (tavan uygulanır)' : ''), ...r.cells.map((c) => tl(c.grossKurus))]), 'table decision-table')}
${methodBlock(`Fesih tarihi 31 Aralık 2026, kıdem süresi tam yıl × 365 gün, 1 Temmuz–31 Aralık 2026 tavanı ${tl(S.ceiling)}. Yemek, yol ve düzenli ikramiye gibi giydirilmiş ücrete giren kalemlerin zaten eklendiği varsayıldı.`)}
</section>
<p>Tablodaki son satıra bakın: 100.000 TL alan çalışanın tazminatı kendi ücreti üzerinden değil, ${tl(S.ceiling)} tutarındaki tavan üzerinden hesaplanıyor. Ücreti tavanı aşan herkes, ücreti ne kadar yüksek olursa olsun aynı kıdem süresi için aynı tutarı alır. Tavan yılda iki kez, Ocak ve Temmuz’da güncellenir; 2026’nın ilk yarısında ${tl(S.firstHalf)} idi. Ocak 2027 tavanı henüz ilan edilmedi, bu yüzden fesih tarihini Ocak’a kaydırmayı düşünüyorsanız yeni tavanı bekleyin. Ücretinize hangi kalemlerin ekleneceğini <a href="/blog/kidem-tazminatina-dahil-odemeler/">kıdem tazminatına dahil ödemeler rehberinde</a> ayrıntılı anlattık.</p>
<p>Bir yıl şartını doldurmayan çalışan için tutar sıfırdır: aynı ücretle 1 Şubat–31 Aralık 2026 arasında çalışan biri ayrılma şekli ne olursa olsun kıdem tazminatı alamaz.</p>
<div class="cta-box"><h3>Kendi kıdem tazminatınızı hesaplayın</h3><p>Giriş-çıkış tarihi ve giydirilmiş ücretle brüt ve net tutarı görün.</p><a class="button" href="/kidem-tazminati-hesaplama/">Kıdem tazminatı hesaplama</a></div>

<h2 id="kesinti">Kıdem tazminatından hangi kesintiler yapılır?</h2>
<p>Kıdem tazminatından SGK primi ve tavan içindeki tutar için gelir vergisi kesilmez; yalnız damga vergisi kesilir. Aynı ay maaş ödemesi de varsa asgari ücret damga vergisi istisnası iki ödeme arasında paylaştırılır. İhbar tazminatı ise ayrı bir kalemdir: gelir vergisine ve damga vergisine tabidir. İkisini birlikte görmek için <a href="/tazminat-hesaplama/">kıdem ve ihbar tazminatı hesaplama</a> aracını kullanabilirsiniz.</p>

<h2 id="zamanasimi">Ödenmezse ne yapılır?</h2>
<p>Kıdem tazminatı alacağı için zamanaşımı, 25 Ekim 2017’den sonra sona eren sözleşmelerde beş yıldır. İşveren ödemezse önce zorunlu arabuluculuğa başvurulur, anlaşma olmazsa iş mahkemesinde dava açılır. Geciken kıdem tazminatına bankaların mevduata uyguladığı en yüksek faiz işletilir.</p>`,
      faq: [
        ['İstifa eden kıdem tazminatı alır mı?', 'Sebepsiz istifada alınmaz. Ücretin ödenmemesi gibi 4857 sayılı Kanun m.24’teki haklı bir nedene dayanan fesih, emeklilik için yaş dışı şartların dolması, evlilik veya askerlik sebebiyle ayrılmada alınır.'],
        ['Kıdem tazminatı için kaç yıl çalışmak gerekir?', 'Aynı işverene bağlı en az bir yıl çalışmak gerekir. Bir yılı aşan kısım için tazminat gün esasına göre oranlanır.'],
        ['15 yıl 3600 gün şartıyla kimler kıdem tazminatı alır?', 'İlk sigorta girişi 8 Eylül 1999’dan önce olanlar. Daha sonra girenler için gün ve süre şartı farklıdır; SGK’dan alınan yazı esas alınır.'],
        ['Evlenen kadın kıdem tazminatı alabilir mi?', 'Evet. Resmî nikâh tarihinden itibaren bir yıl içinde kendi isteğiyle ayrılan kadın çalışan, en az bir yıllık kıdemi varsa kıdem tazminatı alır.'],
        ['Kıdem tazminatından vergi kesilir mi?', 'Tavan içindeki kıdem tazminatından gelir vergisi ve SGK primi kesilmez, yalnız damga vergisi kesilir.'],
        ['Kıdem tazminatı zamanaşımı kaç yıl?', '25 Ekim 2017’den sonra sona eren iş sözleşmelerinde beş yıldır.']
      ],
      sources: [src.law1475, src.law4857, src.law7036, src.csgbFaq, src.severanceCeiling, src.method]
    },
    {
      slug: 'rapor-parasi-ne-zaman-yatar-maastan-kesilir-mi',
      tag: 'Rapor parası · SGK',
      title: 'Rapor Parası Ne Zaman Yatar, Maaştan Kesilir mi? 2026 Rehberi',
      h1: 'Rapor parası ne zaman yatar, maaştan kesilir mi?',
      description: 'Rapor parası ne zaman yatar, raporlu günler maaştan kesilir mi? 5 ve 10 günlük raporda maaş ile SGK ödeneğinin toplamını 2026 tutarlarıyla görün.',
      answer: `Rapor parası için kanunda sabit bir ödeme günü yok. SGK ödemeyi, işveren raporlu günlerde çalışmadığınızı e-Ödenek sistemine bildirdikten sonra anlaşmalı bankaya aktarır. İşveren bildirim yapmazsa SGK o ayın bildirim süresi dolduktan sonra ödemeyi kendisi başlatır. İşveren raporlu günlerin ücretini ödemiyorsa o günler maaştan düşülür ve yerine SGK ödeneği gelir. Hastalık raporunda ilk iki gün ödenmez, ayakta tedavide günlük kazancın üçte ikisi ödenir. Bu yüzden 50.000 TL brüt maaşla 10 günlük raporda ay toplamı normal netin ${tl(r50.cells[1].gap)} altında kalıyor.`,
      facts: [['Hastalıkta ödeme başlangıcı', '3. gün', 'İş kazasında 1. gün'], ['Ayakta tedavi', '2/3', 'Günlük kazancın'], ['Yatarak tedavi', '1/2', 'Günlük kazancın']],
      chart: barChart({
        title: '10 günlük raporda ay toplamı',
        subtitle: '50.000 TL brüt, ayakta hastalık raporu, Mart 2026 bordrosu',
        desc: `50.000 TL brüt maaşlı çalışanın normal Mart neti ${tl(r50.normal)}. 10 günlük raporda maaş neti ${tl(r50.cells[1].pay)}, SGK ödeneği ${tl(r50.cells[1].benefit)}, toplam ${tl(r50.cells[1].total)}.`,
        bars: [
          { label: 'Normal ay neti', value: r50.normal, color: '#94a3b8' },
          { label: '20 günlük maaş neti', value: r50.cells[1].pay, color: '#14b8a6' },
          { label: 'SGK ödeneği (8 gün)', value: r50.cells[1].benefit, color: '#5eead4' },
          { label: 'Maaş + ödenek', value: r50.cells[1].total, color: '#0f766e' }
        ],
        note: 'İşverenin raporlu günlerde ücret ödemediği varsayıldı. Sözleşme veya TİS farklı olabilir.'
      }),
      chartAlt: '10 günlük raporda 50.000 TL brüt maaşlı çalışanın maaş neti, SGK ödeneği ve toplamını gösteren grafik',
      body: `
<h2 id="ne-zaman">Rapor parası ne zaman yatar?</h2>
<p>SGK’ya göre 4/a sigortalılarının geçici iş göremezlik ödeneği işlemleri e-Ödenek programıyla yürütülür. Süreç şöyle işler:</p>
<ol class="action-checklist">
<li>Hekim raporu düzenler ve rapor SGK sistemine düşer.</li>
<li>İşveren, raporlu günlerde çalışıp çalışmadığınızı e-Ödenek üzerinden bildirir. Bu bildirim ödemenin anahtarıdır.</li>
<li>SGK ödeneği hesaplar ve anlaşmalı bankaya aktarır. Ödeme kimlik numaranızla bankadan alınır.</li>
</ol>
<p>Kanunda “rapor bitiminden X gün sonra” diye sabit bir süre yok. İşveren bildirimi ne kadar erken girerse ödeme o kadar erken bankaya geçer. İşveren bildirimi hiç yapmazsa ödenek kesilmez: SGK, o ay için son bildirim tarihi geçmiş ve 30 günlük prim bildirilmemişse işlemi kendisi tamamlar. Bu ikinci yol daha uzun sürer. Ödemenin durumunu <a href="${src.edevlet[0]}" rel="noopener noreferrer">e-Devlet’teki 4A/4B iş göremezlik ödemesi görme</a> hizmetinden takip edebilirsiniz.</p>
<div class="note"><b>Gecikmenin en sık sebebi:</b> İşverenin “çalışmadığına dair bildirim”i girmemesi. Ödeme görünmüyorsa önce insan kaynaklarına bildirimin yapılıp yapılmadığını sorun.</div>

<h2 id="kesinti">Raporlu günler maaştan kesilir mi?</h2>
<p>Kanun, işverene raporlu günlerin ücretini ödeme yükümlülüğü getirmez; o günler için gelir SGK’dan gelir. Ücret ödenmeyen modelde raporlu günler bordroda “eksik gün” olarak gösterilir ve o ayın brüt ücreti çalışılan güne göre azalır. Bazı işverenler iş sözleşmesi, toplu iş sözleşmesi ya da şirket politikası gereği tam maaş öder veya ödenekle maaş arasındaki farkı kapatır. Toplu iş sözleşmesi bulunan işyerlerinde işveren ödeneği SGK adına çalışana ödeyip sonra SGK ile mahsuplaşabilir (5510 m.18).</p>
<p>Kendi bordronuzun hangi modelde olduğunu anlamak için raporlu olduğunuz ayın bordrosunda “eksik gün sayısı” ve “eksik gün nedeni” alanlarına bakın. Raporlu günler için kod genellikle istirahat olarak görünür.</p>

<h2 id="tablo">5 ve 10 günlük raporda maaş ve ödenek toplamı</h2>
<section class="maasim-original-data" aria-labelledby="rapor-toplam-tablo">
<h3 id="rapor-toplam-tablo">Raporlu ayda eline geçen toplam tutar (ayakta hastalık raporu, Mart 2026)</h3>
<p>Tablo, işverenin raporlu günlerin ücretini ödemediği modeli gösteriyor. Maaş neti eksik günle hesaplandı; SGK ödeneği ayrıca eklendi.</p>
${table(['Aylık brüt', 'Normal ay neti', ...R.reportDays.flatMap((d) => [`${d} günlük rapor: maaş neti`, `${d} gün: SGK ödeneği`, `${d} gün: fark`])], R.rows.map((r) => [tl(r.s * 100), tl(r.normal), ...r.cells.flatMap((c) => [tl(c.pay), tl(c.benefit), signed(-c.gap)])]), 'table decision-table')}
${methodBlock('Önceki 12 ayda 360 prim günü ve bugünkü brütle aynı prime esas kazanç bildirildiği varsayıldı. Hastalıkta ilk 2 gün ödenmez; ayakta tedavide günlük kazancın 2/3’ü ödenir. Maaş Mart ayı (yılın 3. ayı) bordrosu olarak hesaplandı; asgari ücret istisnası sitenin eksik gün motorundaki gibi uygulandı.')}
</section>
<p>Farkın iki kaynağı var. İlki bekleme süresi: 10 günlük hastalık raporunda SGK yalnız ${r50.cells[1].payable} gün öder. İkincisi oran: ayakta tedavide günlük kazancın üçte biri kayıptır. 50.000 TL brütte SGK günlük ${tl(r50.cells[1].daily)} öderken aynı günün brüt ücreti ${tl(Math.round(5000000 / 30))}’dir. Öte yandan ödenekten vergi ve SGK primi kesilmez. Bu yüzden net kayıp, brüt hesapta görünen kayıptan küçüktür.</p>

<h2 id="turler">İş kazası ve yatarak tedavide durum ne?</h2>
${table(['Rapor türü', 'Ödeme başlangıcı', 'Oran', '50.000 TL brütte 10 günlük ödenek'], [
  ['Hastalık, ayakta', '3. gün', 'Günlük kazancın 2/3’ü', tl(r50.cells[1].benefit)],
  ['Hastalık, yatarak', '3. gün', 'Günlük kazancın 1/2’si', tl(R.inpatient.totalKurus)],
  ['İş kazası, ayakta', '1. gün', 'Günlük kazancın 2/3’ü', tl(R.accident.totalKurus)]
])}
<p>Hastalık ödeneği için raporun başladığı tarihten önceki bir yıl içinde en az 90 gün kısa vadeli sigorta primi bildirilmiş olmalıdır. İş kazası ve meslek hastalığında bu şart aranmaz. Doğum (analık) raporu ayrı kurallara tabidir ve bu tabloya dahil değildir.</p>

<h2 id="eksik">Rapor parası neden eksik yattı?</h2>
<ul>
<li><strong>İlk iki gün:</strong> Hastalık raporunda SGK ilk iki günü ödemez.</li>
<li><strong>Günlük kazanç hesabı:</strong> Ödenek bugünkü maaşınıza göre değil, önceki 12 ayda bildirilen prime esas kazanca göre hesaplanır. Yakın zamanda zam aldıysanız ödenek eski maaşa daha yakın çıkar.</li>
<li><strong>180 gün sınırı:</strong> Önceki 12 ayda 180 günden az prim varsa günlük kazanç, günlük asgari kazancın iki katıyla sınırlanır.</li>
<li><strong>Kısmi ödeme:</strong> Rapor iki aya bölünmüşse ödeme de bildirimlere göre parça parça gelebilir.</li>
</ul>
<div class="cta-box"><h3>Rapor paranızı hesaplayın</h3><p>Prim günü, kazanç ve rapor süresiyle tahmini SGK ödeneğini görün.</p><a class="button" href="/is-goremezlik-odenegi-hesaplama/">Rapor parası hesaplama</a> <a class="button" href="/eksik-gun-maas-hesaplama/">Eksik gün maaş hesaplama</a></div>`,
      faq: [
        ['Rapor parası kaç günde yatar?', 'Sabit bir yasal süre yoktur. İşveren e-Ödenek’e çalışmadığınıza dair bildirimi girdikten sonra SGK ödemeyi bankaya aktarır. Bildirim yapılmazsa SGK, ayın bildirim süresi dolduktan sonra işlemi kendisi tamamlar.'],
        ['Raporlu günler maaştan kesilir mi?', 'Kanun işverene raporlu günlerin ücretini ödeme yükümlülüğü getirmez; bu durumda günler eksik gün olarak gösterilir ve yerine SGK ödeneği gelir. İş sözleşmesi veya toplu iş sözleşmesi tam ücret ödenmesini öngörebilir.'],
        ['Rapor parası hangi bankaya yatar?', 'SGK ödemeleri anlaşmalı bankalar aracılığıyla yapılır ve kimlik numarasıyla alınır. Ödemenin durumunu e-Devlet’teki iş göremezlik ödemesi görme hizmetinden kontrol edebilirsiniz.'],
        ['2 günlük rapor parası ödenir mi?', 'Hastalık raporunda SGK ilk iki günü ödemediği için 2 günlük hastalık raporunda SGK ödeneği yoktur. İş kazasında ilk günden itibaren ödenir.'],
        ['Rapor parasından vergi kesilir mi?', 'Geçici iş göremezlik ödeneğinden gelir vergisi, damga vergisi ve SGK primi kesilmez.']
      ],
      sources: [src.sickness, src.accident, src.law5510, src.art18, src.edevlet, src.sgkPek, src.method]
    }
  ];
}

export const deepGuideSlugs = Object.freeze([
  'ocak-2027-bordrosu-neler-degisecek',
  'asgari-ucret-zammi-brut-maaslara-etkisi',
  'kidem-tazminati-alma-sartlari-istifa',
  'rapor-parasi-ne-zaman-yatar-maastan-kesilir-mi'
]);
// Kapak görseli: aşağıdaki SVG'nin 1200×675 WebP karşılığı (assets-source/direct).
// Hesap motoru veya senaryo değişirse `node scripts/export-deep-guide-charts.js` ile SVG'leri
// yeniden üretip WebP'ye çevirin; tests/deep-guide-blogs.test.js eski grafiği yakalar.
export const deepGuideChartAsset = (slug) => `blog-${slug}-grafik.webp`;
export const deepGuideChartSvgs = () => Object.fromEntries(buildPosts().map((p) => [p.slug, p.chart]));

function render(post) {
  const path = `/blog/${post.slug}/`, url = `${base}${path}`, heroUrl = `${base}/assets/${deepGuideChartAsset(post.slug)}`;
  const graph = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Organization', '@id': `${base}/#organization`, name: 'Maaşım.net', url: `${base}/` },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: `${base}/` },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: `${base}/blog/` },
      { '@type': 'ListItem', position: 3, name: post.title, item: url }] },
    { '@type': 'Article', headline: post.title, description: post.description, mainEntityOfPage: url, datePublished: DEEP_GUIDE_DATE, dateModified: DEEP_GUIDE_DATE, lastReviewed: DEEP_GUIDE_DATE, inLanguage: 'tr-TR', author: { '@id': `${base}/#organization` }, publisher: { '@id': `${base}/#organization` }, image: heroUrl, citation: post.sources.filter(([h]) => h.startsWith('http')).map(([h]) => h) },
    { '@type': 'FAQPage', mainEntity: post.faq.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })) }] };
  const facts = post.facts.map(([a, b, c]) => `<div class="fact"><span>${a}</span><b>${b}</b><small>${c}</small></div>`).join('');
  const faq = post.faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('');
  const sources = post.sources.map(([href, label]) => `<li><a href="${href}"${href.startsWith('http') ? ' rel="noopener noreferrer"' : ''}>${label}</a>, son kontrol ${DATE_TR}.</li>`).join('');
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${post.title} | Maaşım.net</title><meta name="description" content="${post.description}"><link rel="canonical" href="${url}"><meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1"><meta property="og:type" content="article"><meta property="og:locale" content="tr_TR"><meta property="og:title" content="${post.title}"><meta property="og:description" content="${post.description}"><meta property="og:url" content="${url}"><meta property="og:image" content="${heroUrl}"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/assets/favicon.svg"><link rel="stylesheet" href="/assets/blog.css"><script type="application/ld+json">${JSON.stringify(graph)}</script></head><body>${nav}<main class="shell"><div class="crumb"><a href="/">Ana Sayfa</a> › <a href="/blog/">Blog</a> › ${post.title}</div><div class="layout"><article><header><span class="tag">${post.tag}</span><h1>${post.h1}</h1><p class="lead">${post.description}</p><p class="meta">Yayımlandı ve son mevzuat kontrolü: ${DATE_TR} · Hazırlayan: Maaşım.net Editör Ekibi</p></header><section class="answer"><h2>Kısa cevap</h2><p>${post.answer}</p></section><div class="facts">${facts}</div><div class="body"><figure class="figure"><img src="/assets/${deepGuideChartAsset(post.slug)}" width="1200" height="675" fetchpriority="high" alt="${post.chartAlt}"><figcaption>Grafik Maaşım.net hesap motoruyla bu yazı için üretildi.</figcaption></figure>${post.body}<section class="faq"><h2>Sık sorulan sorular</h2>${faq}</section><h2>Kaynaklar ve editoryal not</h2><ol class="sources">${sources}</ol><p class="policy">Bu içerik genel bilgilendirme amaçlıdır; kişiye özel mali, hukuki veya yatırım danışmanlığı değildir. Bordro, sözleşme ve kişisel durumlar sonucu değiştirebilir.</p></div></article><aside class="sidebar"><div class="side dark"><h2>Kendi maaşını hesapla</h2><p>2026 vergi dilimleri, SGK tavanı ve istisnalarla 12 aylık sonucu gör.</p><a href="/#hesaplayici">Hesaplayıcıyı aç</a></div><div class="side"><h2>İlgili rehberler</h2><a href="/blog/2026-maas-vergi-dilimleri/">2026 vergi dilimleri</a><a href="/blog/2026-sgk-tavani/">2026 SGK tavanı</a><a href="/blog/2027-maas-zammi-beklentileri/">2027 maaş zammı beklentileri</a><a href="/hesaplama-metodolojisi/">Hesaplama metodolojisi</a></div></aside></div></main>${footer}</body></html>`;
}

export function deepGuidePosts() { return buildPosts(); }

export async function addDeepGuideBlogs(dist) {
  const posts = buildPosts();
  await mkdir(join(dist, 'assets'), { recursive: true });
  for (const post of posts) {
    const dir = join(dist, 'blog', post.slug);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, 'index.html'), render(post));
  }
  console.log(`derin destek rehberleri üretildi: ${posts.length}`);
}
