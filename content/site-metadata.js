import { decisionPaths, extraTools, salaries, salaryPath } from './decision-pages.js';
import { THIN_NOINDEX_PATHS } from './thin-content.js';
import { DATA_2027, PARAMETERS_2027 } from '../src/data-2027.js';
import { DATA_2026 } from '../src/data-2026.js';
import { HISTORICAL_PAYROLL_CHECKED_AT } from '../src/historical-payroll-data.js';
import { PROMO_CHECKED_AT } from '../src/promo-data.js';
import { ZAM_DATA_CHECKED_AT } from '../src/zam-2027-engine.js';
import { blogPosts, sourceBlogPosts } from './blog-manifest.js';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const SITE_METADATA = Object.freeze({
  origin: 'https://maasim.net',
  defaultPublishedAt: '2026-07-29',
  defaultModifiedAt: '2026-07-29',
  releaseModifiedAt: '2026-11-26',
  blogReviewedAt: '2026-07-31',
  payrollDataReviewedAt: DATA_2026.checkedAt,
  historicalPayrollReviewedAt: HISTORICAL_PAYROLL_CHECKED_AT,
  releaseVersion: '1.22.0-annual-data-calculators'
});

// Tarih politikası: metin, tablo veya parametre değişikliğinde ilgili sayfanın modifiedAt kaydını güncelle.
// Stil, footer, ortak bileşen ve build tarihi tek başına modifiedAt değişikliğine neden olmaz.
const PAGE_OVERRIDES = Object.freeze({
  ...Object.fromEntries(decisionPaths.map(path => [path, Object.freeze({publishedAt:'2026-12-12',modifiedAt: '2026-12-18'})])),
  ...Object.fromEntries(salaries.map(n => ['/'+salaryPath(n)+'/', Object.freeze({publishedAt:'2026-12-12',modifiedAt: '2026-12-19'})])),
  '/senaryolar/': Object.freeze({ modifiedAt: '2026-11-25' }),
  '/temmuz-zam-senaryosu/': Object.freeze({ modifiedAt: '2026-11-25' }),
  '/gunluk-ucret-hesaplama/': Object.freeze({ publishedAt: '2026-11-25', modifiedAt: '2026-11-25', reviewedAt: '2026-11-25' }),
  '/is-goremezlik-odenegi-hesaplama/': Object.freeze({ publishedAt: '2026-11-25', modifiedAt: '2026-12-05', reviewedAt: '2026-11-25' }),
  '/net-maastan-kidem-tazminati-hesaplama/': Object.freeze({ publishedAt: '2026-11-25', modifiedAt: '2026-11-25' }),
  '/vergi-dilimi-hesaplama/': Object.freeze({ publishedAt: '2026-07-29', modifiedAt: '2026-11-25', reviewedAt: '2026-11-25' }),
  '/isveren-maliyeti-hesaplama/': Object.freeze({ publishedAt: '2026-07-29', modifiedAt: '2026-11-25', reviewedAt: '2026-11-25' }),
  '/2027-maas-hesaplama/': Object.freeze({ publishedAt: '2026-07-30', modifiedAt: DATA_2027.checkedAt > '2026-11-26' ? DATA_2027.checkedAt : '2026-11-26', reviewedAt: DATA_2027.checkedAt }),
  '/veriler/': Object.freeze({ publishedAt: '2026-11-25', modifiedAt: DATA_2027.checkedAt }),
  '/veriler/2027/': Object.freeze({ publishedAt: '2026-11-25', modifiedAt: DATA_2027.checkedAt, reviewedAt: DATA_2027.checkedAt }),
  '/blog/': Object.freeze({ modifiedAt: '2026-12-19' }),
  // Veri sayfası birleştirmesi: resmî değer bloğu ve Dataset şeması bu sayfalara taşındı.
  '/blog/2026-maas-vergi-dilimleri/': Object.freeze({ modifiedAt: '2026-11-25' }),
  // Rehber birleştirmesi: 95 şablon rehberin cevapları bu sayfalara taşındı.
  '/blog/is-yerinde-finansal-saglik/': Object.freeze({ modifiedAt: '2026-10-10' }),
  '/blog/netten-brute-maas-neden-aylik-degisir/': Object.freeze({ modifiedAt: '2026-10-10' }),
  '/blog/maas-zam-gorusmesi-nasil-yapilir/': Object.freeze({ modifiedAt: '2026-10-10' }),
  '/blog/esnek-yan-hak-butcesi/': Object.freeze({ modifiedAt: '2026-10-10' }),
  '/blog/2026-sgk-tavani/': Object.freeze({ modifiedAt: '2026-10-10' }),
  '/blog/2026-yemek-karti-istisnasi/': Object.freeze({ modifiedAt: '2026-10-18', reviewedAt: '2026-10-18' }),
  '/blog/is-teklifinin-yillik-degeri/': Object.freeze({ modifiedAt: '2026-10-10' }),
  ...Object.fromEntries(Object.keys(extraTools).map(key => ['/'+key+'/', Object.freeze({publishedAt:'2026-12-13',modifiedAt:'2026-12-13'})])),
  '/maas-teklifi-karsilastirma/': Object.freeze({ modifiedAt: '2026-12-18'}),
  '/prim-ikramiye-maas-hesaplama/': Object.freeze({ modifiedAt: '2026-12-12' }),
  '/blog/prim-ikramiye-net-maasi-neden-dusurur/': Object.freeze({ modifiedAt: '2026-10-10' }),
  '/100000-brut-maas-hesaplama/': Object.freeze({ modifiedAt: '2026-12-12' }),
  '/is-degisikligi-vergi-matrahi/': Object.freeze({ modifiedAt: '2026-12-05' }),
  '/blog/yan-haklar-ve-vergi/': Object.freeze({ publishedAt: '2026-12-05', modifiedAt: '2026-12-12', reviewedAt: DATA_2026.checkedAt }),
  '/blog/100000-tl-brut-maas-neti-2026/': Object.freeze({ modifiedAt: '2026-09-17' }),
  '/blog/ocak-2027-bordrosu-neler-degisecek/': Object.freeze({ publishedAt: '2026-12-19', modifiedAt: '2026-12-19', reviewedAt: '2026-12-19' }),
  '/blog/asgari-ucret-zammi-brut-maaslara-etkisi/': Object.freeze({ publishedAt: '2026-12-19', modifiedAt: '2026-12-19', reviewedAt: '2026-12-19' }),
  '/blog/kidem-tazminati-alma-sartlari-istifa/': Object.freeze({ publishedAt: '2026-12-19', modifiedAt: '2026-12-19', reviewedAt: '2026-12-19' }),
  '/blog/rapor-parasi-ne-zaman-yatar-maastan-kesilir-mi/': Object.freeze({ publishedAt: '2026-12-19', modifiedAt: '2026-12-19', reviewedAt: '2026-12-19' }),
  '/': Object.freeze({ publishedAt: '2026-07-29', modifiedAt: '2026-12-12' }),
  '/hesaplama-araclari/': Object.freeze({ publishedAt: '2026-09-04', modifiedAt: '2026-12-12' }),
  '/kademeli-emeklilik/': Object.freeze({ publishedAt: '2026-09-18', modifiedAt: '2026-12-19' }),
  '/blog/2027-maas-zammi-beklentileri/': Object.freeze({ modifiedAt: ['2026-12-05',...PARAMETERS_2027.filter(p=>p.status!=='bekleniyor'&&/^(asgari_ucret_|gv_esik_|sgk_tavan)/.test(p.key)).map(p=>p.source_date).filter(Boolean)].sort().at(-1), reviewedAt: '2026-12-03' }),
  '/hesaplama-metodolojisi/': Object.freeze({ publishedAt: '2026-07-29', modifiedAt: '2026-12-07' }),
  '/test-raporu/': Object.freeze({ publishedAt: '2026-08-01', modifiedAt: '2026-08-01' }),
  '/iletisim/': Object.freeze({ modifiedAt: '2026-12-18' }),
  '/gizlilik/': Object.freeze({ modifiedAt: '2026-12-19'}),
  '/cerez-politikasi/': Object.freeze({ modifiedAt: '2026-12-14' }),
  '/hakkimizda/': Object.freeze({ publishedAt: '2026-09-04', modifiedAt: '2026-12-06' }),
  '/editoryal-politika/': Object.freeze({ publishedAt: '2026-09-04', modifiedAt: '2026-12-06' }),
  '/kaynak-politikasi/': Object.freeze({ publishedAt: '2026-09-04', modifiedAt: '2026-11-25' }),
  '/tazminat-hesaplama/': Object.freeze({ publishedAt: '2026-09-04', modifiedAt: '2026-12-19' }),
  '/kidem-tazminati-hesaplama/': Object.freeze({ publishedAt: '2026-09-04', modifiedAt: '2026-12-12' }),
  '/ihbar-tazminati-hesaplama/': Object.freeze({ publishedAt: '2026-09-04', modifiedAt: '2026-12-12' }),
  '/issizlik-maasi-hesaplama/': Object.freeze({ publishedAt: '2026-09-04', modifiedAt: '2026-09-04' }),
  '/emeklilik-hesaplama/': Object.freeze({ publishedAt: '2026-10-10', modifiedAt: '2026-12-12' }),
  '/emekli-calisan-maas-hesaplama/': Object.freeze({ publishedAt: '2026-07-29', modifiedAt: '2026-12-05' }),
  '/kira-artis-orani-hesaplama/': Object.freeze({ publishedAt: '2026-10-10', modifiedAt: '2026-12-03' }),
  '/borclanma-hesaplama/': Object.freeze({ publishedAt: '2026-10-10', modifiedAt: '2026-10-10' }),
  '/emekli-zammi-hesaplama/': Object.freeze({ publishedAt: '2026-10-10', modifiedAt: '2026-12-03' }),
  '/memur-zammi-hesaplama/': Object.freeze({ publishedAt: '2026-10-10', modifiedAt: '2026-12-03' }),
  // Sayfa tarihi zam verisiyle birlikte değişir (TÜİK günü görevi KNOWN_MONTHS'u güncellediğinde).
  '/en-dusuk-emekli-maasi/': Object.freeze({ publishedAt: '2026-10-10', modifiedAt: ZAM_DATA_CHECKED_AT }),
  '/emekli-promosyonu/': Object.freeze({ publishedAt: '2026-10-10', modifiedAt: PROMO_CHECKED_AT }),
  '/fazla-mesai-hesaplama/': Object.freeze({ publishedAt: '2026-09-04', modifiedAt: '2026-09-04' }),
  '/yillik-izin-ucreti-hesaplama/': Object.freeze({ publishedAt: '2026-09-04', modifiedAt: '2026-09-04' }),
  '/asgari-ucret-hesaplama/': Object.freeze({ publishedAt: '2026-09-04', modifiedAt: DATA_2027.minimumWage.status !== 'pending' ? DATA_2027.minimumWage.lastChecked : '2026-10-10', reviewedAt: DATA_2027.minimumWage.status !== 'pending' ? DATA_2027.minimumWage.lastChecked : DATA_2026.checkedAt }),
  '/maas-zam-hesaplama/': Object.freeze({ publishedAt: '2026-09-04', modifiedAt: '2026-09-04', reviewedAt: '2026-09-04' }),
  '/resmi-tatil-mesai-ucreti-hesaplama/': Object.freeze({ publishedAt: '2026-09-04', modifiedAt: '2026-09-04' }),
  '/hafta-tatili-ucreti-hesaplama/': Object.freeze({ publishedAt: '2026-09-04', modifiedAt: '2026-09-04' }),
  '/part-time-maas-hesaplama/': Object.freeze({ publishedAt: '2026-09-04', modifiedAt: '2026-09-04' }),
  '/eksik-gun-maas-hesaplama/': Object.freeze({ publishedAt: '2026-09-04', modifiedAt: '2026-12-05' }),
  '/sgk-prim-hesaplama/': Object.freeze({ publishedAt: '2026-09-04', modifiedAt: '2026-12-05' }),
  '/2025-maas-hesaplama/': Object.freeze({ publishedAt: '2026-09-04', modifiedAt: '2026-12-19' }),
  '/2024-maas-hesaplama/': Object.freeze({ publishedAt: '2026-09-04', modifiedAt: '2026-12-19' }),
  '/2023-maas-hesaplama/': Object.freeze({ publishedAt: '2026-09-04', modifiedAt: '2026-12-19' }),
  '/2022-maas-hesaplama/': Object.freeze({ publishedAt: '2026-09-04', modifiedAt: '2026-12-19' }),
  '/2021-maas-hesaplama/': Object.freeze({ publishedAt: '2026-09-04', modifiedAt: '2026-12-19' }),
  '/2020-maas-hesaplama/': Object.freeze({ publishedAt: '2026-09-04', modifiedAt: '2026-12-19' }),
  '/veriler/2026/': Object.freeze({ publishedAt: '2026-07-29', modifiedAt: '2026-10-10' }),
  '/veriler/2026/asgari-ucret/': Object.freeze({ publishedAt: '2026-07-29', modifiedAt: DATA_2026.checkedAt }),
  '/veriler/2026/vergi-dilimleri/': Object.freeze({ publishedAt: '2026-07-29', modifiedAt: DATA_2026.checkedAt }),
  '/veriler/2026/sgk-tavani/': Object.freeze({ publishedAt: '2026-07-29', modifiedAt: DATA_2026.checkedAt })
});

// Bu sayfaların yayın ve güncelleme tarihleri kaynak bazında doğrulanmıştır.
export const STANDARD_FRESHNESS_PATHS = Object.freeze([
  '/', '/2027-maas-hesaplama/', '/veriler/', '/veriler/2027/',
  '/isveren-maliyeti-hesaplama/', '/vergi-dilimi-hesaplama/'
]);

// A6: Bu rotalarda 25 Kasım 2026'da görünür cevap içeriği eklendi.
// Kaynak kontrol tarihi değişmez; daha sonraki gerçek güncellemeler önceliklidir.
export const GEO_CONTENT_ROUTES = Object.freeze([
  "/",
  "/asgari-ucret-hesaplama/",
  "/maas-zam-hesaplama/",
  "/isveren-maliyeti-hesaplama/",
  "/vergi-dilimi-hesaplama/",
  "/asgari-ucret-isveren-maliyeti/",
  "/emekli-calisan-maas-hesaplama/",
  "/2027-maas-hesaplama/",
  "/tazminat-hesaplama/",
  "/kidem-tazminati-hesaplama/",
  "/ihbar-tazminati-hesaplama/",
  "/issizlik-maasi-hesaplama/",
  "/emeklilik-hesaplama/",
  "/emekli-zammi-hesaplama/",
  "/memur-zammi-hesaplama/",
  "/en-dusuk-emekli-maasi/",
  "/emekli-promosyonu/",
  "/borclanma-hesaplama/",
  "/kira-artis-orani-hesaplama/",
  "/fazla-mesai-hesaplama/",
  "/yillik-izin-ucreti-hesaplama/",
  "/resmi-tatil-mesai-ucreti-hesaplama/",
  "/hafta-tatili-ucreti-hesaplama/",
  "/part-time-maas-hesaplama/",
  "/eksik-gun-maas-hesaplama/",
  "/sgk-prim-hesaplama/",
  "/maas-teklifi-karsilastirma/",
  "/prim-ikramiye-maas-hesaplama/",
  "/2020-maas-hesaplama/",
  "/2021-maas-hesaplama/",
  "/2022-maas-hesaplama/",
  "/2023-maas-hesaplama/",
  "/2024-maas-hesaplama/",
  "/2025-maas-hesaplama/"
]);
const GEO_CONTENT_MODIFIED_AT = '2026-11-25';

export const INDEXABLE_STATIC_PATHS = Object.freeze([
  ...decisionPaths,
  '/editoryal-politika/',
  '/kaynak-politikasi/',
  '/gunluk-ucret-hesaplama/',
  '/is-goremezlik-odenegi-hesaplama/',
  '/net-maastan-kidem-tazminati-hesaplama/',
  '/vergi-dilimi-hesaplama/',
  '/isveren-maliyeti-hesaplama/',
  '/veriler/',
  '/veriler/2027/',
  '/maas-teklifi-karsilastirma/',
  '/kademeli-emeklilik/',
  '/hesaplama-araclari/',
  '/hesaplama-metodolojisi/',
  '/tazminat-hesaplama/',
  '/kidem-tazminati-hesaplama/',
  '/ihbar-tazminati-hesaplama/',
  '/issizlik-maasi-hesaplama/',
  '/emeklilik-hesaplama/',
  '/emekli-zammi-hesaplama/',
  '/memur-zammi-hesaplama/',
  '/en-dusuk-emekli-maasi/',
  '/emekli-promosyonu/',
  '/kira-artis-orani-hesaplama/',
  '/borclanma-hesaplama/',
  '/fazla-mesai-hesaplama/',
  '/yillik-izin-ucreti-hesaplama/',
  '/asgari-ucret-hesaplama/',
  '/maas-zam-hesaplama/',
  '/resmi-tatil-mesai-ucreti-hesaplama/',
  '/hafta-tatili-ucreti-hesaplama/',
  '/part-time-maas-hesaplama/',
  '/eksik-gun-maas-hesaplama/',
  '/sgk-prim-hesaplama/',
  '/2025-maas-hesaplama/',
  '/2024-maas-hesaplama/',
  '/2023-maas-hesaplama/',
  '/2022-maas-hesaplama/',
  '/2021-maas-hesaplama/',
  '/2020-maas-hesaplama/',
].filter((path) => !THIN_NOINDEX_PATHS.has(path)));

export function normalizeSitePath(pathname = '/') {
  const clean = String(pathname || '/').split(/[?#]/, 1)[0] || '/';
  if (clean === '/') return '/';
  return `/${clean.replace(/^\/+|\/+$/g, '')}/`;
}

export function formatSiteDateTr(isoDate) {
  if (!ISO_DATE.test(String(isoDate))) throw new Error(`Geçersiz tarih: ${isoDate}`);
  return new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${isoDate}T00:00:00Z`));
}

export function getPageMetadata(pathname = '/') {
  const path = normalizeSitePath(pathname);
  const override = PAGE_OVERRIDES[path] || {};
  const isPayrollDataPage = path === '/veriler/2026/' || path.startsWith('/veriler/2026/');
  const isBlogPage = path === '/blog/' || path.startsWith('/blog/');
  const blogPost = blogPosts.find((post) => path === `/blog/${post.slug}/`) || sourceBlogPosts.find((post) => path === `/blog/${post.slug}/`);
  const blogPublishedAt = blogPost?.generator === 'career' ? '2026-07-31'
    : ['core', 'benefits'].includes(blogPost?.generator) ? '2026-07-30' : undefined;
  const isTerminationCalculator = ['/tazminat-hesaplama/', '/kidem-tazminati-hesaplama/', '/ihbar-tazminati-hesaplama/'].includes(path);
  const isWorkerRightsCalculator = ['/issizlik-maasi-hesaplama/', '/fazla-mesai-hesaplama/', '/yillik-izin-ucreti-hesaplama/', '/resmi-tatil-mesai-ucreti-hesaplama/', '/hafta-tatili-ucreti-hesaplama/'].includes(path);
  const isPayrollUtilityCalculator = ['/asgari-ucret-hesaplama/', '/part-time-maas-hesaplama/', '/eksik-gun-maas-hesaplama/', '/sgk-prim-hesaplama/'].includes(path);
  const isSalaryRaiseCalculator = path === '/maas-zam-hesaplama/';
  const isHistoricalPayrollCalculator = /^\/202[0-5]-maas-hesaplama\/$/.test(path);
  const isCalculatorHub = path === '/hesaplama-araclari/';

  const familyModifiedAt = isHistoricalPayrollCalculator
    ? SITE_METADATA.historicalPayrollReviewedAt
    : isPayrollDataPage
      ? SITE_METADATA.payrollDataReviewedAt
      : isBlogPage ? SITE_METADATA.blogReviewedAt : SITE_METADATA.defaultModifiedAt;
  const metadata = {
    path,
    publishedAt: override.publishedAt || blogPost?.publishedAt || blogPublishedAt || SITE_METADATA.defaultPublishedAt,
    modifiedAt: override.modifiedAt || blogPost?.modifiedAt || familyModifiedAt,
    reviewedAt: override.reviewedAt || (blogPost?.generator === 'employee' ? blogPost.modifiedAt : isHistoricalPayrollCalculator
      ? SITE_METADATA.historicalPayrollReviewedAt
      : isSalaryRaiseCalculator
        ? SITE_METADATA.releaseModifiedAt
        : isPayrollDataPage || path === '/100000-brut-maas-hesaplama/' || path === '/prim-ikramiye-maas-hesaplama/' || isTerminationCalculator || isWorkerRightsCalculator || isPayrollUtilityCalculator || isCalculatorHub || path === '/' || path === '/hesaplama-metodolojisi/' || path === '/test-raporu/'
          ? SITE_METADATA.payrollDataReviewedAt
          : isBlogPage ? SITE_METADATA.blogReviewedAt : undefined)
  };

  if (GEO_CONTENT_ROUTES.includes(path) && metadata.modifiedAt < GEO_CONTENT_MODIFIED_AT) metadata.modifiedAt = GEO_CONTENT_MODIFIED_AT;
  for (const [name, value] of Object.entries(metadata)) {
    if (name.endsWith('At') && value !== undefined && !ISO_DATE.test(value)) throw new Error(`Geçersiz merkezi içerik tarihi: ${name}=${value}`);
  }
  return Object.freeze(metadata);
}
