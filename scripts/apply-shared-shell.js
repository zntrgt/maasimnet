import { OFFICIAL_PAYROLL_2027 } from '../src/data-2027.js';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const SHELL_STYLE_MARKER = 'data-site-shell-css="v3"';
const SHELL_LINK_PATTERN = /\s*<link\b[^>]*href=["']\/assets\/site-shell\.css["'][^>]*>/gi;
const SHARED_HEADER_PATTERN = /<nav\b[^>]*class=["'][^"']*\bsite-header\b[^"']*["'][\s\S]*?<\/nav>/gi;
const SHARED_FOOTER_PATTERN = /<footer\b[^>]*class=["'][^"']*\bsite-footer\b[^"']*["'][\s\S]*?<\/footer>/gi;

const header = `<nav class="site-header" data-site-header><div class="site-header__inner" data-nosnippet><a class="site-brand" href="/" aria-label="Maaşım.net ana sayfa"><img src="/assets/logo.svg" width="40" height="40" alt="Maaşım.net"><span>Maaşım<span>.net</span></span></a><div class="site-nav site-nav--desktop" aria-label="Ana navigasyon"><a href="/hesaplama-araclari/">Hesaplama Araçları</a>
<a href="/isveren-maliyeti-hesaplama/">İşveren Maliyeti</a>
<a href="/tazminat-hesaplama/">Kıdem &amp; İhbar</a>
<a href="/veriler/">Veri Merkezi</a><a href="/2027-maas-hesaplama/" class="site-nav__year">${OFFICIAL_PAYROLL_2027?'2027 Maaş Hesaplama':'2027 Maaş Tahmini'}</a>
<a href="/veriler/2026/">2026 Verileri</a>
<a href="/sss/">SSS</a></div><a class="site-header__cta" href="/#hesaplayici">Maaş Hesapla</a><a class="site-header__year-mobile" href="/2027-maas-hesaplama/">${OFFICIAL_PAYROLL_2027?'2027 Maaş Hesaplama':'2027 Tahmin'}</a><button class="site-menu-button" type="button" aria-expanded="false" aria-controls="site-mobile-menu" aria-label="Menüyü aç"><span></span><span></span><span></span></button></div><div class="site-mobile-menu" id="site-mobile-menu" data-nosnippet hidden><a href="/hesaplama-araclari/">Hesaplama Araçları</a>
<a href="/isveren-maliyeti-hesaplama/">İşveren Maliyeti</a>
<a href="/tazminat-hesaplama/">Kıdem &amp; İhbar</a>
<a href="/veriler/">Veri Merkezi</a>
<a href="/2027-maas-hesaplama/" class="site-nav__year">${OFFICIAL_PAYROLL_2027?'2027 Maaş Hesaplama':'2027 Maaş Tahmini'}</a>
<a href="/veriler/2026/">2026 Verileri</a>
<a href="/sss/">Sık Sorulan Sorular</a>
<a href="/blog/">Blog</a>
<a href="/kademeli-emeklilik/">Kademeli Emeklilik</a>
<a href="/hesaplama-metodolojisi/">Metodoloji</a></div></nav>`;
const historicalFooterLinks = [2025,2024,2023,2022,2021,2020].map(year=>`<a href="/${year}-maas-hesaplama/" aria-label="Geçmiş yıl bordro hesaplayıcısı">${['Son tamamlanan yıl','İki önceki yıl','Üç önceki yıl','Dört önceki yıl','Beş önceki yıl','Altı önceki yıl'][2025-year]}</a>`).join('');
const footer = `<footer class="site-footer"><div class="site-footer__inner" data-nosnippet><div class="site-footer__grid"><div><a class="site-brand site-brand--footer" href="/"><img src="/assets/logo.svg" width="36" height="36" alt=""><span>Maaşım<span>.net</span></span></a><p>2026 bordro ve çalışan haklarını güncel mevzuat parametreleriyle hesaplayan bağımsız finansal araç platformu.</p></div><div><p class="site-footer__label">Platform</p><nav aria-label="Bilgi bağlantıları"><a href="/hesaplama-araclari/">Tüm Hesaplama Araçları</a>
<a href="/hakkimizda/">Hakkımızda</a>
<a href="/blog/">Blog</a>
<a href="/kademeli-emeklilik/">Kademeli Emeklilik</a>
<a href="/veriler/">Veri Merkezi</a>
<a href="/veriler/2026/">2026 Verileri</a>
<a href="/hesaplama-metodolojisi/">Hesaplama Metodolojisi</a>
<a href="/iletisim/">İletişim</a></nav></div><div><p class="site-footer__label">Hesaplayıcılar</p><nav aria-label="Hesaplayıcı bağlantıları"><a href="/hesaplama-araclari/">Tüm Hesaplama Araçları</a>
<a href="/asgari-ucret-hesaplama/">Asgari Ücret Hesaplama</a><a href="/vergi-dilimi-hesaplama/">Vergi Dilimi Hesaplama</a>
<a href="/isveren-maliyeti-hesaplama/">İşveren Maliyeti Hesaplama</a>
<a href="/tazminat-hesaplama/">Kıdem &amp; İhbar Tazminatı</a>
<a href="/issizlik-maasi-hesaplama/">İşsizlik Maaşı</a>
<a href="/fazla-mesai-hesaplama/">Fazla Mesai</a>
<a href="/yillik-izin-ucreti-hesaplama/">Yıllık İzin Ücreti</a>
${historicalFooterLinks}<a href="/2027-maas-hesaplama/">${OFFICIAL_PAYROLL_2027?'2027 Maaş Hesaplama':'2027 Maaş Tahmini'}</a></nav></div><div><p class="site-footer__label">Güven &amp; Yasal</p><nav aria-label="Yasal bağlantılar"><a href="/editoryal-politika/">Editoryal Politika</a>
<a href="/kaynak-politikasi/">Kaynak Politikası</a>
<a href="/gizlilik/">Gizlilik Politikası</a>
<a href="/kullanim-kosullari/">Kullanım Koşulları</a>
<a href="/cerez-politikasi/">Çerez Politikası</a>
<a href="/cerez-politikasi/#cookie-declaration" data-cookiebot-renew>Çerez Tercihleri</a></nav></div></div><div class="site-footer__bottom"><p>© 2026 Maaşım.net. Bilgilendirme amaçlıdır; resmî bordro veya mali müşavirlik hizmeti değildir.</p></div></div></footer>`;

function removeLegacyHeaderBeforeMain(html) {
  const mainIndex = html.search(/<main\b/i);
  if (mainIndex < 0) return html;

  const prefix = html.slice(0, mainIndex)
    .replace(SHARED_HEADER_PATTERN, '')
    .replace(/<header\b[^>]*>[\s\S]*?<\/header>/gi, '')
    .replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi, '');

  return prefix + html.slice(mainIndex);
}

function applyHeader(html) {
  const cleaned = removeLegacyHeaderBeforeMain(html);
  return cleaned.replace(/<body([^>]*)>/i, `<body$1>${header}`);
}

function applyFooter(html) {
  const cleaned = html
    .replace(SHARED_FOOTER_PATTERN, '')
    .replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi, '');
  return cleaned.replace(/<\/body>/i, `${footer}</body>`);
}

function addAssets(html, shellCss) {
  html = html.replace(SHELL_LINK_PATTERN, '');

  if (!html.includes(SHELL_STYLE_MARKER)) {
    const safeCss = shellCss.replace(/<\/style/gi, '<\\/style');
    html = html.replace(/<\/head>/i, `<style ${SHELL_STYLE_MARKER}>${safeCss}</style></head>`);
  }

  if (!html.includes('/assets/site-shell.js')) {
    html = html.replace(/<\/body>/i, '<script src="/assets/site-shell.js" defer data-cookieconsent="ignore"></script></body>');
  }
  // Navigation and consent-management controls must work even when statistics is denied.
  html = html.replace(/<script\b[^>]*\bsrc=["']\/assets\/site-shell\.js(?:\?[^"']*)?["'][^>]*>/gi, tag =>
    /\bdata-cookieconsent\s*=/.test(tag)
      ? tag.replace(/\bdata-cookieconsent\s*=\s*["'][^"']*["']/i, 'data-cookieconsent="ignore"')
      : tag.replace(/>$/, ' data-cookieconsent="ignore">'));
  return html;
}

async function walk(dir, output = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path, output);
    else if (entry.name.endsWith('.html')) output.push(path);
  }
  return output;
}

export async function applySharedShell(dist) {
  const shellCss = (await readFile(join(dist, 'assets', 'site-shell.css'), 'utf8')).trim();
  if (!shellCss.includes('.site-header{') || !shellCss.includes('.site-footer{')) {
    throw new Error('Ortak shell CSS kaynağı header veya footer stillerini içermiyor.');
  }

  const files = await walk(dist);
  for (const path of files) {
    let html = await readFile(path, 'utf8');
    html = applyHeader(html);
    html = applyFooter(html);
    html = addAssets(html, shellCss);

    const headerCount = (html.match(/class="site-header"/g) || []).length;
    const footerCount = (html.match(/class="site-footer"/g) || []).length;
    const legacyTopCount = (html.match(/<header\b[^>]*class=["'][^"']*\btop\b/gi) || []).length;

    if (!html.includes(SHELL_STYLE_MARKER) || headerCount !== 1 || footerCount !== 1 || legacyTopCount !== 0 || !html.includes('data-cookiebot-renew>Çerez Tercihleri')) {
      throw new Error(`Ortak shell tekilleştirilemedi: ${path} (header=${headerCount}, footer=${footerCount}, legacyTop=${legacyTopCount})`);
    }
    await writeFile(path, html);
  }
  console.log(`Enterprise ortak header/footer uygulandı: ${files.length} sayfa`);
}