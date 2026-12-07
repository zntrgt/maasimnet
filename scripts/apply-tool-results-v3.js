import { readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Design v3 (PR 3): araç sayfalarındaki koyu sonuç panelleri ortak açık kart şablonuna geçer.
export const TOOL_RESULTS_MARKER = 'data-tool-results="v3"';
export const ESTIMATE_KE_MARKER = 'data-estimate-ke="v3"';
export const TOOL_RESULT_CONTAINERS = Object.freeze(['termination', 'unemployment', 'overtime', 'annual-leave', 'minimum-wage', 'salary-raise', 'worktime', 'borrow', 'rent', 'retirement', 'rw', 'zam', 'historical']);
const PATTERN = new RegExp(`class="(${TOOL_RESULT_CONTAINERS.join('|')})-results"`);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

async function htmlFiles(dir, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await htmlFiles(path, out);
    else if (entry.name.endsWith('.html')) out.push(path);
  }
  return out;
}

export async function applyToolResultsV3(dist) {
  const css = (await readFile(join(root, 'src', 'tool-results-v3.css'), 'utf8')).replace(/\n/g, '');
  let pages = 0;
  for (const file of await htmlFiles(dist)) {
    let html = await readFile(file, 'utf8');
    if (html.includes(TOOL_RESULTS_MARKER) || !PATTERN.test(html) || !/<\/head>/i.test(html)) continue;
    html = html.replace(/<\/head>/i, `<style ${TOOL_RESULTS_MARKER}>${css}</style></head>`);
    await writeFile(file, html, 'utf8');
    pages += 1;
  }
  const extra = (await readFile(join(root, 'src', 'estimate-ke-v3.css'), 'utf8')).replace(/\n/g, '');
  for (const rel of ['2027-maas-hesaplama', 'kademeli-emeklilik']) {
    const file = join(dist, rel, 'index.html');
    let html = await readFile(file, 'utf8');
    if (html.includes(ESTIMATE_KE_MARKER)) continue;
    html = html.replace(/<\/head>/i, `<style ${ESTIMATE_KE_MARKER}>${extra}</style></head>`);
    await writeFile(file, html, 'utf8');
    pages += 1;
  }
  console.log(`Araç sonuç kartı v3 uygulandı: ${pages} sayfa.`);
  return Object.freeze({ pages });
}
