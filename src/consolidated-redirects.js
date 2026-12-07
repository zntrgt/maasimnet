// Aynı arama niyetini hedefleyen ince veri sayfaları, konunun en kapsamlı sayfasına
// birleştirildi. Search Console (Ekim 2026): bu URL'lerin hiçbiri taranmamıştı; aynı
// konuda 2–3 sayfa olması Google'ın hangisini göstereceğini belirsizleştiriyordu.
// Anahtar: eski yol, değer: kanonik yol. Worker 301 döndürür.
import { RETIRED_GUIDE_REDIRECTS } from './retired-guide-redirects.js';

export const CONSOLIDATED_REDIRECTS = Object.freeze({
  '/test-raporu/': '/hesaplama-metodolojisi/#test-raporu',
  '/veriler/2026-asgari-ucret/': '/asgari-ucret-hesaplama/',
  '/veriler/2026-gelir-vergisi-dilimleri/': '/blog/2026-maas-vergi-dilimleri/',
  '/veriler/2026-sgk-tavani/': '/blog/2026-sgk-tavani/',
  '/sgk/sgk-tavani/': '/blog/2026-sgk-tavani/',
  '/veriler/2026-kidem-tazminati-tavani/': '/kidem-tazminati-hesaplama/',
  '/veriler/2026-yemek-yardimi-istisnasi/': '/blog/yan-haklar-ve-vergi/',
  '/blog/is-degisikliginde-vergi-matrahi/': '/is-degisikligi-vergi-matrahi/',
  '/blog/100000-tl-brut-maas-neti-2026/': '/100000-brut-maas-hesaplama/',
  '/blog/prim-ikramiye-net-maasi-neden-dusurur/': '/prim-ikramiye-maas-hesaplama/',
  '/blog/2026-yemek-karti-istisnasi/': '/blog/yan-haklar-ve-vergi/#yemek-karti',
  '/blog/isveren-katkili-bes/': '/blog/yan-haklar-ve-vergi/#isveren-katkili-bes',
  '/blog/ev-ofis-destegi-vergi/': '/blog/yan-haklar-ve-vergi/#ev-ofis-destegi',
  '/blog/esnek-yan-hak-butcesi/': '/blog/yan-haklar-ve-vergi/#esnek-yan-haklar',
  '/blog/sirket-destekli-spor-wellness/': '/blog/yan-haklar-ve-vergi/#vergi-disi-yan-haklar',
  '/blog/is-yerinde-finansal-saglik/': '/blog/yan-haklar-ve-vergi/#vergi-disi-yan-haklar',
  '/blog/mental-saglik-yan-haklari-burnout/': '/blog/yan-haklar-ve-vergi/#vergi-disi-yan-haklar',
  '/blog/yasam-evresine-gore-yan-haklar/': '/blog/yan-haklar-ve-vergi/#vergi-disi-yan-haklar'
});

export function consolidatedRedirectFor(pathname) {
  const normalized = pathname.endsWith('/') ? pathname : `${pathname}/`;
  return CONSOLIDATED_REDIRECTS[normalized] || RETIRED_GUIDE_REDIRECTS[normalized] || null;
}
