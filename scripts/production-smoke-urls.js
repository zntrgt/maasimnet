import { indexableBlogPosts, blogRoute, validateBlogManifest } from '../content/blog-manifest.js';

validateBlogManifest();

const preferred = [
  ...indexableBlogPosts.filter((post) => post.generator === 'core').slice(0, 1),
  ...indexableBlogPosts.filter((post) => post.generator === 'benefits').slice(0, 1)
];

const urls = [
  'https://maasim.net/version.json',
  'https://maasim.net/isveren-maliyeti-hesaplama/',
  'https://maasim.net/vergi-dilimi-hesaplama/',
  'https://maasim.net/veriler/',
  'https://maasim.net/veriler/2027/',
  'https://maasim.net/2027-maas-hesaplama/',
  'https://maasim.net/BingSiteAuth.xml',
  'https://maasim.net/hesaplama-metodolojisi/',
  'https://maasim.net/blog/',
  'https://maasim.net/iletisim/',
  'https://maasim.net/editoryal-politika/',
  'https://maasim.net/kaynak-politikasi/',
  'https://maasim.net/cerez-politikasi/',
  'https://maasim.net/hesaplama-araclari/',
  'https://maasim.net/senaryolar/',
  'https://maasim.net/temmuz-zam-senaryosu/',
  'https://maasim.net/100000-brut-maas-hesaplama/',
  'https://maasim.net/prim-ikramiye-maas-hesaplama/',
  'https://maasim.net/kademeli-emeklilik/',
  'https://maasim.net/maas-zam-hesaplama/',
  'https://maasim.net/tazminat-hesaplama/',
  'https://maasim.net/kidem-tazminati-hesaplama/',
  'https://maasim.net/net-maastan-kidem-tazminati-hesaplama/',
  'https://maasim.net/ihbar-tazminati-hesaplama/',
  'https://maasim.net/issizlik-maasi-hesaplama/',
  'https://maasim.net/gunluk-ucret-hesaplama/',
  'https://maasim.net/is-goremezlik-odenegi-hesaplama/',
  'https://maasim.net/emeklilik-hesaplama/',
  'https://maasim.net/emekli-zammi-hesaplama/',
  'https://maasim.net/memur-zammi-hesaplama/',
  'https://maasim.net/en-dusuk-emekli-maasi/',
  'https://maasim.net/emekli-promosyonu/',
  'https://maasim.net/kira-artis-orani-hesaplama/',
  'https://maasim.net/borclanma-hesaplama/',
  'https://maasim.net/fazla-mesai-hesaplama/',
  'https://maasim.net/yillik-izin-ucreti-hesaplama/',
  'https://maasim.net/asgari-ucret-hesaplama/',
  'https://maasim.net/2025-maas-hesaplama/',
  'https://maasim.net/2024-maas-hesaplama/',
  'https://maasim.net/2023-maas-hesaplama/',
  'https://maasim.net/2022-maas-hesaplama/',
  'https://maasim.net/2021-maas-hesaplama/',
  'https://maasim.net/2020-maas-hesaplama/',
  'https://maasim.net/ads.txt',
  'https://maasim.net/sitemap.xml',
  'https://maasim.net/robots.txt',
  'https://maasim.net/llms.txt',
  ...preferred.map((post) => `https://maasim.net${blogRoute(post)}`)
];

for (const url of [...new Set(urls)]) console.log(url);