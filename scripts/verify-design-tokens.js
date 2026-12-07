import { readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { COLOR_MAP, DESIGN_TOKENS_MARKER, FONT_FILES } from './apply-design-tokens.js';
import { DARK_THEME_MARKER, THEME_INIT_MARKER, THEME_TOGGLE_MARKER } from './apply-dark-theme.js';
import { ESTIMATE_KE_MARKER, TOOL_RESULT_CONTAINERS, TOOL_RESULTS_MARKER } from './apply-tool-results-v3.js';

const dist = join(process.cwd(), 'dist');
const legacy = new RegExp(`(${Object.keys(COLOR_MAP).join('|')})(?![0-9a-f])|rgba\\(\\s*18\\s*,\\s*183\\s*,\\s*106`, 'i');
const guard = /<style data-contrast-guard="v1">[\s\S]*?<\/style>/i;

async function walk(dir, ext, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path, ext, out);
    else if (entry.name.endsWith(ext)) out.push(path);
  }
  return out;
}

const errors = [];
for (const file of FONT_FILES) {
  const info = await stat(join(dist, 'assets', 'fonts', file)).catch(() => null);
  if (!info || info.size < 10_000) errors.push(`Font dosyası eksik: ${file}`);
}
for (const file of await walk(dist, '.html')) {
  const html = await readFile(file, 'utf8');
  if (!/<\/head>/i.test(html)) continue;
  if (!html.includes(DESIGN_TOKENS_MARKER)) errors.push(`Token bloğu yok: ${file}`);
  if (html.split(DESIGN_TOKENS_MARKER).length > 2) errors.push(`Token bloğu birden fazla: ${file}`);
  for (const font of FONT_FILES) if (!html.includes(`/assets/fonts/${font}`)) errors.push(`Font preload yok (${font}): ${file}`);
  const match = html.replace(guard, '').replace(/<style data-theme-dark="v1">[\s\S]*?<\/style>/g, '').match(legacy);
  if (match) errors.push(`Eski renk kaldı (${match[0]}): ${file}`);
  if (new RegExp(`class="(${TOOL_RESULT_CONTAINERS.join('|')})-results"`).test(html) && !html.includes(TOOL_RESULTS_MARKER)) errors.push(`Araç sonuç kartı v3 eksik: ${file}`);
  const head = html.slice(0, html.search(/<\/head>/i));
  if (head.lastIndexOf(DESIGN_TOKENS_MARKER) < head.lastIndexOf('<link rel="stylesheet"')) errors.push(`Token bloğu stil dosyalarından önce: ${file}`);
  // Koyu tema: ilk boyamadan önce çalışan tek betik, satır içi stillerin koyu karşılığı ve tema düğmesi.
  const init = html.indexOf(THEME_INIT_MARKER);
  const firstStyle = html.search(/<link rel="stylesheet"|<style\b/i);
  if (init < 0 || init > html.search(/<\/head>/i) || (firstStyle >= 0 && init > firstStyle)) errors.push(`Tema betiği stillerden önce <head> içinde değil: ${file}`);
  if (html.split(THEME_INIT_MARKER).length !== 2) errors.push(`Tema betiği sayısı 1 değil: ${file}`);
  if (/<style\b(?![^>]*data-theme-dark)[^>]*>[^<]*#[0-9a-f]{3}/i.test(html) && !html.includes(DARK_THEME_MARKER)) errors.push(`Koyu tema stili eksik: ${file}`);
  if (html.includes('class="site-menu-button"') && !html.includes(THEME_TOGGLE_MARKER)) errors.push(`Tema düğmesi eksik: ${file}`);
}
for (const file of await walk(join(dist, 'assets'), '.css')) {
  const css = await readFile(file, 'utf8');
  const match = css.match(legacy);
  if (match) errors.push(`Eski renk kaldı (${match[0]}): ${file}`);
  if (/#[0-9a-f]{3}/i.test(css) && !css.includes('/*theme-dark:v1*/')) errors.push(`Koyu tema CSS eksik: ${file}`);
}
const home = await readFile(join(dist, 'index.html'), 'utf8');
for (const token of ['data-home-result="v3"', 'id="result-breakdown"', 'id="result-breakdown-body"', 'aria-labelledby="result-breakdown-title"']) {
  if (!home.includes(token)) errors.push(`Ana sayfa sonuç kartı v3 eksik: ${token}`);
}
if (home.indexOf('id="result-breakdown"') < home.indexOf('<article class="metric-hero')) errors.push('Kesinti dağılımı sonuç kartından önce');
for (const rel of ['2027-maas-hesaplama', 'kademeli-emeklilik']) {
  const page = await readFile(join(dist, rel, 'index.html'), 'utf8');
  if (!page.includes(ESTIMATE_KE_MARKER)) errors.push(`2027/kademeli v3 stili eksik: ${rel}`);
}
const scenario = await readFile(join(dist, 'assets', 'emadder-scenario.js'), 'utf8');
if (!scenario.includes("'ke-progress'") || !scenario.includes("'Varsayım'")) errors.push('Kademeli senaryo ilerleme çubuğu veya Varsayım rozeti eksik');
const app = await readFile(join(dist, 'assets', 'app.js'), 'utf8');
if (!/from '\.\/result-breakdown\.js(\?[^']*)?'/.test(app)) errors.push('app.js kesinti dağılımı modülünü içe aktarmıyor');
await stat(join(dist, 'assets', 'result-breakdown.js')).catch(() => errors.push('result-breakdown.js dist içinde yok'));
if (errors.length) {
  console.error(errors.slice(0, 20).join('\n'));
  throw new Error(`Design token v3 doğrulaması başarısız: ${errors.length} hata`);
}
console.log('Design token v3 doğrulandı: tüm sayfalarda token bloğu, kendi sunucumuzdan font ve eski renk kalıntısı yok.');
