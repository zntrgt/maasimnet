import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// Marka kimliği v4 ("m." işareti, petrol + kehribar). Build'in en sonunda çalışır:
// favicon setini ve logo dosyalarını kopyalar, her sayfanın head'ini tek bir ikon bloğuna indirir,
// navbar/footer logosunu tema uyumlu satır içi SVG'ye çevirir.

export const BRAND = {
  petrol: '#0D4744',
  petrolOnDark: '#23877E',
  amber: '#FF8C00',
  charcoal: '#222B2A',
  cream: '#F9F8F5',
  gray: '#5B6B73',
  grayOnDark: '#9AA8AE'
};

const MARK_PATH = 'M8 47V28a11 11 0 0 1 18-8.49A11 11 0 0 1 44 28v19h-8V28a3 3 0 0 0-6 0v19h-8V28a3 3 0 0 0-6 0v19z';

export const SOCIAL_IMAGE_PATH = '/assets/brand/og-maasim.png';

// content/brand -> dist hedefleri
const ASSET_COPIES = [
  ['favicon.ico', 'favicon.ico'],
  ['favicon.svg', 'favicon.svg'],
  ['favicon.svg', 'assets/favicon.svg'],
  ['apple-touch-icon.png', 'apple-touch-icon.png'],
  ['mark.svg', 'assets/logo.svg'],
  ['logo-512.png', 'assets/logo-512.png'],
  ['mark.svg', 'assets/brand/mark.svg'],
  ['mark-dark.svg', 'assets/brand/mark-dark.svg'],
  ['logo-horizontal.svg', 'assets/brand/logo-horizontal.svg'],
  ['logo-horizontal-dark.svg', 'assets/brand/logo-horizontal-dark.svg'],
  ['icon-192.png', 'assets/brand/icon-192.png'],
  ['icon-512.png', 'assets/brand/icon-512.png'],
  ['icon-maskable-512.png', 'assets/brand/icon-maskable-512.png'],
  ['og-maasim.png', 'assets/brand/og-maasim.png']
];

export const WEB_MANIFEST = {
  name: 'Maaşım.net',
  short_name: 'Maaşım',
  start_url: '/',
  icons: [
    { src: '/assets/brand/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/assets/brand/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: '/assets/brand/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
  ],
  theme_color: BRAND.petrol,
  background_color: BRAND.cream,
  display: 'standalone'
};

export const HEAD_ICONS = [
  '<link rel="icon" href="/favicon.ico" sizes="48x48">',
  '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
  '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
  '<link rel="manifest" href="/site.webmanifest">',
  `<meta name="theme-color" content="${BRAND.cream}" media="(prefers-color-scheme: light)">`,
  `<meta name="theme-color" content="${BRAND.charcoal}" media="(prefers-color-scheme: dark)">`
].join('');

// Navbar/footer metni HTML olarak kalır (SEO + erişilebilirlik); sadece renkler ve nokta değişir.
export const BRAND_STYLE = `<style id="brand-identity">.site-brand .brand-mark{flex:none;display:block}@media(max-width:640px){.site-header .site-brand .brand-mark{width:32px;height:32px}}.brand-mark .brand-mark__bg{fill:${BRAND.petrol}}.site-footer .brand-mark .brand-mark__bg,[data-theme=dark] .brand-mark .brand-mark__bg{fill:${BRAND.petrolOnDark}}.site-brand .brand-dot{font-style:normal;color:${BRAND.amber}}html .site-header .site-brand,html .site-header .site-brand>span,html .brand{color:${BRAND.charcoal}}html .site-header .site-brand>span>span,html .brand b span{color:${BRAND.gray}}html .site-footer .site-brand>span{color:#fff}html .site-footer .site-brand>span>span{color:${BRAND.grayOnDark}}html[data-theme=dark] .site-header .site-brand,html[data-theme=dark] .site-header .site-brand>span,html[data-theme=dark] .brand{color:${BRAND.cream}}html[data-theme=dark] .site-header .site-brand>span>span,html[data-theme=dark] .brand b span,html[data-theme=dark] .site-footer .site-brand>span>span{color:${BRAND.grayOnDark}}</style>`;

export function brandMark(size) {
  return `<svg class="brand-mark" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true" focusable="false"><rect class="brand-mark__bg" width="64" height="64" rx="14"/><path fill="#fff" d="${MARK_PATH}"/><circle cx="51" cy="42" r="5" fill="${BRAND.amber}"/></svg>`;
}

const ICON_TAGS = [
  /<link\b[^>]*\brel=["'](?:shortcut )?icon["'][^>]*>/gi,
  /<link\b[^>]*\brel=["']apple-touch-icon(?:-precomposed)?["'][^>]*>/gi,
  /<link\b[^>]*\brel=["']manifest["'][^>]*>/gi,
  /<link\b[^>]*\brel=["']mask-icon["'][^>]*>/gi,
  /<meta\b[^>]*\bname=["']theme-color["'][^>]*>/gi
];

export function applyBrandToHtml(html) {
  if (!html.includes('</head>')) return html;
  let out = html;
  for (const pattern of ICON_TAGS) out = out.replace(pattern, '');
  out = out.replace(/<style id="brand-identity">[\s\S]*?<\/style>/, '');

  // Logo görseli -> tema uyumlu satır içi işaret
  out = out.replace(/<img\b[^>]*\bsrc="\/assets\/logo\.svg"[^>]*>/g, (tag) => {
    const size = Number(tag.match(/\bwidth="(\d+)"/)?.[1] || 40);
    return brandMark(size);
  });
  // "Maaşım.net" metnindeki nokta kehribar
  out = out.replace(/Maaşım<span>\.net<\/span>/g, 'Maaşım<span><i class="brand-dot">.</i>net</span>');

  // Sosyal görsel ve schema logosu
  out = out.replaceAll('/assets/og-maasim-2026.png', SOCIAL_IMAGE_PATH);
  out = out.replace(/(<script type="application\/ld\+json">[\s\S]*?<\/script>)/g, (block) =>
    block.replaceAll('https://maasim.net/assets/logo.svg', 'https://maasim.net/assets/logo-512.png'));

  return out.replace('</head>', `${HEAD_ICONS}${BRAND_STYLE}</head>`);
}

async function htmlFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await htmlFiles(full));
    else if (entry.name.endsWith('.html')) files.push(full);
  }
  return files;
}

export async function applyBrandIdentity(distDir, brandDir) {
  await mkdir(join(distDir, 'assets', 'brand'), { recursive: true });
  for (const [from, to] of ASSET_COPIES) await copyFile(join(brandDir, from), join(distDir, to));
  await writeFile(join(distDir, 'site.webmanifest'), JSON.stringify(WEB_MANIFEST, null, 2) + '\n');

  let pages = 0;
  for (const file of await htmlFiles(distDir)) {
    const html = await readFile(file, 'utf8');
    const next = applyBrandToHtml(html);
    if (next !== html) {
      await writeFile(file, next);
      pages += 1;
    }
  }
  return { pages, assets: ASSET_COPIES.length + 1 };
}
