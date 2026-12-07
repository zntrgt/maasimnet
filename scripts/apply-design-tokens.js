import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Design system v3 (Wise referanslı): tek token katmanı + kendi sunucumuzdan Plus Jakarta Sans.
// Yerleşim değiştirmez; yalnızca renk ve yazı tipi katmanını yeni token'lara bağlar.
export const DESIGN_TOKENS_MARKER = 'data-design-tokens="v3"';
export const FONT_FILES = Object.freeze([
  'plus-jakarta-sans-v5-latin-wght.woff2',
  'plus-jakarta-sans-v5-latin-ext-wght.woff2'
]);

// Eski yeşil/slate paletindeki sabit renkleri yeni token değerlerine eşler.
// Koyu zemindeki açık teal tonları (text-teal-300/400) bilinçli olarak dışarıda bırakıldı.
export const COLOR_MAP = Object.freeze({
  '#12b76a': '#0f766e',
  '#079455': '#0d6b63',
  '#32c67a': '#0d6b63',
  '#0d9488': '#0f766e',
  '#dff8eb': '#e7f3f2',
  '#ecfdf3': '#f0f7f6',
  '#07111f': '#222222',
  '#0b1728': '#222222',
  '#0f172a': '#222222',
  '#64748b': '#6a6a6a',
  '#526071': '#5c5c5c',
  '#f7f9fc': '#f7f7f7',
  '#f8fafc': '#f7f7f7',
  '#eef2f6': '#f0f0f0',
  '#dfe5ec': '#ebebeb',
  // Yeşil zemin üstündeki koyu yazı yeni koyu teal zeminde 3:1'e düşüyordu; beyaz 5.47:1 verir.
  '#032417': '#ffffff',
  // Footer etiketleri #222222 zeminde 4.5:1 altında kalıyordu.
  '#78879a': '#9a9a9a',
  // Kalan lacivert/slate tonları (kademeli emeklilik, kurumsal sayfalar, karşılaştırma) nötr paletle eşlenir.
  '#0f2747': '#222222',
  '#172033': '#222222',
  '#334155': '#484848',
  '#475569': '#5c5c5c',
  '#dbe4ee': '#ebebeb',
  '#e2e8f0': '#ebebeb',
  '#f1f5f9': '#f0f0f0',
  '#cbd5e1': '#dddddd',
  // Blog yan kutusundaki parlak yeşil buton ve üstündeki koyu yazı.
  '#10b981': '#0f766e',
  '#052e2b': '#ffffff',
  '#052e26': '#ffffff',
  '#19385e': '#222222'
});
const RGBA_MAP = Object.freeze([
  [/rgba\(\s*18\s*,\s*183\s*,\s*106\s*,/g, 'rgba(15,118,110,'],
  [/rgba\(\s*7\s*,\s*17\s*,\s*31\s*,/g, 'rgba(34,34,34,']
]);
const HEX_PATTERN = new RegExp(`(${Object.keys(COLOR_MAP).join('|')})(?![0-9a-f])`, 'gi');
const PROTECTED_BLOCK = /<style data-contrast-guard="v1">[\s\S]*?<\/style>/i;

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

async function files(dir, ext) {
  const out = [];
  async function walk(current) {
    for (const entry of await readdir(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) await walk(path);
      else if (ext.some((e) => entry.name.endsWith(e))) out.push(path);
    }
  }
  await walk(dir);
  return out;
}

export function remapColors(text) {
  let next = text.replace(HEX_PATTERN, (hex) => COLOR_MAP[hex.toLowerCase()]);
  for (const [pattern, value] of RGBA_MAP) next = next.replace(pattern, value);
  return next;
}

function remapHtml(html) {
  const guard = html.match(PROTECTED_BLOCK)?.[0];
  if (!guard) return remapColors(html);
  const [before, after] = html.split(guard);
  return remapColors(before) + guard + remapColors(after);
}

export async function buildTokenBlock() {
  const css = (await readFile(join(root, 'src', 'design-tokens.css'), 'utf8')).replace(/\n/g, '');
  const preload = FONT_FILES.map((file) => `<link rel="preload" href="/assets/fonts/${file}" as="font" type="font/woff2" crossorigin>`).join('');
  return `${preload}<style ${DESIGN_TOKENS_MARKER}>${css}</style>`;
}

export async function applyDesignTokens(dist) {
  const fontDir = join(dist, 'assets', 'fonts');
  await mkdir(fontDir, { recursive: true });
  for (const file of FONT_FILES) await cp(join(root, 'content', 'fonts', file), join(fontDir, file));

  const block = await buildTokenBlock();
  let pages = 0;
  for (const file of await files(dist, ['.html'])) {
    const original = await readFile(file, 'utf8');
    if (!/<\/head>/i.test(original)) continue;
    let html = remapHtml(original);
    if (!html.includes(DESIGN_TOKENS_MARKER)) {
      html = html.replace(/<\/head>/i, `${block}</head>`);
      pages += 1;
    }
    if (html !== original) await writeFile(file, html, 'utf8');
  }
  let stylesheets = 0;
  for (const file of await files(join(dist, 'assets'), ['.css'])) {
    const original = await readFile(file, 'utf8');
    const css = remapColors(original);
    if (css !== original) { await writeFile(file, css, 'utf8'); stylesheets += 1; }
  }
  console.log(`Design token v3 uygulandı: ${pages} sayfa, ${stylesheets} stil dosyası.`);
  return Object.freeze({ pages, stylesheets });
}
