// AdSense içerik kalitesi (19 Aralık 2026): Şablon dışı özgün metni ~250 kelimenin altında kalan,
// arama gösterimi neredeyse olmayan sayfalar. URL'ler çalışmaya devam eder; yalnızca indeks ve
// sitemap dışına alınır. İçerik zenginleştirilince sayfa bu listeden çıkarılmalıdır.
export const THIN_NOINDEX_PATHS = Object.freeze(new Set([
  '/asgari-ucret-isveren-maliyeti/',
  '/kademeli-emeklilik-maliyeti/',
  '/emeklilige-kadar-param-yeter-mi/',
  '/emadder-ve-tbmm-teklifleri/',
  '/primim-doldu-yasimi-bekliyorum/',
  '/sgk-tavani-hesaplama/',
  '/prim-net-hesaplama/',
  '/bes-hesaplama/',
  '/giydirilmis-brut-ucret-hesaplama/',
  '/1999-sonrasi-emeklilik-sartlari/',
  '/emeklilige-bes-yil-kala/',
  '/emekli-olmak-mi-calismak-mi/',
  '/yan-haklar-hesaplama/',
  '/bes-stopaj-hesaplama/',
  '/2000-2008-emeklilik-tablosu/'
]));

export const isThinNoindexPath = (path) => THIN_NOINDEX_PATHS.has(path);
